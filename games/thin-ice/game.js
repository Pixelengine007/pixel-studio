// THIN ICE, chapter one: the crossing. Survival horror on a frozen lake, seen from close above.
// The rules below are the rules of the grey toy Thomas approved (games/toy-ice/game.js), unchanged:
//   - Something under the ice hears your steps and comes up where it reckons you WILL be. A red glow under the ice shows where.
//   - After it has come up it is deaf for a moment: that is the time to run.
//   - A stamp sends it to that sound. Walk away quietly and it breaks the ice behind you.
//   - A light push walks (quiet, exact); a full push runs (heard everywhere, and you slide). Thin ice carries a walk only.
//   - Snow is quiet and hides its shadow. Rock is safe ground. The cold is the clock.
// The picture is drawn by pixel.js (window.TIPixel) with the studio's HD pixel engine. Only texts and the draw call differ from the toy.
(function () {
  'use strict';
  const S = window.Studio, RES = 1, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const L = 1800, X0 = 20, X1 = 340, FAR = 76, NEAR = 1740;                    // the lake: ice between the banks, land above FAR and below NEAR
  const WALK = 42, RUN = 88, STEP_W = 0.42, STEP_R = 0.24, HEAR_W = 130;       // a walk is heard exactly within HEAR_W; a run is heard exactly anywhere
  const HUNT = 150, RUSH = 170, FOLLOW = 100, PROWL = 30;                       // its speeds: to a sound, to a stamp, after faint steps, circling
  // TELE: how long the red ring shows before it comes up. Shorter (TELE_R) when what it heard was a run: a quiet walker gets more warning than a runner.
  // REACH: the longest swim it reckons with when it works out where you will be
  const TELE = 1.2, TELE_R = 0.9, REACH = 1.2, DEAF = 2.2, HOLE = 22, CRACK = 46, SPREAD = 1.0, FUSE = 0.5, PROBE = 3.5, COLD = 55, SEE = 150, STAMP_CD = 6;

  S.defineSfx('step', [{ type: 'sine', f0: 90, f1: 60, at: 0, dur: 0.05, vol: 0.06 }]);
  S.defineSfx('runstep', [{ type: 'noise', at: 0, dur: 0.04, vol: 0.08 }, { type: 'sine', f0: 120, f1: 70, at: 0, dur: 0.07, vol: 0.14 }]);
  S.defineSfx('stamp', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.2 }, { type: 'sine', f0: 100, f1: 40, at: 0, dur: 0.3, vol: 0.3 }]);
  S.defineSfx('groan', [{ type: 'sawtooth', f0: 60, f1: 110, at: 0, dur: 0.7, vol: 0.12 }, { type: 'noise', at: 0.3, dur: 0.4, vol: 0.05 }]);
  S.defineSfx('burst', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.3 }, { type: 'sine', f0: 160, f1: 40, at: 0, dur: 0.5, vol: 0.3 }]);
  S.defineSfx('creak', [{ type: 'square', f0: 700, f1: 300, at: 0, dur: 0.05, vol: 0.05 }]);
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 50, at: 0, dur: 0.8, vol: 0.14 }]);

  const STICK = 56, QUIET = 0.62;      // the thumb stick: inside QUIET x STICK you walk, outside it you run
  let current = null, started = false, runs = 0, best = 0;      // the first run waits for a tap; later runs start at once, each on a different lake

  class Lake extends Phaser.Scene {
    constructor() { super('lake'); }

    create() {
      current = this;
      const H = this.H = S.view.height;
      if (!S.fixed) { runs += 1; S.seed = (Date.now() % 1000003) + runs * 7919; }
      if (!window.__tiHooked) { window.__tiHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      const R = this.rand = S.rng(S.seed), pick = (a, b) => a + R() * (b - a);
      this.fx = S.rng(S.seed * 7 + 3);
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0; this.why = '';
      this.islands = [0, 1, 2].map((i) => ({ x: i % 2 ? pick(215, 285) : pick(75, 145), y: 1400 - i * 440 + pick(-50, 50), r: pick(26, 34) }));
      this.snow = [0, 1, 2, 3, 4, 5].map((i) => ({ x: pick(60, 300), y: 1600 - i * 280 + pick(-60, 60), r: pick(38, 58) }));
      this.thin = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: pick(50, 310), y: 1500 - i * 215 + pick(-50, 50), r: pick(30, 46), lines: [0, 1, 2, 3].map(() => [pick(0, TAU), pick(0.3, 1), pick(0, TAU)]) }))
        .filter((c) => !this.islands.some((q) => dist(q, c) < q.r + c.r + 6));
      this.p = { x: 180, y: 1772, vx: 0, vy: 0, wx: 0, wy: 0, run: false, stepT: 0, crack: 0, fx: 0, fy: -1, lastStep: -9, slide: false };
      this.it = { x: pick(80, 280), y: 1440, state: 'prowl', tx: 0, ty: 0, sx: 0, sy: 0, t: 0, silent: 0, commit: false, heard: { x: 180, y: 1700, t: -9, vx: 0, vy: 0, cap: 0 }, wand: null, wandT: 0, ang: -1.57 };
      this.holes = []; this.rings = []; this.msg = null; this.shake = 0; this.stick = null; this.knob = null;
      this.cause = ''; this.tip = ''; this.pops = []; this.ranT = -9; this.newBest = false; this.stampAt = -9; this.best = best;
      this.warm = COLD; this.stampCd = 0; this.noTap = 0.4; this.wantStamp = false; this.strikes = 0; this.stamps = 0; this.near = 0; this.downT = 0;
      this.cam = clamp(this.p.y - H * 0.58, -40, L - H + 150);
      this.touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ENTER,SHIFT,SPACE') : null;
      if (this.keys) { this.input.keyboard.off('keydown-SPACE'); this.input.keyboard.on('keydown-SPACE', (e) => { if (!e.repeat && this.state === 'playing') this.wantStamp = true; }); }
      // one thumb steers; a short tap with that thumb or with another finger stamps
      if (this.input.manager.pointersTotal < 2) this.input.addPointer(1);
      this.sp = null;
      this.input.off('pointerup'); this.input.off('pointerdown');
      this.input.on('pointerdown', (ptr) => { if (!this.sp) { this.sp = ptr; this.stick = { x: ptr.x / RES, y: ptr.y / RES }; } });
      this.input.on('pointerup', (ptr) => {
        if (ptr === this.sp) { this.sp = null; this.stick = null; }
        if (this.state !== 'playing' || S.fixed || this.t < this.noTap || ptr.getDuration() > 250 || ptr.getDistance() > 9 * RES) return;
        this.wantStamp = true;
      });
      S.bindInput(this);
      // the tap that starts the next run may turn straight into a drag
      const ap = this.input.activePointer;
      if (!S.fixed && started && ap && ap.isDown) { this.sp = ap; this.stick = { x: ap.x / RES, y: ap.y / RES }; }
      this.registerTools();
    }

    // ---------- the lake ----------
    onLand(x, y) { return y >= NEAR || y <= FAR || this.islands.some((q) => Math.hypot(q.x - x, q.y - y) < q.r); }
    inSnow(x, y) { return this.snow.some((q) => Math.hypot(q.x - x, q.y - y) < q.r); }
    isThin(x, y) {
      if (this.onLand(x, y)) return false;
      return this.thin.some((q) => Math.hypot(q.x - x, q.y - y) < q.r) || this.holes.some((h) => !h.own && this.t - h.born >= SPREAD && Math.hypot(h.x - x, h.y - y) < CRACK);
    }
    onIce(x, y) { return !this.onLand(x, y); }
    spot(x, y) {      // a place it can come up: on the ice, a hole's width clear of the banks and the rocks
      const bx = (v) => clamp(v, X0 + HOLE + 4, X1 - HOLE - 4), by = (v) => clamp(v, FAR + HOLE + 4, NEAR - HOLE - 4);
      x = bx(x); y = by(y);
      for (let k = 0; k < 2; k++) for (const q of this.islands) {
        const R = q.r + HOLE + 4; let d = Math.hypot(x - q.x, y - q.y);
        if (d >= R) continue;
        if (d < 0.01) { y = q.y + R; d = R; }
        x = bx(q.x + (x - q.x) * R / d); y = by(q.y + (y - q.y) * R / d);
        const dx = x - q.x;
        if (Math.hypot(dx, y - q.y) < R - 0.01 && Math.abs(dx) < R) y = by(q.y + (y >= q.y ? 1 : -1) * Math.sqrt(R * R - dx * dx));      // squeezed against the bank: slide along the rock
      }
      return { x, y };
    }
    say(str, col, t) { this.msg = { str, col: col || '#ffffff', t: t || 1.8 }; }

    // every sound on the ice: a ring you can see, and maybe it hears
    noise(x, y, kind) {
      const it = this.it, snow = this.inSnow(x, y);
      const loud = kind === 'stamp' ? 9999 : kind === 'run' ? (snow ? 150 : 9999) : (snow ? 55 : HEAR_W);
      this.rings.push({ x, y, a: 0, life: kind === 'stamp' ? 0.9 : 0.5, max: kind === 'stamp' ? 190 : (kind === 'run' ? 80 : 46) * (snow ? 0.45 : 1), kind });
      if (it.state === 'tele' || it.state === 'up') return;      // coming up, or up: it hears nothing
      if (it.commit && kind === 'walk') return;                  // on its way to a stamp: a quiet walk does not turn it
      if (Math.hypot(it.x - x, it.y - y) > loud) return;
      let vx = 0, vy = 0; const h = it.heard, gap = this.t - h.t;
      if (kind !== 'stamp' && !h.stamp && gap > 0.05 && gap < 0.9) { vx = (x - h.x) / gap; vy = (y - h.y) / gap; const m = Math.hypot(vx, vy); if (m > RUN * 1.15) { vx *= RUN * 1.15 / m; vy *= RUN * 1.15 / m; } }
      // what it knows: where and when it heard you, how fast you were going, and for how long it may assume you kept going (until your next step is due)
      it.heard = { x, y, t: this.t, stamp: kind === 'stamp', run: kind === 'run', vx, vy, cap: kind === 'stamp' ? 0 : (kind === 'run' ? STEP_R : STEP_W) + 0.08 };
      it.commit = kind === 'stamp'; it.silent = 0; it.state = 'hunt'; it.probe = false;
      this.aim();
    }

    // where it must be to meet you: where it reckons you are now, plus how far you will get while it swims there and comes up
    aim() {
      const it = this.it, h = it.heard, e = Math.min(this.t - h.t, h.cap), gx = h.x + h.vx * e, gy = h.y + h.vy * e, T = h.run ? TELE_R : TELE;
      let lead = h.stamp ? 0 : T, s = this.spot(gx + h.vx * lead, gy + h.vy * lead);
      if (!h.stamp) for (let k = 0; k < 3; k++) { lead = Math.min(REACH, Math.hypot(it.x - s.x, it.y - s.y) / HUNT) + T; s = this.spot(gx + h.vx * lead, gy + h.vy * lead); }
      it.tx = s.x; it.ty = s.y;
    }

    burst() {
      const it = this.it, P = this.p;
      this.holes.push({ x: it.sx, y: it.sy, r: HOLE, born: this.t, jag: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => 0.82 + this.fx() * 0.36) });
      this.strikes += 1; this.shake = 6; S.sfx('burst');
      this.rings.push({ x: it.sx, y: it.sy, a: 0, life: 0.6, max: 70, kind: 'burst' });
      it.state = 'up'; it.t = DEAF; it.commit = false; it.x = it.sx; it.y = it.sy;
      const d = Math.hypot(P.x - it.sx, P.y - it.sy);
      if (d < HOLE + 5 && this.onIce(P.x, P.y)) {
        this.cause = it.fromStamp ? 'ownstamp' : it.probe ? 'probe' : it.heard.run ? 'ran' : 'walked';      // what it was following when it came up
        this.finish(false, 'IT TOOK YOU'); return;
      }
      if (d < HOLE + 30) { this.near += 1; this.pops.push({ x: P.x, y: P.y - 14, str: 'CLOSE!', a: 0 }); }
    }

    updateIt(dt) {
      const it = this.it, P = this.p;
      const go = (x, y, sp) => { const dx = x - it.x, dy = y - it.y, d = Math.hypot(dx, dy), m = Math.min(d, sp * dt); if (d > 0.01) { it.x += dx / d * m; it.y += dy / d * m; it.ang = Math.atan2(dy, dx); } return d - m; };
      if (it.state === 'hunt') {
        if (!it.commit && !it.probe) this.aim();
        if (go(it.tx, it.ty, it.commit ? RUSH : HUNT) < 4) { it.state = 'tele'; it.t = !it.commit && !it.probe && it.heard.run ? TELE_R : TELE; it.tele = it.t; it.sx = it.tx; it.sy = it.ty; it.fromStamp = it.commit; S.sfx('groan'); }
      } else if (it.state === 'tele') {
        if ((it.t -= dt) <= 0) this.burst();
      } else if (it.state === 'up') {
        if ((it.t -= dt) <= 0) { it.state = 'prowl'; it.silent = 0; it.wand = null; }
      } else {
        // it hears nothing exact. Faint steps still draw it closer; real silence makes it circle and, after a while, try a place near where it last heard you
        const faint = this.t - P.lastStep < 0.6;
        if (faint) { go(clamp(P.x, X0 + 10, X1 - 10), clamp(P.y, FAR + 10, NEAR - 10), FOLLOW); it.silent = 0; }      // it stays under the ice when you step onto land
        else {
          it.silent += dt;
          if (!it.wand || (it.wandT -= dt) <= 0) { const a = this.rand() * TAU, r = 20 + this.rand() * 40; it.wand = this.spot(it.heard.x + Math.cos(a) * r, it.heard.y + Math.sin(a) * r); it.wandT = 1.6; }
          go(it.wand.x, it.wand.y, PROWL);
          if (it.silent >= PROBE) {
            it.heard.x += (P.x - it.heard.x) * 0.35; it.heard.y += (P.y - it.heard.y) * 0.35;
            const a = this.rand() * TAU, r = this.rand() * 50, s = this.spot(it.heard.x + Math.cos(a) * r, it.heard.y + Math.sin(a) * r);
            it.tx = s.x; it.ty = s.y; it.state = 'hunt'; it.commit = false; it.silent = 0; it.probe = true;
          }
        }
      }
    }

    finish(won, why) {
      if (this.state !== 'playing') return;
      this.state = won ? 'won' : 'lost'; this.endT = 0; this.why = why || ''; S.sfx(won ? 'won' : 'lost');
      const secs = COLD - this.warm;
      if (won && (!best || secs < best)) { this.newBest = best > 0; best = secs; }
      this.best = best; this.secs = secs;
      this.tip = won ? '' : why === 'THE COLD TOOK YOU' ? 'TOO SLOW.|RUN WHILE IT IS UP'
        : why === 'THE ICE BROKE' ? (this.cause === 'stamp' ? 'NEVER STAMP|ON THIN ICE' : 'THIN ICE CARRIES A WALK,|NOT A RUN')
        : this.cause === 'ownstamp' ? 'YOUR STAMP CALLED IT.|WALK AWAY AT ONCE'
        : this.cause === 'probe' ? 'IT GUESSED. DO NOT|STAND STILL TOO LONG'
        : this.cause === 'ran' ? 'IT HEARD YOU RUN.|RUN ONLY WHILE IT IS UP'
        : 'IT KNEW YOUR PATH.|GET OUT OF THE RED GLOW';
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), P = this.p, H = this.H;
      S.input.update();
      this.t += dt; this.shake = Math.max(0, this.shake - dt * 14);
      this.rings.forEach((r) => { r.a += dt; }); this.rings = this.rings.filter((r) => r.a < r.life);
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      this.pops.forEach((q) => { q.a += dt; }); this.pops = this.pops.filter((q) => q.a < 0.8);
      const enter = this.keys && this.keys.ENTER.isDown;
      if (this.state === 'ready') { if (S.input.pressed || enter) { this.state = 'playing'; started = true; this.noTap = this.t + 0.4; } return; }
      if (this.state !== 'playing') { this.endT += dt; if (this.it.state === 'up') this.it.t = Math.max(DEAF - 0.6, this.it.t - dt); if (this.endT > 1.2 && (S.input.pressed || enter)) this.scene.restart(); return; }

      // input: a floating stick (light push walks, full push runs), a short tap stamps
      let wx = 0, wy = 0, stamp = this.wantStamp; this.wantStamp = false;
      if (S.fixed) {
        const v = S.input._virtual || {};
        wx = v.mx || 0; wy = v.my || 0; stamp = !!v.stamp;
        if (S.input.down) this.downT += dt; else { if (S.input.released && this.downT < 0.3) stamp = true; this.downT = 0; }      // the simple test players tap
      } else {
        const K = this.keys;
        if (this.sp && !this.sp.isDown) { this.sp = null; this.stick = null; }
        this.knob = null;
        if (this.stick && this.sp) {
          let dx = this.sp.x / RES - this.stick.x, dy = this.sp.y / RES - this.stick.y, d = Math.hypot(dx, dy);
          if (d > STICK) { this.stick.x += dx * (d - STICK) / d; this.stick.y += dy * (d - STICK) / d; dx *= STICK / d; dy *= STICK / d; d = STICK; }      // the stick follows a thumb that wanders
          if (d > 6) { wx = dx / STICK; wy = dy / STICK; }
          this.knob = { x: this.stick.x + dx, y: this.stick.y + dy };
        }
        if (K) {
          const kx = (K.RIGHT.isDown || K.D.isDown ? 1 : 0) - (K.LEFT.isDown || K.A.isDown ? 1 : 0), ky = (K.DOWN.isDown || K.S.isDown ? 1 : 0) - (K.UP.isDown || K.W.isDown ? 1 : 0);
          if (kx || ky) { const n = Math.hypot(kx, ky), m = K.SHIFT.isDown ? 1 : 0.45; wx = kx / n * m; wy = ky / n * m; }
        }
      }
      const mag = Math.hypot(wx, wy);
      P.run = mag > (P.run ? QUIET - 0.1 : QUIET); P.wx = wx; P.wy = wy;
      if (mag > 0.05) { P.fx = wx / mag; P.fy = wy / mag; }

      // moving: a walk is exact; a run has weight, and on bare ice you slide
      const land = this.onLand(P.x, P.y), snow = this.inSnow(P.x, P.y), grip = land || snow, top = (P.run ? RUN : WALK) * (snow && !land ? 0.8 : 1);
      const tvx = mag > 0.05 ? wx / mag * top : 0, tvy = mag > 0.05 ? wy / mag * top : 0, sp0 = Math.hypot(P.vx, P.vy);
      if (grip || (!P.run && sp0 <= WALK + 4)) { P.vx = tvx; P.vy = tvy; }
      else { const rate = (P.run ? 240 : 150) * dt, dx = tvx - P.vx, dy = tvy - P.vy, d = Math.hypot(dx, dy); if (d <= rate) { P.vx = tvx; P.vy = tvy; } else { P.vx += dx / d * rate; P.vy += dy / d * rate; } }
      const sp = Math.hypot(P.vx, P.vy);
      P.slide = !grip && sp > WALK + 4 && !P.run;
      P.x = clamp(P.x + P.vx * dt, X0 + 6, X1 - 6); P.y = clamp(P.y + P.vy * dt, 40, L - 14);
      // open water stops you; against the bank you are pushed along it, never through it
      for (let k = 0; k < 3; k++) for (const h of this.holes) {
        const R = h.r + 6; let d = Math.hypot(P.x - h.x, P.y - h.y);
        if (d >= R) continue;
        if (d < 0.01) { P.y = h.y + R; d = R; }
        P.x = clamp(h.x + (P.x - h.x) * R / d, X0 + 6, X1 - 6); P.y = clamp(h.y + (P.y - h.y) * R / d, 40, L - 14);
        const dx = P.x - h.x;
        if (Math.hypot(dx, P.y - h.y) < R - 0.01 && Math.abs(dx) < R) P.y = clamp(h.y + (P.y >= h.y ? 1 : -1) * Math.sqrt(R * R - dx * dx), 40, L - 14);
      }
      const ice = this.onIce(P.x, P.y), fast = sp > 60;
      if (sp > 8) {
        if ((P.stepT -= dt) <= 0) {
          P.stepT = fast ? STEP_R : STEP_W;
          if (ice) { this.noise(P.x, P.y, fast ? 'run' : 'walk'); P.lastStep = this.t; if (fast) this.ranT = this.t; }
          S.sfx(fast ? 'runstep' : 'step');
        }
      } else P.stepT = Math.min(P.stepT, 0.1);

      // thin ice carries a walk, never a run or a stamp
      const thin = this.isThin(P.x, P.y);
      if (thin && fast) { P.crack += dt / FUSE; if (this.fx() < 0.3) S.sfx('creak'); } else P.crack = Math.max(0, P.crack - dt * 2);
      this.stampCd -= dt;
      if (stamp && this.stampCd > 0 && this.stampCd < STAMP_CD - 0.5) this.say('STAMP NOT READY YET', '#8b93a5', 1.2);
      if (stamp && this.stampCd <= 0) {
        const deaf = this.it.state === 'tele' || this.it.state === 'up';
        this.stampCd = 0.9; S.sfx('stamp'); this.stampAt = this.t;
        if (!ice) this.say('ONLY THE ICE CARRIES SOUND', '#8b93a5');
        else if (thin) { P.crack = 1; this.cause = 'stamp'; }
        else if (deaf) { this.rings.push({ x: P.x, y: P.y, a: 0, life: 0.5, max: 60, kind: 'stamp' }); this.say('IT HEARS NOTHING NOW', '#8b93a5'); }
        else { this.stampCd = STAMP_CD; this.stamps += 1; this.noise(P.x, P.y, 'stamp'); P.lastStep = this.t; }
      }
      if (P.crack >= 1) { this.holes.push({ x: P.x, y: P.y, r: 14, born: this.t, jag: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => 0.82 + this.fx() * 0.36), own: true }); S.sfx('burst'); this.finish(false, 'THE ICE BROKE'); return; }

      this.updateIt(dt);
      if (this.state !== 'playing') return;
      this.warm -= dt;
      if (this.warm <= 0) { this.finish(false, 'THE COLD TOOK YOU'); return; }
      if (P.y < FAR - 8) { this.finish(true); return; }
      const want = clamp(P.y - H * 0.58 + P.fy * 40, -40, L - H + 150);
      this.cam += (want - this.cam) * (1 - Math.exp(-dt * 5));
    }

    // ---------- test players ----------
    registerTools() {
      const make = (kind) => (o, f) => {
        const P = this.p, it = this.it, out = (mx, my, stamp) => ({ mx, my, stamp: !!stamp });
        if (kind === 'straight') return out(0, -0.45);
        if (kind === 'runner') return out(0, -1);
        if (kind === 'zigzag') return out(Math.floor(f / 70) % 2 ? 0.3 : -0.3, -0.33);
        if (kind === 'stampspam') return out(0, -1, f % 60 === 30);
        const ice = this.onIce(P.x, P.y), thin = this.isThin(P.x, P.y), greedy = kind === 'greedy25' || kind === 'greedy40', lag = kind === 'lag25' || kind === 'greedy25' ? 0.25 : kind === 'lag40' || kind === 'greedy40' ? 0.4 : 0;
        const teleSeen = it.state === 'tele' && it.tele - it.t >= lag;      // a person needs a moment to see the ring
        let gx = 0, gy = -1;
        // go round holes; a runner also goes round thin ice
        const round = (cx, cy, r) => { const dx = cx - P.x, dy = cy - P.y; if (dy > r || dy < -(r + 60) || Math.abs(dx) > r + 10) return; gx += (dx > 0 || (dx === 0 && cx > 180) ? -1 : 1) * (dy > -(r + 20) ? 3 : 1.2); };
        this.holes.forEach((h) => round(h.x, h.y, h.r + 8));
        if (P.x < X0 + 30) gx += 1; if (P.x > X1 - 30) gx -= 1;
        const deaf = it.state === 'up' || it.state === 'tele';
        let run = greedy ? ice : kind !== 'softonly' && deaf && it.state === 'up' && it.t > 0.35 && it.t < DEAF - lag && ice;
        if (run) { this.holes.forEach((h) => round(h.x, h.y, CRACK + 4)); this.thin.forEach((q) => round(q.x, q.y, q.r + 4)); }
        let n = Math.hypot(gx, gy); gx /= n; gy /= n;
        if (run) for (let k = 1; k <= 4; k++) if (this.isThin(P.x + gx * k * 12, P.y + gy * k * 12)) run = false;
        if (thin) run = false;
        if (teleSeen) {
          const dx = P.x - it.sx, dy = P.y - it.sy, d = Math.hypot(dx, dy);
          if (d < HOLE + 26) { gx = dx / (d || 1); gy = dy / (d || 1); if (!d) { gx = 1; gy = 0; } const k = thin || HOLE + 8 - d <= WALK * (it.t - 0.1) ? 0.45 : 1; return out(gx * k, gy * k); }
          if (dy > 0 && dy < 110 && Math.abs(dx) < HOLE + 16) return out(0, 0);      // it is coming up ahead: wait
        }
        let stamp = false;
        if ((kind === 'intended' || (lag && !greedy)) && ice && !thin && !deaf && !it.commit && this.stampCd <= 0 && P.y < NEAR - 30 && Math.hypot(it.x - P.x, it.y - P.y) > 70 && !this.isThin(P.x, P.y - 30)) stamp = true;
        const m = run ? 1 : 0.45;
        return out(gx * m, gy * m, stamp);
      };
      // a person, roughly. Steering is a little late all the time (0.2 s). A surprise, the red ring, is noticed later still: `lagS` in all
      // from the ring opening to the thumb answering. What they can see coming (the end of its deafness, thin ice ahead) they time well.
      // They stamp only with room, and they only know how far it is when they can see its shadow.
      const person = (lagS) => {
        const M = 0.2, D = Math.round(M * 60); let q = [], last = 1e9;
        return (o, f) => {
          if (f < last) q = []; last = f;
          const P = this.p, it = this.it, ice = this.onIce(P.x, P.y), thin = this.isThin(P.x, P.y);
          let gx = 0, gy = -1, mx = 0, my = 0, stamp = false;
          const round = (cx, cy, r) => { const dx = cx - P.x, dy = cy - P.y; if (dy > r || dy < -(r + 60) || Math.abs(dx) > r + 10) return; gx += (dx > 0 || (dx === 0 && cx > 180) ? -1 : 1) * (dy > -(r + 20) ? 3 : 1.2); };
          this.holes.forEach((h) => round(h.x, h.y, h.r + 8));
          if (P.x < X0 + 30) gx += 1; if (P.x > X1 - 30) gx -= 1;
          let run = it.state === 'up' && it.t > 0.45 + M && ice && !thin;
          if (run) { this.holes.forEach((h) => round(h.x, h.y, CRACK + 6)); this.thin.forEach((c) => round(c.x, c.y, c.r + 6)); }
          const n = Math.hypot(gx, gy); gx /= n; gy /= n;
          if (run) for (let k = 1; k <= 10; k++) if (this.isThin(P.x + gx * k * 12, P.y + gy * k * 12)) run = false;
          const m = run ? 1 : 0.45; mx = gx * m; my = gy * m;
          if (it.state === 'tele' && it.tele - it.t >= Math.max(0, lagS - M)) {
            const dx = P.x - it.sx, dy = P.y - it.sy, d = Math.hypot(dx, dy);
            if (d < HOLE + 26) { const k = thin || HOLE + 8 - d <= WALK * (it.t - M - 0.1) ? 0.45 : 1; mx = (d ? dx / d : 1) * k; my = (d ? dy / d : 0) * k; }
            else if (dy > 0 && dy < 120 && Math.abs(dx) < HOLE + 16) { mx = 0; my = 0; }
          }
          const listening = it.state === 'prowl' || it.state === 'hunt', far = Math.hypot(it.x - P.x, it.y - P.y), seen = far < SEE && !this.inSnow(it.x, it.y);
          if (listening && !it.commit && ice && this.stampCd <= 0 && P.y < NEAR - 30 && (!seen || far > 90) && ![[0, 0], [0, -24], [20, -14], [-20, -14]].some(([ax, ay]) => this.isThin(P.x + ax, P.y + ay))) stamp = true;
          q.push([mx, my]);
          const a = q.length > D ? q.shift() : [0, 0];
          return { mx: a[0], my: a[1], stamp };
        };
      };
      // blind players: they never look at the lake. A weave, and a stop-and-go
      const weave = (o, f) => ({ mx: (Math.floor(f / 30) % 2 ? 0.3 : -0.3), my: -0.33, stamp: false });
      const pulse = (o, f) => (f % 150 < 60 ? { mx: 0, my: -0.45, stamp: false } : { mx: 0, my: 0, stamp: false });
      // stands still until it has come up somewhere, then runs: the patient way
      const waiter = (o, f) => {
        const P = this.p, it = this.it, thin = this.isThin(P.x, P.y);
        if (it.state === 'tele') { const dx = P.x - it.sx, dy = P.y - it.sy, d = Math.hypot(dx, dy); if (d < HOLE + 30) return { mx: (d ? dx / d : 1) * (thin ? 0.45 : 1), my: (d ? dy / d : 0) * (thin ? 0.45 : 1), stamp: false }; }
        if (it.state !== 'up' || it.t < 0.5) return { mx: 0, my: 0, stamp: false };
        let gx = 0, gy = -1; const round = (cx, cy, r) => { const dx = cx - P.x, dy = cy - P.y; if (dy > r || dy < -(r + 60) || Math.abs(dx) > r + 10) return; gx += (dx > 0 || (dx === 0 && cx > 180) ? -1 : 1) * 3; };
        this.holes.forEach((h) => round(h.x, h.y, CRACK + 6)); this.thin.forEach((c) => round(c.x, c.y, c.r + 6));
        const n = Math.hypot(gx, gy); gx /= n; gy /= n; let run = !thin;
        for (let k = 1; k <= 8; k++) if (this.isThin(P.x + gx * k * 12, P.y + gy * k * 12)) run = false;
        return { mx: gx * (run ? 1 : 0.45), my: gy * (run ? 1 : 0.45), stamp: false };
      };
      S.registerApi({
        observe: () => ({ t: this.t, p: [Math.round(this.p.x), Math.round(this.p.y)], it: this.it.state, warm: Math.round(this.warm), holes: this.holes.length }),
        status: () => ({ state: this.state, score: Math.round((NEAR - this.p.y) / 10) + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: make('intended'), person30: person(0.3), person45: person(0.45), person60: person(0.6), person75: person(0.75), person90: person(0.9), waiter, weave, pulse, lag25: make('lag25'), lag40: make('lag40'), greedy25: make('greedy25'), greedy40: make('greedy40'), nostamp: make('nostamp'), softonly: make('softonly'), straight: make('straight'), runner: make('runner'), zigzag: make('zigzag'), stampspam: make('stampspam') },
      });
    }

    // ---------- the picture: pixel.js ----------
    draw() {
      if (S.mode === 'bot' || !this.game.context) return;
      window.TIPixel.frame(this, this.game.context);
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Lake], backgroundColor: '#04030a' });
})();
