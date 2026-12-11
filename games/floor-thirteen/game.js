// FLOOR THIRTEEN, chapter one: one night in the hotel lift. The rules are those of the grey toy Thomas approved on 5 Dec 2026 ("build"), with one change
// he asked for on 10 Dec 2026 ("the monster looks like a existing normal person ... you have to really look and see who you trust"; by card: "Only by looking"):
// the other caller no longer rings from a dark corridor; it looks like one of tonight's guests, and only one small thing about it is off.
// The picture is drawn by pixel.js (window.FTPixel) with the studio's HD pixel engine.
//   - Drag up or down to drive (a short drag is slow, a long one fast), let go to brake. It takes about a floor to stop.
//   - The call board shows which floors rang. Every caller rings the same bell and stands in a lit corridor.
//   - One caller is not a guest: it wears the look of a guest who has not ridden yet, and one thing is off (the same thing all night):
//     no shadow, it never breathes or blinks, its eyes never leave you, its feet do not touch the floor, or its fingers are too long.
//   - Tap to open the gate when you stand level with a floor. Stand level with its floor too long and it opens the gate itself; it climbs between calls, towards you.
//   - Guests do not wait for ever. Two walk off and the night porter is finished. Six guests before dawn, then bring the lift back to the lobby.
(function () {
  'use strict';
  const S = window.Studio, RES = 1, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FLOORS = 12, FH = 40, Y0 = 580, SX0 = 150, SX1 = 210, CW = 54, CH = 34;      // floors 1..12 above the lobby (0); the shaft; the car
  const ACC = 240, VMAX = 150, BRAKE = 300, SNAP = 8, LEVEL = 5;                    // car motion: it takes about a floor to stop from full speed
  const GUESTS = 6, PATIENCE = 35, FIRST = 45, WALKOFFS = 2, DAWN = 170, SPAWN = 6, WAITING = 1;  // the night; the first guest waits longer while you learn the lever. 10 Dec 23:31, his "give me more time with picking up the guest en not to many guest at ones": one guest waiting at a time (was two), a gap after each pickup, patience 35 s (was 22; the first 45, was 32)
  const TAP = 0.22, DRAG = 6, REACH = 66, OPENT = 0.6, DOOR = 4.0, SETTLE = 0.5;    // input and the gate; taps are ignored for a moment after a start; DOOR: how long you may look at it before it opens the gate itself (2.2 s while the lamp told it, 3.0 s when only looking told it, 4.0 s since 23:31)
  const ODD = ['shadow', 'still', 'stare', 'wet', 'hands'], EASY = ['wet', 'hands', 'shadow'];      // what is off about it tonight (wet from the rain since 11 Dec; its feet off the floor before, too hard to see); the first night of a visit draws from the plainest three
  const fy = (f) => Y0 - f * FH;
  window.FTRules = { FLOORS, FH, Y0, GUESTS, WALKOFFS, DAWN, DOOR, OPENT, VMAX, REACH, ODD, fy };

  S.defineSfx('hum', [{ type: 'sine', f0: 70, f1: 70, at: 0, dur: 0.3, vol: 0.05 }]);
  S.defineSfx('bell', [{ type: 'triangle', f0: 1320, f1: 1300, at: 0, dur: 0.35, vol: 0.12 },
    { type: 'square', f0: 1900, f1: 950, at: 0.56, dur: 0.025, vol: 0.035 }, { type: 'sawtooth', f0: 210, f1: 300, at: 0.6, att: 0.06, dur: 0.42, vol: 0.05, bp: 650, q: 4 }]);      // the bell, then a latch and the creak of the door as whoever rang steps out (every bell the same: a guest's and its)
  S.defineSfx('thunder', [{ type: 'noise', at: 0.45, att: 0.01, dur: 0.3, vol: 0.1, bp: 1100, q: 1.1 }, { type: 'noise', at: 0.5, att: 0.09, dur: 2.6, vol: 0.3, bp: 440, q: 0.6 }, { type: 'noise', at: 0.55, att: 0.2, dur: 2.2, vol: 0.12, bp: 190, q: 0.8 }, { type: 'sine', f0: 92, f1: 48, at: 0.5, att: 0.1, dur: 1.8, vol: 0.05 }]);      // after the flash: a crack, then a rumble pitched where a phone's speaker can still play it, and a low one for headphones
  S.defineSfx('scare', [{ type: 'noise', at: 0, dur: 0.55, vol: 0.24, bp: 520, q: 0.8 }, { type: 'square', f0: 1160, f1: 1090, at: 0, att: 0.02, dur: 1.1, vol: 0.05 }, { type: 'square', f0: 1230, f1: 1310, at: 0, att: 0.02, dur: 1.1, vol: 0.05 }, { type: 'sawtooth', f0: 240, f1: 38, at: 0.03, dur: 1.5, vol: 0.17 }]);      // it is in: a burst, two notes that grind against each other, a growl that falls away
  S.defineSfx('gate', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.1 }, { type: 'square', f0: 180, f1: 120, at: 0, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('stop', [{ type: 'sine', f0: 120, f1: 60, at: 0, dur: 0.15, vol: 0.14 }]);
  S.defineSfx('step', [{ type: 'sine', f0: 86, f1: 60, at: 0, dur: 0.07, vol: 0.12 }]);
  S.defineSfx('leave', [{ type: 'sine', f0: 300, f1: 200, at: 0, dur: 0.25, vol: 0.08 }]);
  S.defineSfx('served', [880, 1175].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.18, vol: 0.12 })));
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 50, at: 0, dur: 0.8, vol: 0.14 }]);

  let current = null, started = false, runs = 0;

  class Hotel extends Phaser.Scene {
    constructor() { super('hotel'); }

    create() {
      current = this;
      this.H = S.view.height;
      if (!S.fixed) { runs += 1; S.seed = (Date.now() % 1000003) + runs * 7919; }
      if (!window.__fhHooked) { window.__fhHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.rand = S.rng(S.seed); this.fx = S.rng(S.seed * 7 + 3);
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0;
      this.car = { y: fy(0), v: 0, th: 0, open: 0, floor: 0 };      // th: throttle -1..1 from the drag
      this.guests = []; this.spawned = 0; this.served = 0; this.walked = 0; this.spawnT = 2.5; this.rider = null; this.dawnLeft = DAWN;
      this.dis = S.rng(S.seed * 13 + 5);      // its disguise draws from a stream of its own, so the guests' floors and wishes are what they were before
      const perm = [0, 1, 2, 3, 4, 5, 6, 7]; for (let i = perm.length - 1; i > 0; i--) { const j = Math.floor(this.dis() * (i + 1)); const v = perm[i]; perm[i] = perm[j]; perm[j] = v; }
      this.looks = perm.slice(0, GUESTS);      // tonight's six guests: six of the eight looks, in an order of their own
      const pool = !S.fixed && runs <= 1 ? EASY : ODD;
      this.it = { floor: -1, ringing: false, moveT: 0, rings: 0, atT: 0, active: false, look: this.looks[0], odd: pool[Math.floor(this.dis() * pool.length)] };
      this.ignoreT = SETTLE;
      this.board = Array.from({ length: FLOORS + 1 }, () => false);
      this.msg = null; this.shake = 0; this.stick = null; this.knob = null; this.press = null; this.humT = 0; this.lastDir = 0;
      this.log = [];
      this.touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
      this.registerTools();
      S.bindInput(this);
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('W,S,UP,DOWN,ENTER,SPACE') : null;
    }

    say(str, col) { this.msg = { str, col: col || '#ffffff', t: 2.4 }; }
    nearFloor() { return clamp(Math.round((Y0 - this.car.y) / FH), 0, FLOORS); }
    level() { const f = this.nearFloor(); return Math.abs(this.car.y - fy(f)) < LEVEL && Math.abs(this.car.v) < 3 ? f : -1; }
    waiting() { return this.guests.filter((g) => g.state === 'wait'); }
    freeFloor(avoid) { const used = new Set(this.guests.filter((g) => g.state === 'wait').map((g) => g.floor)); used.add(this.it.floor); (avoid || []).forEach((f) => used.add(f)); const c = []; for (let f = 1; f <= FLOORS; f++) if (!used.has(f)) c.push(f); return c[Math.floor(this.rand() * c.length)]; }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), C = this.car;
      S.input.update();
      this.t += dt; this.shake = Math.max(0, this.shake - dt * 14);
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (this.state === 'ready') { if (S.input.pressed || (this.keys && this.keys.ENTER.isDown)) { this.state = 'playing'; started = true; this.ignoreT = SETTLE; } return; }
      if (this.state !== 'playing') { this.endT += dt; if (this.endT > 1.2 && (S.input.pressed || (this.keys && this.keys.ENTER.isDown))) this.scene.restart(); return; }
      // ---------- input: a vertical drag drives, a short tap opens the gate ----------
      let tap = false, th = 0;
      const touching = S.fixed ? S.input.down : this.input.activePointer.isDown, px = S.input.x / RES, py = S.input.y / RES;
      if (this.ignoreT > 0) this.ignoreT -= dt;
      if (!this.press && S.input.pressed && !touching) tap = true;      // a tap that began and ended between two frames still counts
      if (touching && !this.press) { this.press = { x: px, y: py, t: 0, moved: false }; }
      if (this.press) {
        const P = this.press; P.t += dt;
        let dy = py - P.y;
        if (Math.abs(dy) > DRAG || Math.abs(px - P.x) > DRAG) P.moved = true;
        if (Math.abs(dy) > REACH) { P.y = py - Math.sign(dy) * REACH; dy = py - P.y; }      // the lever follows a thumb that strays past its end, so pulling back answers at once
        if (P.moved) { th = -clamp((Math.abs(dy) - DRAG) / (REACH - DRAG), 0, 1) * Math.sign(dy); this.stick = { x: P.x, y: P.y }; this.knob = { x: P.x, y: P.y + dy }; } else { this.stick = null; this.knob = null; }
        if (!touching) { if (!P.moved && P.t < TAP) tap = true; this.press = null; this.stick = null; this.knob = null; }
      }
      const K = this.keys;
      if (K) { if (K.UP.isDown || K.W.isDown) th = 1; else if (K.DOWN.isDown || K.S.isDown) th = -1; if (Phaser.Input.Keyboard.JustDown(K.SPACE) || Phaser.Input.Keyboard.JustDown(K.ENTER)) tap = true; }
      if (this.ignoreT > 0) tap = false;      // the tap that started the run is not a tap on the gate
      C.th = th;
      // ---------- the car: the lever asks for a speed; the car speeds up to it, eases down to it, or brakes when let go or pulled the other way ----------
      if (C.open > 0) { C.open -= dt; if (th !== 0) C.open = 0; }      // the gate stands open for a moment, but driving on shuts it at once: the lever is never dead
      const want = -th * VMAX;      // up is a negative speed
      if (th !== 0 && (C.v === 0 || Math.sign(C.v) === Math.sign(want))) {
        if (Math.abs(C.v) < Math.abs(want)) { C.v += Math.sign(want) * ACC * dt; if (Math.abs(C.v) > Math.abs(want)) C.v = want; }
        else if (Math.abs(C.v) > Math.abs(want)) { C.v -= Math.sign(C.v) * BRAKE * dt; if (Math.abs(C.v) < Math.abs(want)) C.v = want; }
      } else if (C.v !== 0) {
        const s = Math.sign(C.v), rate = BRAKE + (th !== 0 ? ACC * Math.abs(th) : 0);      // pulling against the motion brakes harder than letting go
        C.v -= s * rate * dt; if (Math.sign(C.v) !== s) C.v = 0; if (C.v === 0) S.sfx('stop');
      }
      C.y += C.v * dt;
      if (C.y > fy(0)) { C.y = fy(0); if (C.v > 0) { C.v = 0; this.shake = 3; S.sfx('stop'); } }
      if (C.y < fy(FLOORS)) { C.y = fy(FLOORS); if (C.v < 0) { C.v = 0; this.shake = 3; S.sfx('stop'); } }
      if (th === 0 && Math.abs(C.v) < 3) { const f = this.nearFloor(), d = fy(f) - C.y; if (Math.abs(d) < SNAP) { C.y += d * Math.min(1, 8 * dt); C.v = 0; } }
      if (Math.abs(C.v) > 5 && (this.humT -= dt) <= 0) { this.humT = 0.3; S.sfx('hum', 0.8 + Math.abs(C.v) / VMAX * 0.6); }
      const lv = this.level(); C.floor = lv;
      // ---------- the night: guests ring, wait, walk off ----------
      this.dawnLeft = DAWN - this.t;
      if (this.dawnLeft <= 0) { this.finish(false, 'DAWN. THE NIGHT IS OVER'); return; }
      if (this.waiting().length < WAITING) this.spawnT -= dt;      // the next guest's clock runs only while nobody is waiting: a gap of SPAWN seconds after each pickup
      if (this.spawnT <= 0 && this.spawned < GUESTS && this.waiting().length < WAITING) {
        this.spawnT = SPAWN; const floor = this.freeFloor([this.rider ? this.rider.dest : -1]);
        let dest = 0; if (this.rand() < 0.45) { dest = this.freeFloor([floor]); }      // most go down to the lobby, some to another floor
        this.guests.push({ id: this.spawned, look: this.looks[this.spawned], name: 'ABCDEFGH'[this.spawned], floor, dest, state: 'wait', wait: 0, patience: this.spawned === 0 ? FIRST : PATIENCE, x: 118 }); this.spawned += 1; S.sfx('bell');
      }
      this.guests.forEach((g) => { if (g.state === 'wait') { g.wait += dt; if (g.wait >= g.patience) { g.state = 'gone'; this.walked += 1; S.sfx('leave'); this.say(this.walked >= WALKOFFS ? 'ANOTHER GUEST WALKED OFF' : 'A GUEST GAVE UP WAITING', '#ff7a6a'); if (this.walked >= WALKOFFS) this.finish(false, 'TWO GUESTS WALKED OFF'); } } });
      // ---------- the other caller ----------
      const it = this.it;
      if (!it.active && this.served >= 1) { it.active = true; it.moveT = 2 + this.dis() * 7; }      // not at a moment you could read it by
      if (it.active) {
        it.moveT -= dt;
        if (it.moveT <= 0) {      // it climbs to a floor near the car and rings, dressed as a guest who has not ridden yet
          const here = this.nearFloor(); const cand = [];
          const taken = new Set(this.guests.filter((g) => g.state === 'wait' || g.state === 'ride').flatMap((g) => [g.floor, g.dest]));
          const first = it.rings === 0;      // its first bell is never at your own floor: you get to see the tell before it is at your gate
          for (let f = Math.max(1, here - 2); f <= Math.min(FLOORS, here + 2); f++) if (f !== it.floor && !taken.has(f) && !(first && f === here)) cand.push(f);
          if (cand.length) { it.floor = cand[Math.floor(this.rand() * cand.length)]; it.ringing = true; it.rings += 1; it.atT = 0;
            const yet = this.guests.filter((g) => g.state === 'wait').map((g) => g.look).concat(this.looks.slice(this.spawned)), pick = yet.length ? yet : this.looks;
            it.look = pick[Math.floor(this.dis() * pick.length)]; S.sfx('bell'); }      // the same bell as a guest
          it.moveT = 11 + this.rand() * 6;
        }
        if (it.ringing && lv === it.floor) { it.atT += dt; if (it.atT >= DOOR) { this.finish(false, 'IT OPENED THE GATE ITSELF'); return; } } else it.atT = 0;      // no rattle, no shake: at its gate it is as quiet as a guest
      }
      this.board = this.board.map((b, f) => this.waiting().some((g) => g.floor === f) || (it.ringing && it.floor === f));
      // ---------- the gate ----------
      if (tap && lv >= 0 && C.open <= 0) this.openGate(lv);
    }

    openGate(f) {
      const C = this.car, it = this.it; C.open = OPENT; S.sfx('gate');
      this.log.push({ t: +this.t.toFixed(1), f, rider: this.rider ? this.rider.name : null, it: it.ringing ? it.floor : -1 });
      if (it.ringing && it.floor === f) { this.finish(false, 'IT STEPPED IN WITH YOU'); return; }
      if (this.rider) {
        if (this.rider.dest === f) { this.rider.state = 'done'; this.rider = null; this.served += 1; S.sfx('served'); this.say(this.served >= GUESTS ? 'LAST ONE. BACK TO THE LOBBY' : 'GOOD NIGHT. ' + (GUESTS - this.served) + ' TO GO', '#aee6a0'); }
        else this.say('THEY WANT ' + (this.rider.dest === 0 ? 'THE LOBBY' : 'FLOOR ' + this.rider.dest), '#eadcc4');
        return;
      }
      const g = this.waiting().find((q) => q.floor === f);
      if (g) { g.state = 'ride'; this.rider = g; S.sfx('step'); this.say(g.dest === 0 ? 'TO THE LOBBY, PLEASE' : 'FLOOR ' + g.dest + ', PLEASE', '#ffd23a'); return; }
      if (f === 0 && this.served >= GUESTS) { this.finish(true); return; }
      this.say('NOBODY HERE', '#8a92b4');
    }

    finish(won, why) { if (this.state !== 'playing') return; this.state = won ? 'won' : 'lost'; this.why = why || ''; this.endT = 0; S.sfx(won ? 'won' : /^IT /.test(this.why) ? 'scare' : 'lost'); }      // when it got in, the scare; a night lost to the clock or to walk-offs, the plain fall

    // ---------- test players (they know which caller is not a guest; a person has to look); the looker stands at every gate LOOK seconds first ----------
    registerTools() {
      const self = this;
      const make = (kind) => {
        let tapAt = -1, lastTapT = -9, phase = 'rest', lookF = -1, lookT = 0;      // rest -> origin (one frame at the lever's centre) -> drag
        const rest = () => { phase = 'rest'; return { down: false, x: 180 * RES, y: 400 * RES }; };
        return () => {
          const C = self.car, it = self.it;
          if (tapAt >= 0) { tapAt = -1; return rest(); }      // the release that completes a tap
          let target;
          if (self.rider) target = self.rider.dest;
          else if (self.served >= GUESTS) target = 0;
          else { const w = self.waiting().sort((a, b) => Math.abs(fy(a.floor) - C.y) - Math.abs(fy(b.floor) - C.y)); target = w.length ? w[0].floor : -1; }
          if (kind === 'naive' && it.ringing && !self.rider) {      // a newcomer who answers whichever bell is nearest, lamp or no lamp
            if (target < 0 || Math.abs(fy(it.floor) - C.y) < Math.abs(fy(target) - C.y)) target = it.floor;
          }
          const lv = self.level();
          if (kind === 'looker') { if (lv >= 0 && lv !== lookF) { lookF = lv; lookT = self.t; } if (lv < 0) lookF = -1; if (lv >= 0 && self.t - lookT < 1.4 && (self.waiting().some((g) => g.floor === lv) || (it.ringing && it.floor === lv))) return rest(); }      // a person stops and looks
          if (kind !== 'naive' && it.ringing && lv === it.floor) target = lv > 1 ? lv - 1 : lv + 1;      // it is at the gate: drive on
          if (target < 0) return rest();
          if (lv === target) { if (phase !== 'rest' || C.open > 0 || self.t - lastTapT <= 0.5) return rest(); tapAt = self.t; lastTapT = self.t; return { down: true, x: 180 * RES, y: 400 * RES }; }
          const dy = fy(target) - C.y, dir = Math.sign(dy), stopD = C.v * C.v / (2 * BRAKE);
          const same = Math.sign(C.v) === dir || C.v === 0;
          if (phase !== 'origin' && same && Math.abs(C.v) > 0 && stopD >= Math.abs(dy) - 2) return rest();      // let go and brake into the floor
          if (phase === 'rest') { phase = 'origin'; return { down: true, x: 180 * RES, y: 400 * RES }; }
          phase = 'drag';
          const push = kind === 'rough' ? 1 : clamp(Math.abs(dy) / 60, 0.35, 1);
          return { down: true, x: 180 * RES, y: (400 + dir * (DRAG + 60 * push + 6)) * RES };   // hold the lever: up is a negative screen offset
        };
      };
      S.registerApi({
        observe: () => ({ t: this.t, car: [Math.round(this.car.y), Math.round(this.car.v)], floor: this.car.floor, served: this.served, walked: this.walked, rider: this.rider ? [this.rider.name, this.rider.dest] : null, waiting: this.waiting().map((g) => [g.name, g.floor, Math.round(g.wait)]), it: [this.it.ringing ? this.it.floor : -1, +this.it.atT.toFixed(1), this.it.odd, this.it.look], board: this.board.map((b, f) => b ? f : -1).filter((f) => f >= 0), log: this.log }),
        status: () => ({ state: this.state, score: this.served * 20 + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: make(), showcase: make(), naive: make('naive'), rough: make('rough'), looker: make('looker') },
      });
    }

    draw() {
      if (S.mode === 'bot' || !this.game.context) return;
      window.FTPixel.frame(this, this.game.context);
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Hotel], backgroundColor: '#04030a' });
})();
