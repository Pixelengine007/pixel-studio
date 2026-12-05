// THE NIGHT TRAIN, chapter one: the first carriage. The rules are those of the grey toy Thomas approved on 4 Dec 2026, unchanged;
// the picture is drawn by pixel.js (window.NTPixel) with the studio's HD pixel engine.
//   - A track strip shows the next tunnel coming. The light is for searching the luggage, the dark is for surviving.
//   - In the dark some passengers get up and walk to where they last saw you. Running is heard, walking softly is not.
//   - When the light comes back they sit in other seats. One more of them gets up in every tunnel.
//   - While one has hold of you your nerve drains; tear yourself loose. Nerve returns slowly in the light.
//   - Find the conductor's key (the fifth case you search) and unlock the door at the front.
(function () {
  'use strict';
  const S = window.Studio, RES = 1, TAU = Math.PI * 2;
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

  const FOUND = ['NOTHING BUT CLOTHES', 'OLD NEWSPAPERS', 'HER RIBBON. SHE WAS HERE', 'A DOLL WITHOUT A FACE', '', 'A COLD CUP OF TEA', 'NOTHING'];
  S.defineSfx('heart', [{ type: 'sine', f0: 62, f1: 44, at: 0, dur: 0.1, vol: 0.2 }, { type: 'sine', f0: 56, f1: 40, at: 0.16, dur: 0.1, vol: 0.14 }]);
  S.defineSfx('box', [{ type: 'sine', f0: 880, f1: 878, at: 0, dur: 0.5, vol: 0.035 }, { type: 'triangle', f0: 1760, f1: 1760, at: 0, dur: 0.12, vol: 0.012 }]);
  S.defineSfx('drone', [{ type: 'sine', f0: 55, f1: 52, at: 0, dur: 1.6, vol: 0.07 }]);
  let current = null, started = false, runs = 0;      // the first run waits for a tap; later runs start at once, each with new seating

  class Carriage extends Phaser.Scene {
    constructor() { super('carriage'); }

    create() {
      current = this;
      this.H = S.view.height;
      const n = this.n = NBAY; this.YB = ROW0 + n * PITCH + 36;      // the same carriage on every screen: a taller phone only gets more room below it for the thumb
      if (!S.fixed) { runs += 1; S.seed = (Date.now() % 1000003) + runs * 7919; }      // the test tools pass a seed; a person gets different seating every run
      if (!window.__ntHooked) { window.__ntHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.rand = S.rng(S.seed); this.fx = S.rng(S.seed * 7 + 3);
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0;
      this.p = { x: 180, y: this.YB - 16, wx: 0, wy: 0, held: 0, still: 0, run: false };
      // seats: every bay has a window seat and an aisle seat, except the cubicle (last bay on the left)
      this.seats = [];
      for (let i = 0; i < n; i++) for (let side = 0; side < 2; side++) { if (i === n - 1 && side === 0) continue; for (let k = 0; k < 2; k++) this.seats.push({ i, side, win: k === 0, x: SEATX[side][k], y: ROW0 + i * PITCH + 25, who: null }); }
      const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const cast = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);       // who sits where, and who is false, differs every run
      this.pass = shuffle(this.seats.slice()).slice(0, PASSENGERS).map((s, k) => { const q = { id: k, cast: cast[k], seat: s, x: s.x, y: s.y, wrong: k < WRONG, state: 'sit', tx: 0, ty: 0, cx: 0, cy: 0, lane: k % 2 ? 177 : 183, wait: 0, searchT: 0, stepT: 0, stun: 0, holding: false, moved: false }; s.who = q; return q; });
      const bays = []; for (let i = 0; i < n; i++) for (let side = 0; side < 2; side++) if (!(i === n - 1 && side === 0)) bays.push({ i, side });
      this.cases = shuffle(bays).slice(0, CASES).map((b) => ({ i: b.i, side: b.side, x: b.side ? CX1 - 12 : CX0 + 12, y: ROW0 + b.i * PITCH + 25, open: false, prog: 0 }));
      this.cub = { i: n - 1, y0: ROW0 + (n - 1) * PITCH, hp: 100, bolted: false, broken: false };
      this.movedN = 0; this.searched = 0; this.hasKey = false; this.nerve = 100; this.grabs = 0; this.unlock = 0; this.tunnels = 0;
      this.dark = false; this.pi = 0; this.left = SCHED[0][0]; this.darkT = 0; this.lightT = 9; this.seen = null;
      this.log = [];              // every grab, for the test tools
      this.rings = []; this.msg = null; this.shake = 0; this.stick = null; this.clackT = 0; this.noiseT = 0;
      this.seated = null; this.hidden = false; this.seenHere = false; this.wasHidden = false; this.stared = 0;
      this.freeze = 0; this.beatT = 0; this.musicT = 0.4; this.musicN = 0; this.fear = 0;
      this.cfg = { SEARCH, UNLOCK, CASES, WRONG, PASSENGERS };
      // a short tap that does not drag marks (or clears) the seated passenger under your finger: your own note of whom you suspect
      this.noTap = 0.5; this.input.off('pointerup');
      this.input.on('pointerup', (ptr) => {
        if (this.state !== 'playing' || S.fixed || this.t < this.noTap || ptr.getDuration() > 300 || ptr.getDistance() > 9 || !window.NTPixel.toLogic) return;
        const w = window.NTPixel.toLogic(ptr.downX / RES, ptr.downY / RES), q = w && this.pass.filter((q) => q.state === 'sit' && Math.abs(q.seat.x - w.x) < 9 && w.y > q.seat.y - 42 && w.y < q.seat.y - 8).sort((a, c) => Math.abs(a.seat.x - w.x) - Math.abs(c.seat.x - w.x))[0];
        if (q) { q.mark = !q.mark; S.sfx('nothing', q.mark ? 1.6 : 1.1); }
      });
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
      if (this.freeze > 0) { this.freeze -= dt; return; }      // the world holds its breath for a beat when one of them gets hold of you
      this.t += dt; this.music(dt); this.shake = Math.max(0, this.shake - dt * 14);
      this.rings.forEach((r) => { r.a += dt; }); this.rings = this.rings.filter((r) => r.a < 0.6);
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (this.state === 'ready') { if (S.input.pressed || (this.keys && this.keys.ENTER.isDown)) { this.state = 'playing'; started = true; this.noTap = this.t + 0.5; } return; }      // nothing runs until you tap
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
      if (this.stick) { const dx = S.input.x / RES - this.stick.x, dy = S.input.y / RES - this.stick.y, d = Math.hypot(dx, dy); if (d > 4) { const k = Math.min(1, d / 40) / d; wx = dx * k; wy = dy * k; } this.knob = { x: this.stick.x + wx * 40, y: this.stick.y + wy * 40 }; if (d > 40) { this.stick.x += dx * (1 - 40 / d); this.stick.y += dy * (1 - 40 / d); } }
      if (K) { const kx = (K.RIGHT.isDown || K.D.isDown ? 1 : 0) - (K.LEFT.isDown || K.A.isDown ? 1 : 0), ky = (K.DOWN.isDown || K.S.isDown ? 1 : 0) - (K.UP.isDown || K.W.isDown ? 1 : 0); if (kx || ky) { const n = Math.hypot(kx, ky), m = K.SHIFT.isDown ? 0.4 : 1; wx = kx / n * m; wy = ky / n * m; } }
      const mag = Math.hypot(wx, wy); P.run = mag > (P.run ? 0.5 : 0.62); P.wx = wx; P.wy = wy;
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
        if (c.prog >= SEARCH) { c.open = true; this.searched += 1; if (this.searched === KEY_AT) { this.hasKey = true; S.sfx('key'); this.say('THE KEY! GO TO THE FRONT', '#ffd23a'); } else { S.sfx('nothing'); this.say(FOUND[this.searched - 1] || 'NOTHING', this.searched === 3 ? '#ffd23a' : '#cbbfa8'); } }
      }
      const atDoor = this.inAisle(P.x) && P.y < YT + 26;
      if (atDoor && P.still > 0.1) { if (this.hasKey) { this.unlock += dt; if (this.unlock >= UNLOCK) this.finish(true); } else if (!this.msg) this.say('LOCKED. FIND THE KEY', '#ff7a6a'); } else this.unlock = Math.max(0, this.unlock - dt * 2);
      // sitting down: stand still on an empty seat and you take it. In a tunnel, beside a real passenger and away from where they last saw you, you pass for one of them.
      // Beside one of the others, it has you at once. Alone on a bench you are just someone standing in the dark.
      { const seat = P.still > 0.25 ? this.seats.find((s) => !s.who && Math.hypot(s.x - P.x, s.y - P.y) < 13) : null, mate = seat ? this.seats.find((s) => s !== seat && s.i === seat.i && s.side === seat.side) : null, nb = mate && mate.who && mate.who.state === 'sit' ? mate.who : null;
        this.seated = seat || null; this.hidden = false; this.seenHere = false; this.alone = !!(this.dark && seat && !nb);
        if (this.dark && seat && nb) {
          if (nb.wrong) { this.nerve = Math.max(1, this.nerve - 30); this.shake = Math.max(this.shake, 3); nb.state = 'rise'; nb.wait = 0.2; nb.tx = nb.cx = P.x; nb.ty = nb.cy = P.y; nb.searchT = 0; nb.stun = 0; nb.stare = 0; nb.holding = false; nb.seat.who = null; nb.from = nb.seat; this.say('NOT A PASSENGER!', '#ff7a6a'); S.sfx('pound'); }
          else if (Math.hypot(seat.x - this.seen.x, seat.y - this.seen.y) > 50) this.hidden = true; else this.seenHere = true;
        }
        if (this.wasHidden && !this.hidden && this.dark) this.pass.forEach((q) => { if (q.wrong && q.state !== 'sit' && q.state !== 'rise' && dist(q, P) < 60) { q.tx = P.x; q.ty = P.y; } });      // you moved while one was close: it turns to you
        this.wasHidden = this.hidden; if (this.stared > 0) this.stared -= dt; }
      if (this.dark) this.pass.forEach((q) => { if (q.wrong && q.state !== 'sit') this.updateWrong(q, dt); });
      const near = this.dark ? Math.min(999, ...this.pass.filter((q) => q.wrong && q.state !== 'sit').map((q) => dist(q, P))) : 999;
      this.fear = near < 130 ? 1 - near / 130 : 0;
      if (this.fear > 0 || this.nerve < 40) { if ((this.beatT -= dt) <= 0) { this.beatT = 0.95 - 0.5 * this.fear; S.sfx('heart', 0.9 + this.fear * 0.3); } } else this.beatT = 0;
    }

    // you move in the aisle and in and out of the seat bays; the seat backs are walls
    movePlayer(dx, dy) {
      const P = this.p; let nx = P.x + dx, ny = P.y + dy;
      if (this.inAisle(P.x)) {
        ny = clamp(ny, YT + 12, this.YB - 10);
        if (nx < AX0 || nx > AX1) { const i = this.bayOf(ny), y0 = ROW0 + i * PITCH; if (i >= 0 && ny >= y0 + 9 && ny <= y0 + 41) nx = clamp(nx, CX0 + 12, CX1 - 12);
          else {      // pushing sideways against the end of a bench: slide along it to the nearest way in
            nx = clamp(nx, AX0, AX1);
            if (Math.abs(dx) > Math.abs(dy)) { const j = clamp(Math.round((ny - ROW0 - 25) / PITCH), 0, this.n - 1), ty = clamp(ny, ROW0 + j * PITCH + 9, ROW0 + j * PITCH + 41); if (Math.abs(ty - ny) < 20) ny += clamp(ty - ny, -Math.abs(dx), Math.abs(dx)); }
          } }
      } else { const y0 = ROW0 + this.bayOf(P.y) * PITCH, want = ny; ny = clamp(ny, y0 + 9, y0 + 41); nx = clamp(nx, CX0 + 12, CX1 - 12); if (want !== ny && Math.abs(dy) > Math.abs(dx) * 1.5) nx += (P.x < 180 ? 1 : -1) * Math.abs(dy); }      // pushing up or down against a bench: you are walked out to the aisle
      P.x = nx; P.y = ny;
    }

    noise(x, y, power) {
      this.rings.push({ x, y, a: 0, r: 26 * power });
      if (!this.dark) return;
      this.pass.forEach((q) => { if (q.wrong && q.state !== 'sit' && Math.hypot(q.x - x, q.y - y) < HEAR * power) { q.tx = q.cx = x; q.ty = q.cy = y; q.searchT = 0; if (q.state !== 'rise') q.state = 'hunt'; } });
    }

    enterDark() {
      const P = this.p; this.darkT = 0; this.tunnels += 1; this.seen = { x: P.x, y: P.y }; S.sfx('whoosh');
      // who gets up: always the one nearest to you, then others at random, one more each tunnel; from the third tunnel on three get up and one stays seated, so a seat beside a stranger is never certain
      const byDist = this.pass.filter((q) => q.wrong).sort((a, b) => dist(a, P) - dist(b, P)), rest = byDist.slice(1).map((q) => [this.rand(), q]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
      const up = [byDist[0]].concat(rest).slice(0, Math.min(WRONG - 1, this.tunnels));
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
      const touching = dist(w, P) < GRAB + (w.holding ? 7 : 0) && !(this.inCub(P.x, P.y) && cub.bolted) && !(this.hidden && !w.holding);
      if (touching) {                                            // it has hold of you: nerve drains, you move at half speed, it stands where it is
        if (!w.holding) { w.holding = true; this.grabbed(w); }
        this.nerve -= (this.tunnels === 1 ? 30 : DRAIN) * dt; P.held = 0.15;      // the first tunnel is a little kinder, so the lesson is not the end of the run
        if (this.nerve <= 0) { this.nerve = 0; this.finish(false); }
        return;
      }
      if (w.holding) { w.holding = false; w.stun = 2; return; }
      // you are sitting among the passengers: one that comes close stands over you and looks. Keep still: it costs nerve, then it moves on
      { const st = w.stare || 0; if (st < 0) w.stare = Math.min(0, st + dt); else if (this.hidden && dist(w, P) < 36) { w.stare = st + dt; this.stared = 0.25; this.nerve -= 13 * dt; if (this.nerve <= 0) { this.nerve = 0; this.finish(false); return; } if (w.stare < 1.6) return; w.stare = -4; w.tx = w.lane; w.ty = clamp(P.y + (this.rand() < 0.5 ? -110 : 110), YT + 16, this.YB - 14); w.wait = 0.9; } else w.stare = 0; }
      let gx = w.tx, gy = w.ty; const shut = this.inCub(gx, gy) && cub.bolted;
      if (shut) { gx = w.lane; gy = cy; }
      const x0 = w.x, y0 = w.y, there = this.walk(w, gx, gy, WSPD * dt);
      if (Math.hypot(w.x - x0, w.y - y0) > 0.1 && (w.stepT -= dt) <= 0) { w.stepT = 0.5; if (dist(w, P) < 150) S.sfx('step', 0.8 + this.fx() * 0.3); }
      if (there) {
        if (shut) { cub.hp -= 20 * dt; if ((w.stepT -= dt) <= 0) { w.stepT = 0.42; S.sfx('pound'); this.shake = Math.max(this.shake, 2); } if (cub.hp <= 0) { cub.hp = 0; cub.broken = true; cub.bolted = false; this.say('THE DOOR GAVE WAY', '#ff7a6a'); } }
        else {   // nothing here: feel around, a little wider all the time
          w.state = 'search'; w.searchT += dt;
          if ((w.wait -= dt) <= 0) { w.wait = 0.9; const R = 90 + 10 * w.searchT, spots = this.seats.map((q) => ({ x: q.x, y: q.y })).concat(Array.from({ length: this.n }, (q, i) => ({ x: w.lane, y: ROW0 + i * PITCH + 25 })), [{ x: w.lane, y: YT + 16 }, { x: w.lane, y: this.YB - 14 }, { x: SEATX[0][0], y: cy }]).filter((q) => Math.hypot(q.x - w.cx, q.y - w.cy) < R && Math.hypot(q.x - w.x, q.y - w.y) > 8); const mine = this.hidden && this.seated && Math.hypot(this.seated.x - w.cx, this.seated.y - w.cy) < R && this.rand() < 0.4;      // they look the seated passengers over, and you are one of them
            if (mine) { w.tx = this.seated.x; w.ty = this.seated.y; } else if (spots.length) { const q = spots[Math.floor(this.rand() * spots.length)]; w.tx = q.x; w.ty = q.y; } }
        }
      }
    }

    grabbed(w) {
      const P = this.p; this.grabs += 1; this.shake = 6; S.sfx('grab'); this.say('IT HAS YOU. PULL AWAY!', '#ff7a6a'); this.freeze = 0.09;
      this.log.push({ t: +this.t.toFixed(1), darkT: +this.darkT.toFixed(1), p: [Math.round(P.x), Math.round(P.y)], still: +P.still.toFixed(1), aisle: this.inAisle(P.x), by: w.state, searchT: +w.searchT.toFixed(1), fromSeen: this.seen ? Math.round(dist(P, this.seen)) : -1, fromCentre: Math.round(Math.hypot(P.x - w.cx, P.y - w.cy)), up: this.pass.filter((q) => q.wrong && q.state !== 'sit').length });
      this.pass.forEach((q) => { if (q.wrong && q !== w && q.state !== 'rise' && q.state !== 'sit') { q.tx = q.cx = P.x; q.ty = q.cy = P.y; q.searchT = 0; q.state = 'hunt'; } });      // the others turn towards the struggle
    }

    music(dt) {
      if (this.state === 'won' || this.state === 'lost') return;
      if ((this.musicT -= dt) > 0) return;
      this.musicT += 0.42; const n = this.musicN++;
      if (this.dark) { if (n % 8 === 0) S.sfx('drone', n % 16 ? 1 : 0.94); return; }
      const m = [0, -1, 4, -1, 3, -1, 0, 2, -1, -1, 3, -1, 2, -1, 0, -1, 0, -1, 4, -1, 5, -1, 4, 2, -1, -1, 3, 2, 0, -1, -1, -1][n % 32], sc = [1, 9 / 8, 6 / 5, 4 / 3, 3 / 2, 8 / 5];
      if (m >= 0) S.sfx('box', sc[m] * (this.left < 4 ? 0.5 : 1));        // the tune sinks an octave as the tunnel nears
    }

    finish(won) { if (this.state !== 'playing') return; this.state = won ? 'won' : 'lost'; this.endT = 0; S.sfx(won ? 'won' : 'lost'); }

    // ---------- test bot (it knows who the wrong ones are; a player has to work that out) ----------
    registerTools() {
      const self = this, known = new Set();
      const mateOf = (s) => self.seats.find((q) => q !== s && q.i === s.i && q.side === s.side), beside = (s, ok) => { const m = mateOf(s); return !s.who && m && m.who && m.who.state === 'sit' && ok(m.who); };
      const plan = () => {    // a window seat far from all of them to end up in, and a place a few bays away to be seen in when the light goes
        const wrongs = self.pass.filter((q) => q.wrong), cyW = wrongs.reduce((a, q) => a + q.y, 0) / wrongs.length;
        const safe = self.seats.filter((s) => beside(s, (q) => !q.wrong)), free = safe.length ? safe : self.seats.filter((s) => s.win && !s.who);      // it sits beside someone it knows to be real
        const h = free.map((s) => ({ s, m: Math.min(...wrongs.map((q) => Math.hypot(q.x - s.x, q.y - s.y))) })).sort((a, b) => b.m - a.m)[0].s;
        const far = safe.length ? 72 : 185;      // beside a real passenger it only needs to be seen a bay and a half away; a seat alone needs distance
        let dy = h.y + (cyW < h.y ? -far : far); if (dy < YT + 14 || dy > self.YB - 14) dy = h.y + (cyW < h.y ? far : -far);
        return { h: { x: h.x, y: h.y }, d: { x: 180, y: clamp(dy, YT + 14, self.YB - 14) } };
      };
      const blind = (kind) => {   // what a sensible newcomer might do, knowing nothing about who they are
        if (kind === 'camper') return { d: { x: 92, y: self.cub.y0 + 25 }, h: { x: 92, y: self.cub.y0 + 25 } };
        if (kind === 'wc2') return { d: { x: 180, y: self.cub.y0 + 25 }, h: { x: 92, y: self.cub.y0 + 25 } };      // seen in the aisle by the WC, then inside and bolted
        if (kind === 'vest') return { d: { x: 180, y: ROW0 + Math.floor(self.n / 2) * PITCH + 25 }, h: { x: 180, y: YT + 14 } };      // seen in the middle, then stand at the front door
        const mid = Math.floor(self.n / 2), up = self.tunnels % 2 === 0, i = clamp(mid + (up ? -3 : 3), 0, self.n - 2), cand = self.seats.filter((q) => q.win && q.i === i && !q.who);
        if (kind === 'sit' || kind === 'sit0') { if (kind === 'sit') self.pass.forEach((q) => { if (q.moved) known.add(q.id); }); const c2 = self.seats.filter((s) => Math.abs(s.i - mid) >= 2 && beside(s, (q) => !known.has(q.id))); if (c2.length) { const h2 = c2[(self.tunnels * 3) % c2.length]; return { d: { x: 180, y: clamp(h2.y + (h2.i < mid ? 72 : -72), YT + 14, self.YB - 14) }, h: { x: h2.x, y: h2.y } }; } }      // sits beside anyone it has not seen change seats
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
          if (self.hidden) return centre;      // sitting among them: keep still whatever comes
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
        policies: { sit: make('sit'), sit0: make('sit0'), intended: make(), showcase: make(), naive: make('naive'), still: make('still'), camper: make('camper'), wc2: make('wc2'), vest: make('vest') },
      });
    }

    draw() {
      if (S.mode === 'bot' || !this.game.context) return;
      window.NTPixel.frame(this, this.game.context);
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Carriage], backgroundColor: '#04030a' });
})();
