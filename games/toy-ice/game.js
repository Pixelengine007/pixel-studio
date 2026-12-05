// GREY-BOX TOY: thin ice. Plain shapes, no art. A frozen lake seen from above; you cross it from the bottom shore to the hut at the top.
// What is being tested (the doing, not the look):
//   1. Something under the ice hears your steps. It does not come up where you are: it comes up where it thinks you WILL be.
//      Walk in a straight line and you walk into it. Stop, turn or change pace when the red ring appears.
//   2. After it has come up it is deaf for a moment. That is your time to run.
//   3. Tap to stamp: it goes straight to that sound and comes up there. Stamp, walk away quietly, and it breaks the ice behind you instead of in front.
//   4. A light push on the stick is a quiet, exact walk. A full push runs: fast, heard from far, and on bare ice you slide before you stop.
//   5. The lake changes as you play: every strike leaves a hole with cracked ice around it. Thin ice carries a walk, never a run or a stamp.
//      Snow gives grip and muffles your steps but hides the shadow. Rocks are solid ground. The cold is the clock.
(function () {
  'use strict';
  const S = window.Studio, RES = 2, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const L = 1800, X0 = 20, X1 = 340, FAR = 76, NEAR = 1740;                    // the lake: ice between the banks, land above FAR and below NEAR
  const WALK = 42, RUN = 88, STEP_W = 0.42, STEP_R = 0.24, HEAR_W = 130;       // a walk is heard exactly within HEAR_W; a run is heard exactly anywhere
  const HUNT = 150, RUSH = 170, FOLLOW = 64, PROWL = 30;                       // its speeds: to a sound, to a stamp, after faint steps, circling
  const TELE = 0.8, TELE_S = 0.6, DEAF = 2.2, HOLE = 22, CRACK = 46, PROBE = 3.5, COLD = 50, SEE = 150, STAMP_CD = 6;

  S.defineSfx('step', [{ type: 'sine', f0: 90, f1: 60, at: 0, dur: 0.05, vol: 0.06 }]);
  S.defineSfx('runstep', [{ type: 'noise', at: 0, dur: 0.04, vol: 0.08 }, { type: 'sine', f0: 120, f1: 70, at: 0, dur: 0.07, vol: 0.14 }]);
  S.defineSfx('stamp', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.2 }, { type: 'sine', f0: 100, f1: 40, at: 0, dur: 0.3, vol: 0.3 }]);
  S.defineSfx('groan', [{ type: 'sawtooth', f0: 60, f1: 110, at: 0, dur: 0.7, vol: 0.12 }, { type: 'noise', at: 0.3, dur: 0.4, vol: 0.05 }]);
  S.defineSfx('burst', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.3 }, { type: 'sine', f0: 160, f1: 40, at: 0, dur: 0.5, vol: 0.3 }]);
  S.defineSfx('creak', [{ type: 'square', f0: 700, f1: 300, at: 0, dur: 0.05, vol: 0.05 }]);
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 50, at: 0, dur: 0.8, vol: 0.14 }]);

  let current = null, started = false, runs = 0;      // the first run waits for a tap; later runs start at once, each on a different lake

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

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
      this.it = { x: pick(80, 280), y: 1440, state: 'prowl', tx: 0, ty: 0, sx: 0, sy: 0, t: 0, silent: 0, commit: false, heard: { x: 180, y: 1700, t: -9 }, wand: null, wandT: 0, ang: -1.57 };
      this.holes = []; this.rings = []; this.msg = null; this.shake = 0; this.stick = null; this.knob = null;
      this.warm = COLD; this.stampCd = 0; this.noTap = 0.4; this.wantStamp = false; this.strikes = 0; this.stamps = 0; this.near = 0; this.downT = 0;
      this.cam = clamp(this.p.y - H * 0.58, -40, L - H + 150);
      this.touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ENTER,SHIFT,SPACE') : null;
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
      this.registerTools();
    }

    // ---------- the lake ----------
    onLand(x, y) { return y >= NEAR || y <= FAR || this.islands.some((q) => Math.hypot(q.x - x, q.y - y) < q.r); }
    inSnow(x, y) { return this.snow.some((q) => Math.hypot(q.x - x, q.y - y) < q.r); }
    isThin(x, y) {
      if (this.onLand(x, y)) return false;
      return this.thin.some((q) => Math.hypot(q.x - x, q.y - y) < q.r) || this.holes.some((h) => Math.hypot(h.x - x, h.y - y) < CRACK);
    }
    onIce(x, y) { return !this.onLand(x, y); }
    spot(x, y) {      // a place it can come up: on the ice, off the rocks
      x = clamp(x, X0 + 12, X1 - 12); y = clamp(y, FAR + 16, NEAR - 16);
      for (const q of this.islands) { const d = Math.hypot(x - q.x, y - q.y); if (d < q.r + HOLE + 4) { const k = (q.r + HOLE + 4) / (d || 1); x = d ? q.x + (x - q.x) * k : q.x + q.r + HOLE + 4; y = q.y + (y - q.y) * k; } }
      return { x, y };
    }
    say(str, col, t) { this.msg = { str, col: col || '#ffffff', t: t || 1.8 }; }

    // every sound on the ice: a ring you can see, and maybe it hears
    noise(x, y, kind) {
      const it = this.it, snow = this.inSnow(x, y);
      const loud = kind === 'stamp' ? 9999 : kind === 'run' ? (snow ? 150 : 9999) : (snow ? 55 : HEAR_W);
      this.rings.push({ x, y, a: 0, life: kind === 'stamp' ? 0.9 : 0.5, max: kind === 'stamp' ? 190 : Math.min(loud, kind === 'run' ? 80 : 46), kind });
      if (it.state === 'tele' || it.state === 'up') return;      // coming up, or up: it hears nothing
      if (it.commit && kind === 'walk') return;                  // on its way to a stamp: a quiet walk does not turn it
      if (Math.hypot(it.x - x, it.y - y) > loud) return;
      let vx = 0, vy = 0; const h = it.heard, gap = this.t - h.t;
      if (kind !== 'stamp' && !h.stamp && gap > 0.05 && gap < 0.9) { vx = (x - h.x) / gap; vy = (y - h.y) / gap; const m = Math.hypot(vx, vy); if (m > RUN * 1.15) { vx *= RUN * 1.15 / m; vy *= RUN * 1.15 / m; } }
      it.heard = { x, y, t: this.t, stamp: kind === 'stamp' };
      it.commit = kind === 'stamp'; it.silent = 0;
      // where you will be when it has swum there and come up
      let lead = kind === 'stamp' ? 0 : TELE, s = this.spot(x + vx * lead, y + vy * lead);
      if (kind !== 'stamp') for (let k = 0; k < 3; k++) { lead = Math.min(1.2, Math.hypot(it.x - s.x, it.y - s.y) / HUNT) + TELE; s = this.spot(x + vx * lead, y + vy * lead); }
      it.tx = s.x; it.ty = s.y; it.state = 'hunt';
    }

    burst() {
      const it = this.it, P = this.p;
      this.holes.push({ x: it.sx, y: it.sy, r: HOLE, born: this.t, jag: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => 0.82 + this.fx() * 0.36) });
      this.strikes += 1; this.shake = 6; S.sfx('burst');
      this.rings.push({ x: it.sx, y: it.sy, a: 0, life: 0.6, max: 70, kind: 'burst' });
      it.state = 'up'; it.t = DEAF; it.commit = false; it.x = it.sx; it.y = it.sy;
      const d = Math.hypot(P.x - it.sx, P.y - it.sy);
      if (d < HOLE + 5 && this.onIce(P.x, P.y)) { this.finish(false, 'IT TOOK YOU'); return; }
      if (d < HOLE + 30) this.near += 1;
    }

    updateIt(dt) {
      const it = this.it, P = this.p;
      const go = (x, y, sp) => { const dx = x - it.x, dy = y - it.y, d = Math.hypot(dx, dy), m = Math.min(d, sp * dt); if (d > 0.01) { it.x += dx / d * m; it.y += dy / d * m; it.ang = Math.atan2(dy, dx); } return d - m; };
      if (it.state === 'hunt') {
        if (go(it.tx, it.ty, it.commit ? RUSH : HUNT) < 4) { it.state = 'tele'; it.t = it.commit ? TELE_S : TELE; it.tele = it.t; it.sx = it.tx; it.sy = it.ty; S.sfx('groan'); }
      } else if (it.state === 'tele') {
        if ((it.t -= dt) <= 0) this.burst();
      } else if (it.state === 'up') {
        if ((it.t -= dt) <= 0) { it.state = 'prowl'; it.silent = 0; it.wand = null; }
      } else {
        // it hears nothing exact. Faint steps still draw it closer; real silence makes it circle and, after a while, try a place near where it last heard you
        const faint = this.t - P.lastStep < 0.6;
        if (faint) { go(P.x, P.y, FOLLOW); it.silent = 0; }
        else {
          it.silent += dt;
          if (!it.wand || (it.wandT -= dt) <= 0) { const a = this.rand() * TAU, r = 20 + this.rand() * 40; it.wand = this.spot(it.heard.x + Math.cos(a) * r, it.heard.y + Math.sin(a) * r); it.wandT = 1.6; }
          go(it.wand.x, it.wand.y, PROWL);
          if (it.silent >= PROBE) {
            it.heard.x += (P.x - it.heard.x) * 0.35; it.heard.y += (P.y - it.heard.y) * 0.35;
            const a = this.rand() * TAU, r = this.rand() * 50, s = this.spot(it.heard.x + Math.cos(a) * r, it.heard.y + Math.sin(a) * r);
            it.tx = s.x; it.ty = s.y; it.state = 'hunt'; it.commit = false; it.silent = 0;
          }
        }
      }
    }

    finish(won, why) {
      if (this.state !== 'playing') return;
      this.state = won ? 'won' : 'lost'; this.endT = 0; this.why = why || ''; S.sfx(won ? 'won' : 'lost');
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), P = this.p, H = this.H;
      S.input.update();
      this.t += dt; this.shake = Math.max(0, this.shake - dt * 14);
      this.rings.forEach((r) => { r.a += dt; }); this.rings = this.rings.filter((r) => r.a < r.life);
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      const enter = this.keys && this.keys.ENTER.isDown;
      if (this.state === 'ready') { if (S.input.pressed || enter) { this.state = 'playing'; started = true; this.noTap = this.t + 0.4; } return; }
      if (this.state !== 'playing') { this.endT += dt; if (this.endT > 1.2 && (S.input.pressed || enter)) this.scene.restart(); return; }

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
          if (d > 40) { this.stick.x += dx * (d - 40) / d; this.stick.y += dy * (d - 40) / d; dx *= 40 / d; dy *= 40 / d; d = 40; }      // the stick follows a thumb that wanders
          if (d > 5) { wx = dx / 40; wy = dy / 40; }
          this.knob = { x: this.stick.x + dx, y: this.stick.y + dy };
        }
        if (K) {
          const kx = (K.RIGHT.isDown || K.D.isDown ? 1 : 0) - (K.LEFT.isDown || K.A.isDown ? 1 : 0), ky = (K.DOWN.isDown || K.S.isDown ? 1 : 0) - (K.UP.isDown || K.W.isDown ? 1 : 0);
          if (kx || ky) { const n = Math.hypot(kx, ky), m = K.SHIFT.isDown ? 0.45 : 1; wx = kx / n * m; wy = ky / n * m; }
          if (K.SPACE.isDown && !this.spaceWas) stamp = true;
          this.spaceWas = K.SPACE.isDown;
        }
      }
      const mag = Math.hypot(wx, wy);
      P.run = mag > (P.run ? 0.5 : 0.62); P.wx = wx; P.wy = wy;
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
          if (ice) { this.noise(P.x, P.y, fast ? 'run' : 'walk'); P.lastStep = this.t; }
          S.sfx(fast ? 'runstep' : 'step');
        }
      } else P.stepT = Math.min(P.stepT, 0.1);

      // thin ice carries a walk, never a run or a stamp
      const thin = this.isThin(P.x, P.y);
      if (thin && fast) { P.crack += dt / 0.3; if (this.fx() < 0.3) S.sfx('creak'); } else P.crack = Math.max(0, P.crack - dt * 2);
      this.stampCd -= dt;
      if (stamp && this.stampCd <= 0) {
        this.stampCd = ice && !thin ? STAMP_CD : 0.9; this.stamps += 1; S.sfx('stamp');
        if (!ice) this.say('ONLY THE ICE CARRIES THE SOUND', '#8b93a5');
        else if (thin) P.crack = 1;
        else { this.noise(P.x, P.y, 'stamp'); P.lastStep = this.t; }
      }
      if (P.crack >= 1) { this.holes.push({ x: P.x, y: P.y, r: 14, born: this.t, jag: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => 0.82 + this.fx() * 0.36), own: true }); S.sfx('burst'); this.finish(false, 'THE ICE BROKE UNDER YOU'); return; }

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
          if (d < HOLE + 26) { gx = dx / (d || 1); gy = dy / (d || 1); if (!d) { gx = 1; gy = 0; } return out(gx * (thin ? 0.45 : 1), gy * (thin ? 0.45 : 1)); }
          if (dy > 0 && dy < 110 && Math.abs(dx) < HOLE + 16) return out(0, 0);      // it is coming up ahead: wait
        }
        let stamp = false;
        if ((kind === 'intended' || (lag && !greedy)) && ice && !thin && !deaf && !it.commit && this.stampCd <= 0 && P.y < NEAR - 30 && Math.hypot(it.x - P.x, it.y - P.y) > 70 && !this.isThin(P.x, P.y - 30)) stamp = true;
        const m = run ? 1 : 0.45;
        return out(gx * m, gy * m, stamp);
      };
      S.registerApi({
        observe: () => ({ t: this.t, p: [Math.round(this.p.x), Math.round(this.p.y)], it: this.it.state, warm: Math.round(this.warm), holes: this.holes.length }),
        status: () => ({ state: this.state, score: Math.round((NEAR - this.p.y) / 10) + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: make('intended'), lag25: make('lag25'), lag40: make('lag40'), greedy25: make('greedy25'), greedy40: make('greedy40'), nostamp: make('nostamp'), softonly: make('softonly'), straight: make('straight'), runner: make('runner'), zigzag: make('zigzag'), stampspam: make('stampspam') },
      });
    }

    // ---------- drawing: plain shapes only ----------
    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx) return;
      const H = this.H, P = this.p, it = this.it, t = this.t;
      const circ = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.fillStyle = '#101216'; ctx.fillRect(-10, -10, 380, H + 20);
      ctx.save();
      const sh = this.shake; ctx.translate(sh ? (this.fx() - 0.5) * sh : 0, -Math.round(this.cam) + (sh ? (this.fx() - 0.5) * sh : 0));
      // the ice between the banks, the two shores
      ctx.fillStyle = '#2b3039'; ctx.fillRect(X0, FAR, X1 - X0, NEAR - FAR);
      ctx.fillStyle = '#4b505a'; this.snow.forEach((q) => { circ(q.x, q.y, q.r); ctx.fill(); });
      this.thin.forEach((q) => {
        ctx.fillStyle = '#1d2128'; circ(q.x, q.y, q.r); ctx.fill();
        ctx.strokeStyle = '#59616d'; ctx.lineWidth = 1; ctx.beginPath();
        q.lines.forEach(([a, k, b]) => { const x = q.x + Math.cos(a) * q.r * 0.2, y = q.y + Math.sin(a) * q.r * 0.2; ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(b) * q.r * 0.7 * k, y + Math.sin(b) * q.r * 0.7 * k); ctx.lineTo(x + Math.cos(b + 0.9) * q.r * 0.75 * k, y + Math.sin(b + 0.9) * q.r * 0.75 * k); });
        ctx.stroke();
      });
      ctx.fillStyle = '#17191e'; ctx.fillRect(0, -200, 360, FAR + 200); ctx.fillRect(0, NEAR, 360, 300); ctx.fillRect(0, FAR, X0, NEAR - FAR); ctx.fillRect(X1, FAR, 20, NEAR - FAR);
      ctx.strokeStyle = '#6a7180'; ctx.lineWidth = 2; ctx.strokeRect(X0, FAR, X1 - X0, NEAR - FAR);
      this.islands.forEach((q) => { ctx.fillStyle = '#5b5750'; circ(q.x, q.y, q.r); ctx.fill(); ctx.strokeStyle = '#8a857b'; ctx.lineWidth = 2; ctx.stroke(); });
      // the hut: the way out
      ctx.fillStyle = 'rgba(255,210,58,0.10)'; circ(180, 46, 46 + Math.sin(t * 2) * 3); ctx.fill();
      ctx.fillStyle = '#6b6f78'; ctx.fillRect(160, 26, 40, 30); ctx.fillStyle = '#ffd23a'; ctx.fillRect(174, 36, 12, 12);
      ctx.fillStyle = '#ffd23a'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText('THE HUT', 180, 70);
      // holes, and the cracked ice round them
      this.holes.forEach((h) => {
        if (!h.own) { ctx.fillStyle = 'rgba(16,18,23,0.55)'; circ(h.x, h.y, CRACK); ctx.fill(); ctx.strokeStyle = '#59616d'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < 9; k++) { const a = k * TAU / 9 + h.jag[k] * 2; ctx.moveTo(h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r); ctx.lineTo(h.x + Math.cos(a + 0.2) * (h.r + 12), h.y + Math.sin(a + 0.2) * (h.r + 12)); ctx.lineTo(h.x + Math.cos(a - 0.1) * (CRACK - 3), h.y + Math.sin(a - 0.1) * (CRACK - 3)); } ctx.stroke(); }
        ctx.beginPath(); h.jag.forEach((j, k) => { const a = k * TAU / 12, r = h.r * j; if (k) ctx.lineTo(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r); else ctx.moveTo(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r); }); ctx.closePath();
        ctx.fillStyle = '#04050a'; ctx.fill(); ctx.strokeStyle = '#c3cad6'; ctx.lineWidth = 1.5; ctx.stroke();
      });
      // how far you can see under the ice
      ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1; circ(P.x, P.y, SEE); ctx.stroke();
      // sounds
      this.rings.forEach((r) => { const k = r.a / r.life; ctx.strokeStyle = r.kind === 'stamp' ? `rgba(255,210,58,${0.7 * (1 - k)})` : r.kind === 'burst' ? `rgba(255,255,255,${0.6 * (1 - k)})` : r.kind === 'run' ? `rgba(255,255,255,${0.5 * (1 - k)})` : `rgba(255,255,255,${0.25 * (1 - k)})`; ctx.lineWidth = r.kind === 'walk' ? 1 : 2; circ(r.x, r.y, 4 + r.max * k); ctx.stroke(); });
      // it: a shadow under the ice, seen only close by and never under snow
      const seen = Math.hypot(it.x - P.x, it.y - P.y) < SEE && !this.inSnow(it.x, it.y);
      if ((it.state === 'prowl' || it.state === 'hunt') && (seen || this.state !== 'playing')) {
        ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.ang); ctx.fillStyle = 'rgba(4,5,10,0.85)';
        ctx.beginPath(); ctx.ellipse(0, 0, 22, 9, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-38, -7 + Math.sin(t * 9) * 4); ctx.lineTo(-38, 7 + Math.sin(t * 9) * 4); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      if (it.state === 'tele') {
        const k = 1 - it.t / it.tele;
        ctx.fillStyle = `rgba(255,90,70,${0.12 + 0.2 * k})`; circ(it.sx, it.sy, HOLE); ctx.fill();
        ctx.strokeStyle = '#ff5a46'; ctx.lineWidth = 2; circ(it.sx, it.sy, HOLE); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let j = 0; j < 7; j++) { const a = j * TAU / 7 + 0.4; ctx.moveTo(it.sx, it.sy); ctx.lineTo(it.sx + Math.cos(a) * HOLE * k, it.sy + Math.sin(a) * HOLE * k); } ctx.stroke();
      }
      if (it.state === 'up' && it.t > DEAF - 0.9) {      // for a moment you see it
        const k = (it.t - (DEAF - 0.9)) / 0.9, r = 15 * Math.sin(Math.min(1, (1 - k) * 4) * 1.57) * (0.4 + 0.6 * k);
        ctx.fillStyle = '#aeb6c2'; ctx.beginPath(); for (let j = 0; j < 10; j++) { const a = j * TAU / 10 + t * 2, q = j % 2 ? r * 0.45 : r; if (j) ctx.lineTo(it.sx + Math.cos(a) * q, it.sy + Math.sin(a) * q); else ctx.moveTo(it.sx + Math.cos(a) * q, it.sy + Math.sin(a) * q); } ctx.closePath(); ctx.fill();
      }
      // you
      if (!(this.state === 'lost' && this.why !== 'THE COLD TOOK YOU')) {
        if (P.crack > 0) { ctx.strokeStyle = '#ff5a46'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, 11, -1.57, -1.57 + TAU * Math.min(1, P.crack)); ctx.stroke(); }
        if (this.stampCd > 0 && this.stamps > 0) { ctx.strokeStyle = 'rgba(255,210,58,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.x, P.y, 10, -1.57, -1.57 + TAU * (1 - clamp(this.stampCd / STAMP_CD, 0, 1))); ctx.stroke(); }
        ctx.fillStyle = P.slide ? '#8fd0ff' : '#ffffff'; circ(P.x, P.y, 6); ctx.fill();
        ctx.strokeStyle = '#101216'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(P.x + P.fx * 6, P.y + P.fy * 6); ctx.stroke();
      }
      ctx.restore();

      // ---------- the strip along the top ----------
      ctx.fillStyle = 'rgba(10,11,14,0.9)'; ctx.fillRect(0, 0, 360, 62);
      ctx.textAlign = 'left'; ctx.font = 'bold 11px monospace';
      const w = clamp(this.warm / COLD, 0, 1), low = this.warm < 15;
      ctx.fillStyle = '#8b93a5'; ctx.fillText('WARMTH', 12, 16);
      ctx.fillStyle = '#23262d'; ctx.fillRect(66, 7, 150, 10); ctx.fillStyle = low ? (Math.sin(t * 10) > 0 ? '#ff5a46' : '#8a3a30') : '#8fd0ff'; ctx.fillRect(66, 7, 150 * w, 10);
      ctx.fillStyle = '#8b93a5'; ctx.fillText('TO THE HUT ' + Math.max(0, Math.round((P.y - FAR) / 10)) + ' M', 232, 16);
      const line = (str, y, col) => { ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.font = 'bold 11px monospace'; ctx.fillText(str, 180, y); };
      if (this.state === 'playing') {
        const thin = this.isThin(P.x, P.y), ice = this.onIce(P.x, P.y);
        if (this.msg) line(this.msg.str, 38, this.msg.col);
        else if (it.state === 'tele') { line('THE RED RING: IT COMES UP THERE', 36, '#ff7a6a'); line('STAY OUT OF IT', 52, '#ff7a6a'); }
        else if (it.state === 'up') { line('IT IS UP AND HEARS NOTHING', 36, '#7be08a'); line('NOW YOU CAN RUN', 52, '#7be08a'); }
        else if (thin) { line('THIN ICE: WALK. NEVER RUN OR STAMP HERE', 36, '#ffd23a'); }
        else if (it.commit) { line('IT GOES TO YOUR STAMP', 36, '#ffd23a'); line('WALK AWAY QUIETLY', 52, '#ffd23a'); }
        else if (!ice && P.y > NEAR) { line(this.touch ? 'DRAG TO MOVE: LIGHT PUSH WALKS, FULL PUSH RUNS' : 'ARROWS RUN. HOLD SHIFT TO WALK. SPACE STAMPS', 36, '#ffffff'); line('CROSS THE LAKE TO THE HUT', 52, '#ffd23a'); }
        else if (this.strikes === 0) { line('IT HEARS YOUR STEPS UNDER THE ICE', 36, '#ffffff'); line('IT COMES UP WHERE IT THINKS YOU WILL BE', 52, '#ffffff'); }
        else if (this.stamps === 0) { line(this.touch ? 'TAP TO STAMP: IT GOES TO THAT SOUND' : 'SPACE TO STAMP: IT GOES TO THAT SOUND', 36, '#ffffff'); line('THEN WALK AWAY QUIETLY', 52, '#ffffff'); }
        else { line(this.stampCd > 0 ? 'STAMP AGAIN WHEN THE YELLOW RING IS FULL' : 'DO NOT WALK IN A STRAIGHT LINE', 36, '#8b93a5'); line('SNOW HIDES YOUR STEPS. ROCKS ARE SAFE', 52, '#8b93a5'); }
      }
      // the thumb stick: inside the inner ring you walk, outside it you run
      if (this.stick && !S.fixed && this.state === 'playing') {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; circ(this.stick.x, this.stick.y, 40); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.18)'; circ(this.stick.x, this.stick.y, 24); ctx.stroke();
        if (this.knob) { ctx.fillStyle = P.run ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.3)'; circ(this.knob.x, this.knob.y, 12); ctx.fill(); }
      }
      // start and end
      if (this.state !== 'playing') {
        ctx.fillStyle = this.state === 'ready' ? 'rgba(8,9,12,0.86)' : 'rgba(8,9,12,0.6)'; ctx.fillRect(0, 62, 360, H - 62);
        const EY = Math.round(H * 0.3);
        ctx.textAlign = 'center';
        if (this.state === 'ready') {
          ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px monospace'; ctx.fillText('THIN ICE', 180, EY);
          ctx.fillStyle = '#8b93a5'; ctx.font = 'bold 11px monospace'; ctx.fillText('A GREY TOY: PLAIN SHAPES, NO ART YET', 180, EY + 20);
          const rules = ['CROSS THE FROZEN LAKE TO THE HUT.', '', 'SOMETHING UNDER THE ICE HEARS YOUR STEPS.', 'IT COMES UP WHERE IT THINKS YOU WILL BE.', 'A RED RING SHOWS WHERE. STAY OUT OF IT.', '', 'AFTER THAT IT HEARS NOTHING FOR A MOMENT:', 'THEN YOU CAN RUN.', '', this.touch ? 'TAP TO STAMP. IT GOES TO THAT SOUND,' : 'SPACE TO STAMP. IT GOES TO THAT SOUND,', 'SO WALK AWAY QUIETLY AND LET IT MISS.', '', 'DARK PATCHES ARE THIN ICE: WALK THERE.', 'THE COLD IS YOUR CLOCK.'];
          rules.forEach((s, i) => { ctx.fillStyle = '#d5dae3'; ctx.fillText(s, 180, EY + 56 + i * 16); });
          ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffd23a' : '#8a6c36'; ctx.font = 'bold 15px monospace'; ctx.fillText(this.touch ? 'TAP TO START' : 'CLICK OR PRESS ENTER TO START', 180, EY + 56 + rules.length * 16 + 26);
        } else {
          const won = this.state === 'won';
          ctx.fillStyle = won ? '#7be08a' : '#ff7a6a'; ctx.font = 'bold 20px monospace'; ctx.fillText(won ? 'YOU REACHED THE HUT' : this.why, 180, EY);
          ctx.fillStyle = '#d5dae3'; ctx.font = 'bold 12px monospace';
          ctx.fillText(won ? 'IN ' + Math.round(COLD - this.warm) + ' SECONDS, WITH ' + Math.round(this.warm) + ' TO SPARE' : Math.max(0, Math.round((P.y - FAR) / 10)) + ' METRES FROM THE HUT', 180, EY + 30);
          ctx.fillText('IT CAME UP ' + this.strikes + ' TIMES. CLOSE CALLS: ' + this.near, 180, EY + 50);
          if (this.endT > 1.2) { ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffffff' : '#8b93a5'; ctx.font = 'bold 13px monospace'; ctx.fillText(this.touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER TO PLAY AGAIN', 180, EY + 90); }
        }
      }
      ctx.restore();
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: '#101216' });
})();
