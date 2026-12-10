// FIST FIGHT (working name): a plain 1 vs 1 fist fight, seen from the side. Thomas, 7 Dec 2026:
// "needs to be a 1 vs 1 fist fight ... first it needs to be a simpel 1 vs 1 fist fight ... we will later add more things".
// Added on his "Let me walk" (7 Dec, 23:21): both men can step forward and back, and a punch only lands within reach.
//   - LEFT thumb, held still : guard up. A guard stops his quick punches.
//   - LEFT thumb, slid sideways : step back or step in (the guard is down while you walk).
//   - RIGHT thumb, tap : punch. Three in a row: jab, cross, hook.
// The whole fight in four sentences:
//   - His guard is up, so a punch thrown at it bounces off and he hits you back.
//   - He is OPEN when his last punch has bounced off your guard, when it has missed because you stepped back, and while he winds up his big punch.
//   - The big punch breaks a guard. Hit him before it comes, or step out of its way.
//   - Stepping back costs floor: with the edge of the screen behind you there is nowhere left to go.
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
  const E_RECOIL = 0.76;                                      // his last punch bounced off your guard: open this long (in the first fight)
  const E_MISS = 0.62, E_MISSBIG = 0.9;                       // his last punch, or the big one, hit nothing but air: open this long
  const E_HIT = 0.44, E_STUN = 0.95, E_REEL = 0.62;           // open while hit or stunned; after your hook he reels away, covered up
  const E_WIND = 0.8, E_SWING = 0.12, E_AFTER = 0.34;         // the big punch
  const P_HIT = 0.28, P_BROKEN = 0.9, P_FLOORED = 0.7;
  const D_JAB = 7, D_CROSS = 8, D_BREAK = 10, D_BIG = 24;
  // the floor: positions are measured from the middle of the screen
  const DIST = 84;                                            // how far apart they start, and where he likes to stand
  const REACH = 92;                                           // a punch lands if the two are no farther apart than this
  const NEAR = 70;                                            // nobody gets closer than this
  const EDGE = 96;                                            // the edge of the screen, for both
  const WALK = 60, E_WALK = 46, E_BACK = 36;                  // steps, in the same units per second
  const E_LUNGE = 50;                                         // he throws his weight in behind the big punch (110 until 10 Dec: with it, stepping back from the big punch, as the game teaches, failed 4 times in 10 in the first fight and nearly always from the third)
  const DRAG = 8;                                             // how fast a shove dies out
  const SLIDE = 24, FOLLOW = 32;                              // the left thumb: past SLIDE pixels sideways you walk (about 4.5 mm on a phone; 18 let a resting thumb that wanders 2 mm step 6% of the time); the centre follows a thumb that wanders

  S.defineSfx('jab', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.22 }, { type: 'sine', f0: 190, f1: 90, at: 0, dur: 0.08, vol: 0.26 }]);
  S.defineSfx('hook', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.32 }, { type: 'sine', f0: 150, f1: 50, at: 0, dur: 0.16, vol: 0.36 }]);
  S.defineSfx('big', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.4 }, { type: 'sine', f0: 120, f1: 36, at: 0, dur: 0.3, vol: 0.42 }]);
  S.defineSfx('guard', [{ type: 'triangle', f0: 460, f1: 300, at: 0, dur: 0.06, vol: 0.22 }, { type: 'noise', at: 0, dur: 0.035, vol: 0.14 }]);      // a blocked blow: a firm knock, high enough for a phone speaker
  S.defineSfx('crack', [{ type: 'square', f0: 520, f1: 130, at: 0, dur: 0.12, vol: 0.16 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.22 }]);
  S.defineSfx('wind', [{ type: 'sawtooth', f0: 150, f1: 340, at: 0, dur: 0.5, vol: 0.1 }, { type: 'triangle', f0: 300, f1: 680, at: 0, dur: 0.5, vol: 0.08 }]);      // the warning before his big punch: a rising growl a phone speaker can play
  S.defineSfx('swish', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.07 }]);
  S.defineSfx('bell', [0, 0.16].map((at) => ({ type: 'triangle', f0: 1320, f1: 1300, at, dur: 0.3, vol: 0.16 })));
  S.defineSfx('down', [{ type: 'sine', f0: 90, f1: 40, at: 0.08, dur: 0.3, vol: 0.34 }, { type: 'noise', at: 0.08, dur: 0.9, vol: 0.1 }]);      // a moment after the blow, so the two do not pile up
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: 0.5 + i * 0.1, dur: 0.22, vol: 0.12 })));      // after the boom
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 60, at: 0.5, dur: 0.7, vol: 0.12 }]);      // after the boom

  let current = null, started = false, level = 1, fights = 0;
  const seen = { open: 0, big: false, bounce: 0, winds: 0, miss: 0, far: 0 };      // how often each thing has been explained
  const hints = () => !S.fixed || !!window.__ffHints;      // the lines are for people; a test can ask for them (tools/dev/fighthints.py)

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
      // Each fight he is a little quicker and hits a little harder. The two times that decide a fight are how long he stays open
      // after your guard has stopped his last punch (open) and how long he winds up the big punch (wind). Since 10 Dec 2026 each
      // fight takes a quarter off what is left above a floor, so the steps get smaller (before: 0.05 and 0.06 s a fight, down to
      // a floor reached in fight 5 or 6, and 0.07 / 0.14 s off the wind-up when he is hurt, whatever its length).
      // Measured with players who react late at random (tools/dev/fightfeel.py, 100 fights each): one who answers after about
      // 0.6 s won 12 of 100 second fights before and wins 91 now; one of 0.4 s meets his first hard fight in fight 5 or 6 (was 4 or 5).
      const L = level - 1, sh = Math.pow(0.75, L);
      this.k = {
        tell: Math.max(0.26, E_TELL - 0.02 * L), next: Math.max(0.36, E_NEXT - 0.025 * L),
        wind: 0.36 + (E_WIND - 0.36) * sh,      // 0.80, 0.69, 0.61, 0.55, 0.50, 0.46, 0.44, 0.42 ... 0.36
        open: 0.34 + (E_RECOIL - 0.34) * sh,      // 0.76, 0.66, 0.58, 0.52, 0.47, 0.44, 0.41, 0.40 ... 0.34
        furyK: [0.92, 0.84], fury: [0, 0],      // hurt, he winds up sooner: a share of the time
        gap0: Math.max(0.3, 0.5 - 0.05 * L), gap1: Math.max(0.6, 1.05 - 0.1 * L),      // how long he waits between two things (before: 0.6-1.25 s in the first fight)
        rest: [0.3, 0.6],      // and after he has been hit or has staggered (before: 0.35-0.75 s)
        most: Math.min(4, 3 + (L > 1 ? 1 : 0)), dmg: Math.min(4, L),
        plain: Math.min(0.5, 0.12 * L),      // how often a string of punches ends without a stagger (never in the first fight)
        walk: Math.min(58, E_WALK + 3 * L),
        miss: E_MISS, missBig: E_MISSBIG,
        first: L ? 0 : 2,      // the first fight opens with two quick punches (it teaches the guard); later ones with whatever he likes
        lenient: true,      // what you threw it at counts (see yourPunch); false is the rule before 10 Dec, for tests
      };
      this.num = { reach: REACH, dist: DIST, edge: EDGE };
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0; this.why = '';
      this.wait = S.fixed ? 0 : 1.15;      // the bell, then it starts
      const man = (side) => ({ side, hp: HP, lag: HP, st: 'guard', t: 0, dur: 0, kind: '', block: false, done: false, landed: false, saw: false, pos: side * DIST / 2, vel: 0, walk: 0, combo: 0, hurt: -9, guardT: -9 });
      this.p = man(-1); this.e = man(1);
      this.e.gap = 0.9; this.e.left = 0; this.e.counter = 0; this.e.stagger = true; this.e.first = true; this.e.lastBig = false; this.e.follow = 0; this.e.missed = false; this.e.chase = false;
      this.buf = 0; this.comboT = 0; this.blockedRow = 0; this.heldT = 0;
      this.fx = []; this.shake = 0; this.freeze = 0; this.slow = 0; this.msg = null; this.count = 0; this.countT = -9;
      this.landed = 0; this.taken = 0; this.blocks = 0; this.bounced = 0; this.cuts = 0; this.broken = 0; this.dodged = 0; this.air = 0;
      this.note = null; this.ctl = { guard: false, move: 0 }; this.touchPunch = -9; this.lp = null; this.lx = 0;
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('A,D,S,LEFT,RIGHT,DOWN,SHIFT,ENTER') : null;
      if (!S.fixed && this.input.keyboard) {
        ['SPACE', 'J', 'K', 'L', 'UP', 'W'].forEach((c) => { this.input.keyboard.off('keydown-' + c); this.input.keyboard.on('keydown-' + c, (ev) => { if (!ev.repeat) this.tapPunch(); }); });
      }
      while (this.input.manager.pointersTotal < 3) this.input.addPointer(1);
      this.input.off('pointerdown');
      this.input.on('pointerdown', (ptr) => {
        if (ptr.x / RES >= 180) this.tapPunch();
        else if (!this.lp) { this.lp = ptr; this.lx = ptr.x / RES; }
      });
      S.bindInput(this);
      // the tap that starts the next fight may already be the left thumb
      const ap = this.input.activePointer;
      if (!S.fixed && started && ap && ap.isDown && ap.x / RES < 180) { this.lp = ap; this.lx = ap.x / RES; }
      if (!window.__ffMenu) { window.__ffMenu = true; window.addEventListener('contextmenu', (ev) => ev.preventDefault()); }      // a long hold on the guard must not open a menu
      this.registerTools();
      if (this.state === 'playing' && !S.fixed) S.sfx('bell');
    }

    tapPunch() { if (this.state === 'playing' && this.wait <= 0) { this.buf = BUF; this.touchPunch = this.t; } }
    say(text, secs, untilHit) { this.msg = { text, t: secs || 2.2, life: secs || 2.2, untilHit: !!untilHit }; }      // untilHit: a line that asks for a punch goes once the punch lands
    spark(type, who, big) { this.fx.push({ type, side: who.side, a: 0, life: type === 'ko' ? 1.2 : big ? 0.42 : 0.3, big: !!big, seed: Math.floor(this.rand() * 1000) }); }
    set(f, st, dur, kind) { f.st = st; f.t = 0; f.dur = dur || 0; f.kind = kind || ''; f.done = false; f.landed = false; }
    push(f, v) { f.vel += v * f.side; }      // a shove away from the other man
    gap() { return this.e.pos - this.p.pos; }
    // a punch that lands carries you after him, so the next one is still in reach (shove: how hard he is knocked away)
    follow(shove) { const far = this.gap() + shove / DRAG - (DIST + 2); if (far > 0) this.push(this.p, -far * DRAG); }

    hurt(f, dmg) {
      f.hp = Math.max(0, f.hp - dmg); f.hurt = this.t;
      if (f === this.e) this.landed += dmg; else this.taken += dmg;
      if (f.hp > 0) return false;
      // knocked out
      const w = f === this.e ? this.p : this.e;
      this.set(f, 'ko', 99); f.block = false; this.push(f, 70);
      this.set(w, 'win', 99); w.block = false;
      this.state = f === this.e ? 'won' : 'lost'; this.endT = 0; this.freeze = 0.3; this.slow = 1.1; this.shake = 9;
      this.spark('ko', f, true); S.sfx('down'); S.sfx(this.state);
      if (this.state === 'won') { if (!S.fixed) level += 1; } else this.why = this.cause();
      return true;
    }
    cause() {
      if (this.bounced >= 4 && this.bounced * 8 >= this.taken * 0.4) return 'HIS GUARD WAS UP.|WAIT UNTIL HE STAGGERS.';
      if (this.broken >= 2) return 'THE BIG PUNCH BREAKS A GUARD.|HIT HIM FIRST OR STEP BACK.';
      if (this.blocks < 3 && this.dodged < 3) return 'HOLD THE LEFT THUMB STILL|TO KEEP YOUR GUARD UP.';
      return 'BLOCK OR STEP BACK,|THEN HIT HIM.';
    }

    // ---------- your punch arrives ----------
    yourPunch() {
      const P = this.p, E = this.e, K = this.k, kind = P.kind;
      if (E.st === 'ko') return;
      if (this.gap() > REACH) {      // too far away: it hits air
        P.combo = 0; this.air += 1; this.note = { who: -1, t: this.t };
        if (hints() && E.st !== 'reel' && (seen.far += 1) <= 2) this.say('TOO FAR. STEP IN FIRST.', 1.4);
        return;
      }
      // What you threw it at counts (10 Dec 2026): a punch thrown while he was open still lands if he covers up in the tenth of a
      // second it takes to arrive, and one thrown into his wind-up gets there before the big punch does. Before, both bounced off
      // (and he hit back, or the big punch landed on you): people who react late were hit only for that tenth of a second.
      const caught = K.lenient && P.saw && (E.st === 'guard' || (E.st === 'swing' && !E.done));
      if (!this.isOpen() && !caught) {
        // thrown after his big swing began: it is too late to stop it and it does nothing (his punch lands on you a moment later).
        // Until 10 Dec this counted as a punch on his guard: the knock of a block, and the line HIS GUARD IS UP, with no guard up.
        if (E.st === 'swing') { P.combo = 0; return; }
        // it bounces off his guard and he answers
        this.set(P, 'recoil', P_RECOIL); P.combo = 0; this.buf = 0; this.bounced += 1;
        E.guardT = this.t; this.push(E, 12); this.push(P, 32);
        if (E.st === 'guard') E.counter = E_COUNTER;
        this.spark('guard', E); S.sfx('guard');
        if (hints() && (seen.bounce += 1) <= 2) this.say('HIS GUARD IS UP. WAIT.', 1.6);
        return;
      }
      const cut = E.st === 'windup' || E.st === 'swing';
      P.landed = true; P.combo += 1; this.comboT = 0.7; this.blockedRow = 0;
      if (this.msg && this.msg.untilHit) this.msg = null;      // done what it asked: the line makes way for what the punch did (COUNTER!)
      this.count = cut || this.t - this.countT > 0.8 ? 1 : this.count + 1; this.countT = this.t;
      const last = kind === 'hook';
      if (this.hurt(E, P_DMG[kind] + (cut ? 3 : 0))) { this.spark('hit', E, true); S.sfx('big'); return; }
      if (cut) { this.set(E, 'stun', E_STUN); this.cuts += 1; this.push(E, 60); this.follow(60); this.freeze = 0.09; this.shake = 4; this.spark('hit', E, true); S.sfx('hook'); E.left = 0; }
      else if (last) { this.set(E, 'reel', E_REEL); this.push(E, 190); this.freeze = 0.1; this.shake = 6; this.spark('hit', E, true); S.sfx('hook'); P.combo = 0; }
      else { const rest = E.st === 'stun' ? E.dur - E.t : 0; this.set(E, 'hit', Math.max(E_HIT, rest)); this.push(E, 30); this.follow(30); this.freeze = 0.05; this.shake = 2; this.spark('hit', E); S.sfx('jab'); }
      E.counter = 0;
    }

    // ---------- his punch arrives ----------
    hisPunch(big) {
      const P = this.p, E = this.e, K = this.k;
      if (P.st === 'ko') return;
      const last = big || E.left === 0;
      if (this.gap() > REACH) {
        // you are not there: it hits air, and a man who misses his last punch is open
        this.dodged += 1; E.missed = true; this.note = { who: 1, t: this.t };
        if (big) E.lastBig = true;
        if (last) {
          this.set(E, 'miss', big ? K.missBig : K.miss, big ? 'big' : ''); this.blockedRow = 0;
          if (hints() && (seen.miss += 1) <= 3) this.say('HE MISSED. STEP IN, HIT!', 1, true);
        }
        return;
      }
      const guarded = P.st === 'guard' && P.block;
      if (big) {
        E.lastBig = true;
        if (guarded) {
          // the guard breaks
          this.broken += 1; this.blockedRow = 0;
          this.spark('crack', P, true); S.sfx('crack'); this.freeze = 0.12; this.shake = 7;
          if (this.hurt(P, D_BREAK + K.dmg)) return;
          this.set(P, 'stun', P_BROKEN); P.block = false; this.push(P, 110); E.follow = 2;
          if (!seen.big && hints()) { seen.big = true; this.say('THE BIG ONE BREAKS A GUARD.|HIT HIM FIRST, OR STEP BACK', 3); }
        } else {
          this.spark('hit', P, true); S.sfx('big'); this.freeze = 0.14; this.shake = 9;
          if (this.hurt(P, D_BIG + K.dmg)) return;
          this.set(P, 'floored', P_FLOORED); this.push(P, 220); this.buf = 0; P.combo = 0;
        }
        return;
      }
      if (guarded) {
        this.blocks += 1; P.guardT = this.t; this.spark('guard', P); S.sfx('guard');
        if (last) {
          this.blockedRow += 1;
          if (E.stagger) { this.set(E, 'recoil', K.open); this.push(E, 30); if (hints() && (seen.open += 1) <= 3) this.say('HE IS OPEN. PUNCH!', 0.8, true); }
        }
        return;
      }
      this.spark('hit', P, E.kind === 'cross'); S.sfx(E.kind === 'cross' ? 'hook' : 'jab'); this.freeze = 0.05; this.shake = 3;
      if (this.hurt(P, (E.kind === 'cross' ? D_CROSS : D_JAB) + K.dmg)) return;
      const rest = P.st === 'stun' ? P.dur - P.t : 0;
      this.set(P, rest > P_HIT ? 'stun' : 'hit', Math.max(P_HIT, rest)); this.push(P, 40); this.buf = 0; P.combo = 0;
    }

    // ---------- what he does next ----------
    choose() {
      const E = this.e, K = this.k, R = this.rand;
      if (E.follow > 0) { this.series(E.follow); E.follow = 0; return; }
      if (E.first) { E.first = false; if (K.first) { this.series(K.first); return; } }      // the first fight always opens with two quick punches
      let big = this.blockedRow >= 1 ? 0.3 + 0.2 * this.blockedRow : this.heldT > 0.5 ? 0.22 : 0.05;
      if (E.lastBig) big *= 0.5;
      if (E.hp < 50) big += 0.08;
      if (R() < Math.min(0.85, big)) {
        const h = E.hp < 25 ? 1 : E.hp < 50 ? 0 : -1;      // hurt, he swings sooner
        this.set(E, 'windup', h < 0 ? K.wind : K.wind * K.furyK[h] - K.fury[h]); S.sfx('wind'); if (hints() && (seen.winds += 1) <= 3) this.say('HIT HIM NOW!', 0.9, true);
      } else this.series(1 + Math.floor(R() * K.most));
    }
    series(n) {
      const E = this.e, K = this.k;
      E.left = n - 1; E.lastBig = false; E.stagger = this.rand() >= K.plain; E.missed = false; E.chase = false;
      this.set(E, 'punch', E.left ? K.next : E_LAST, E.left ? 'jab' : 'cross');
    }
    restGap() { const K = this.k, E = this.e, f = E.hp < 25 ? 0.6 : E.hp < 50 ? 0.78 : 1; return (K.gap0 + this.rand() * (K.gap1 - K.gap0)) * f; }

    // ---------- one step ----------
    update(time, delta) {
      const real = Math.min(delta / 1000, 1 / 30), P = this.p, E = this.e, K = this.k;
      S.input.update();
      this.fx.forEach((q) => { q.a += real; }); this.fx = this.fx.filter((q) => q.a < q.life);
      this.shake = Math.max(0, this.shake - real * 26);
      if (this.msg && (this.msg.t -= real) <= 0) this.msg = null;
      [P, E].forEach((f) => { f.lag = Math.max(f.hp, f.lag - real * 26); });
      const enter = this.keys && this.keys.ENTER.isDown;
      if (this.state === 'ready') { this.t += real; if (S.input.pressed || enter) { this.state = 'playing'; started = true; S.sfx('bell'); } return; }

      // the buttons: guard (thumb held still), move (-1 back, +1 in), punch (a tap)
      let block = false, move = 0;
      if (S.fixed) {
        const v = S.input._virtual || {};
        block = !!v.block; move = clamp((v.mx || 0) + (v.right ? 1 : 0) - (v.left ? 1 : 0), -1, 1);
        if (S.input.pressed || v.punch) this.buf = BUF;
      } else {
        const Kb = this.keys;
        if (Kb) { block = Kb.S.isDown || Kb.DOWN.isDown || Kb.SHIFT.isDown; move = (Kb.D.isDown || Kb.RIGHT.isDown ? 1 : 0) - (Kb.A.isDown || Kb.LEFT.isDown ? 1 : 0); }
        if (this.lp && !this.lp.isDown) this.lp = null;
        if (this.lp) {
          const x = this.lp.x / RES; let dx = x - this.lx;
          if (Math.abs(dx) > FOLLOW) { this.lx = x - Math.sign(dx) * FOLLOW; dx = Math.sign(dx) * FOLLOW; }
          if (Math.abs(dx) > SLIDE) move = Math.sign(dx);
          else { block = true; this.lx += dx * Math.min(1, real * 1.5); }      // a thumb that drifts slowly stays a guard
        }
      }
      if (move) block = false;
      this.ctl.guard = block; this.ctl.move = move;

      if (this.freeze > 0) { this.freeze -= real; return; }      // a hit holds the picture still for a moment
      let dt = real;
      if (this.slow > 0) { this.slow -= real; dt = real * 0.3; }
      this.t += dt;
      // shoves die out; nobody leaves the screen, nobody stands inside the other
      [P, E].forEach((f) => { f.t += dt; f.vel -= f.vel * Math.min(1, DRAG * dt); f.pos = clamp(f.pos + f.vel * dt, -EDGE, EDGE); f.walk = 0; });
      if (this.gap() < NEAR) {
        const m = (NEAR - this.gap()) / 2; P.pos -= m; E.pos += m;
        if (P.pos < -EDGE) { E.pos += -EDGE - P.pos; P.pos = -EDGE; }
        if (E.pos > EDGE) { P.pos -= E.pos - EDGE; E.pos = EDGE; }
      }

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
        else if (move) { const to = clamp(P.pos + move * WALK * dt, -EDGE, E.pos - NEAR); P.walk = (to - P.pos) / dt; P.pos = to; }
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
      const step = (v) => { const to = clamp(E.pos + v * dt, P.pos + NEAR, EDGE); E.walk = (to - E.pos) / dt; E.pos = to; };
      const D = this.gap();
      if (E.st === 'guard') {
        if (E.counter > 0) { if ((E.counter -= dt) <= 0) { E.counter = 0; this.series(1); E.chase = true; } }
        else {
          E.gap -= dt;
          // he comes to you, and keeps his distance
          if (D > DIST + 4) step(-K.walk); else if (D < DIST - 6) step(E_BACK);
          if (E.gap <= 0 && D <= REACH - 2) this.choose();
        }
      } else if (E.st === 'punch') {
        if (!E.done && E.t >= K.tell) { E.done = true; this.hisPunch(false); }
        if (E.st === 'punch') {
          // between two punches of a string he closes up again; the punch that answers yours on his guard comes after you
          if (D > DIST + 2 && ((E.done && E.left > 0) || (E.chase && !E.done))) step(-K.walk * 1.5);
          if (E.t >= E.dur) {
            if (E.left > 0) { E.left -= 1; E.missed = false; this.set(E, 'punch', E.left ? K.next : E_LAST, E.left ? 'jab' : 'cross'); }
            else { this.set(E, 'guard'); E.gap = this.restGap(); }
          }
        }
      } else if (E.st === 'windup') {
        if (E.t >= E.dur) { this.set(E, 'swing', E_SWING + E_AFTER); S.sfx('swish'); }
      } else if (E.st === 'swing') {
        if (!E.done) step(-E_LUNGE);
        if (!E.done && E.t >= E_SWING) { E.done = true; this.hisPunch(true); }
        if (E.st === 'swing' && E.t >= E.dur) { this.set(E, 'guard'); E.gap = E.follow ? 0 : this.restGap(); }
      } else if (E.st !== 'ko' && E.st !== 'win') {
        if (E.t >= E.dur) { this.set(E, 'guard'); E.gap = K.rest[0] + this.rand() * (K.rest[1] - K.rest[0]); }
      }
    }

    isOpen() { const st = this.e.st; return st === 'recoil' || st === 'miss' || st === 'stun' || st === 'hit' || st === 'windup'; }
    throwPunch() {
      const P = this.p, kind = P_ORDER[Math.min(2, P.combo)];
      this.buf = 0;
      this.set(P, 'punch', P_START + (kind === 'hook' ? P_REST + 0.12 : P_REST), kind); P.block = false;
      P.saw = this.isOpen();      // what you threw it at counts (see yourPunch)
      S.sfx('swish');
    }

    // ---------- test players ----------
    registerTools() {
      const P = this.p, E = this.e;
      // A player who answers what he does `d` seconds after it happens and taps about four times a second.
      // He makes up his mind a moment before the thumb comes down (MOTOR), and then the tap comes whatever has happened since: so
      // an opening that closes in that moment gets a late punch, as with a person. A combo is one burst of taps; he stops when
      // thrown back or hit, or when the man in front of him is no longer open.
      // o.dodge: steps back from the big punch instead of hitting him first; o.slip: also steps back from quick punches.
      const MOTOR = 0.12;
      const person = (d, o) => {
        o = o || {}; let since = 9, was = '', seenAt = 0, pend = false, burst = 0, nextAt = 0, first = false, away = false;
        return () => {
          since += 1 / 60;
          const t = this.t, D = this.gap();
          if (E.st !== was) {
            if (!(was === 'windup' && E.st === 'swing')) away = false;
            was = E.st; seenAt = t;
            pend = E.st === 'recoil' || E.st === 'miss' || E.st === 'windup' || (E.st === 'stun' && burst === 0);
          }
          const noticed = t - seenAt >= d;
          let punch = false, mx = 0, block = !o.open;
          if (pend && t - seenAt >= Math.max(0, d - MOTOR)) {
            pend = false;
            if (!(E.st === 'windup' && (o.sleepy || o.dodge))) { burst = o.greedy ? 4 : 3; nextAt = seenAt + d; first = true; }
          }
          if (burst > 0 && t >= nextAt) {
            if (P.st !== 'guard' && P.st !== 'punch') burst = 0;      // thrown back, or hit
            else if (since >= (o.tap || 0.22)) {      // time for the next tap: by now he has seen what the last one did
              if (!first && !this.isOpen() && !(o.greedy && burst === 1)) burst = 0;      // he has covered up
              else if (D > REACH - 1 && this.isOpen()) { mx = 1; block = false; }      // a step in first
              else { punch = true; burst -= 1; first = false; }
            }
          }
          // once he has started stepping away from the big punch he keeps going until it has come
          if (o.dodge && ((noticed && E.st === 'windup') || (away && E.st === 'swing' && !E.done))) { away = true; mx = -1; block = false; punch = false; }
          if (noticed && o.slip && E.st === 'punch' && !E.done && !E.chase && P.pos > -EDGE + 10) { mx = -1; block = false; punch = false; }
          // swings back after every blocked punch, staggered or not
          if (o.early && E.st === 'punch' && E.done && since >= 0.4 && D <= REACH) punch = true;
          if (punch) since = 0;
          return { block, punch, mx };
        };
      };
      S.registerApi({
        observe: () => ({ t: +this.t.toFixed(2), you: P.st, he: E.st, hp: [P.hp, E.hp], gap: Math.round(this.gap()) }),
        status: () => ({ state: this.state, score: Math.round(this.landed) + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: {
          intended: person(0.05), person20: person(0.2), person30: person(0.3), person40: person(0.4), person50: person(0.5), person60: person(0.6),
          greedy: person(0.2, { greedy: true }), early: person(0.2, { early: true }), sleepy: person(0.25, { sleepy: true }), noguard: person(0.2, { open: true }),
          slowtap: person(0.3, { tap: 0.4 }),
          dodger: person(0.05, { dodge: true }), dodge30: person(0.3, { dodge: true }), dodge50: person(0.5, { dodge: true }),
          slipper: person(0.05, { dodge: true, slip: true }), slip20: person(0.2, { dodge: true, slip: true }), slip30: person(0.3, { dodge: true, slip: true }),
          slipopen: person(0.2, { dodge: true, slip: true, open: true }),
          turtle: () => ({ block: true }),
          runner: () => ({ mx: -1 }), rusher: (o, f) => ({ mx: 1, punch: f % 20 === 0 }), backmash: (o, f) => ({ mx: -1, punch: f % 15 === 0 }),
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
