// KID SOCCER (arcade #2), rebuilt 13 Dec 2026 to the arcade quality bar. Saturday morning league in the park, in autumn.
// You coach the Bumblebees, five-year-olds who chase the ball in one big blob. Tap the pitch to call your nearest player to that spot:
// a player who stands where you put them takes a loose ball cleanly and shoots straight; the blob kicks wherever. Score before the Grapes do.
// Five match days: the first match; the mud; two of yours picking daisies; the big kids; the cup final, with a dog.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 200, WH = 320, LX = 44, RX = 156, TOPY = 30, BOTY = 290, GX0 = 77, GX1 = 123, CX = 100, CY = 160, KP = 2.7;
  const LV = [
    { name: 'THE FIRST MATCH', line: 'CALL A PLAYER OUT OF THE BLOB', goal: 2, time: 34, par: 24, them: 1.04, ours: 4, theirs: 4, grass: '#5cb84a' },
    { name: 'THE MUDDY PITCH', line: 'THE BALL STICKS IN THE MUD', goal: 2, time: 34, par: 26, them: 1.05, ours: 5, theirs: 5, rain: true, mud: true, grass: '#4a9a44' },
    { name: 'THE DAISY CHAIN', line: 'TWO OF YOURS WANDER OFF', goal: 2, time: 34, par: 26, them: 1.1, ours: 5, theirs: 5, daisies: true, grass: '#66c454' },
    { name: 'THE BIG KIDS', line: 'THEY ARE SIX, AND FAST', goal: 2, time: 34, par: 26, them: 1.2, ours: 5, theirs: 5, wind: true, big: true, grass: '#5cb04c' },
    { name: 'THE CUP FINAL', line: 'AND THERE IS A DOG', goal: 3, time: 36, par: 30, them: 1.18, ours: 5, theirs: 6, dog: true, gold: true, grass: '#74b844' },
  ];
  S.defineSfx('whistle', [{ type: 'sine', f0: 2100, f1: 2300, at: 0, dur: 0.12, vol: 0.07 }, { type: 'sine', f0: 2300, f1: 2100, at: 0.13, dur: 0.18, vol: 0.06 }]);
  S.defineSfx('kick', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.22, bp: 900, q: 1.2 }, { type: 'triangle', f0: 330, f1: 160, at: 0, dur: 0.09, vol: 0.1 }]);
  S.defineSfx('woof', [{ type: 'sawtooth', f0: 600, f1: 380, at: 0, dur: 0.1, vol: 0.1 }, { type: 'sawtooth', f0: 620, f1: 400, at: 0.16, dur: 0.1, vol: 0.09 }]);
  const SKINS = ['skin', 'skinB', '#e8b48a', '#c88a5a', '#f4d0b0', '#a8704a'], HAIRS = ['wood', 'ink', 'straw', 'red', 'wood'], STYLES = ['short', 'curls', 'pigtails', 'bob', 'short', 'bun'];
  const kidSpec = (G, team, big) => ({ skin: G.pick(SKINS), hair: [G.pick(HAIRS), 2], hairStyle: G.pick(STYLES), top: 'tee', c: team ? ['#8a4ac8', 2] : ['#ffd02a', 3], sleeves: 'short', bottom: 'shorts', bc: team ? ['#3a2a5a', 2] : ['ink', 1], shoes: ['ink', 1], acc: team ? '#8a4ac8' : '#ffd02a', bw: big ? 0.92 : 0.84, bh: big ? 0.8 : 0.68, iris: G.pick(['wood', 'sp1', 'sp3']) });
  const COACH = { skin: 'skin', hair: ['wood', 1], hairStyle: 'short', top: 'jacket', c: ['#d8403a', 3], c2: ['white', 4], bottom: 'trousers', bc: ['#d8403a', 2], hat: 'flatcap', hc: ['ink', 2], shoes: ['white', 4], iris: 'wood' };
  const PARENTS = [
    { skin: 'skin', hair: ['straw', 3], hairStyle: 'bob', top: 'jacket', c: ['#3a8ac8', 3], bottom: 'trousers', bc: ['#2a3a5a', 2], iris: 'sp1', umb: '#e8423c' },
    { skin: 'skinB', hair: ['ink', 1], hairStyle: 'short', top: 'jacket', c: ['#4a7a3a', 2], bottom: 'trousers', bc: ['#5a4a3a', 2], tache: true, iris: 'wood', umb: '#ffc93a' },
    { skin: '#e8b48a', hair: ['wood', 2], hairStyle: 'bun', top: 'blouse', c: ['#e88aa8', 3], bottom: 'skirt', bc: ['#5a3a6a', 2], iris: 'wood', umb: '#3a8ee8' },
    { skin: 'skin', hair: ['white', 3], hairStyle: 'bald', top: 'jacket', c: ['#a8784a', 2], bottom: 'trousers', bc: ['#4a4a4a', 2], tache: true, iris: 'rock', umb: '#4cc070' },
    { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'curls', top: 'shirt', c: ['#f2e8c8', 4], bottom: 'trousers', bc: ['#3a5a8a', 2], iris: 'wood', umb: '#e8423c' },
    { skin: 'skin', hair: ['red', 2], hairStyle: 'long', top: 'jacket', c: ['#6a4a8a', 2], bottom: 'trousers', bc: ['#2a2a3a', 2], iris: 'sp3', umb: '#ffc93a' },
  ];
  let last = -99;
  function kid(G, team, d) { const k = { team, x: CX + G.rnd(-40, 40), y: team ? CY - 30 - G.rand() * 30 : CY + 30 + G.rand() * 30, sp: 24 * (0.9 + G.rand() * 0.2) * (team ? d.them : 1), spec: kidSpec(G, team, team && d.big), spot: null, hold: 0, ph: G.rand() * 6, kickT: 0, jx: G.rnd(-6, 6), jy: G.rnd(-6, 6), blink: G.rnd(1, 4) }; return k; }

  Stage.run({
    slug: 'kid-soccer', title: 'KID SOCCER', lives: 3, world: { W: WW, H: WH }, scales: [2.25, KP], levels: LV,
    hint: { type: 'tap', x: 230, y: 250 }, uiColors: { edge: '#ffd02a', text: '#fff6d0', panel: 'rgba(20, 30, 16, 0.88)', dim: '#5a6a4a' },
    camera: (G, w) => { const b = w.ball || { x: CX, y: CY }; return { x: CX, y: b.y - 10, k: KP }; }, establish: () => ({ x: CX, y: CY, k: 2.25 }),
    setup(G) { return { kids: [], ball: { x: CX, y: CY, vx: 0, vy: 0, z: 0, vz: 0 }, calls: [], joyT: 0, sadT: 0, pause: 0, us: 0, them: 0, drops: [], leaves: [], coachY: CY, point: 0, pointAt: [CX, CY], dog: null, dogT: 6 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.kids = []; w.calls = []; w.us = 0; w.them = 0; w.pause = 0.8; w.dog = null; w.dogT = 5;
      for (let i = 0; i < d.ours; i++) { const k = kid(G, 0, d); if (d.daisies && i < 2) { k.dreamer = true; k.flower = [i ? RX - 12 : LX + 12, CY + 60 + i * 40]; } w.kids.push(k); } for (let i = 0; i < d.theirs; i++) w.kids.push(kid(G, 1, d));
      w.ball = { x: CX, y: CY, vx: 0, vy: 0, z: 0, vz: 0 }; w.drops = []; w.leaves = []; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (w.them === 0 ? 1 : 0); },

    // ---------- the park, drawn once at each scale (each match day dressed its own way) ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0], RG = HD.RI[d.grass], RG2 = HD.RI[HD.rampOf(d.grass)[4]], RL = HD.RI['#f4f4e8'], RM = HD.RI['#6a4a2e'], W0 = Math.ceil(WW * s), H0 = Math.ceil(WH * s);
      for (let py = 0; py < H0; py++) { const wy = (py + 0.5) / s, band = Math.floor((wy - TOPY) / 20) & 1; for (let px = 0; px < W0; px++) { const wx = (px + 0.5) / s, off = wx < LX - 6 || wx > RX + 6 || wy < TOPY - 10 || wy > BOTY + 10;
        let sh = off ? 2 : band ? 3 : 4; if (d.mud && !off) { const m = Math.hypot((wx - CX) / 28, (wy - CY) / 18) + Math.sin(wx * 0.3) * 0.15; if (m < 1) { b.put(px, py, RM, m < 0.6 ? 2 : 3); continue; } if (Math.hypot(wx - 60, wy - 236) < 8 || Math.hypot(wx - 140, wy - 90) < 7) { b.put(px, py, HD.RI['#5a8ab8'], 3); continue; } }
        b.put(px, py, band && !off ? RG2 : RG, (off ? 2 : 3) + (d.gold && ((wx + wy) % 23) < 1 ? 1 : 0)); } }
      // lines, a little wobbly (a volunteer painted them)
      const ln = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const t = i / n, wob = Math.sin((x0 + y0 + i) * 0.3) * 0.3; g.rect(x0 + (x1 - x0) * t - 0.5 + wob * (y1 !== y0 ? 1 : 0), y0 + (y1 - y0) * t - 0.5 + wob * (x1 !== x0 ? 1 : 0), 1.1, 1.1, RL, 4); } };
      ln(LX, TOPY, RX, TOPY); ln(LX, BOTY, RX, BOTY); ln(LX, TOPY, LX, BOTY); ln(RX, TOPY, RX, BOTY); ln(LX, CY, RX, CY);
      for (let a = 0; a < 80; a++) { const t = a / 80 * HD.TAU; g.rect(CX + Math.cos(t) * 18 - 0.5, CY + Math.sin(t) * 18 - 0.5, 1.1, 1.1, RL, 4); }
      ln(62, TOPY, 62, TOPY + 24); ln(138, TOPY, 138, TOPY + 24); ln(62, TOPY + 24, 138, TOPY + 24); ln(62, BOTY - 24, 62, BOTY); ln(138, BOTY - 24, 138, BOTY); ln(62, BOTY - 24, 138, BOTY - 24);
      // the goals: posts, a crossbar and a net
      [[TOPY, -1], [BOTY, 1]].forEach(([gy, dir]) => { const y0 = dir < 0 ? gy - 9 : gy; g.rect(GX0, y0, GX1 - GX0, 9, 'white', (px, py) => ((Math.floor(g.wx(px) * 0.9) + Math.floor(g.wy(py) * 0.9)) & 1 ? 3 : 2)); g.rect(GX0 - 1, gy - (dir < 0 ? 10 : 0), 1.6, 10, 'white', 5); g.rect(GX1 - 0.6, gy - (dir < 0 ? 10 : 0), 1.6, 10, 'white', 5); g.rect(GX0 - 1, dir < 0 ? gy - 10 : gy + 9, GX1 - GX0 + 2, 1.4, 'white', 5); });
      // corner flags
      [[LX, TOPY], [RX, TOPY], [LX, BOTY], [RX, BOTY]].forEach(([x, y]) => { g.rect(x - 0.4, y - 8, 0.8, 8, 'white', 4); g.poly([[x + 0.4, y - 8], [x + 5, y - 6.5], [x + 0.4, y - 5]], '#e8423c', 4); });
      // autumn trees around the park, their shadows long to the lower left
      for (let i = 0; i < 18; i++) { const left = i % 2 === 0, x = left ? 16 + (i % 4) * 3 : 184 - (i % 4) * 3, y = 12 + i * 18.5, col = ['#e8783a', '#d8402e', '#f0a83a', '#c8582a'][i % 4];
        g.shadow(x - 6, y + 9, 9, 4); g.rect(x - 0.8, y, 1.6, 8, 'wood', 2); g.ell(x, y - 3, 7, 6, col, undefined); g.ell(x + 2.5, y - 5, 3.6, 3, col, 4); }
      // daisies, leaves, bunting, the cup
      if (d.daisies) for (let i = 0; i < 60; i++) { const x = (i % 2 ? RX - 4 - (i * 7.3) % 18 : LX + 4 + (i * 5.1) % 18), y = CY + 30 + (i * 13.7) % 120; g.rect(x - 0.8, y - 0.3, 1.6, 0.6, 'white', 5); g.rect(x - 0.3, y - 0.8, 0.6, 1.6, 'white', 5); g.rect(x - 0.3, y - 0.3, 0.6, 0.6, 'gold', 4); }
      if (d.wind) for (let i = 0; i < 70; i++) { const x = 4 + (i * 37.3) % 192, y = 6 + (i * 53.1) % 330; g.ell(x, y, 1.4, 0.8, ['#e8783a', '#d8402e', '#f0a83a'][i % 3], 3); }
      if (d.gold) { for (let x = 0; x <= WW; x += 1) g.rect(x, 4 + Math.sin(x / WW * Math.PI * 3) * 1.6, 1, 0.5, 'ink', 2); for (let x = 3; x < WW; x += 7) g.poly([[x, 4.4 + Math.sin(x / WW * Math.PI * 3) * 1.6], [x + 5, 4.4 + Math.sin((x + 5) / WW * Math.PI * 3) * 1.6], [x + 2.5, 9]], ['#ffd02a', '#8a4ac8', '#e8423c', '#3a8ee8'][(x / 7 | 0) % 4], 4); }
      // the orange-slices table and the chalkboard
      g.rect(176, 236, 18, 6, '#c8a070', (px, py) => (g.wy(py) < 237 ? 4 : 3)); g.rect(177, 242, 1.2, 5, 'wood', 2); g.rect(192, 242, 1.2, 5, 'wood', 2); for (let k = 0; k < 6; k++) g.ell(179 + k * 2.6, 235.5, 1.2, 0.8, '#ff9a2a', 4);
      g.rect(167, 22, 22, 16, '#2a3a2e', 2); g.rect(166, 21, 24, 1.2, 'wood', 3); g.rect(166, 37, 24, 1.2, 'wood', 3); g.rect(177, 38, 1.2, 8, 'wood', 2);
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in, bl = w.ball; w.joyT -= dt; w.sadT -= dt; w.pause -= dt; w.point -= dt; weather(G, w, dt);
      w.coachY += (Math.max(56, Math.min(250, bl.y)) - w.coachY) * Math.min(1, dt * 1.5);
      if (I.released && I.wy > TOPY && I.wy < BOTY && I.wx > LX - 4 && I.wx < RX + 4) {      // call the nearest free player of ours to the spot
        const mine = w.kids.filter((k) => k.team === 0); let best = null, bd = 1e9;
        mine.forEach((k) => { const dd = Math.hypot(k.x - I.wx, k.y - I.wy) + (k.spot ? 27 : 0); if (dd < bd) { bd = dd; best = k; } });
        if (best) { best.spot = [I.wx, I.wy]; best.hold = 4.5; w.calls.push({ x: I.wx, y: I.wy, t: 0 }); w.point = 0.6; w.pointAt = [I.wx, I.wy]; G.sfx('whistle'); }
      }
      w.calls.forEach((c) => (c.t += dt)); w.calls = w.calls.filter((c) => c.t < 0.5);
      w.kids.forEach((k) => { k.blink -= dt; if (k.blink < -0.12) k.blink = G.rnd(1.5, 4.5); });
      if (w.pause > 0) return;
      // the dog in the final: now and then it runs on after the ball, nudges it about, and trots off again
      if (d.dog) { w.dogT -= dt; if (!w.dog && w.dogT <= 0) { w.dog = { x: RX + 18, y: w.coachY, t: 0, ph: 0 }; G.sfx('woof'); } if (w.dog) { const dg = w.dog; dg.t += dt; dg.ph += dt * 10; const tx = dg.t < 5 ? bl.x + 3 : RX + 22, ty = dg.t < 5 ? bl.y : dg.y, dx = tx - dg.x, dy = ty - dg.y, dd = Math.hypot(dx, dy) || 1, v = 46; dg.dir = dx >= 0 ? 1 : -1; dg.x += dx / dd * Math.min(dd, v * dt); dg.y += dy / dd * Math.min(dd, v * dt);
        if (dg.t < 5 && Math.hypot(bl.x - dg.x, bl.y - dg.y) < 5 && bl.z < 2) { const a = G.rand() * HD.TAU; bl.vx = Math.cos(a) * 40; bl.vy = Math.sin(a) * 40; } if (dg.t > 5 && dg.x > RX + 20) { w.dog = null; w.dogT = G.rnd(7, 11); } } }
      w.kids.forEach((k) => {
        k.ph += dt * 9; k.kickT -= dt; let tx, ty, sp = k.sp;
        const inMud = d.mud && Math.hypot((k.x - CX) / 28, (k.y - CY) / 18) < 1; if (inMud) sp *= 0.6;
        if (k.spot) { k.hold -= dt; tx = k.spot[0]; ty = k.spot[1]; sp = 41 * (inMud ? 0.6 : 1); if (k.hold <= 0) k.spot = null; if (Math.hypot(bl.x - k.x, bl.y - k.y) < 20) { tx = bl.x; ty = bl.y; } }
        else if (k.dreamer && k.flower) { tx = k.flower[0]; ty = k.flower[1]; sp = 14; }
        else { tx = bl.x + k.jx; ty = bl.y + k.jy; if (G.rand() < dt * 0.8) { k.jx = G.rnd(-7, 7); k.jy = G.rnd(-7, 7); } }
        const dx = tx - k.x, dy = ty - k.y, dd = Math.hypot(dx, dy); k.moving = dd > 1.4;
        if (dd > 1) { k.x += dx / dd * Math.min(dd, sp * dt); k.y += dy / dd * Math.min(dd, sp * dt); } k.dir = dx >= 0 ? 1 : -1;
        if (Math.hypot(bl.x - k.x, bl.y - (k.y - 1)) < 4.5 && k.kickT <= 0 && bl.z < 3) {      // a kick
          const goalY = k.team === 0 ? TOPY - 6 : BOTY + 6, aimX = CX + G.rnd(-13, 13), base = Math.atan2(goalY - bl.y, aimX - bl.x), clean = k.team === 0 && k.spot;
          const spread = clean ? 0.12 : k.team ? 1.05 : 1.45, ang = base + G.rnd(-spread, spread), v = clean ? 124 : G.rnd(49, 84);      // their blob kicks a little straighter than ours
          bl.vx = Math.cos(ang) * v; bl.vy = Math.sin(ang) * v; bl.vz = clean ? 30 : G.rnd(20, 60); k.kickT = 0.35; G.sfx('kick', clean ? 1 : 1.2);
          if (clean) { k.spot = null; G.float('SHOT!', k.x, k.y - 22, 'white'); }
        }
      });
      for (let i = 0; i < w.kids.length; i++) for (let j = i + 1; j < w.kids.length; j++) { const a = w.kids[i], c = w.kids[j], dx = a.x - c.x, dy = a.y - c.y, dd = Math.hypot(dx, dy) || 1; if (dd < 5.6) { const o = (5.6 - dd) / dd * 0.5; a.x += dx * o; a.y += dy * o; c.x -= dx * o; c.y -= dy * o; } }
      const sticky = d.mud && Math.hypot((bl.x - CX) / 28, (bl.y - CY) / 18) < 1, fr = sticky ? 0.2 : 0.45;
      bl.vx *= Math.pow(fr, dt); bl.vy *= Math.pow(fr, dt); if (d.wind) bl.vx += 5 * dt; bl.x += bl.vx * dt; bl.y += bl.vy * dt; bl.vz -= 160 * dt; bl.z += bl.vz * dt; if (bl.z < 0) { bl.z = 0; bl.vz = -bl.vz * 0.4; if (Math.abs(bl.vz) < 8) bl.vz = 0; }
      if (bl.x < LX + 2) { bl.x = LX + 2; bl.vx = Math.abs(bl.vx); } if (bl.x > RX - 2) { bl.x = RX - 2; bl.vx = -Math.abs(bl.vx); }
      const inGoal = bl.x > GX0 && bl.x < GX1;
      if (bl.y < TOPY) { if (inGoal) { w.us++; G.add(50 * G.level, bl.x, TOPY + 10); G.callout('GOAL!', 'green'); G.sfx('cheer'); G.burst(bl.x, TOPY, 20, ['gold', '#ffd02a', 'white'], 60); w.joyT = 2; G.gain(1); restart(G, w); } else { bl.y = TOPY; bl.vy = Math.abs(bl.vy); } }
      if (bl.y > BOTY) { if (inGoal) { w.them++; w.sadT = 2; G.hurt('THEY SCORE!', bl.x, BOTY - 6); restart(G, w); } else { bl.y = BOTY; bl.vy = -Math.abs(bl.vy); } }
    },
    idle(G, w, dt) { weather(G, w, dt); w.kids.forEach((k) => { k.blink -= dt; if (k.blink < -0.12) k.blink = G.rnd(1.5, 4.5); k.ph += dt * 2; }); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, d = w.d, bl = w.ball;
      // the chalkboard's score
      HD.btext(b, 'BEES ' + w.us, g.X(178), g.Y(25), 'white', 4, 'c'); HD.btext(b, 'GRAPES ' + w.them, g.X(178), g.Y(31), 'white', 3, 'c');
      w.calls.forEach((c) => HD.ring(b, g.X(c.x), g.Y(c.y), 3 + c.t * 26, 'white', 5));
      w.kids.forEach((k) => { if (k.spot) { g.shadow(k.spot[0], k.spot[1], 3.5, 1.4); g.ell(k.spot[0], k.spot[1], 2.6, 1, 'white', 4); } });
      // everyone on the pitch, back to front, and the ball among them
      const all = w.kids.map((k) => ({ y: k.y, k })); all.push({ y: bl.y, ball: true }); if (w.dog) all.push({ y: w.dog.y, dog: true }); all.sort((a, c) => a.y - c.y);
      all.forEach((e) => {
        if (e.ball) { g.shadow(bl.x + 1, bl.y + 0.5, 2.4, 1); const id = G.id(), by = bl.y - 2 - bl.z * 0.6; g.ell(bl.x, by, 2.2, 2.2, 'white', undefined, id); g.rect(bl.x - 0.6, by - 0.6, 1.2, 1.2, 'ink', 1, id); g.rect(bl.x + 0.8, by + 0.6, 0.8, 0.8, 'ink', 1, id); b.outline(id); return; }
        if (e.dog) { dog(b, g, w.dog, G.id()); return; }
        const k = e.k, id = G.id(), K = s * 1.0, cheer = (w.joyT > 0 && k.team === 0) || (w.sadT > 0 && k.team === 1), sit = k.dreamer && !k.spot && Math.hypot(k.x - k.flower[0], k.y - k.flower[1]) < 2;
        g.shadow(k.x - 2.5, k.y + 0.6, 4.4, 1.5);
        const expr = cheer ? 'smile' : k.spot ? 'hope' : sit ? 'smile' : (w.sadT > 0 && k.team === 0) ? 'worry' : 'fear';
        PP.draw(b, g.X(k.x), g.Y(k.y + (sit ? 2 : 0)), k.spec, { K, id, expr, look: Math.max(-1, Math.min(1, (bl.x - k.x) / 30)), blink: k.blink < 0, breath: Math.sin(k.ph * 0.3) > 0, walk: k.moving ? k.ph * 0.25 : undefined, side: 1, arms: cheer ? [[2.8, 0.2], [2.8, 0.2]] : sit ? [[0.6, 1.2], [0.6, 1.2]] : undefined });
      });
      // the parents on the touchline, under umbrellas when it rains
      PARENTS.forEach((p, i) => { const x = i < 5 ? 37 + (i % 2) * 2 : 162, y = i < 5 ? 66 + i * 46 : 284, id = G.id(), K = s * 1.0, joy = w.joyT > 0, sad = w.sadT > 0;
        g.shadow(x - 3, y + 0.6, 4.6, 1.5); const r = PP.draw(b, g.X(x), g.Y(y), p, { K, id, expr: joy ? 'smile' : sad ? 'worry' : 'calm', look: x < 100 ? 0.7 : -0.7, blink: Math.sin(G.t * 1.3 + i * 2) > 0.97, breath: Math.sin(G.t * 2 + i) > 0, side: 1, arms: joy ? [[2.7, 0.3], [2.7, 0.3]] : sad ? [[2.9, 1.9], [2.9, 1.9]] : undefined });
        if (d.rain) { const hx = r.head[0], hy = r.head[1] - r.r * 1.6; b.ell(hx, hy, 11 * K / 2.7 * 2.2, 5 * K / 2.7 * 2.2, p.umb, (px, py, nx, ny) => (ny < -0.2 ? 4 : nx > 0.3 ? 4 : 3)); b.line(hx, hy, hx, r.hands[1][1], 'ink', 1, 1); } });
      // the coach on the touchline, pointing where they called
      { const id = G.id(), x = 160, y = w.coachY, pt = w.point > 0; g.shadow(x - 3, y + 0.6, 4.6, 1.5);
        PP.draw(b, g.X(x), g.Y(y), COACH, { K: s * 1.05, id, expr: w.joyT > 0 ? 'smile' : w.sadT > 0 ? 'worry' : 'hope', look: -0.8, blink: Math.sin(G.t * 1.1) > 0.97, breath: Math.sin(G.t * 2.4) > 0, side: 1, arms: pt ? [[1.6 + Math.max(-0.8, Math.min(0.8, (w.pointAt[1] - y) / 60)), 0.1], [0.4, 0.6]] : w.joyT > 0 ? [[2.8, 0.2], [2.8, 0.2]] : [[0.4, 1.4], [0.6, 1.5]] }); }
      // rain, leaves on the wind
      w.drops.forEach((p) => g.rect(p.x, p.y, 0.4, 2.6, '#b8d8f0', 4, 0, 1)); w.leaves.forEach((p) => g.ell(p.x, p.y, 1.2, 0.7, p.c, 4));
    },
    hud(G, w, ui) {
      ui.text(String(G.score), 12, 10, '#fff6d0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 8 + i * 16, on = i < G.got; ui.px(x - 3, 7, 7, 7, on ? '#ffffff' : '#2a3a2a'); ui.px(x - 1, 9, 2, 2, on ? '#1a1a22' : '#3a4a3a'); }
      for (let i = 0; i < 3; i++) { const x = 322 + i * 11, on = i < G.lives; ui.px(x, 8, 8, 7, on ? '#ffd02a' : '#2a3a2a'); ui.px(x - 2, 8, 2, 3, on ? '#ffd02a' : '#2a3a2a'); ui.px(x + 8, 8, 2, 3, on ? '#ffd02a' : '#2a3a2a'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(20, 30, 16, 0.92)', '#ffd02a');
      ui.text('FULL TIME: BEES ' + w.us + ' GRAPES ' + w.them, 180, 244, '#ffd02a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT SATURDAY', 180, 300, '#d8e8c0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff6d0', '#ffd02a'); ui.text(d.line, 180, 352, '#d8e8c0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 230, 'rgba(20, 30, 16, 0.88)', '#ffd02a');
      ui.big('KID SOCCER', 180, 170, 34, '#fff6d0', '#ffd02a'); ui.text('SATURDAY MORNING LEAGUE', 180, 214, '#d8e8c0');
      ui.text('THEY ALL CHASE THE BALL AT ONCE', 180, 244, '#fff6d0'); ui.text('TAP THE PITCH TO CALL A PLAYER THERE', 180, 258, '#fff6d0'); ui.text('A PLAYER IN PLACE SHOOTS STRAIGHT', 180, 272, '#fff6d0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 320, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text('MATCH ' + n + ': ' + LV[n - 1].name, 180, 338, '#d8e8c0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 220, 280, 170, 'rgba(20, 30, 16, 0.92)', '#ffd02a');
      ui.big(G.won ? 'CUP WINNERS!' : 'GOOD EFFORT', 180, 240, 26, '#fff6d0', G.won ? '#ffd02a' : '#e8a040'); ui.text(G.won ? 'THE BUMBLEBEES TAKE THE CUP' : 'BEATEN IN ' + LV[G.level - 1].name, 180, 286, '#d8e8c0'); ui.text('SCORE ' + G.score, 180, 306, '#fff6d0');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 322, '#ffd02a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 360, '#ffffff'); },
    observe(G, w) { return { ball: { x: w.ball.x, y: w.ball.y, vx: w.ball.vx, vy: w.ball.vy }, kids: w.kids.map((k) => ({ x: k.x, y: k.y, team: k.team, spot: !!k.spot })) }; },
    intended(o, f) {
      if (f - last < 50) return { down: false };
      const bl = o.ball, mine = o.kids.filter((k) => k.team === 0), spotted = mine.filter((k) => k.spot).length;
      if (spotted >= 2 || f % 2) return { down: false };
      last = f; let x, y;
      if (bl.y > 196 && !mine.some((k) => k.spot && k.y > bl.y)) { x = Math.max(78, Math.min(122, bl.x)); y = Math.min(282, bl.y + 22); }
      else { x = Math.max(40, Math.min(160, bl.x + (bl.x < CX ? 13 : -13))); y = Math.max(38, bl.y - 27); }
      const c = o.cam; return { down: true, x: 180 + (x - c.x) * c.k, y: 320 + (y - c.y) * c.k };
    },
  });
  function restart(G, w) { w.ball = { x: CX, y: CY, vx: 0, vy: 0, z: 0, vz: 0 }; w.pause = 1.2; w.kids.forEach((k) => { k.spot = null; k.y += (k.team ? -1 : 1) * 13; }); }
  function weather(G, w, dt) { const d = w.d; if (!d) return;
    if (d.rain) { for (let i = 0; i < 3; i++) w.drops.push({ x: G.cam.x + G.rnd(-90, 90), y: G.cam.y - 130, v: G.rnd(140, 170) }); w.drops.forEach((p) => { p.y += p.v * dt; p.x -= 12 * dt; }); w.drops = w.drops.filter((p) => p.y < G.cam.y + 130); }
    if (d.wind) { if (G.rand() < dt * 4) w.leaves.push({ x: G.cam.x - 80, y: G.cam.y + G.rnd(-120, 120), c: G.pick(['#e8783a', '#d8402e', '#f0a83a']), ph: G.rand() * 6 }); w.leaves.forEach((p) => { p.x += 34 * dt; p.ph += dt * 4; p.y += Math.sin(p.ph) * 8 * dt; }); w.leaves = w.leaves.filter((p) => p.x < G.cam.x + 90); } }
  // the dog: a scruffy terrier with a gallop of four beats
  function dog(b, g, dg, id) { const f = Math.floor(dg.ph) & 3, sw = [1.2, 0.4, -1.2, -0.4][f], x = dg.x, y = dg.y, d = dg.dir || 1; g.shadow(x - 2, y + 0.5, 5, 1.4);
    [[-2.6, 1], [2.4, -1]].forEach(([lx, s2]) => { g.line(x + lx * d, y - 3, x + (lx + sw * s2) * d, y, '#e8d8b8', 2, 0.9, id); });
    g.ell(x, y - 4.2, 4.6, 2.4, '#e8d8b8', undefined, id); g.ell(x - 1.2 * d, y - 4.8, 1.8, 1.4, '#8a5a3a', 2, id); g.ell(x + 4.4 * d, y - 6.2, 2.2, 2, '#e8d8b8', undefined, id); g.ell(x + 5.8 * d, y - 5.6, 1, 0.8, '#e8d8b8', 4, id); g.rect(x + 6.4 * d - 0.4, y - 6, 0.8, 0.7, 'ink', 0, id);
    g.ell(x + 3.4 * d, y - 8, 0.8, 1.4, '#8a5a3a', 2, id); g.rect(x + 4.6 * d - 0.3, y - 6.8, 0.6, 0.6, 'ink', 0, id); g.line(x - 4.2 * d, y - 5, x - 6 * d, y - 7.5 + sw * 0.5, '#e8d8b8', 3, 0.7, id); b.outline(id); }
})();
