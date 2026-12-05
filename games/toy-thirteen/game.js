// GREY-BOX TOY: Floor Thirteen. Plain shapes, no art. An old hotel lift seen from the side, the shaft up the middle of the screen.
// What is being tested (the doing, not the look):
//   1. Driving the lift by hand: drag up or down to move (a short drag is slow, a long one fast), let go to brake. It takes a floor to stop, so you overshoot.
//   2. Reading the hotel: the call board at the top shows which floors rang; the corridor lamps show who is really standing there.
//      A real guest rings AND stands in a lit corridor. One caller is not a guest: it rings from a dark corridor. Open the gate only when board and lamp agree.
//   3. Tap to open the gate when you stand level with a floor. Open for a real guest and they step in and name their floor; open for the other and it steps in with you.
//      Stand level with its floor for too long and it opens the gate itself. It climbs the stairs between calls, always towards you.
//   4. Guests do not wait for ever. Two walk off and the night porter is finished.
// The mission: six guests before dawn, then bring the lift back to the lobby.
(function () {
  'use strict';
  const S = window.Studio, RES = 2, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FLOORS = 12, FH = 40, Y0 = 580, SX0 = 150, SX1 = 210, CW = 54, CH = 34;      // floors 1..12 above the lobby (0); the shaft; the car
  const ACC = 240, VMAX = 150, BRAKE = 300, SNAP = 8, LEVEL = 5;                    // car motion: it takes about a floor to stop from full speed
  const GUESTS = 6, PATIENCE = 22, FIRST = 32, WALKOFFS = 2, DAWN = 170, SPAWN = 7, WAITING = 2;  // the night; the first guest waits longer while you learn the lever
  const TAP = 0.22, DRAG = 6, REACH = 66, OPENT = 0.6, DOOR = 2.2, SETTLE = 0.5;    // input and the gate; taps are ignored for a moment after a start
  const fy = (f) => Y0 - f * FH;

  S.defineSfx('hum', [{ type: 'sine', f0: 70, f1: 70, at: 0, dur: 0.3, vol: 0.05 }]);
  S.defineSfx('bell', [{ type: 'triangle', f0: 1320, f1: 1300, at: 0, dur: 0.35, vol: 0.12 }]);
  S.defineSfx('wrongbell', [{ type: 'triangle', f0: 1320, f1: 980, at: 0, dur: 0.5, vol: 0.12 }]);
  S.defineSfx('gate', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.1 }, { type: 'square', f0: 180, f1: 120, at: 0, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('stop', [{ type: 'sine', f0: 120, f1: 60, at: 0, dur: 0.15, vol: 0.14 }]);
  S.defineSfx('step', [{ type: 'sine', f0: 86, f1: 60, at: 0, dur: 0.07, vol: 0.12 }]);
  S.defineSfx('rattle', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.08 }, { type: 'noise', at: 0.09, dur: 0.05, vol: 0.08 }]);
  S.defineSfx('leave', [{ type: 'sine', f0: 300, f1: 200, at: 0, dur: 0.25, vol: 0.08 }]);
  S.defineSfx('served', [880, 1175].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.18, vol: 0.12 })));
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 50, at: 0, dur: 0.8, vol: 0.14 }]);

  let current = null, started = false, runs = 0;

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

    create() {
      current = this;
      this.H = S.view.height;
      if (!S.fixed) { runs += 1; S.seed = (Date.now() % 1000003) + runs * 7919; }
      if (!window.__ftHooked) { window.__ftHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.rand = S.rng(S.seed); this.fx = S.rng(S.seed * 7 + 3);
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0;
      this.car = { y: fy(0), v: 0, th: 0, open: 0, floor: 0 };      // th: throttle -1..1 from the drag
      this.guests = []; this.spawned = 0; this.served = 0; this.walked = 0; this.spawnT = 2.5; this.rider = null; this.dawnLeft = DAWN;
      this.it = { floor: -1, ringing: false, moveT: 0, rings: 0, atT: 0, active: false };
      this.ignoreT = SETTLE;
      this.board = Array.from({ length: FLOORS + 1 }, () => false);
      this.msg = null; this.shake = 0; this.stick = null; this.knob = null; this.press = null; this.humT = 0; this.lastDir = 0; this.rattleT = 0;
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
      if (this.dawnLeft <= 0) { this.finish(false, 'DAWN. THE NIGHT PORTER IS DONE'); return; }
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.spawned < GUESTS && this.waiting().length < WAITING) {
        this.spawnT = SPAWN; const floor = this.freeFloor([this.rider ? this.rider.dest : -1]);
        let dest = 0; if (this.rand() < 0.45) { dest = this.freeFloor([floor]); }      // most go down to the lobby, some to another floor
        this.guests.push({ id: this.spawned, name: 'ABCDEFGH'[this.spawned], floor, dest, state: 'wait', wait: 0, patience: this.spawned === 0 ? FIRST : PATIENCE, x: 118 }); this.spawned += 1; S.sfx('bell');
      }
      this.guests.forEach((g) => { if (g.state === 'wait') { g.wait += dt; if (g.wait >= g.patience) { g.state = 'gone'; this.walked += 1; S.sfx('leave'); this.say(this.walked >= WALKOFFS ? 'ANOTHER GUEST WALKED OFF' : 'A GUEST GAVE UP WAITING', '#ff7a6a'); if (this.walked >= WALKOFFS) this.finish(false, 'TWO GUESTS WALKED OFF. YOU ARE FINISHED'); } } });
      // ---------- the other caller ----------
      const it = this.it;
      if (!it.active && this.served >= 1) { it.active = true; it.moveT = 1.5; }
      if (it.active) {
        it.moveT -= dt;
        if (it.moveT <= 0) {      // it climbs to a floor near the car and rings from the dark
          const here = this.nearFloor(); const cand = [];
          const taken = new Set(this.guests.filter((g) => g.state === 'wait' || g.state === 'ride').flatMap((g) => [g.floor, g.dest]));
          const first = it.rings === 0;      // its first bell is never at your own floor: you get to see the tell before it is at your gate
          for (let f = Math.max(1, here - 2); f <= Math.min(FLOORS, here + 2); f++) if (f !== it.floor && !taken.has(f) && !(first && f === here)) cand.push(f);
          if (cand.length) { it.floor = cand[Math.floor(this.rand() * cand.length)]; it.ringing = true; it.rings += 1; it.atT = 0; S.sfx('wrongbell'); }
          it.moveT = 11 + this.rand() * 6;
        }
        if (it.ringing && lv === it.floor) { it.atT += dt; if ((this.rattleT -= dt) <= 0) { this.rattleT = 0.5; S.sfx('rattle'); this.shake = Math.max(this.shake, 1.5); } if (it.atT >= DOOR) { this.finish(false, 'IT OPENED THE GATE ITSELF'); return; } } else it.atT = 0;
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
        if (this.rider.dest === f) { this.rider.state = 'done'; this.rider = null; this.served += 1; S.sfx('served'); this.say(this.served >= GUESTS ? 'THAT WAS THE LAST. BACK TO THE LOBBY' : 'GOOD NIGHT. ' + (GUESTS - this.served) + ' TO GO', '#7fd88b'); }
        else this.say('NOT THIS FLOOR. THEY WANT ' + (this.rider.dest === 0 ? 'THE LOBBY' : 'FLOOR ' + this.rider.dest), '#c8cedb');
        return;
      }
      const g = this.waiting().find((q) => q.floor === f);
      if (g) { g.state = 'ride'; this.rider = g; S.sfx('step'); this.say(g.dest === 0 ? 'TO THE LOBBY, PLEASE' : 'FLOOR ' + g.dest + ', PLEASE', '#ffd23a'); return; }
      if (f === 0 && this.served >= GUESTS) { this.finish(true); return; }
      this.say('NOBODY HERE', '#8b93a5');
    }

    finish(won, why) { if (this.state !== 'playing') return; this.state = won ? 'won' : 'lost'; this.why = why || ''; this.endT = 0; S.sfx(won ? 'won' : 'lost'); }

    // ---------- test players (they know which caller is not a guest; a person has to read the lamps) ----------
    registerTools() {
      const self = this;
      const make = (kind) => {
        let tapAt = -1, lastTapT = -9, phase = 'rest';      // rest -> origin (one frame at the lever's centre) -> drag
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
        observe: () => ({ t: this.t, car: [Math.round(this.car.y), Math.round(this.car.v)], floor: this.car.floor, served: this.served, walked: this.walked, rider: this.rider ? [this.rider.name, this.rider.dest] : null, waiting: this.waiting().map((g) => [g.name, g.floor, Math.round(g.wait)]), it: [this.it.ringing ? this.it.floor : -1, +this.it.atT.toFixed(1)], board: this.board.map((b, f) => b ? f : -1).filter((f) => f >= 0), log: this.log }),
        status: () => ({ state: this.state, score: this.served * 20 + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: make(), showcase: make(), naive: make('naive'), rough: make('rough') },
      });
    }

    // ---------- drawing: plain shapes only ----------
    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx) return;
      const H = this.H, C = this.car, t = this.t, it = this.it, lv = this.level();
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.fillStyle = '#14161b'; ctx.fillRect(-10, -10, 380, H + 20);
      ctx.save(); ctx.translate(this.shake > 0.3 ? Math.sin(t * 70) * this.shake * 0.6 : 0, this.shake > 0.3 ? Math.cos(t * 53) * this.shake * 0.6 : 0);
      // the shaft and the floors
      ctx.fillStyle = '#1b1e25'; ctx.fillRect(SX0, fy(FLOORS) - FH / 2, SX1 - SX0, fy(0) - fy(FLOORS) + FH);
      ctx.strokeStyle = '#3a404b'; ctx.lineWidth = 2; ctx.strokeRect(SX0, fy(FLOORS) - FH / 2, SX1 - SX0, fy(0) - fy(FLOORS) + FH);
      ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      for (let f = 0; f <= FLOORS; f++) {
        const y = fy(f), lit = this.waiting().some((g) => g.floor === f) || f === 0;
        const near = Math.abs(C.y - y) < FH * 2.6;
        // the corridor on the left: lit when a guest stands there (the lobby is always lit), dark otherwise
        ctx.fillStyle = lit ? '#3a3a2c' : '#1a1c22'; ctx.fillRect(24, y - FH / 2 + 3, SX0 - 28, FH - 6);
        ctx.strokeStyle = '#2b3039'; ctx.strokeRect(24, y - FH / 2 + 3, SX0 - 28, FH - 6);
        ctx.fillStyle = lit ? '#ffd23a' : '#2b3039'; ctx.beginPath(); ctx.arc(36, y - 9, 4, 0, TAU); ctx.fill();      // the corridor lamp
        if (lit) { ctx.fillStyle = 'rgba(255,210,58,0.12)'; ctx.beginPath(); ctx.arc(36, y - 9, 30, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#4a515d'; ctx.fillRect(SX0 - 4, y - FH / 2 + 3, 4, FH - 6);      // the landing gate
        // the floor number and its call light on the right
        ctx.fillStyle = this.rider && this.rider.dest === f ? '#ffd23a' : f === lv ? '#ffffff' : '#6f7786'; ctx.fillText(f === 0 ? 'L' : String(f), 232, y + 4);      // the rider's floor glows yellow in the column
        if (this.board[f]) { ctx.fillStyle = Math.floor(t * 3) % 2 ? '#ff7a6a' : '#ffd23a'; ctx.beginPath(); ctx.arc(254, y, 4, 0, TAU); ctx.fill(); }
        // whoever stands in the corridor
        const g = this.waiting().find((q) => q.floor === f);
        if (g) { ctx.fillStyle = '#9aa3b2'; ctx.beginPath(); ctx.arc(g.x, y + 4, 10, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a1c22'; ctx.font = 'bold 11px monospace'; ctx.fillText(g.name, g.x, y + 8); ctx.fillStyle = g.wait > g.patience - 7 ? '#ff7a6a' : '#59606d'; ctx.fillRect(g.x - 12, y - 14, 24 * (1 - g.wait / g.patience), 3); ctx.font = 'bold 12px monospace'; }
        if (it.ringing && it.floor === f) { ctx.fillStyle = '#0d0f13'; ctx.beginPath(); ctx.arc(118, y + 4, 11, 0, TAU); ctx.fill(); if (near) { ctx.fillStyle = lv === f ? '#ff7a6a' : '#e8edf5'; ctx.fillRect(114, y, 2.5, 2.5); ctx.fillRect(119.5, y, 2.5, 2.5); } }
      }
      // the car
      const cy = C.y, open = C.open > 0;
      ctx.fillStyle = '#2b3039'; ctx.fillRect(180 - CW / 2, cy - CH / 2, CW, CH);
      ctx.strokeStyle = lv >= 0 ? '#c8cedb' : '#59606d'; ctx.lineWidth = 2; ctx.strokeRect(180 - CW / 2, cy - CH / 2, CW, CH);
      ctx.strokeStyle = open ? '#7fd88b' : '#8b93a5'; ctx.lineWidth = 3; ctx.beginPath(); if (open) { ctx.moveTo(SX0 + 2, cy - CH / 2 + 2); ctx.lineTo(SX0 + 2, cy - 4); } else { ctx.moveTo(SX0 + 2, cy - CH / 2 + 2); ctx.lineTo(SX0 + 2, cy + CH / 2 - 2); } ctx.stroke();      // the car gate, on the corridor side
      ctx.fillStyle = '#59606d'; ctx.fillRect(179, fy(FLOORS) - FH / 2, 2, cy - CH / 2 - (fy(FLOORS) - FH / 2));      // the cable
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(170, cy + 7, 6, 0, TAU); ctx.fill();      // you, the porter
      if (this.rider) { ctx.fillStyle = '#9aa3b2'; ctx.beginPath(); ctx.arc(190, cy + 7, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a1c22'; ctx.font = 'bold 10px monospace'; ctx.fillText(this.rider.name, 190, cy + 11); ctx.fillStyle = '#ffd23a'; ctx.font = 'bold 11px monospace'; ctx.fillText('> ' + (this.rider.dest === 0 ? 'L' : this.rider.dest), 180, cy - 5); }
      if (lv >= 0 && it.ringing && it.floor === lv) { ctx.fillStyle = '#ff7a6a'; ctx.fillRect(180 - CW / 2, cy + CH / 2 + 3, CW * Math.min(1, it.atT / DOOR), 3); }
      ctx.restore();
      // the drag lever
      if (this.stick && !S.fixed && this.state === 'playing') { ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.stick.x, this.stick.y - 66); ctx.lineTo(this.stick.x, this.stick.y + 66); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(this.knob.x, this.knob.y, 9, 0, TAU); ctx.fill(); }
      // ---------- top: the call board, the count, dawn ----------
      ctx.fillStyle = '#0d0f13'; ctx.fillRect(0, 0, 360, 72);
      ctx.textAlign = 'left'; ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#c8cedb'; ctx.fillText(`GUESTS ${this.served}/${GUESTS}`, 10, 16);
      ctx.fillStyle = this.walked ? '#ff7a6a' : '#59606d'; ctx.fillText(`WALKED OFF ${this.walked}/${WALKOFFS}`, 110, 16);
      ctx.fillStyle = '#c8cedb'; ctx.fillText('DAWN', 240, 16); ctx.fillStyle = '#3a404b'; ctx.fillRect(278, 7, 72, 10); ctx.fillStyle = this.dawnLeft < 30 ? '#ff7a6a' : '#7fd88b'; ctx.fillRect(278, 7, 72 * clamp((this.dawnLeft || DAWN) / DAWN, 0, 1), 10);
      ctx.textAlign = 'center'; ctx.fillStyle = '#8b93a5'; ctx.font = '9px monospace'; ctx.fillText('CALL BOARD', 180, 32);
      for (let f = 1; f <= FLOORS; f++) { const x = 30 + (f - 1) * 27.3, on = this.board[f]; ctx.fillStyle = on ? (Math.floor(t * 3) % 2 ? '#ff7a6a' : '#ffd23a') : '#23272f'; ctx.fillRect(x - 11, 38, 22, 18); ctx.fillStyle = on ? '#0d0f13' : '#59606d'; ctx.font = 'bold 11px monospace'; ctx.fillText(String(f), x, 51); }
      // ---------- hints: only what applies right now ----------
      const line = (s, y, col) => { ctx.font = 'bold 12px monospace'; ctx.fillStyle = 'rgba(8,9,12,0.8)'; const w = ctx.measureText(s).width + 14; ctx.fillRect(180 - w / 2, y - 12, w, 17); ctx.fillStyle = col; ctx.fillText(s, 180, y); };
      if (this.state === 'playing') {
        const hy = Math.min(H, 640) - 14, w = this.waiting();
        if (lv >= 0 && it.ringing && it.floor === lv) line('IT IS AT THE GATE. DRIVE ON', hy, '#ff7a6a');      // above every other line: the two seconds are short
        else if (this.msg && this.msg.str) line(this.msg.str, hy, this.msg.col);
        else if (this.served === 0 && !this.rider && !w.length) line('WAIT FOR A BELL', hy, '#c8cedb');
        else if (this.served === 0 && !this.rider) { line(`FLOOR ${w[0].floor} RANG. DRIVE UP, STOP LEVEL, TAP TO OPEN`, hy - 18, '#ffd23a'); line(this.touch ? 'DRAG UP OR DOWN TO DRIVE. LET GO TO BRAKE' : 'ARROWS DRIVE. SPACE OPENS THE GATE', hy, '#c8cedb'); }
        else if (it.ringing && this.served === 1 && !this.rider) { line('A BELL FROM A DARK CORRIDOR', hy - 18, '#ff7a6a'); line('NO LAMP, NO GUEST. DO NOT OPEN THERE', hy, '#c8cedb'); }
        else if (this.rider) line(`TAKE ${this.rider.name} TO ${this.rider.dest === 0 ? 'THE LOBBY' : 'FLOOR ' + this.rider.dest}`, hy, '#c8cedb');
        else if (this.served >= GUESTS) line('BACK TO THE LOBBY. OPEN THE GATE THERE', hy, '#7fd88b');
        else if (lv < 0 && Math.abs(C.v) < 3 && C.th === 0) line('NOT LEVEL. NUDGE UP OR DOWN', hy, '#c8cedb');
      } else if (this.state === 'ready') {
        ctx.fillStyle = 'rgba(8,9,12,0.8)'; ctx.fillRect(0, 72, 360, H);
        const y = Math.round(Math.min(H, 640) * 0.36);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px monospace'; ctx.fillText('FLOOR THIRTEEN', 180, y);
        ctx.fillStyle = '#8b93a5'; ctx.font = '12px monospace'; ctx.fillText('GREY TOY: ONE NIGHT, NO ART', 180, y + 22);
        ctx.fillStyle = '#c8cedb'; ctx.font = 'bold 12px monospace';
        ['YOU DRIVE THE HOTEL LIFT TONIGHT.', 'GUESTS RING. SEE THE CALL BOARD.', 'A LIT CORRIDOR MEANS A REAL GUEST.', 'ONE CALLER RINGS FROM THE DARK.', 'SIX GUESTS, THEN BACK TO THE LOBBY.'].forEach((str, k) => ctx.fillText(str, 180, y + 58 + k * 20));
        ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffd23a' : '#8a6c36'; ctx.font = 'bold 15px monospace'; ctx.fillText(this.touch ? 'TAP TO START' : 'CLICK TO START', 180, y + 184);
      } else {
        const won = this.state === 'won', EY = Math.round(Math.min(H, 640) * 0.36);
        ctx.fillStyle = 'rgba(8,9,12,0.86)'; ctx.fillRect(0, 0, 360, H);
        ctx.fillStyle = 'rgba(8,9,12,0.93)'; ctx.fillRect(14, EY - 30, 332, 150); ctx.strokeStyle = '#3a404b'; ctx.lineWidth = 2; ctx.strokeRect(14, EY - 30, 332, 150);
        ctx.fillStyle = won ? '#7fd88b' : '#ff7a6a'; ctx.font = 'bold 20px monospace'; ctx.fillText(won ? 'THE LIFT IS DOWN' : 'THE NIGHT IS OVER', 180, EY);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px monospace'; ctx.fillText(won ? 'TOMORROW IT RINGS AGAIN' : this.why, 180, EY + 30);
        ctx.font = '12px monospace'; ctx.fillStyle = '#c8cedb'; ctx.fillText(`GUESTS ${this.served}/${GUESTS}   WALKED OFF ${this.walked}   TIME ${Math.round(this.t)}s`, 180, EY + 56);
        if (!won && it.ringing) ctx.fillText(this.why.indexOf('ITSELF') >= 0 ? 'TIP: NEVER WAIT LEVEL WITH ITS GATE' : 'TIP: NO CORRIDOR LAMP, NO GUEST', 180, EY + 76);
        if (this.endT > 1.2) { ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffffff' : '#8b93a5'; ctx.font = 'bold 13px monospace'; ctx.fillText(this.touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER TO PLAY AGAIN', 180, EY + 106); }
      }
      ctx.restore();
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: '#14161b' });
})();
