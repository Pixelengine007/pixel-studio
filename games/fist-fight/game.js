// FIST FIGHT (working name): a plain 1 vs 1 fist fight, seen from the side. Thomas, 7 Dec 2026:
// "needs to be a 1 vs 1 fist fight ... first it needs to be a simpel 1 vs 1 fist fight ... we will later add more things".
// Two buttons and nothing else:
//   - hold LEFT  : guard up. A guard stops his quick punches.
//   - tap RIGHT  : punch. Three in a row: jab, cross, hook.
// The whole fight in three sentences:
//   - His guard is up, so a punch thrown at it bounces off and he hits you back.
//   - He is OPEN when his last punch has bounced off your guard (he staggers), and while he winds up his big punch.
//   - The big punch breaks a guard. Hit him before it comes.
// The picture is drawn by pixel.js (window.FFPixel). Rules and picture are kept apart: pixel.js only reads.
(function () {
  'use strict';
  const S = window.Studio, RES = 1;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the numbers ----------
  const HP = 100;
  const P_START = 0.10, P_REST = 0.16, P_CHAIN = 0.10;      // your punch: lands after P_START, then rests; after a hit the next one may start P_CHAIN later
  const P_DMG = { jab: 2, cross: 3, hook: 6 }, P_ORDER = ['jab', 'cross', 'hook'];
  const P_RECOIL = 0.56;                                      // your punch bounced off his guard: this long you can do nothing
  const BUF = 0.2;                                            // a tap is remembered this long
  const E_TELL = 0.34, E_NEXT = 0.46, E_LAST = 0.52;          // his quick punches: seen coming for E_TELL, one every E_NEXT
  const E_COUNTER = 0.06;                                     // he answers a punch on his guard after this
  const E_RECOIL = 0.76;                                      // his last punch bounced off your guard: open this long
  const E_HIT = 0.44, E_STUN = 0.95, E_REEL = 0.62;           // open while hit or stunned; after your hook he reels out of reach
  const E_WIND = 0.8, E_SWING = 0.12, E_AFTER = 0.34;         // the big punch
  const P_HIT = 0.28, P_BROKEN = 0.9, P_FLOORED = 0.7;
  const D_JAB = 7, D_CROSS = 8, D_BREAK = 10, D_BIG = 24;
  const DIST = 84;                                            // between the two at rest
  const SIDE = 62;                                            // how far the fight can drift from the middle of the ring

  S.defineSfx('jab', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.22 }, { type: 'sine', f0: 190, f1: 90, at: 0, dur: 0.08, vol: 0.26 }]);
  S.defineSfx('hook', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.32 }, { type: 'sine', f0: 150, f1: 50, at: 0, dur: 0.16, vol: 0.36 }]);
  S.defineSfx('big', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.4 }, { type: 'sine', f0: 120, f1: 36, at: 0, dur: 0.3, vol: 0.42 }]);
  S.defineSfx('guard', [{ type: 'triangle', f0: 240, f1: 170, at: 0, dur: 0.05, vol: 0.2 }, { type: 'noise', at: 0, dur: 0.03, vol: 0.1 }]);
  S.defineSfx('crack', [{ type: 'square', f0: 520, f1: 130, at: 0, dur: 0.12, vol: 0.16 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.22 }]);
  S.defineSfx('wind', [{ type: 'sawtooth', f0: 90, f1: 210, at: 0, dur: 0.5, vol: 0.07 }]);
  S.defineSfx('swish', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.07 }]);
  S.defineSfx('bell', [0, 0.16].map((at) => ({ type: 'triangle', f0: 1320, f1: 1300, at, dur: 0.3, vol: 0.16 })));
  S.defineSfx('down', [{ type: 'sine', f0: 90, f1: 40, at: 0, dur: 0.3, vol: 0.4 }, { type: 'noise', at: 0, dur: 0.9, vol: 0.12 }]);
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 60, at: 0, dur: 0.7, vol: 0.12 }]);

  let current = null, started = false, level = 1, fights = 0;
  const seen = { open: 0, big: false, bounce: 0, winds: 0 };      // what has been explained once

  class Fight extends Phaser.Scene {
    constructor() { super('fight'); }

    create() {
      current = this;
      this.H = S.view.height;
      const q = new URLSearchParams(location.search).get('level');
      if (S.fixed) level = q ? Math.max(1, parseInt(q, 10) || 1) : 1; else { fights += 1; S.seed = (Date.now() % 1000003) + fights * 7919; }
      if (!window.__ffHooked) { window.__ffHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.rand = S.rng(S.seed);
      this.level = level;
      // each fight he is a little quicker and hits a little harder
      const L = level - 1;
      this.k = {
        tell: Math.max(0.26, E_TELL - 0.02 * L), next: Math.max(0.36, E_NEXT - 0.025 * L), wind: Math.max(0.5, E_WIND - 0.06 * L),
        gap0: Math.max(0.3, 0.6 - 0.07 * L), gap1: Math.max(0.6, 1.25 - 0.14 * L), most: Math.min(4, 3 + (L > 1 ? 1 : 0)), dmg: Math.min(4, L),
        plain: Math.min(0.5, 0.12 * L), open: Math.max(0.56, E_RECOIL - 0.05 * L),      // how often a string of punches ends without a stagger (never in the first fight)
      };
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0; this.why = '';
      this.wait = S.fixed ? 0 : 1.15;      // the bell, then it starts
      const man = (side) => ({ side, hp: HP, lag: HP, st: 'guard', t: 0, dur: 0, kind: '', block: false, done: false, landed: false, x: 0, vx: 0, combo: 0, hurt: -9, guardT: -9, hand: 0 });
      this.p = man(-1); this.e = man(1);
      this.e.gap = 0.9; this.e.left = 0; this.e.counter = 0; this.e.stagger = true; this.e.first = true; this.e.lastBig = false; this.e.follow = 0;
      this.mid = 0;                 // where the two stand in the ring (0 = middle, + = toward his ropes)
      this.buf = 0; this.comboT = 0; this.blockedRow = 0; this.heldT = 0;
      this.fx = []; this.shake = 0; this.freeze = 0; this.slow = 0; this.cheer = 0; this.msg = null; this.count = 0; this.countT = -9;
      this.landed = 0; this.taken = 0; this.blocks = 0; this.bounced = 0; this.cuts = 0; this.broken = 0;
      this.touchBlock = false; this.touchPunch = -9;
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('A,S,LEFT,DOWN,SHIFT,ENTER') : null;
      if (!S.fixed && this.input.keyboard) {
        ['D', 'RIGHT', 'SPACE', 'J', 'K', 'L', 'UP', 'W'].forEach((c) => { this.input.keyboard.off('keydown-' + c); this.input.keyboard.on('keydown-' + c, (ev) => { if (!ev.repeat) this.tapPunch(); }); });
      }
      while (this.input.manager.pointersTotal < 3) this.input.addPointer(1);
      this.input.off('pointerdown');
      this.input.on('pointerdown', (ptr) => { if (ptr.x / RES >= 180) this.tapPunch(); });
      S.bindInput(this);
      if (!window.__ffMenu) { window.__ffMenu = true; window.addEventListener('contextmenu', (ev) => ev.preventDefault()); }      // a long hold on the guard must not open a menu
      this.registerTools();
      if (this.state === 'playing' && !S.fixed) S.sfx('bell');
    }

    tapPunch() { if (this.state === 'playing' && this.wait <= 0) { this.buf = BUF; this.touchPunch = this.t; } }
    say(text, secs) { this.msg = { text, t: secs || 2.2, life: secs || 2.2 }; }
    spark(type, who, big) { this.fx.push({ type, side: who.side, a: 0, life: type === 'ko' ? 1.2 : big ? 0.42 : 0.3, big: !!big, seed: Math.floor(this.rand() * 1000) }); }
    set(f, st, dur, kind) { f.st = st; f.t = 0; f.dur = dur || 0; f.kind = kind || ''; f.done = false; f.landed = false; }
    push(f, v) { f.vx += v; }

    hurt(f, dmg) {
      f.hp = Math.max(0, f.hp - dmg); f.hurt = this.t;
      if (f === this.e) this.landed += dmg; else this.taken += dmg;
      if (f.hp > 0) return false;
      // knocked out
      const w = f === this.e ? this.p : this.e;
      this.set(f, 'ko', 99); f.block = false; this.push(f, 90);
      this.set(w, 'win', 99); w.block = false;
      this.state = f === this.e ? 'won' : 'lost'; this.endT = 0; this.freeze = 0.3; this.slow = 1.1; this.shake = 9; this.cheer = 1;
      this.spark('ko', f, true); S.sfx('down'); S.sfx(this.state);
      if (this.state === 'won') { if (!S.fixed) level += 1; } else this.why = this.cause();
      return true;
    }
    cause() {
      if (this.bounced >= 4 && this.bounced * 8 >= this.taken * 0.4) return 'HIS GUARD WAS UP.|WAIT UNTIL HE STAGGERS.';
      if (this.broken >= 2) return 'THE BIG PUNCH BREAKS A GUARD.|HIT HIM WHILE HE WINDS UP.';
      if (this.blocks < 3) return 'HOLD THE LEFT SIDE|TO KEEP YOUR GUARD UP.';
      return 'BLOCK, THEN HIT BACK.';
    }

    // ---------- your punch arrives ----------
    yourPunch() {
      const P = this.p, E = this.e, kind = P.kind;
      if (E.st === 'ko') return;
      if (E.st === 'reel') { P.combo = 0; return; }      // out of reach
      const open = E.st === 'recoil' || E.st === 'stun' || E.st === 'hit' || E.st === 'windup';
      if (!open) {
        // it bounces off his guard and he answers
        this.set(P, 'recoil', P_RECOIL); P.combo = 0; this.buf = 0; this.bounced += 1;
        E.guardT = this.t; this.push(E, 26); this.push(P, 40);
        if (E.st === 'guard') E.counter = E_COUNTER;
        this.spark('guard', E); S.sfx('guard');
        if (!S.fixed && (seen.bounce += 1) <= 2) this.say('HIS GUARD IS UP. WAIT.', 1.6);
        return;
      }
      const cut = E.st === 'windup';
      P.landed = true; P.combo += 1; this.comboT = 0.7; this.blockedRow = 0;
      this.count = cut || this.t - this.countT > 0.8 ? 1 : this.count + 1; this.countT = this.t;
      const last = kind === 'hook';
      if (this.hurt(E, P_DMG[kind] + (cut ? 3 : 0))) { this.spark('hit', E, true); S.sfx('big'); return; }
      this.mid = clamp(this.mid + (last ? 14 : 5), -SIDE, SIDE);
      if (cut) { this.set(E, 'stun', E_STUN); this.cuts += 1; this.push(E, 90); this.freeze = 0.09; this.shake = 4; this.spark('hit', E, true); S.sfx('hook'); this.cheer = Math.max(this.cheer, 0.7); E.left = 0; }
      else if (last) { this.set(E, 'reel', E_REEL); this.push(E, 260); this.freeze = 0.1; this.shake = 6; this.spark('hit', E, true); S.sfx('hook'); this.cheer = Math.max(this.cheer, 0.8); P.combo = 0; }
      else { const rest = E.st === 'stun' ? E.dur - E.t : 0; this.set(E, 'hit', Math.max(E_HIT, rest)); this.push(E, 70); this.freeze = 0.05; this.shake = 2; this.spark('hit', E); S.sfx('jab'); this.cheer = Math.max(this.cheer, 0.35); }
      E.counter = 0;
    }

    // ---------- his punch arrives ----------
    hisPunch(big) {
      const P = this.p, E = this.e, K = this.k;
      if (P.st === 'ko') return;
      const guarded = P.st === 'guard' && P.block;
      if (big) {
        E.lastBig = true;
        if (guarded) {
          // the guard breaks
          this.broken += 1; this.blockedRow = 0;
          this.spark('crack', P, true); S.sfx('crack'); this.freeze = 0.12; this.shake = 7; this.cheer = Math.max(this.cheer, 0.6);
          if (this.hurt(P, D_BREAK + K.dmg)) return;
          this.set(P, 'stun', P_BROKEN); P.block = false; this.push(P, 150); this.mid = clamp(this.mid - 12, -SIDE, SIDE); E.follow = 2;
          if (!seen.big && !S.fixed) { seen.big = true; this.say('THE BIG ONE BREAKS A GUARD.|HIT HIM FIRST!', 3); }
        } else {
          this.spark('hit', P, true); S.sfx('big'); this.freeze = 0.14; this.shake = 9; this.cheer = Math.max(this.cheer, 0.8);
          if (this.hurt(P, D_BIG + K.dmg)) return;
          this.set(P, 'floored', P_FLOORED); this.push(P, 300); this.mid = clamp(this.mid - 20, -SIDE, SIDE); this.buf = 0; P.combo = 0;
        }
        return;
      }
      const last = E.left === 0;
      if (guarded) {
        this.blocks += 1; P.guardT = this.t; this.push(P, 34); this.spark('guard', P); S.sfx('guard');
        if (last) {
          this.blockedRow += 1;
          if (E.stagger) { this.set(E, 'recoil', K.open); this.push(E, 60); if (!S.fixed && (seen.open += 1) <= 3) this.say('HE IS OPEN. PUNCH!', 0.8); }
        }
        return;
      }
      this.spark('hit', P, E.kind === 'cross'); S.sfx(E.kind === 'cross' ? 'hook' : 'jab'); this.freeze = 0.05; this.shake = 3; this.cheer = Math.max(this.cheer, 0.3);
      if (this.hurt(P, (E.kind === 'cross' ? D_CROSS : D_JAB) + K.dmg)) return;
      const rest = P.st === 'stun' ? P.dur - P.t : 0;
      this.set(P, rest > P_HIT ? 'stun' : 'hit', Math.max(P_HIT, rest)); this.push(P, 80); this.mid = clamp(this.mid - 5, -SIDE, SIDE); this.buf = 0; P.combo = 0;
    }

    // ---------- what he does next ----------
    choose() {
      const P = this.p, E = this.e, K = this.k, R = this.rand;
      if (E.follow > 0) { this.series(E.follow); E.follow = 0; return; }
      if (E.first) { E.first = false; this.series(2); return; }      // the fight always opens with two quick punches
      let big = this.blockedRow >= 1 ? 0.3 + 0.2 * this.blockedRow : this.heldT > 0.5 ? 0.22 : 0.05;
      if (E.lastBig) big *= 0.5;
      if (E.hp < 50) big += 0.08;
      if (R() < Math.min(0.85, big)) {
        const fury = E.hp < 25 ? 0.14 : E.hp < 50 ? 0.07 : 0;
        this.set(E, 'windup', K.wind - fury); S.sfx('wind'); if (!S.fixed && (seen.winds += 1) <= 3) this.say('HIT HIM NOW!', 0.9);
      } else this.series(1 + Math.floor(R() * K.most));
    }
    series(n) {
      const E = this.e, K = this.k;
      E.left = n - 1; E.lastBig = false; E.stagger = this.rand() >= K.plain; E.hand = 0;
      this.set(E, 'punch', E.left ? K.next : E_LAST, E.left ? 'jab' : 'cross');
    }
    restGap() { const K = this.k, E = this.e, f = E.hp < 25 ? 0.6 : E.hp < 50 ? 0.78 : 1; return (K.gap0 + this.rand() * (K.gap1 - K.gap0)) * f; }

    // ---------- one step ----------
    update(time, delta) {
      const real = Math.min(delta / 1000, 1 / 30), P = this.p, E = this.e, K = this.k;
      S.input.update();
      this.fx.forEach((q) => { q.a += real; }); this.fx = this.fx.filter((q) => q.a < q.life);
      this.shake = Math.max(0, this.shake - real * 26); this.cheer = Math.max(0, this.cheer - real * 0.9);
      if (this.msg && (this.msg.t -= real) <= 0) this.msg = null;
      [P, E].forEach((f) => { f.lag = Math.max(f.hp, f.lag - real * 26); });
      const enter = this.keys && this.keys.ENTER.isDown;
      if (this.state === 'ready') { this.t += real; if (S.input.pressed || enter) { this.state = 'playing'; started = true; S.sfx('bell'); } return; }

      // the buttons
      let block = false;
      if (S.fixed) {
        const v = S.input._virtual || {};
        block = !!(v.left || v.block);
        if (S.input.pressed || v.punch) this.buf = BUF;
      } else {
        const Kb = this.keys;
        block = !!(Kb && (Kb.A.isDown || Kb.S.isDown || Kb.LEFT.isDown || Kb.DOWN.isDown || Kb.SHIFT.isDown));
        this.input.manager.pointers.forEach((ptr) => { if (ptr && ptr.isDown && ptr.x / RES < 180) block = true; });
      }
      this.touchBlock = block;

      if (this.freeze > 0) { this.freeze -= real; return; }      // a hit holds the picture still for a moment
      let dt = real;
      if (this.slow > 0) { this.slow -= real; dt = real * 0.3; }
      this.t += dt;
      [P, E].forEach((f) => { f.t += dt; if (f.st === 'ko') f.vx -= f.vx * 5 * dt; else f.vx -= (f.x * 60 + f.vx * 11) * dt; f.x += f.vx * dt; });

      if (this.state !== 'playing') {
        this.endT += real;
        if (this.endT > 1.7 && (S.input.pressed || enter)) this.scene.restart();
        return;
      }
      if (this.wait > 0) { this.wait -= dt; this.buf = 0; return; }
      this.buf = Math.max(0, this.buf - dt); this.comboT -= dt;
      this.heldT = block && P.st === 'guard' ? this.heldT + dt : 0;

      // ---- you ----
      if (P.st === 'guard') {
        P.block = block;
        if (this.comboT <= 0) P.combo = 0;
        if (this.buf > 0) this.throwPunch();
      } else if (P.st === 'punch') {
        P.block = false;
        if (!P.done && P.t >= P_START) { P.done = true; this.yourPunch(); }
        if (P.st === 'punch') {
          if (P.landed && this.buf > 0 && P.t >= P_START + P_CHAIN && P.combo > 0) this.throwPunch();
          else if (P.t >= P.dur) this.set(P, 'guard');
        }
      } else if (P.st !== 'ko' && P.st !== 'win') {
        P.block = false;
        if (P.t >= P.dur) { this.set(P, 'guard'); P.block = block; }
      }
      if (this.state !== 'playing') return;

      // ---- him ----
      if (E.st === 'guard') {
        if (E.counter > 0) { if ((E.counter -= dt) <= 0) { E.counter = 0; this.series(1); } }
        else if ((E.gap -= dt) <= 0) this.choose();
      } else if (E.st === 'punch') {
        if (!E.done && E.t >= K.tell) { E.done = true; this.hisPunch(false); }
        if (E.st === 'punch' && E.t >= E.dur) {
          if (E.left > 0) { E.left -= 1; E.hand = 1 - E.hand; this.set(E, 'punch', E.left ? K.next : E_LAST, E.left ? 'jab' : 'cross'); }
          else { this.set(E, 'guard'); E.gap = this.restGap(); }
        }
      } else if (E.st === 'windup') {
        if (E.t >= E.dur) { this.set(E, 'swing', E_SWING + E_AFTER); S.sfx('swish'); }
      } else if (E.st === 'swing') {
        if (!E.done && E.t >= E_SWING) { E.done = true; this.hisPunch(true); }
        if (E.st === 'swing' && E.t >= E.dur) { this.set(E, 'guard'); E.gap = E.follow ? 0 : this.restGap(); }
      } else if (E.st !== 'ko' && E.st !== 'win') {
        if (E.t >= E.dur) { this.set(E, 'guard'); E.gap = 0.35 + this.rand() * 0.4; }
      }
    }

    throwPunch() {
      const P = this.p, kind = P_ORDER[Math.min(2, P.combo)];
      this.buf = 0; P.hand = kind === 'jab' ? 0 : 1;
      this.set(P, 'punch', P_START + (kind === 'hook' ? P_REST + 0.12 : P_REST), kind); P.block = false;
      S.sfx('swish');
    }

    // ---------- test players ----------
    registerTools() {
      const P = this.p, E = this.e;
      const open = () => E.st === 'recoil' || E.st === 'stun' || E.st === 'hit';
      // a player who sees what happens `d` seconds late and taps about four times a second
      const person = (d, o) => {
        o = o || {}; let since = 9, n = 0, was = '', seenAt = 0;
        return () => {
          since += 1 / 60;
          if (E.st !== was) { was = E.st; seenAt = this.t; if (E.st === 'recoil' || E.st === 'stun' || E.st === 'windup') n = 0; }
          const noticed = this.t - seenAt >= d || (E.st === 'hit');
          let punch = false;
          const most = o.greedy ? 4 : 3;
          if (noticed && since >= (o.tap || 0.22) && n < most) {
            if (open() && (E.st !== 'hit' || n > 0)) punch = true;
            if (E.st === 'windup' && !o.sleepy) punch = true;
          }
          if (o.early && E.st === 'punch' && E.done && since >= 0.4) punch = true;      // swings back after every blocked punch, staggered or not
          if (punch) { since = 0; n += 1; }
          return { left: !o.open, punch };
        };
      };
      S.registerApi({
        observe: () => ({ t: +this.t.toFixed(2), you: P.st, he: E.st, hp: [P.hp, E.hp] }),
        status: () => ({ state: this.state, score: Math.round(this.landed) + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: {
          intended: person(0.05), person20: person(0.2), person30: person(0.3), person40: person(0.4), person50: person(0.5), person60: person(0.6),
          greedy: person(0.2, { greedy: true }), early: person(0.2, { early: true }), sleepy: person(0.25, { sleepy: true }), noguard: person(0.2, { open: true }),
          slowtap: person(0.3, { tap: 0.4 }), turtle: () => ({ left: true }),
        },
      });
    }

    draw() {
      if (S.mode === 'bot' || !this.game.context || !window.FFPixel) return;
      window.FFPixel.frame(this, this.game.context);
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Fight], backgroundColor: '#07060b' });
})();
