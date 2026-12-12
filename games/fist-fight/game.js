// FIST FIGHT (working name): a plain 1 vs 1 fist fight, seen from the side. Thomas, 7 Dec 2026:
// "needs to be a 1 vs 1 fist fight ... first it needs to be a simpel 1 vs 1 fist fight ... we will later add more things".
// Added on his "Let me walk" (7 Dec, 23:21): both men can step forward and back, and a punch only lands within reach.
// Since version 14 (10 Dec 2026, "also make the fightin equal of the bot and player", card answer "Same moves, rules, strength")
// both men fight by the same rules, with the same buttons, health and blows. The computer's man is played by a mind that sees you
// late and presses the same two thumbs you do (think() below); from fight to fight only that mind gets better.
//   - LEFT thumb, held still : guard up. A guard stops quick punches, but it tires while it is up and with every punch it stops.
//   - LEFT thumb, slid sideways : step back or step in (since version 14 the guard stays up while you step: the thumb is still down).
//   - RIGHT thumb, tap : punch. Three in a row: jab, cross, hook.
//   - RIGHT thumb, held and let go : the big punch. It breaks a guard; a punch while it is drawn back stops it.
// Since version 15 (10 Dec 2026, "I don't like the fact that you out of balance when you hit sombodys guard", card answer
// "Blocked, his guard tires") a punch that meets a guard simply stops there, and the man who threw it can punch again at once.
// The whole fight in four sentences, for both men:
//   - A punch that meets a guard stops there, and tires it: a string of punches wears a guard down. The man punching is open
//     while he punches (so hit back between his punches, or step out of reach); so is a man who hits air, and one drawing back the big punch.
//   - A guard held up too long, or one that stops too many punches, is spent: it stays down until it has rested.
//   - The big punch breaks a guard. Hit the man first, or step out of its way.
//   - Stepping back costs floor: with the edge of the screen behind you there is nowhere left to go.
// The picture is drawn by pixel.js (window.FFPixel). Rules and picture are kept apart: pixel.js only reads.
(function () {
  'use strict';
  const S = window.Studio, RES = 1;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the numbers: the same for both men ----------
  const HP = 100;
  const T_TAP = 0.2;                                          // the right thumb: up again sooner than this, a quick punch; held longer, the big punch is drawn back
  const P_START = 0.10, P_REST = 0.16, P_CHAIN = 0.10;        // a quick punch lands P_START after the thumb comes up, then rests; after a hit the next may start P_CHAIN after it landed
  const BUF = 0.2;                                            // a tap is remembered this long
  const DMG = { jab: 6, cross: 7, hook: 10, counter: 4, big: 24, break: 6 }, ORDER = ['jab', 'cross', 'hook'];      // (a broken guard costs little in itself: what follows it costs)
  const MISS = 0.4, MISS_BIG = 0.9;                        // a punch that hit air: open this long
  const HIT = 0.4, STUN = 0.9, BROKEN = 0.6, REEL = 0.62, FLOORED = 0.7;      // open while hit, stunned (the big punch stopped by a punch) or broken (a guard broken: time for quick punches, not for another big one); after a hook he reels away, covered up
  const WIND_MIN = 0.45, WIND_MAX = 1.2;                       // the big punch is drawn back at least this long (let go sooner: it waits), at most this long (then it goes)
  const SWING = 0.12, AFTER = 0.34;                           // it lands SWING after it goes, then takes AFTER to come back
  // the guard tires: what a second of holding it up costs, what a punch it stops costs, what the big punch on it costs,
  // what a second with it down gives back, and how far a spent guard must rest before it comes up again
  const G_HOLD = 0.1, G_BLOCK = 0.12, G_BREAK = 0.3, G_REST = 0.3, G_UP = 0.35;
  // the floor: positions are measured from the middle of the screen
  const DIST = 84;                                            // how far apart they start
  const REACH = 92;                                           // a punch lands if the two are no farther apart than this
  const NEAR = 70;                                            // nobody gets closer than this
  const EDGE = 96;                                            // the edge of the screen, for both
  const WALK = 60;                                            // a step, in the same units per second
  const LUNGE = 50;                                           // the big punch carries the man's weight in behind it
  const DRAG = 8;                                             // how fast a shove dies out
  const SLIDE = 24, FOLLOW = 32;                              // the left thumb: past SLIDE pixels sideways you walk (about 4.5 mm on a phone); the centre follows a thumb that wanders

  S.defineSfx('jab', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.22 }, { type: 'sine', f0: 190, f1: 90, at: 0, dur: 0.08, vol: 0.26 }]);
  S.defineSfx('hook', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.32 }, { type: 'sine', f0: 150, f1: 50, at: 0, dur: 0.16, vol: 0.36 }]);
  S.defineSfx('big', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.4 }, { type: 'sine', f0: 120, f1: 36, at: 0, dur: 0.3, vol: 0.42 }]);
  S.defineSfx('guard', [{ type: 'triangle', f0: 460, f1: 300, at: 0, dur: 0.06, vol: 0.22 }, { type: 'noise', at: 0, dur: 0.035, vol: 0.14 }]);      // a blocked blow: a firm knock, high enough for a phone speaker
  S.defineSfx('crack', [{ type: 'square', f0: 520, f1: 130, at: 0, dur: 0.12, vol: 0.16 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.22 }]);
  S.defineSfx('wind', [{ type: 'sawtooth', f0: 150, f1: 340, at: 0, dur: 0.5, vol: 0.1 }, { type: 'triangle', f0: 300, f1: 680, at: 0, dur: 0.5, vol: 0.08 }]);      // the warning before a big punch: a rising growl a phone speaker can play
  S.defineSfx('swish', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.07 }]);
  S.defineSfx('spent', [{ type: 'triangle', f0: 300, f1: 140, at: 0, dur: 0.22, vol: 0.12 }]);      // a guard gives out
  S.defineSfx('bell', [0, 0.16].map((at) => ({ type: 'triangle', f0: 1320, f1: 1300, at, dur: 0.3, vol: 0.16 })));
  S.defineSfx('down', [{ type: 'sine', f0: 90, f1: 40, at: 0.08, dur: 0.3, vol: 0.34 }, { type: 'noise', at: 0.08, dur: 0.9, vol: 0.1 }]);      // a moment after the blow, so the two do not pile up
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: 0.5 + i * 0.1, dur: 0.22, vol: 0.12 })));      // after the boom
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 60, at: 0.5, dur: 0.7, vol: 0.12 }]);      // after the boom

  let current = null, started = false, level = 1, fights = 0;
  const seen = { back: 0, big: false, bounce: 0, winds: 0, miss: 0, far: 0, tired: 0, spent: 0, down: 0, cut: 0 };      // how often each thing has been explained
  const hints = () => !S.fixed || !!window.__ffHints;      // the lines are for people; a test can ask for them (tools/dev/fighthints.py)
  const LASTS = { miss: MISS, stun: STUN };      // how long an opening lasts, as a fighter learns it
  const gauss = (R) => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return (u - 3) / 0.7071; };

  // How well a mind uses the rules (his in each fight, and the test players'):
  //   react, spread: how late it sees what the other man does (a new draw, spread around react, for every change it sees)
  //   punish: how often it goes for an opening it has seen; combo: how many punches it throws into one (2.3: two, three times in ten a third);
  //   reachOut: how far out of reach it steps in to hit a lowered guard
  //   counter / back: its answer to a big punch being drawn back: hit it first, or step out of its way (else it keeps its guard up, and that breaks)
  //   hitDown: how often it punches a guard it sees down within reach; bare: how often it hits a man who keeps punching with no guard up at all
  //   hitBack / stepBack: its answer when a punch stops on its guard (it feels that as late as it sees): hit back at once, or step out of reach
  //   (guard up); else it keeps its guard up. A guard nearly worn down makes either likelier; with the edge behind it, it can only hit back.
  //   rhythm: how often it times hitting back to a steady beat of his punches (see think())
  //   patience: how long it waits, nothing happening, before it tries something against a raised guard: the big punch (big: the share, full once
  //   the guard has been up bigAfter seconds; wind: how long it draws it back), else a string of quick punches at the guard (probe: the share;
  //   since version 15 a string wears a guard down, but the man punching is open), else nothing
  //   restAt, restTo, restAway: when it rests its guard, until when, and whether it steps out of reach to do it
  //   judge: whether it lets an opening go that it can see is nearly over (people and beginners go for it anyway)
  //   read: after how long it reads a fist pulled back and held as the big punch coming (9: not before the wind-up itself shows)
  //   lapse: how often a second it forgets its guard for a moment; tapLen, tapGap: how long a tap holds the thumb down, and the time between taps
  //   first: the first fight opens with a punch at your guard (it shows the guard and what a blocked punch does)
  const MIND = { react: 0.3, spread: 0.07, punish: 1, combo: 3, counter: 1, back: 0, hitDown: 1, bare: 0.8, hitBack: 0.5, stepBack: 0, rhythm: 0.3, reachOut: 6, probe: 0, big: 0, bigAfter: 2, wind: [0.55, 0.8], patience: [99, 99],
    restAt: 0.3, restTo: 0.7, restAway: true, judge: false, read: 9, lapse: 0, tapLen: [0.06, 0.1], tapGap: [0.14, 0.2], first: 0 };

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
      // His mind in this fight. The rules are the same for both men; from fight to fight he only sees you sooner, takes more of
      // the openings you give him, answers your big punch better, draws his own back for less long and makes fewer beginner's mistakes.
      const L = level - 1, f = Math.pow(0.8, L);
      this.k = Object.assign({}, MIND, {
        react: 0.22 + 0.25 * f,      // 0.47, 0.42, 0.38, 0.35, 0.32, 0.30, 0.29, 0.27 ... 0.22 s
        spread: 0.06,
        punish: Math.min(1, 0.8 + 0.07 * L), combo: 2 + Math.min(1, 0.2 * L),      // (a third punch: never in the first fight, then 2, 4, 6, 8 times in ten, always from the sixth)
        counter: Math.min(0.8, 0.2 + 0.12 * L), back: 0.45,      // (11 Dec review: from the first fight it steps back from a big punch as often as later, and hits it first a little more: random big punches won 17 first fights in 20)
        hitDown: Math.min(1, 0.2 + 0.15 * L), reachOut: L >= 2 ? 6 : 0,
        bare: Math.min(0.8, 0.4 + 0.05 * L), hitBack: Math.min(0.45, 0.2 + 0.03 * L), stepBack: Math.min(0.3, 0.2 + 0.02 * L), rhythm: Math.min(0.8, 0.5 + 0.05 * L),      // (11 Dec review: 0.2 at first let a guard that jabs every 0.67 s win half the first fights)
        patience: [1 + 0.08 * L, 2 + 0.12 * L].map((v) => Math.min(v, 3.2)),      // 1-2 s in the first fight, 1.7-3.1 s by the tenth
        probe: Math.max(0.15, 0.9 - 0.15 * L),      // what it tries: early, mostly a string at the guard; later the big punch, or nothing
        big: Math.min(0.75, 0.15 + 0.08 * L), bigAfter: Math.max(0.8, 2.2 - 0.2 * L),
        wind: [WIND_MIN + 0.4 * f, WIND_MIN + 0.1 + 0.45 * f],      // (it holds it back longer than it must in the first fights)
        restAt: Math.min(0.45, 0.25 + 0.03 * L), restTo: 0.7, restAway: L >= 2, judge: true, read: 0.12,      // (a sharp eye: a fist held back longer than a tap)
        lapse: Math.max(0, 0.2 - 0.07 * L),
        tapLen: [0.06, 0.09], tapGap: [0.12 + 0.08 * f, 0.18 + 0.08 * f],
        first: L ? 0 : 1,
      });
      this.num = { reach: REACH, dist: DIST, edge: EDGE, start: P_START, swing: SWING, tap: T_TAP, windMin: WIND_MIN, windMax: WIND_MAX, gUp: G_UP, gBlock: G_BLOCK };
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0; this.why = '';
      this.wait = S.fixed ? 0 : 1.15;      // the bell, then it starts
      const man = (side) => ({ side, hp: HP, lag: HP, st: 'guard', t: 0, dur: 0, kind: '', block: false, done: false, landed: false, missed: false, stopped: false, saw: false,
        pos: side * DIST / 2, vel: 0, walk: 0, combo: 0, comboT: 0, hurt: -9, guardT: -9, chipT: -9, g: 1, spent: false, heldT: 0, downFor: 0,
        down: false, downT: 0, used: true, buf: 0, rel: false, tapT: -9 });
      this.p = man(-1); this.e = man(1);
      this.mind = this.newMind();
      this.fx = []; this.shake = 0; this.freeze = 0; this.slow = 0; this.msg = null; this.count = 0; this.countT = -9;
      this.landed = 0; this.taken = 0; this.blocks = 0; this.bounced = 0; this.cuts = 0; this.broken = 0; this.dodged = 0; this.air = 0;
      this.breaks = 0; this.cutYou = 0; this.spentN = 0; this.downHits = 0; this.winds = 0; this.eSpent = 0; this.inPunch = 0; this.eInPunch = 0;
      this.note = null; this.ctl = { guard: false, move: 0 }; this.touchPunch = -9; this.lp = null; this.lx = 0; this.rp = null;
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('A,D,S,LEFT,RIGHT,DOWN,SHIFT,ENTER') : null;
      if (!S.fixed && this.input.keyboard) {
        ['SPACE', 'J', 'K', 'L', 'UP', 'W'].forEach((c) => {
          this.input.keyboard.off('keydown-' + c); this.input.keyboard.off('keyup-' + c);
          this.input.keyboard.on('keydown-' + c, (ev) => { if (!ev.repeat) this.thumbDown(); });
          this.input.keyboard.on('keyup-' + c, () => this.thumbUp());
        });
      }
      while (this.input.manager.pointersTotal < 3) this.input.addPointer(1);
      this.input.off('pointerdown'); this.input.off('pointerup'); this.input.off('pointerupoutside');
      this.input.on('pointerdown', (ptr) => {
        if (ptr.x / RES >= 180) { if (!this.rp) { this.rp = ptr; this.thumbDown(); } }
        else if (!this.lp) { this.lp = ptr; this.lx = ptr.x / RES; }
      });
      const up = (ptr) => { if (this.rp && ptr.id === this.rp.id) { this.rp = null; this.thumbUp(); } };
      this.input.on('pointerup', up); this.input.on('pointerupoutside', up);
      S.bindInput(this);
      // the tap that starts the next fight may already be the left thumb
      const ap = this.input.activePointer;
      if (!S.fixed && started && ap && ap.isDown && ap.x / RES < 180) { this.lp = ap; this.lx = ap.x / RES; }
      if (!window.__ffMenu) { window.__ffMenu = true; window.addEventListener('contextmenu', (ev) => ev.preventDefault()); }      // a long hold on a thumb must not open a menu
      this.registerTools();
      if (this.state === 'playing' && !S.fixed) S.sfx('bell');
    }

    // your right thumb (touch and keys come here; tests and his mind go through act())
    thumbDown() { if (this.state === 'playing' && this.wait <= 0) { this.press(this.p); this.touchPunch = this.t; } }
    thumbUp() { this.release(this.p); }
    press(f) { if (f.down) return; f.down = true; f.downT = 0; f.used = false; }
    release(f) {
      if (!f.down) return; f.down = false;
      if (f.st === 'windup') f.rel = true;      // the big punch goes (once it has been drawn back long enough)
      else if (!f.used && f.downT < T_TAP) { f.buf = BUF; f.tapT = this.t; }      // a tap: a quick punch (a longer press that never became a big punch is nothing)
    }

    say(text, secs, untilHit) { this.msg = { text, t: secs || 2.2, life: secs || 2.2, untilHit: !!untilHit }; }      // untilHit: a line that asks for a punch goes once the punch lands
    // you are already doing it: your punch is on its way, or your right thumb is down. A line that asks for a punch is not said then.
    acting() { const P = this.p; return P.down || P.buf > 0 || P.st === 'punch' || P.st === 'windup' || P.st === 'swing'; }
    spark(type, who, big) { this.fx.push({ type, side: who.side, a: 0, life: type === 'ko' ? 1.2 : big ? 0.42 : 0.3, big: !!big, seed: Math.floor(this.rand() * 1000) }); }
    set(f, st, dur, kind) { f.st = st; f.t = 0; f.dur = dur || 0; f.kind = kind || ''; f.done = false; f.landed = false; f.missed = false; f.stopped = false; }
    push(f, v) { f.vel += v * f.side; }      // a shove away from the other man
    gap() { return this.e.pos - this.p.pos; }
    other(f) { return f === this.p ? this.e : this.p; }
    // a punch that lands carries the man who threw it after the one he hit, so the next one is still in reach (shove: how hard he was knocked away)
    follow(f, shove) { const far = this.gap() + shove / DRAG - (DIST + 2); if (far > 0) this.push(f, -far * DRAG); }
    // covered: a punch that comes now meets a guard (one held up, or a man reeling or knocked back, his arms over his head)
    covered(f) { return (f.st === 'guard' && f.block) || f.st === 'reel' || f.st === 'floored'; }
    // open: a punch thrown now will land, whatever he does in the tenth of a second it takes (not a man already swinging the big punch: too late)
    open(f) { return !this.covered(f) && f.st !== 'swing' && f.st !== 'ko' && f.st !== 'win'; }

    tire(f, cost) { f.g = Math.max(0, f.g - cost); if (f.g <= 0) this.spend(f); }
    spend(f) {
      if (f.spent) return;
      f.g = 0; f.spent = true; f.block = false; S.sfx('spent');
      if (f === this.p) { this.spentN += 1; if (hints() && (seen.spent += 1) <= 2) this.say('YOUR GUARD IS SPENT.|STEP BACK UNTIL IT RECOVERS.', 2); }
      else this.eSpent += 1;
      this.makeWay();      // NO GUARD!
    }
    makeWay() { if (this.msg && this.msg.held) this.msg = null; }      // a line kept up after the punch it asked for has landed gives way to a callout

    hurt(f, dmg) {
      f.hp = Math.max(0, f.hp - dmg); f.hurt = this.t;
      if (f === this.e) this.landed += dmg; else this.taken += dmg;
      if (f.hp > 0) return false;
      // knocked out
      const w = this.other(f);
      this.set(f, 'ko', 99); f.block = false; this.push(f, 70);
      this.set(w, 'win', 99); w.block = false;
      this.state = f === this.e ? 'won' : 'lost'; this.endT = 0; this.freeze = 0.3; this.slow = 1.1; this.shake = 9;
      this.spark('ko', f, true); S.sfx('down'); S.sfx(this.state);
      if (this.state === 'won') { if (!S.fixed) level += 1; } else this.why = this.cause();
      return true;
    }
    cause() {
      if (this.broken >= 2) return 'BIG PUNCHES BREAK GUARDS.|HIT FIRST OR STEP BACK.';
      if (this.cutYou >= 2) return 'HE BEAT YOUR BIG PUNCH.|THROW IT WHEN HE IS OPEN.';
      if (this.spentN >= 2) return 'YOUR GUARD TIRED.|REST IT WHEN HE IS FAR.';
      if (this.downHits >= 3) return 'YOUR GUARD WAS DOWN.|GUARD UP WHEN HE IS NEAR.';
      if (this.inPunch >= 3 && this.inPunch * 8 >= this.taken * 0.3) return 'HE HIT YOU MID-PUNCH.|SHORT STRINGS, GUARD UP.';      // (hit back while your own punch was out)
      if (this.blocks < 3 && this.dodged < 3) return 'HOLD THE LEFT THUMB STILL|TO KEEP YOUR GUARD UP.';
      return 'BLOCK OR STEP BACK,|THEN HIT HIM.';
    }

    // ---------- a quick punch arrives (own: the man who threw it is still in his punch; no: he was hit in the same moment) ----------
    punchLands(f, o, own, kind) {
      const you = f === this.p;
      if (o.st === 'ko' || o.st === 'win') return;
      if (this.gap() > REACH) {      // too far away: it hits air, and a man who hits air is open
        f.combo = 0; f.missed = true;
        if (own) this.set(f, 'miss', MISS, kind);
        if (you) { this.air += 1; this.note = { who: -1, t: this.t }; if (hints() && (seen.far += 1) <= 2) this.say('TOO FAR. STEP IN FIRST.', 1.4); }
        else { this.dodged += 1; this.note = { who: 1, t: this.t }; if (own && hints() && !this.acting() && (seen.miss += 1) <= 3) this.say('HE MISSED. STEP IN, HIT!', 1, true); }
        return;
      }
      // What it was thrown at counts: one thrown at an open man lands even if he covers up in the tenth of a second it takes,
      // and one thrown at a man drawing back the big punch gets there before it does.
      const caught = f.saw && (o.st === 'guard' || (o.st === 'swing' && !o.done));
      if (o.st === 'swing' && !o.done && !caught) { f.combo = 0; return; }      // thrown after his swing began: too late to stop it, and it does nothing
      if (this.covered(o) && !caught) {
        // It meets a guard (since version 15): the fist stops there, and the man who threw it may punch again at once, the string
        // going on (jab, cross, hook) as after a punch that landed. The guard holds, and tires: a string of punches wears it down.
        // (Until version 15 the man who threw it was thrown off balance for 0.7 s and shoved back.)
        if (own) { f.stopped = true; f.combo = kind === 'hook' ? 0 : f.combo + 1; f.comboT = 0.7; }
        o.guardT = this.t; this.push(o, 12);      // (the man behind the guard gives a little ground)
        if (o.st === 'guard') { this.tire(o, G_BLOCK); o.chipT = this.t; }      // (chipT: for the picture, the guard bar shows what it cost)
        this.spark('guard', o); S.sfx('guard');
        if (you) {
          this.bounced += 1;
          if (hints() && !seen.bounce) { seen.bounce = 1; this.say('HIS GUARD STOPS IT, BUT|EVERY PUNCH TIRES IT.', 2.4); }
          else if (hints() && seen.bounce === 1 && this.bounced >= 8 && !this.msg) { seen.bounce = 2; this.say('HOLD RIGHT THUMB, LET GO:|THE BIG PUNCH BREAKS IT.', 2.6); }      // (two lines: three covered his head now that nobody staggers back)
        } else {
          this.blocks += 1;
          if (own && hints() && !this.acting() && (seen.back === 0 || (seen.back === 1 && this.blocks >= 6 && !this.msg))) { seen.back += 1; this.say('HIT BACK BETWEEN HIS|PUNCHES, OR STEP BACK.', 1.8, true); }
        }
        return;
      }
      // it lands
      const cut = o.st === 'windup' || o.st === 'swing', wasDown = o.st === 'guard';
      if (o.st === 'punch') { if (you) this.eInPunch += 1; else this.inPunch += 1; }      // hit while his own punch was out
      f.landed = true; f.combo += 1; f.comboT = 0.7;
      if (you) {
        if (this.msg && this.msg.untilHit) {      // done what it asked. A counter: the line goes at once for COUNTER! (a callout is not drawn over a line, so a line
          // kept up here would take it away). Any other blow: the line stays until it has been up 0.8 s (12 Dec: it could flicker for a fifth of a second).
          if (cut || this.msg.life - this.msg.t >= 0.8) this.msg = null; else { this.msg.t = Math.min(this.msg.t, 0.8 - (this.msg.life - this.msg.t)); this.msg.held = true; }
        }
        this.count = cut || this.t - this.countT > 0.8 ? 1 : this.count + 1; this.countT = this.t;
      } else if (wasDown) this.downHits += 1;
      o.buf = 0; o.combo = 0;      // a man who is hit loses the punch he had in mind
      if (this.hurt(o, DMG[kind] + (cut ? DMG.counter : 0))) { this.spark('hit', o, true); S.sfx('big'); return; }
      if (cut) {
        this.set(o, 'stun', STUN); this.push(o, 60); this.follow(f, 60); this.freeze = 0.09; this.shake = 4; this.spark('hit', o, true); S.sfx('hook');
        if (you) this.cuts += 1; else { this.cutYou += 1; this.makeWay(); if (hints() && (seen.cut += 1) <= 2) this.say('HE SAW IT COMING.|THROW IT WHEN HE IS OPEN.', 2); }
      } else if (kind === 'hook') { this.set(o, 'reel', REEL); this.push(o, 190); this.freeze = 0.1; this.shake = 6; this.spark('hit', o, true); S.sfx('hook'); f.combo = 0; }
      else { const rest = o.st === 'stun' ? o.dur - o.t : 0; this.set(o, 'hit', Math.max(HIT, rest)); this.push(o, 30); this.follow(f, 30); this.freeze = 0.05; this.shake = 2; this.spark('hit', o, kind === 'cross'); S.sfx(kind === 'cross' ? 'hook' : 'jab'); }
    }

    // ---------- a big punch arrives ----------
    bigLands(f, o, own) {
      const you = f === this.p;
      if (o.st === 'ko' || o.st === 'win') return;
      if (this.gap() > REACH) {      // it hits air: a long moment open
        f.missed = true; if (own) this.set(f, 'miss', MISS_BIG, 'big');
        if (you) { this.air += 1; this.note = { who: -1, t: this.t }; }
        else { this.dodged += 1; this.note = { who: 1, t: this.t }; if (own && hints() && !this.acting() && (seen.miss += 1) <= 3) this.say('HE MISSED. STEP IN, HIT!', 1, true); }
        return;
      }
      f.landed = true; o.buf = 0; o.combo = 0;
      if (this.covered(o)) {
        // the guard breaks
        if (you) this.breaks += 1; else this.broken += 1;
        this.makeWay();      // GUARD BREAK!
        this.spark('crack', o, true); S.sfx('crack'); this.freeze = 0.12; this.shake = 7;
        this.tire(o, G_BREAK);
        if (this.hurt(o, DMG.break)) return;
        this.set(o, 'stun', BROKEN); o.block = false; this.push(o, 110); this.follow(f, 110);
        if (!you && !seen.big && hints()) { seen.big = true; this.say('THE BIG ONE BREAKS A GUARD.|HIT HIM FIRST, OR STEP BACK', 3); }
      } else {
        if (!you && o.st === 'guard') this.downHits += 1;
        this.spark('hit', o, true); S.sfx('big'); this.freeze = 0.14; this.shake = 9;
        if (this.hurt(o, DMG.big)) return;
        this.set(o, 'floored', FLOORED); this.push(o, 220);
      }
    }

    throwPunch(f) {
      const o = this.other(f), kind = ORDER[Math.min(2, f.combo)];
      f.buf = 0;
      this.set(f, 'punch', P_START + (kind === 'hook' ? P_REST + 0.12 : P_REST), kind); f.block = false;
      f.saw = this.open(o);      // what it was thrown at counts (see punchLands)
      S.sfx('swish');
    }
    windup(f) {
      this.set(f, 'windup', WIND_MAX); f.used = true; f.rel = false; f.block = false; S.sfx('wind');
      if (f === this.p) this.winds += 1;
      else if (hints() && !this.acting() && (seen.winds += 1) <= 3) this.say('HIT HIM NOW!', 0.9, true);
    }
    step(f, v, dt) {      // v > 0 toward the other man
      const o = this.other(f), lo = f.side < 0 ? -EDGE : o.pos + NEAR, hi = f.side < 0 ? o.pos - NEAR : EDGE;
      const to = clamp(f.pos - f.side * v * dt, lo, hi); f.walk = (to - f.pos) / dt; f.pos = to;
    }

    // ---------- one man, one moment: the same for both (inp: his thumbs; down undefined: the right thumb is worked by events) ----------
    act(f, inp, dt) {
      if (inp.down !== undefined) { if (inp.down && !f.down) this.press(f); else if (!inp.down && f.down) this.release(f); }
      if (inp.tap) { f.buf = BUF; f.tapT = this.t; }
      if (f.down) f.downT += dt;
      f.buf = Math.max(0, f.buf - dt); f.comboT -= dt;
      const move = inp.move || 0;
      if (f.st === 'guard') {
        f.block = !!inp.block && !f.spent;      // (since version 15 the guard stays up while the right thumb is down for a quick punch: it comes down when the fist goes, or when the big punch is drawn back)
        if (f.comboT <= 0) f.combo = 0;
        if (f.buf > 0) this.throwPunch(f);
        else if (f.down && !f.used && f.downT >= T_TAP) this.windup(f);
        else if (move) this.step(f, move * WALK, dt);
      } else if (f.st === 'punch') {
        f.block = false;
        if ((f.landed || f.stopped) && f.buf > 0 && f.t >= P_START + P_CHAIN && f.combo > 0) this.throwPunch(f);      // the next of a string, on a face or on a guard
        else if (f.t >= f.dur) this.set(f, 'guard');
      } else if (f.st === 'windup') {
        f.block = false;
        if ((f.rel && f.t >= WIND_MIN) || f.t >= WIND_MAX) { this.set(f, 'swing', SWING + AFTER); f.rel = false; S.sfx('swish'); }
      } else if (f.st === 'swing') {
        f.block = false;
        if (!f.done) this.step(f, LUNGE, dt);
        if (f.t >= f.dur) this.set(f, 'guard');
      } else if (f.st !== 'ko' && f.st !== 'win') {
        f.block = false;
        if (f.t >= f.dur) this.set(f, 'guard');
      }
      // the guard tires while it is up and comes back while it is down
      if (f.st === 'guard' && f.block) { f.heldT += dt; f.g -= G_HOLD * dt; if (f.g <= 0) this.spend(f); }
      else { f.heldT = 0; f.g = Math.min(1, f.g + G_REST * dt); if (f.spent && f.g >= G_UP) f.spent = false; }
      f.downFor = f.st === 'guard' && !f.block && !(f.down && !f.used) ? f.downFor + dt : 0;      // how long his guard has been down (not counting a fist being drawn back)
    }

    // ---------- a fighter's mind (his, and the test players') ----------
    // It sees the other man late: as he was `react` seconds ago. What it decides goes through the same two thumbs as yours:
    // { block, move, down } (move > 0: toward him; down: the right thumb).
    newMind() { return { hist: [], pt: 0, st: '', react: 0.3, seen: false, press: 0, big: false, windFor: 0.5, combo: 0, next: 0, answer: '', away: false, rest: false, lapseT: 0, downAt: 0, closing: false, busyAt: 0, cockAt: -9, stAt: 0, ng: false, bigs: 0, bigAt: -9, actAt: 0, patience: 1.5, firstAt: 1.0, why: '', gT: -9, gL: [], fireAt: 0, backT: -9, waitT: -9, upAt: 0, pn: 0, bareAt: 0 }; }
    think(me, sk, m, R, dt) {
      const him = this.other(me), t = this.t, D = this.gap(), free = me.st === 'guard';
      const edge = me.side < 0 ? me.pos <= -EDGE + 2 : me.pos >= EDGE - 2;      // the edge of the screen behind it: no stepping back
      // (a fist pulled back and held longer than a tap is read as the big punch coming, before the wind-up proper begins)
      const pulled = him.st === 'guard' && him.down && !him.used && him.downT >= sk.read;
      // what it sees of him, and what it feels: when its own guard last stopped a punch (that, too, it takes in late)
      m.hist.push({ t, st: pulled ? 'windup' : him.st, up: him.st === 'guard' && him.block, spent: him.spent, held: him.heldT, dn: him.downFor, cock: him.down && !him.used, pulled, big: him.kind === 'big', gT: me.guardT });
      while (m.hist.length > 2 && m.hist[1].t <= t - 1.5) m.hist.shift();
      m.pt = Math.max(m.pt, t - m.react);
      let s = m.hist[0]; for (let i = 1; i < m.hist.length && m.hist[i].t <= m.pt; i++) s = m.hist[i];
      const fresh = s.st !== m.st;      // it sees him begin something new this moment
      if (fresh) { m.st = s.st; m.stAt = s.t; m.react = Math.max(0.15, sk.react + sk.spread * gauss(R)); m.seen = false; if (s.st !== 'swing' && s.st !== 'windup') { m.away = false; m.answer = ''; } if (s.st === 'punch') m.pn += 1; }
      if (s.st !== 'guard') m.busyAt = s.t;      // the last time it saw him do anything but stand in his guard
      if (s.up) { m.upAt = s.t; m.pn = 0; }      // the last time it saw his guard up (m.pn: how many goes it has seen him start since)
      if (!free && me.st !== 'punch' && me.st !== 'windup' && me.st !== 'swing') { m.busyAt = t; m.lapseT = 0; }      // and a man who has been hit is wide awake
      if (s.cock) m.cockAt = s.t;
      const quiet = s.t - m.busyAt > 1.2 && t - m.busyAt > 1.2;      // quiet: nothing thrown for a while
      // (a spent guard cannot come up for a second or more: an opening too; so is a punch it sees him throw from out of its reach, which neither
      // stopped on its guard nor hit it: it hits air, and he is open until his fist is back)
      const AIR = s.st === 'punch' && D > REACH + 1 && me.guardT < s.t && me.hurt < s.t;
      const NOGUARD = s.st === 'guard' && s.spent, OPEN = s.st === 'miss' || s.st === 'stun' || s.st === 'windup' || NOGUARD || AIR;
      if (NOGUARD !== m.ng) { m.ng = NOGUARD; if (NOGUARD) { m.seen = false; m.stAt = s.t; } }
      let block = false, move = 0;
      if (m.lapseT > 0) m.lapseT -= dt;
      // the right thumb: a tap holds it down a moment; the big punch until it has been drawn back long enough
      if (m.press > 0) {
        m.press = Math.max(0, m.press - dt);
        if (m.press === 0 && free && me.down && D > REACH - 1 && me.downT < T_TAP - 0.05) m.press = dt;      // stepping in as it draws the fist back: it lets go once in reach (and before it would become the big punch)
      }
      if (m.big && me.st !== 'guard' && me.st !== 'windup') m.big = false;      // something came first (he was hit)
      if (m.big && me.st === 'windup' && me.t >= m.windFor) m.big = false;      // let go: it goes
      const thumb = m.press > 0 || m.big;
      const tap = () => { m.press = sk.tapLen[0] + R() * (sk.tapLen[1] - sk.tapLen[0]); m.next = t + m.press + sk.tapGap[0] + R() * (sk.tapGap[1] - sk.tapGap[0]); };
      const string = () => Math.floor(sk.combo + R());      // how many punches it throws into an opening (combo 2.4: two, and four times in ten a third)
      if (!free && me.st !== 'punch') m.combo = 0;      // hit or stunned: the attack is over
      if ((me.st === 'stun' || me.st === 'floored') && him.st === 'swing' && t - m.bigAt > 0.5) { m.bigs += 1; m.bigAt = t; }      // a big punch has just hit it
      m.bigs = Math.max(0, m.bigs - 0.08 * dt);      // (and that fades: about a big punch forgotten every twelve seconds)
      // an opening he has seen: go for it (or not), once
      if (OPEN && !m.seen) {
        m.seen = true;
        if (s.st === 'windup') {      // (each big punch that has hit it in this fight makes it likelier to hit the next one first, or step back)
          const c = Math.min(0.9, sk.counter + 0.25 * m.bigs), b = Math.min(1 - c, sk.back + 0.1 * m.bigs), r = R();
          m.answer = r < c ? 'counter' : r < c + b ? 'back' : 'guard';
          // a judging mind that sees it too late to get there first keeps its guard up instead (a broken guard costs less than a clean big punch)
          const left = (s.pulled ? T_TAP - sk.read : 0) + WIND_MIN - (t - m.stAt);
          if (sk.judge && m.answer === 'counter' && left < sk.tapLen[1] + 0.02) m.answer = 'guard';
          if (m.answer === 'counter') { m.combo = string(); m.why = 'counter'; }
        }
        else {
          const lasts = NOGUARD ? G_UP / G_REST : AIR ? P_START + MISS - Math.max(0, D - REACH + 1) / WALK : s.st === 'miss' && s.big ? MISS_BIG : LASTS[s.st] || 0;      // (into a punch at air: the step in counts too; a big punch at air leaves him open longer)
          if ((!sk.judge || t + sk.tapLen[1] + 0.05 - m.stAt < lasts) && R() < sk.punish) { m.combo = me.g < sk.restAt + 0.15 ? 3 : string(); m.why = AIR ? 'air' : NOGUARD ? 'spent' : s.st; }      // (a judging mind leaves an opening it can see is nearly over: the thumb must be up again before it ends; tired, it throws all three: the hook sends him away)
        }
      }
      // A punch has stopped on its guard (since version 15 that costs the man who threw it nothing but the time he is open while he
      // punches): hit back at once, step back out of his reach (guard up), or keep the guard up. Decided at each punch it feels.
      if (s.gT > m.gT) {
        m.gT = s.gT; m.gL.push(s.gT); if (m.gL.length > 3) m.gL.shift();
        if (free && m.combo === 0 && !m.big && !m.away && t >= m.backT) {
          const k = me.g < 0.4 ? 2 : 1, r = R();      // (a guard nearly worn down: either is likelier)
          const hb = Math.min(1, (sk.hitBack + (edge ? sk.stepBack : 0)) * k), sb = edge ? 0 : Math.min(1 - hb, sk.stepBack * k);
          if (r < hb) {
            m.combo = string(); m.fireAt = 0; m.why = 'back';
            // He punches in a steady beat (one every 0.3-1.2 s): it times its own to go just before his next one does, so it lands while he
            // punches (open) and before his arrives. (Fired at once it may meet his next one on the way, or a guard he has put back up.)
            const n = m.gL.length, c = n >= 2 ? m.gL[n - 1] - m.gL[n - 2] : 0;
            if (c >= 0.3 && c <= 1.2 && R() < sk.rhythm) {
              let go = m.gL[n - 1] + c - P_START - 0.03;
              while (go - sk.tapLen[1] < t) go += c;
              m.fireAt = go - (sk.tapLen[0] + sk.tapLen[1]) / 2;
            }
          }
          else if (r < hb + sb) { m.backT = t + 0.3; m.waitT = t + 0.8; }
        }
      }
      if (m.answer === 'back' && (s.st === 'windup' || s.st === 'swing') && free) { m.away = true; move = -1; }      // keeps going until the big punch has come
      else if (m.answer === 'guard' && s.st === 'windup' && free) block = true;
      if (m.combo > 0) {
        const can = (free || (me.st === 'punch' && (me.landed || me.stopped))) && !thumb && t >= m.next && t >= m.fireAt;      // (the next of a string: after one that landed or stopped on his guard)
        block = true;      // (the left thumb stays down: the guard is up until the fist goes, and comes up again between punches)
        if (thumb && free && D > REACH - 1 && D <= REACH + 8) move = 1;      // it steps in as it draws the fist back: the punch goes once it is in reach
        else if (can) {
          if (D <= REACH - 1 || (free && D <= REACH + 5)) { tap(); m.combo -= 1; }
          else if (free && D <= REACH + 30) { move = 1; block = true; }      // (out of reach: a step in first, guard up)
          else if (free) m.combo = 0;
        }
      } else if (free && !m.away && !thumb) {
        // the guard: when it tires it rests where it is safe (out of his reach, he is busy, or nothing is happening); a careful mind
        // steps back out of reach to rest it (the guard up while it is still in his reach), a beginner keeps it up while it lasts
        if (me.spent || me.g < sk.restAt) m.rest = true; else if (me.g >= sk.restTo) m.rest = false;
        if (m.lapseT <= 0 && quiet && R() < sk.lapse * dt) m.lapseT = 0.5 + R() * 0.6;      // a beginner forgets his guard when things are quiet, not under fire
        const near = D <= REACH + 18;
        const busy = s.st === 'reel' || s.st === 'floored' || s.st === 'stun' || s.st === 'miss';
        // A man who keeps punching with no guard up at all (two goes or more since it last saw his guard up): keep just out of his reach,
        // so he punches air, and go in with a punch (it steps in as it draws the fist back: open only for the tenth of a second the punch
        // takes). Tired guard or not. With the edge behind it, it hits him where it stands. (Judged again every 0.4 s.)
        const bare = s.t - m.upAt >= 0.6 && m.pn >= 2 && (s.st === 'punch' || s.st === 'guard' || s.st === 'miss') && t >= m.backT;
        if (bare && m.combo === 0) {
          m.closing = false; block = !me.spent && near;
          const air = fresh && s.st === 'punch' && D > REACH;      // he has just thrown one from out of reach: it will hit air, so in behind it
          if (D <= REACH + 2 && !edge) move = -1;
          else if ((air || t >= m.bareAt) && D <= REACH + 24) { if (!air) m.bareAt = t + 0.4; if (R() < (m.pn >= 4 ? 0.9 : sk.bare)) { m.combo = Math.max(3, string()); m.rest = false; m.why = 'bare'; } }      // (all three: the hook sends him away; a man who has gone at it four times or more without a guard is a sure thing)
          else if (D > REACH + 8) move = 1;      // (it waits a step out of his reach)
        }
        if (m.combo > 0) block = true;
        else if (bare) { /* (decided above) */ }
        else if (t < m.backT && !edge && D < REACH + 12) { move = -1; block = !me.spent; m.closing = false; }      // stepping back out of his reach, guard up
        else if (m.rest) {
          m.closing = false;
          if (!(D > REACH + 10 || quiet || busy)) { if (sk.restAway && !edge) { move = -1; block = !me.spent && D <= REACH + 4; } else block = !me.spent; }
        } else {
          block = near && m.lapseT <= 0;
          // attacks, when he is not open: a guard it sees down (resting, not a flicker), a string at a raised one, the big punch on
          // one held up long. Out of reach by a step, it steps in to do it (see the attack above).
          if (D <= REACH + 6 && !OPEN && s.st !== 'swing') {
            const down = s.st === 'guard' && !s.up;
            if (down && s.dn >= 0.12 && t >= m.downAt && D <= REACH - 1 + sk.reachOut) { m.downAt = t + 0.6; if (R() < sk.hitDown) { m.combo = string(); m.why = 'down'; } }      // judged again every 0.6 s while it stays down (a beginner only within reach)
            if (!down) m.downAt = 0;
            if (m.combo === 0 && s.up) {
              if (sk.first && t >= m.firstAt) { sk.first = 0; m.combo = 1; m.why = 'first'; }
              else if (t - Math.max(m.actAt, m.busyAt) > m.patience) {      // nothing has happened for a while: it tries something
                m.actAt = t; m.patience = sk.patience[0] + R() * (sk.patience[1] - sk.patience[0]);
                if (D <= REACH + 2 && R() < sk.big * clamp(s.held / sk.bigAfter, 0.3, 1)) { m.big = true; m.windFor = sk.wind[0] + R() * (sk.wind[1] - sk.wind[0]); }
                else if (R() < sk.probe) { m.combo = 1 + (R() < 0.3 ? 1 : 0); m.why = 'probe'; }      // a string at his guard (it wears it down, but a man punching is open)
              }
            }
          }
          // where it stands: within reach. It follows a man who goes more than a step out of it, and steps in by itself after a while of nothing
          // (and on a man punching air); not in the moment after it has stepped back itself.
          m.closing = m.closing ? D > REACH - 4 : D > REACH + 6 || (D > REACH - 2 && (t - m.busyAt > 2.5 || s.st === 'miss'));
          if (t < m.waitT) m.closing = false;
          if (m.closing && m.combo === 0 && !m.big) move = 1;
        }
      }
      return { block, move, down: m.press > 0 || m.big };
    }

    // ---------- one step ----------
    update(time, delta) {
      const real = Math.min(delta / 1000, 1 / 30), P = this.p, E = this.e;
      S.input.update();
      this.fx.forEach((q) => { q.a += real; }); this.fx = this.fx.filter((q) => q.a < q.life);
      this.shake = Math.max(0, this.shake - real * 26);
      if (this.msg && (this.msg.t -= real) <= 0) this.msg = null;
      [P, E].forEach((f) => { f.lag = Math.max(f.hp, f.lag - real * 26); });
      const enter = this.keys && this.keys.ENTER.isDown;
      if (this.state === 'ready') { this.t += real; if (S.input.pressed || enter) { this.state = 'playing'; started = true; S.sfx('bell'); } return; }

      // your thumbs: guard (left thumb held still), move (-1 back, +1 in), the right thumb (down, up)
      let block = false, move = 0, down, tap = false;
      if (S.fixed) {
        const v = S.input._virtual || {};
        block = !!v.block; move = clamp((v.mx || 0) + (v.right ? 1 : 0) - (v.left ? 1 : 0), -1, 1);
        down = !!(v.hold || v.down); tap = !!v.punch;
      } else {
        const Kb = this.keys;
        if (Kb) { block = Kb.S.isDown || Kb.DOWN.isDown || Kb.SHIFT.isDown; move = (Kb.D.isDown || Kb.RIGHT.isDown ? 1 : 0) - (Kb.A.isDown || Kb.LEFT.isDown ? 1 : 0); }
        if (this.lp && !this.lp.isDown) this.lp = null;
        if (this.rp && !this.rp.isDown) { this.rp = null; this.thumbUp(); }
        if (this.lp) {
          const x = this.lp.x / RES; let dx = x - this.lx;
          if (Math.abs(dx) > FOLLOW) { this.lx = x - Math.sign(dx) * FOLLOW; dx = Math.sign(dx) * FOLLOW; }
          block = true;      // the left thumb down is the guard; slid past SLIDE it also steps
          if (Math.abs(dx) > SLIDE) move = Math.sign(dx);
          else this.lx += dx * Math.min(1, real * 1.5);      // a thumb that drifts slowly stays where it is
        }
      }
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
      if (this.wait > 0) { this.wait -= dt; P.buf = 0; return; }

      // punches that arrive this moment, both men's at once: two that arrive together both land
      // (what each one was is kept first: the first to land may knock the other man out of his own punch, and that clears it)
      const due = [P, E].filter((f) => !f.done && ((f.st === 'punch' && f.t >= P_START) || (f.st === 'swing' && f.t >= SWING))).map((f) => [f, f.st, f.kind]);
      due.forEach(([f]) => { f.done = true; });
      due.forEach(([f, st, kind]) => { if (this.state === 'playing') (st === 'swing' ? this.bigLands(f, this.other(f), f.st === st) : this.punchLands(f, this.other(f), f.st === st, kind)); });
      if (this.state !== 'playing') return;

      // what the two men do: you with your thumbs, he with his mind's
      const ei = window.__ffStill ? Object.assign({ block: false, move: 0, down: false }, window.__ffStill) : this.think(E, this.k, this.mind, this.rand, dt);      // (tests can hold him still: tools/dev/fightlive.py)
      this.act(P, { block, move, down: S.fixed ? down : undefined, tap }, dt);
      this.act(E, ei, dt);

      // a few words for a newcomer about the guard
      if (hints()) {
        if (P.block && P.g < 0.3 && !P.spent && seen.tired < 2 && !this.msg) { seen.tired += 1; this.say('YOUR GUARD IS TIRING.|LET GO OF IT A MOMENT.', 2.2); }
        if (E.downFor > 0.3 && E.st === 'guard' && this.gap() <= REACH && !this.msg && seen.down < 3 && !this.acting()) { seen.down += 1; this.say('HIS GUARD IS DOWN. PUNCH!', 1, true); }
      }
    }

    // ---------- test players ----------
    registerTools() {
      const P = this.p;
      // A person: a mind with your thumbs (the same mind as his, see think()), seeing him `react` seconds late.
      // o.d: steps back from the big punch instead of hitting it first, and more often from a string on his guard; o.s: taps slowly;
      // o.i: impatient, throws a string at his guard now and then; o.b: uses the big punch on a guard held up long; o.h: rests a tired
      // guard where he stands; o.l: forgets his guard now and then; o.m: one tap more into an opening.
      const mind = (react, o, seed) => {
        o = o || {};
        const sk = Object.assign({}, MIND, { react, combo: o.m ? 4 : 3, counter: o.d ? 0 : 1, back: o.d ? 1 : 0, hitBack: o.d ? 0.25 : 0.5, stepBack: o.d ? 0.5 : 0, probe: o.i ? 1 : 0, big: o.b ? 0.5 : 0, patience: o.i || o.b ? [1.5, 3.5] : [99, 99],
          restAway: !o.h, lapse: o.l ? 0.15 : 0, tapLen: [0.07, 0.12], tapGap: o.s ? [0.3, 0.42] : [0.12, 0.2] }, o.sk || {});
        const m = this.newMind(), R = S.rng((seed || 1) * 7919 + S.seed * 31 + 17);
        const fn = () => { const c = this.think(P, sk, m, R, 1 / 60); return { block: c.block, mx: c.move, hold: c.down }; };
        fn.m = m; fn.sk = sk; return fn;      // (its memory, for tools that trace a fight)
      };
      S.registerApi({
        observe: () => ({ t: +this.t.toFixed(2), you: P.st, he: this.e.st, hp: [P.hp, this.e.hp], guard: [+P.g.toFixed(2), +this.e.g.toFixed(2)], gap: Math.round(this.gap()) }),
        status: () => ({ state: this.state, score: Math.round(this.landed) + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        mind,      // for the tools: a person with any reaction and habits (tools/dev/fightfeel.py)
        policies: {
          intended: mind(0.25), person20: mind(0.2), person30: mind(0.3), person40: mind(0.4), person50: mind(0.5), person60: mind(0.6),
          dodger: mind(0.25, { d: true }), dodge30: mind(0.3, { d: true }), dodge50: mind(0.5, { d: true }),
          slowtap: mind(0.3, { s: true }), impatient: mind(0.3, { i: true }), bigman: mind(0.3, { b: true }), resthere: mind(0.3, { h: true }), sloppy: mind(0.4, { l: true }),
          noguard: ((f) => (o, n) => Object.assign(f(o, n), { block: false }))(mind(0.3)),      // fights like a person but never puts his guard up
          turtle: () => ({ block: true }),
          holdmash: ((r, until) => (o, f) => { if (f >= until) until = f + 1 + Math.floor(r() * 90); return { hold: (until - f) % 97 > 20 && r() < 0.98, block: r() < 0.6, mx: r() < 0.1 ? -1 : r() < 0.1 ? 1 : 0 }; })(S.rng(S.seed * 7919 + 13), 0),      // big punches thrown at random (version 14)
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
