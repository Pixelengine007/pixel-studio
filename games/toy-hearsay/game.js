// GREY-BOX TOY: Hearsay. Plain shapes, no art. A village in winter seen from above, one screen.
// What is being tested (the doing, not the look):
//   1. By day you move people: tap a villager, tap a house, they walk there along the lanes. Two beds in every house.
//   2. At night the thing takes everyone who sleeps alone, and everyone still outside. Nobody who shares a roof is touched.
//   3. Feuds: some pairs refuse to share a roof. A refused villager is turned away at the door and stands outside.
//      Every night some of the pairs who shared a roof quarrel; in the morning one of them storms out and the two never share again.
//   4. The morning hearsay tells you who was taken and who fell out. Nothing else tells you.
//   5. The knock (added 5 Dec on Thomas's yes): the thing comes out of the forest at the top. On a night when nobody is alone it knocks at the
//      occupied house nearest the forest. A pair who have slept together before keep still and it passes; a pair on their first night together
//      open the door and one of them is gone. A candle in the window marks an old pair.
//   6. Seven nights. Win with six or more of the twelve alive at the seventh dawn. Nobody and nothing is chased; there is no monster to see.
(function () {
  'use strict';
  const S = window.Studio, RES = 2, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const N = 12, NIGHTS = 7, NEED = 6, WALK = 110, NIGHT_LEN = 5.5, MORNING_LEN = 4.2, FEUDS0 = 3;
  const DAY_LEN = (night) => 19 - night;                                  // seconds of daylight before night 1, 2, ... 7
  const QUARRELS = [0, 1, 2, 2, 3, 3, 4, 4];                              // how many sharing pairs fall out in night 1..7
  const HW = 76, HH = 54, TOP = 92, FOREST = 30, ROW = 100, DOOR = HH / 2 + 12;        // FOREST: the band of trees above the village; DOOR: how far below a house's centre its door line (the lane) runs
  const COLS = [70, 180, 290], LANES_X = [125, 235];                      // house columns, and the two corridors between them
  // the twelve, by initial: the circles show the letter, the hearsay uses the name
  const NAMES = ['ANNA', 'BRAM', 'COR', 'DIRK', 'ELS', 'FENNA', 'GERRIT', 'HENDRIK', 'JAN', 'KLAAS', 'LOTTE', 'MARTA'];

  S.defineSfx('tap', [{ type: 'sine', f0: 520, f1: 480, at: 0, dur: 0.05, vol: 0.08 }]);
  S.defineSfx('go', [{ type: 'triangle', f0: 330, f1: 440, at: 0, dur: 0.08, vol: 0.09 }]);
  S.defineSfx('door', [{ type: 'noise', at: 0, dur: 0.04, vol: 0.08 }, { type: 'sine', f0: 200, f1: 160, at: 0.02, dur: 0.08, vol: 0.08 }]);
  S.defineSfx('refuse', [{ type: 'square', f0: 180, f1: 120, at: 0, dur: 0.12, vol: 0.07 }, { type: 'square', f0: 150, f1: 100, at: 0.14, dur: 0.14, vol: 0.07 }]);
  S.defineSfx('dusk', [{ type: 'sine', f0: 140, f1: 60, at: 0, dur: 1.4, vol: 0.14 }, { type: 'noise', at: 0, dur: 1.2, vol: 0.05 }]);
  S.defineSfx('taken', [{ type: 'sawtooth', f0: 90, f1: 40, at: 0, dur: 0.5, vol: 0.14 }, { type: 'noise', at: 0.05, dur: 0.25, vol: 0.1 }]);
  S.defineSfx('bell', [{ type: 'triangle', f0: 660, f1: 655, at: 0, dur: 0.6, vol: 0.1 }, { type: 'triangle', f0: 990, f1: 985, at: 0.02, dur: 0.4, vol: 0.05 }]);
  S.defineSfx('knock', [0, 0.22, 0.44].map((at) => ({ type: 'noise', at, dur: 0.05, vol: 0.16 })).concat([0, 0.22, 0.44].map((at) => ({ type: 'sine', f0: 110, f1: 70, at, dur: 0.12, vol: 0.12 }))));
  S.defineSfx('quarrel', [{ type: 'square', f0: 300, f1: 260, at: 0, dur: 0.06, vol: 0.06 }, { type: 'square', f0: 340, f1: 280, at: 0.09, dur: 0.06, vol: 0.06 }]);
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 50, at: 0, dur: 0.8, vol: 0.14 }]);

  // split a line of text on spaces so that no piece is longer than max characters
  const wrap = (str, max) => { const out = []; let line = ''; str.split(' ').forEach((w) => { if (line && (line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; }); if (line) out.push(line); return out; };

  let current = null, started = false, runs = 0;

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

    create() {
      current = this;
      this.H = S.view.height;
      this.OY = Math.floor(clamp((this.H - 640) / 2, 0, 80));             // on a tall phone the village sits a little lower, not pressed against the top
      if (!S.fixed) { runs += 1; S.seed = (Date.now() % 1000003) + runs * 7919; }
      if (!window.__hsHooked) { window.__hsHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.rand = S.rng(S.seed); this.fx = S.rng(S.seed * 7 + 3);
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0;
      // ten houses: three columns by three rows, and one at the bottom in the middle
      const pos = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) pos.push({ x: COLS[c], y: TOP + FOREST + this.OY + 28 + r * ROW, row: r });
      pos.push({ x: COLS[1], y: TOP + FOREST + this.OY + 28 + 3 * ROW, row: 3 });
      this.houses = pos.map((p, i) => ({ id: i, x: p.x, y: p.y, row: p.row, occ: [] }));
      this.laneY = [0, 1, 2, 3].map((r) => TOP + FOREST + this.OY + 28 + r * ROW + DOOR);
      const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      // twelve villagers: four pairs share a roof, four sleep alone, two houses stand empty
      const hs = shuffle(this.houses.slice());
      this.v = NAMES.map((name, id) => ({ id, name, letter: name[0], alive: true, house: null, door: null, x: 0, y: 0, path: [], state: 'home', target: null, slot: 0, fade: 0 }));
      const order = shuffle(this.v.slice());
      for (let k = 0; k < 4; k++) { this.place(order[k * 2], hs[k]); this.place(order[k * 2 + 1], hs[k]); }
      for (let k = 8; k < 12; k++) this.place(order[k], hs[k - 4]);
      this.feuds = {};                                                    // 'a:b' with a<b -> true
      this.slept = {};                                                    // 'a:b' -> nights the two have slept under one roof (the knock spares an old pair)
      this.houses.forEach((h) => { if (h.occ.length === 2) this.slept[this.key(h.occ[0].id, h.occ[1].id)] = 1; });
      this.knock = null;                                                  // tonight's knock: { house, settled, victim }
      let tries = 0; while (Object.keys(this.feuds).length < FEUDS0 && tries++ < 100) { const a = Math.floor(this.rand() * N), b = Math.floor(this.rand() * N); if (a !== b && !this.sameHouse(a, b)) this.feud(a, b); }
      this.night = 0; this.phase = 'day'; this.left = DAY_LEN(1); this.sel = null;
      this.news = ['THE THING TAKES WHOEVER SLEEPS ALONE.', 'TWO TO A HOUSE AND IT PASSES BY.', 'IF NOBODY IS ALONE IT KNOCKS AT THE HOUSE NEAREST THE FOREST.', 'AN OLD PAIR (CANDLE) KEEPS STILL. A NEW PAIR OPENS THE DOOR.', ...this.feudLines()];
      this.msg = null; this.takenNow = []; this.dead = []; this.log = []; this.intro = true;
      this.touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
      this.registerTools();
      S.bindInput(this);
    }

    key(a, b) { return a < b ? a + ':' + b : b + ':' + a; }
    feud(a, b) { this.feuds[this.key(a, b)] = true; }
    hasFeud(a, b) { return !!this.feuds[this.key(a, b)]; }
    sameHouse(a, b) { return this.v[a].house !== null && this.v[a].house === this.v[b].house; }
    alive() { return this.v.filter((p) => p.alive); }
    say(str, col) { this.msg = { str, col: col || '#ffffff', t: 2.6 }; }
    feudLines() { return Object.keys(this.feuds).map((k) => k.split(':').map((s) => this.v[+s].name)).map(([a, b]) => `${a} AND ${b} WILL NOT SHARE A ROOF.`); }
    settled(h) { return h.occ.length === 2 && (this.slept[this.key(h.occ[0].id, h.occ[1].id)] || 0) > 0; }
    rank(h) { return h.row * 1000 + Math.abs(h.x - 180) + (h.x > 180 ? 1 : 0); }      // nearest the forest first: top row, middle column, then left before right
    knockTarget() { let best = null; this.houses.forEach((h) => { if (h.occ.length && (!best || this.rank(h) < this.rank(best))) best = h; }); return best; }
    slotPos(h, slot) { return { x: h.x + (slot === 0 ? -17 : 17), y: h.y + 4 }; }
    doorPos(h) { return { x: h.x, y: h.y + DOOR }; }

    place(p, h) { const slot = h.occ.length === 0 || h.occ[0].slot === 1 ? 0 : 1; p.house = h.id; p.door = null; p.slot = slot; h.occ.push(p); const q = this.slotPos(h, slot); p.x = q.x; p.y = q.y; p.state = 'home'; p.target = null; p.path = []; }
    leave(p) { if (p.house === null) return; const h = this.houses[p.house]; h.occ = h.occ.filter((q) => q !== p); p.house = null; }
    // stand outside a house's door; people already standing there step aside so that everyone can be seen and tapped
    standOut(p, h) {
      const k = this.v.filter((q) => q.alive && q !== p && q.state === 'out' && q.door === h.id).length;
      p.state = 'out'; p.door = h.id; p.target = null; p.path = []; p.x = h.x + ([0, 26, -26, 52, -52][k] || 0); p.y = h.y + DOOR;
    }
    houseAt(x, y) { return this.houses.find((h) => Math.abs(x - h.x) <= HW / 2 + 6 && Math.abs(y - h.y) <= HH / 2 + 6) || null; }
    villagerAt(x, y) { let best = null, bd = 22; this.v.forEach((p) => { if (!p.alive) return; const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }); return best; }

    // the way from where a villager stands to a house's door, along the lanes under the houses and the two corridors between the columns
    route(p, h) {
      const goal = this.doorPos(h), path = [];
      let x = p.x, y = p.y;
      if (p.state === 'home' && p.house !== null) { const d = this.doorPos(this.houses[p.house]); path.push(d); x = d.x; y = d.y; }      // step out of the door first
      const onLane = this.laneY.findIndex((ly) => Math.abs(y - ly) < 1);
      if (onLane < 0) {
        // sent again while walking: in a corridor between rows, go on to the goal's lane, then along it;
        // still between bed and door, step down to the nearest lane first
        const cx = LANES_X.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
        if (Math.abs(x - cx) > 2) { const ly = this.laneY.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a)); path.push({ x, y: ly }); y = ly; return path.concat(this.route({ x, y, state: 'out', house: null }, h)); }
        path.push({ x: cx, y: goal.y }); path.push(goal); return path;
      }
      if (Math.abs(y - goal.y) < 1) { path.push(goal); return path; }                                                                       // same lane: walk along it
      const cx = LANES_X.reduce((a, b) => (Math.abs(b - x) + Math.abs(b - goal.x) < Math.abs(a - x) + Math.abs(a - goal.x) ? b : a));     // the shorter corridor
      path.push({ x: cx, y }); path.push({ x: cx, y: goal.y }); path.push(goal);
      return path;
    }

    // tap a villager, then tap a house: they walk to its door
    send(p, h) {
      if (p.house === h.id && p.state === 'home') { this.sel = null; return; }
      const path = this.route(p, h);
      this.leave(p); p.state = 'walk'; p.door = null; p.target = h.id; p.path = path; this.sel = null; S.sfx('go');
      this.log.push(['send', p.letter, h.id, Math.round(this.t * 10) / 10]);
    }
    arrive(p) {
      const h = this.houses[p.target]; p.target = null;
      const foe = h.occ.find((q) => this.hasFeud(p.id, q.id));
      if (h.occ.length >= 2) { this.log.push(['full', p.letter, h.id, Math.round(this.t * 10) / 10, h.occ.map((q) => q.letter + (q.state))]); this.standOut(p, h); S.sfx('refuse'); this.say(`NO ROOM FOR ${p.name}`, '#ff7a6a'); return; }
      if (foe) { this.log.push(['refused', p.letter, foe.letter, h.id, Math.round(this.t * 10) / 10]); this.standOut(p, h); S.sfx('refuse'); this.say(`${foe.name} WILL NOT LET ${p.name} IN`, '#ff7a6a'); return; }
      this.place(p, h); S.sfx('door');
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30);
      S.input.update();
      this.t += dt;
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (this.state === 'ready') { if (S.input.pressed) { this.state = 'playing'; started = true; } return; }
      if (this.state !== 'playing') { this.endT += dt; if (this.endT > 1.2 && S.input.pressed) this.scene.restart(); return; }
      this.v.forEach((p) => { if (p.fade > 0) p.fade = Math.max(0, p.fade - dt * 0.9); });
      if (this.phase === 'day') {
        this.left -= dt;
        // walkers follow their path, waypoint by waypoint; a leftover of this frame's step carries into the next leg
        this.v.forEach((p) => {
          if (p.state !== 'walk') return;
          let s = WALK * dt;
          while (s > 0 && p.state === 'walk') {
            const w = p.path[0]; if (!w) { this.arrive(p); break; }
            const dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy);
            if (d <= s) { p.x = w.x; p.y = w.y; p.path.shift(); s -= d; if (!p.path.length) { this.arrive(p); break; } } else { p.x += dx / d * s; p.y += dy / d * s; s = 0; }
          }
        });
        if (S.input.pressed) { this.intro = false; this.tap(S.input.x / RES, S.input.y / RES); }
        if (this.left <= 0) this.dusk();
      } else if (this.phase === 'night') {
        this.left -= dt;
        // the taken go one by one through the night
        if (this.knock && !this.knock.heard && this.left <= this.knock.at) { this.knock.heard = true; S.sfx('knock'); }
        this.takenNow.forEach((p) => { if (p.alive && this.left <= p.at) { p.alive = false; p.fade = 1; this.leave(p); this.dead.push(p.name); S.sfx('taken', 0.9 + this.fx() * 0.3); } });
        if (this.left <= 0) this.dawn();
      } else if (this.phase === 'morning') {
        this.left -= dt;
        if (this.left <= 0 || (S.input.pressed && this.left < MORNING_LEN - 0.6)) { this.phase = 'day'; this.left = DAY_LEN(this.night + 1); S.sfx('bell'); }
      }
    }

    tap(x, y) {
      const p = this.villagerAt(x, y), h = this.houseAt(x, y);
      if (this.sel !== null) {
        const s = this.v[this.sel];
        // a tap on a house sends the chosen villager there, even when somebody is home; a tap on a villager outside chooses them instead
        if (h) { this.send(s, h); return; }
        if (p && p !== s) { this.sel = p.id; S.sfx('tap'); return; }
        this.sel = null; return;
      }
      if (p) { this.sel = p.id; S.sfx('tap'); return; }
      if (h && h.occ.length) { this.sel = h.occ[0].id; S.sfx('tap'); }      // tapping a house picks the first person in it
    }

    dusk() {
      this.phase = 'night'; this.night += 1; this.left = NIGHT_LEN; this.sel = null; S.sfx('dusk');
      // anyone still walking is outside when the light goes
      this.v.forEach((p) => { if (p.state === 'walk') { p.state = 'out'; p.target = null; p.path = []; p.door = null; } });
      const alone = this.alive().filter((p) => p.state !== 'home' || this.houses[p.house].occ.length < 2);
      this.takenNow = alone.map((p, i) => { p.at = NIGHT_LEN - 1.2 - i * (3.2 / Math.max(1, alone.length)); p.why = p.state !== 'home' ? 'OUTSIDE' : 'ALONE'; return p; });
      this.knock = null;
      if (!alone.length) {
        // nobody to take: it knocks at the occupied house nearest the forest; an old pair keeps still, a new pair opens
        const h = this.knockTarget();
        if (h) {
          const settled = this.settled(h), victim = settled ? null : h.occ[Math.floor(this.rand() * 2)];
          this.knock = { house: h.id, settled, victim, pair: h.occ.map((q) => q.name), at: NIGHT_LEN - 1.6, heard: false };
          if (victim) { victim.at = NIGHT_LEN - 2.8; victim.why = ''; this.takenNow = [victim]; }
        }
      }
      this.log.push(['night', this.night, alone.map((p) => p.letter), this.knock ? [this.knock.house, this.knock.settled, this.knock.victim && this.knock.victim.letter] : null]);
    }

    dawn() {
      const taken = this.takenNow.map((p) => p.name + (p.why ? ` (${p.why})` : '')); this.takenNow = [];
      this.houses.forEach((h) => { if (h.occ.length === 2) { const k = this.key(h.occ[0].id, h.occ[1].id); this.slept[k] = (this.slept[k] || 0) + 1; } });
      // quarrels: some of the pairs who shared a roof fall out; one of them storms out and the pair is a feud from now on
      const pairs = this.houses.filter((h) => h.occ.length === 2);
      const n = Math.min(QUARRELS[this.night] || 4, pairs.length), out = [];
      for (let i = pairs.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [pairs[i], pairs[j]] = [pairs[j], pairs[i]]; }
      for (let k = 0; k < n; k++) { const h = pairs[k], a = h.occ[0], b = h.occ[1]; this.feud(a.id, b.id); const w = this.rand() < 0.5 ? a : b; this.leave(w); this.standOut(w, h); out.push([w.name, w === a ? b.name : a.name]); }
      this.news = [];
      this.news.push(taken.length ? `TAKEN IN THE NIGHT: ${taken.join(', ')}.` : 'NOBODY WAS TAKEN. THE DOORS STAYED SHUT.');
      if (this.knock) this.news.push(this.knock.settled ? `IT KNOCKED AT ${this.knock.pair[0]} AND ${this.knock.pair[1]}'S DOOR. THEY KEPT STILL.` : `IT KNOCKED AT ${this.knock.pair[0]} AND ${this.knock.pair[1]}'S DOOR. ${this.knock.victim.name} OPENED.`);
      this.knock = null;
      if (out.length >= 3) this.news.push(`STORMED OUT: ${out.map(([w, o]) => `${w} ON ${o}`).join(', ')}. NEVER AGAIN, ANY OF THEM.`);
      else out.forEach(([w, o]) => this.news.push(`${w} STORMED OUT ON ${o}. NEVER AGAIN.`));
      const alive = this.alive().length;
      if (alive < NEED) { this.finish(false); return; }
      if (this.night >= NIGHTS) { this.finish(true); return; }
      if (alive % 2 === 1) this.news.push(`${alive} LEFT. SOMEBODY MUST SLEEP ALONE TONIGHT.`);
      this.phase = 'morning'; this.left = MORNING_LEN; if (out.length) S.sfx('quarrel');
    }

    finish(won) { if (this.state !== 'playing') return; this.state = won ? 'won' : 'lost'; this.endT = 0; this.phase = 'day'; S.sfx(won ? 'won' : 'lost'); }

    // ---------- hooks for the test tools ----------
    registerTools() {
      const self = this;
      // the intended player: at the start of every day, pair everyone who is alive without a feud, then send them, one tap each
      const make = (kind, pace) => {      // pace: frames between taps (a person needs time to look)
        let plan = null, planDay = -1, step = 0, cool = 0;
        return () => {
          if (self.state !== 'playing') return { down: false };
          if (self.phase === 'morning') { cool += 1; return { down: cool % 2 === 0, x: 180 * RES, y: 20 * RES }; }      // taps until the morning is skipped
          if (self.phase !== 'day') { planDay = -1; return { down: false }; }
          if (planDay !== self.night) { planDay = self.night; plan = kind === 'naive' ? [] : self.plan(); step = 0; cool = 2; }
          if (cool > 0) { cool -= 1; return { down: false }; }
          const cmd = plan[step];
          if (!cmd) return { down: false };
          const p = self.v[cmd[0]], h = self.houses[cmd[1]];
          cool = pace || 2;
          if (p.target === h.id || (p.house === h.id && p.state === 'home')) { step += 1; return { down: false }; }      // already done
          if (self.sel !== p.id) return { down: true, x: p.x * RES, y: p.y * RES };                                     // choose them first
          step += 1; return { down: true, x: h.x * RES, y: h.y * RES };
        };
      };
      S.registerApi({
        observe: () => ({ t: this.t, phase: this.phase, left: Math.round(this.left * 10) / 10, night: this.night, alive: this.alive().length, sel: this.sel, dead: this.dead, log: this.log,
          villagers: this.v.map((p) => ({ id: p.id, name: p.letter, alive: p.alive, house: p.house, state: p.state, x: Math.round(p.x), y: Math.round(p.y) })),
          houses: this.houses.map((h) => ({ id: h.id, x: h.x, y: h.y, row: h.row, occ: h.occ.map((q) => q.id), settled: this.settled(h) })), feuds: Object.keys(this.feuds), slept: this.slept, knock: this.knock ? { house: this.knock.house, settled: this.knock.settled } : null }),
        status: () => ({ state: this.state, score: this.alive().length * 10 + this.night + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: make(), showcase: make(), naive: make('naive'), slow: make('', 45), slower: make('', 70), p20: make('', 20), p30: make('', 30), p36: make('', 36) },
      });
    }

    // a matching of the living that avoids feuds (greedy, many random orders, keep the largest), then a house for every pair
    plan() {
      const alive = this.alive(), r = S.rng(S.seed * 31 + this.night);
      // a matching of everyone alive that avoids feuds: many random greedy tries, keep the largest, and among those the one that leaves most pairs where they are
      const together = (a, b) => a.house !== null && a.house === b.house && a.state === 'home' && b.state === 'home';
      const old = (a, b) => (this.slept[this.key(a.id, b.id)] || 0) > 0;
      const worth = (a, b) => (together(a, b) ? 2 : 0) + (old(a, b) ? 3 : 0);
      let best = [], bestScore = -1;
      for (let attempt = 0; attempt < 120; attempt++) {
        const order = alive.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        const used = new Set(), pairs = [];
        order.forEach((a) => { if (used.has(a.id)) return; let mate = null, mw = -1; order.forEach((c) => { if (c === a || used.has(c.id) || this.hasFeud(a.id, c.id)) return; const w = worth(a, c); if (w > mw) { mw = w; mate = c; } }); if (mate) { used.add(a.id); used.add(mate.id); pairs.push([a, mate]); } });
        const score = pairs.length * 100 + pairs.reduce((acc, [a, b]) => acc + worth(a, b), 0);
        if (score > bestScore) { bestScore = score; best = pairs; }
      }
      this.lastPairs = best.map(([a, b]) => a.letter + b.letter);
      const taken = new Set(), paired = new Set();
      best.forEach(([a, b]) => { paired.add(a.id); paired.add(b.id); });
      best.forEach(([a, b]) => { if (a.house !== null && a.house === b.house) taken.add(a.house); });
      const emptyHouse = () => this.houses.find((c) => !taken.has(c.id) && c.occ.length === 0);
      const farEmpty = () => this.houses.filter((c) => !taken.has(c.id) && c.occ.length === 0).sort((x, y) => this.rank(y) - this.rank(x))[0];      // the empty house farthest from the forest
      const houseOf = (a, b) => { for (const p of [a, b]) if (p.house !== null && !taken.has(p.house)) return this.houses[p.house]; return emptyHouse() || this.houses.find((c) => !taken.has(c.id)); };
      const plans = best.map(([a, b]) => { const h = a.house !== null && a.house === b.house ? this.houses[a.house] : houseOf(a, b); taken.add(h.id); return { who: [a, b], h }; });
      // the knock goes to the occupied house nearest the forest: an old pair must hold it. If a new pair holds it, the old pair nearest the forest
      // takes that house and the new pair goes to an empty house (or, if none is empty, to the old pair's house)
      if (plans.length > 1) {
        const top = plans.reduce((x, y) => (this.rank(y.h) < this.rank(x.h) ? y : x));
        if (!old(top.who[0], top.who[1])) {
          const olds = plans.filter((pl) => old(pl.who[0], pl.who[1]));
          if (olds.length) { const g = olds.reduce((x, y) => (this.rank(y.h) < this.rank(x.h) ? y : x)); const e = farEmpty(); const t = top.h; if (e && this.rank(e) > this.rank(t)) { top.h = e; taken.add(e.id); } else top.h = g.h; g.h = t; }
        }
      }
      // the unpaired go to the houses nobody needs, so that they do not block a pair at the door
      alive.filter((p) => !paired.has(p.id)).forEach((p) => { const h = emptyHouse() || this.houses.find((c) => !taken.has(c.id)); if (h) { taken.add(h.id); plans.push({ who: [p], h }); } });
      // send the leavers before the arrivers: a pair's commands wait until everyone who must leave its house has been sent (a villager leaves the moment
      // they are sent). When nothing can go (two pairs swapping houses), the stuck pair takes an empty house instead, or goes anyway if there is none
      const stays = {}; plans.forEach((pl) => { stays[pl.h.id] = pl.who.map((q) => q.id); });
      const ordered = [], left = new Set();
      let rest = plans.slice();
      const ready = (pl) => pl.h.occ.every((q) => pl.who.includes(q) || left.has(q.id));
      while (rest.length) {
        let batch = rest.filter(ready);
        if (!batch.length) { const pl = rest[0]; const e = farEmpty(); const guard = plans.reduce((x, y) => (this.rank(y.h) < this.rank(x.h) ? y : x)); if (e && pl !== guard && this.rank(e) > this.rank(guard.h)) { delete stays[pl.h.id]; taken.delete(pl.h.id); pl.h = e; taken.add(e.id); stays[e.id] = pl.who.map((q) => q.id); } batch = [pl]; }
        batch.forEach((pl) => { pl.who.forEach((p) => { left.add(p.id); if (!(p.house === pl.h.id && p.state === 'home')) ordered.push([p.id, pl.h.id]); }); });
        rest = rest.filter((pl) => !batch.includes(pl));
      }
      return ordered;
    }

    // ---------- drawing: plain shapes only ----------
    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx) return;
      const H = this.H, t = this.t, OY = this.OY;
      const night = this.phase === 'night' && this.state === 'playing';
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.fillStyle = night ? '#0b0d14' : '#1a1d26'; ctx.fillRect(-10, -10, 380, H + 20);
      // snow between the houses, and the lanes the villagers walk
      ctx.fillStyle = night ? '#141722' : '#2a2e3a'; ctx.fillRect(16, TOP + OY, 328, FOREST + 3 * ROW + 100);
      // the forest along the top, with the path it comes down in the middle
      const fy = TOP + OY, fh = FOREST - 10;      // the trees stand in the band above the first roofs; on a tall phone the forest is deeper
      ctx.fillStyle = night ? '#070a0c' : '#111a16'; ctx.fillRect(0, TOP - 6, 360, OY + fh + 8);
      ctx.fillStyle = night ? '#0d1612' : '#1b2a22';
      for (let row = 0, base = fy + fh + 1; base - 20 > TOP - 6; row++, base -= 14) for (let x = 4 + (row % 2) * 10; x < 360; x += 20) { if (x > 150 && x < 196) continue; ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + 8, base - 20); ctx.lineTo(x + 16, base); ctx.fill(); }
      ctx.fillStyle = night ? '#141722' : '#2a2e3a'; ctx.fillRect(166, TOP - 6, 28, OY + fh + 8);      // the path out of the trees
      ctx.fillStyle = night ? '#3a3f55' : '#5a6070'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('FOREST', 180, fy + fh - 3);
      const target = this.phase === 'day' ? this.knockTarget() : null;
      const nobodyAlone = this.phase === 'day' && !this.alive().some((p) => p.state !== 'home' || !this.houses[p.house] || this.houses[p.house].occ.length < 2);
      ctx.fillStyle = night ? '#191c28' : '#30343f';
      this.laneY.forEach((ly, r) => { if (r < 3) ctx.fillRect(16, ly - 7, 328, 14); });
      LANES_X.forEach((lx) => ctx.fillRect(lx - 7, TOP + OY + FOREST + 6, 14, 3 * ROW + DOOR + 1));
      ctx.fillRect(LANES_X[0] - 7, this.laneY[3] - 7, LANES_X[1] - LANES_X[0] + 14, 14);      // the short lane to the bottom house
      // houses
      this.houses.forEach((h) => {
        const x0 = h.x - HW / 2, y0 = h.y - HH / 2, full = h.occ.length === 2, lit = !night || full;
        ctx.fillStyle = night ? (full ? '#2a2b2e' : '#121319') : '#3a3f4c'; ctx.fillRect(x0, y0, HW, HH);
        ctx.strokeStyle = lit ? '#8b93a5' : '#2d313c'; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, HW, HH);
        ctx.fillStyle = lit ? '#2b2f3a' : '#0f1016'; ctx.fillRect(x0 + 8, y0 - 12, HW - 16, 12);      // roof strip
        if (full) { const oldPair = this.settled(h); ctx.fillStyle = oldPair ? '#ffd23a' : night ? '#9fb3d9' : '#8b93a5'; ctx.fillRect(h.x - 6, y0 - 9, 12, 6); if (oldPair) { ctx.fillStyle = '#fff2a0'; ctx.fillRect(h.x - 1, y0 - 12, 2, 3); } }      // a window: two inside; a candle: an old pair
        if (nobodyAlone && target === h) { ctx.strokeStyle = this.settled(h) ? 'rgba(200,206,219,0.8)' : '#ff5a5a'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.strokeRect(x0 - 5, y0 - 17, HW + 10, HH + 22); ctx.setLineDash([]); }      // where the knock would go tonight
        if (night && this.knock && this.knock.heard && this.knock.house === h.id) { const k = clamp((this.knock.at - this.left) / 0.9, 0, 1); ctx.fillStyle = `rgba(255,255,255,${0.9 - 0.8 * k})`; ctx.fillRect(h.x - 7, y0 + HH - 12, 14, 12); ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('KNOCK KNOCK', h.x, y0 + HH + 30); }
        if (this.sel !== null && this.phase === 'day') { const s = this.v[this.sel]; const foe = h.occ.find((q) => this.hasFeud(s.id, q.id)); if (foe) { ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2.5; ctx.strokeRect(x0 - 3, y0 - 3, HW + 6, HH + 6); } else if (h.occ.length < 2 && s.house !== h.id) { ctx.strokeStyle = 'rgba(127,216,139,0.7)'; ctx.lineWidth = 2; ctx.strokeRect(x0 - 3, y0 - 3, HW + 6, HH + 6); } }
        ctx.fillStyle = '#5a6070'; ctx.fillRect(h.x - 5, y0 + HH - 10, 10, 10);      // door
      });
      // villagers
      this.v.forEach((p) => {
        if (!p.alive && p.fade <= 0) return;
        const a = p.alive ? 1 : p.fade, dim = night && p.state === 'home' && this.houses[p.house] && this.houses[p.house].occ.length === 2;
        ctx.globalAlpha = a * (dim ? 0.35 : 1);
        const out = p.state !== 'home';
        ctx.fillStyle = out ? (night ? '#ff5a5a' : '#c8cedb') : (night ? '#ff8a6a' : '#e8ecf4');
        if (!p.alive) ctx.fillStyle = '#ff3a3a';
        ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, TAU); ctx.fill();
        if (this.sel === p.id) { ctx.strokeStyle = '#ffd23a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p.x, p.y, 14 + Math.sin(t * 8), 0, TAU); ctx.stroke(); }
        ctx.fillStyle = '#14161b'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.letter, p.x, p.y + 1);
        ctx.globalAlpha = 1;
      });
      // feud lines: faint ones from everyone who still needs a roof, when nobody is chosen; clear ones from the chosen villager
      if (this.sel === null && this.phase === 'day') { ctx.strokeStyle = 'rgba(255,90,90,0.28)'; ctx.lineWidth = 1.5; this.alive().forEach((s) => { if (s.state === 'home' && this.houses[s.house] && this.houses[s.house].occ.length === 2) return; this.v.forEach((q) => { if (q.alive && q !== s && this.hasFeud(s.id, q.id)) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } }); }); }
      if (this.sel !== null && this.phase === 'day') { const s = this.v[this.sel]; ctx.strokeStyle = 'rgba(255,90,90,0.55)'; ctx.lineWidth = 1.5; this.v.forEach((q) => { if (q.alive && q !== s && this.hasFeud(s.id, q.id)) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } }); }
      // top strip: where we are in the week, the clock, the living
      ctx.fillStyle = '#0f1117'; ctx.fillRect(0, 0, 360, TOP - 4);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#c8cedb'; ctx.font = 'bold 13px monospace';
      const when = this.phase === 'night' ? `NIGHT ${this.night} OF ${NIGHTS}` : this.phase === 'morning' ? `DAWN ${this.night}` : `DAY ${Math.min(NIGHTS, this.night + 1)} OF ${NIGHTS}`;
      ctx.fillText(when, 14, 24);
      ctx.textAlign = 'right'; ctx.fillText(`ALIVE ${this.alive().length} / ${N}   NEED ${NEED}`, 346, 24);
      ctx.textAlign = 'left';
      const total = this.phase === 'day' ? DAY_LEN(this.night + 1) : this.phase === 'night' ? NIGHT_LEN : MORNING_LEN, frac = clamp(this.left / total, 0, 1);
      ctx.fillStyle = '#2a2e3a'; ctx.fillRect(14, 36, 332, 10);
      ctx.fillStyle = this.phase === 'day' ? (frac < 0.25 ? '#ff7a6a' : '#ffd23a') : this.phase === 'night' ? '#4a4f8a' : '#7fd88b'; ctx.fillRect(14, 36, 332 * frac, 10);
      ctx.fillStyle = '#8b93a5'; ctx.font = '11px monospace';
      ctx.fillText(this.phase === 'day' ? (frac < 0.25 ? 'DUSK IS COMING' : 'DAY: TAP A VILLAGER, THEN A HOUSE') : this.phase === 'night' ? 'NIGHT. THE DOORS ARE SHUT.' : 'MORNING. THE HEARSAY.', 14, 62);
      const outside = this.alive().filter((p) => p.state !== 'home').length, alone = this.alive().filter((p) => p.state === 'home' && this.houses[p.house].occ.length < 2).length;
      if (this.phase === 'day') {
        const edgeOld = target && this.settled(target);
        ctx.fillStyle = outside + alone ? '#ff7a6a' : edgeOld ? '#7fd88b' : '#ffb347'; ctx.textAlign = 'right';
        ctx.fillText(outside + alone ? `${alone} ALONE, ${outside} OUTSIDE` : edgeOld ? 'ALL PAIRED. AN OLD PAIR HOLDS THE EDGE' : 'ALL PAIRED. A NEW PAIR IS NEAREST THE FOREST', 346, 78); ctx.textAlign = 'left';
      }
      // bottom: the message, and the hearsay in the morning
      const BY = TOP + FOREST + OY + 28 + 3 * ROW + DOOR + 30;
      if (this.msg) { ctx.fillStyle = this.msg.col; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center'; ctx.fillText(this.msg.str, 180, BY); }
      if (this.phase === 'morning' || (this.phase === 'day' && this.night === 0 && this.intro && this.t < 14 && this.state === 'playing')) {
        // each piece of news in its colour, long ones wrapped; then the hint that a tap goes on
        const lines = [];
        this.news.forEach((s) => { const col = s.startsWith('TAKEN') ? '#ff7a6a' : s.includes('STORMED') ? '#ffb347' : '#c8cedb'; wrap(s, 48).forEach((l) => lines.push([l, col])); });
        if (this.phase === 'morning' && this.left < MORNING_LEN - 0.6) lines.push(['', ''], ['TAP TO GO ON', Math.sin(t * 4) > -0.3 ? '#ffd23a' : '#8a6c36']);
        const y0 = Math.min(H - 20 - lines.length * 16, BY + 14);
        ctx.fillStyle = 'rgba(8,9,12,0.86)'; ctx.fillRect(10, y0 - 18, 340, lines.length * 16 + 26); ctx.strokeStyle = '#3a404b'; ctx.lineWidth = 1.5; ctx.strokeRect(10, y0 - 18, 340, lines.length * 16 + 26);
        ctx.textAlign = 'center'; ctx.font = 'bold 11px monospace';
        lines.forEach(([str, col], k) => { ctx.fillStyle = col; ctx.fillText(str, 180, y0 + k * 16); });
      }
      ctx.textAlign = 'center';
      if (this.state === 'ready') {
        ctx.fillStyle = 'rgba(8,9,12,0.9)'; ctx.fillRect(0, 70, 360, H);
        const y = Math.round(Math.min(H, 640) * 0.30) + OY;
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px monospace'; ctx.fillText('HEARSAY', 180, y);
        ctx.fillStyle = '#8b93a5'; ctx.font = '12px monospace'; ctx.fillText('GREY TOY: ONE VILLAGE, NO ART', 180, y + 22);
        ctx.fillStyle = '#c8cedb'; ctx.font = 'bold 12px monospace';
        ['EVERY NIGHT THE THING TAKES', 'WHOEVER SLEEPS ALONE.', '', 'BY DAY: TAP A VILLAGER, TAP A HOUSE.', 'TWO TO A HOUSE. SOME REFUSE EACH OTHER.', 'EVERY MORNING YOU HEAR WHO FELL OUT.', '', 'IF NOBODY IS ALONE, IT KNOCKS AT THE', 'HOUSE NEAREST THE FOREST. AN OLD PAIR', '(CANDLE) KEEPS STILL. A NEW PAIR OPENS.', '', `SEVEN NIGHTS. KEEP ${NEED} OF ${N} ALIVE.`].forEach((str, k) => ctx.fillText(str, 180, y + 50 + k * 17));
        ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffd23a' : '#8a6c36'; ctx.font = 'bold 15px monospace'; ctx.fillText(this.touch ? 'TAP TO START' : 'CLICK TO START', 180, y + 50 + 12 * 17 + 14);
      } else if (this.state !== 'playing') {
        const won = this.state === 'won', EY = Math.round(Math.min(H, 640) * 0.36) + OY;
        ctx.fillStyle = 'rgba(8,9,12,0.97)'; ctx.fillRect(0, 0, 360, H);
        ctx.fillStyle = won ? '#7fd88b' : '#ff7a6a'; ctx.font = 'bold 20px monospace'; ctx.fillText(won ? 'THE SEVENTH DAWN' : 'TOO FEW TO BURY THE REST', 180, EY);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px monospace'; ctx.fillText(won ? `${this.alive().length} OF ${N} SAW THE THAW` : `${this.alive().length} LEFT AFTER NIGHT ${this.night}`, 180, EY + 30);
        ctx.font = '12px monospace'; ctx.fillStyle = '#c8cedb';
        const takenLines = this.dead.length ? wrap(`TAKEN: ${this.dead.join(', ')}`, 44) : ['NOBODY WAS TAKEN. NOT ONE.'];
        takenLines.forEach((str, k) => ctx.fillText(str, 180, EY + 56 + k * 16));
        const y2 = EY + 56 + takenLines.length * 16 + 4;
        ctx.fillText(`FEUDS AT THE END: ${Object.keys(this.feuds).length}   TIME ${Math.round(this.t)}s`, 180, y2);
        if (this.endT > 1.2) { ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffffff' : '#8b93a5'; ctx.font = 'bold 13px monospace'; ctx.fillText(this.touch ? 'TAP TO PLAY AGAIN' : 'CLICK TO PLAY AGAIN', 180, y2 + 42); }
      }
      ctx.restore();
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: '#1a1d26' });
})();
