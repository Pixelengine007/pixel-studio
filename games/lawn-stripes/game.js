// LAWN STRIPES (arcade #6), rebuilt 13 Dec 2026 to the arcade quality bar. Match morning at the stadium, before the gates open.
// You are Grace, the head groundskeeper, mowing the stripes into the pitch while the TV cameras warm up. The mower pulls up and down
// each lane by itself; hold and slide your thumb to steer it. Dew and puddles push it off line, and the mower has a wobble of its own.
// A lane counts when its stripe stays straight; the camera sees every wobble. Five mornings: the first shift; the sprinklers; the mascot
// rehearsing; the rain delay; the cup final.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 180, WH = 320, X0 = 27, LW = 18, LANES = 7, TOP = 50, BOT = 270, KP = 2.5;
  const LV = [
    { name: 'THE FIRST SHIFT', line: 'KEEP EVERY STRIPE STRAIGHT', goal: 3, time: 32, par: 22, sp: 38, wet: 3, push: 16, wob: 11.6 },
    { name: 'THE SPRINKLERS', line: 'THEY COME ON BY THEMSELVES', goal: 3, time: 30, sp: 41, par: 21, wet: 3, push: 19, wob: 13.3, sprink: true },
    { name: 'THE MASCOT', line: 'BARNEY THE BADGER IS REHEARSING', goal: 3, time: 30, sp: 44, par: 21, wet: 3, push: 21, wob: 15, mascot: true },
    { name: 'THE RAIN DELAY', line: 'THE WHOLE PITCH IS WET', goal: 4, time: 36, sp: 46, par: 26, wet: 4, push: 23, wob: 16, rain: true },
    { name: 'THE CUP FINAL', line: 'THE WHOLE COUNTRY IS WATCHING', goal: 4, time: 34, sp: 48, par: 25, wet: 5, push: 25, wob: 17.5, final: true },
  ];
  S.defineSfx('mow', [{ type: 'sawtooth', f0: 420, f1: 440, at: 0, dur: 0.3, vol: 0.03 }, { type: 'noise', at: 0, dur: 0.3, vol: 0.04, bp: 2600, q: 0.8 }]);
  S.defineSfx('turn', [{ type: 'triangle', f0: 660, f1: 520, at: 0, dur: 0.1, vol: 0.06 }]);
  S.defineSfx('hiss', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.12, bp: 3600, q: 0.6, att: 0.15 }]);
  const laneX = (k) => X0 + LW / 2 + k * LW;
  const GRACE = { skin: 'skin', hair: ['wood', 2], hairStyle: 'bob', top: 'jacket', c: ['#3a7a4a', 2], c2: ['#3a7a4a', 3], bottom: 'trousers', bc: ['#8a7a5a', 2], hat: 'flatcap', hc: ['#2a5a3a', 2], shoes: ['wood', 2], iris: 'sp3' };
  const CREW = [{ skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'short', top: 'jacket', c: ['#e8a02a', 3], bottom: 'trousers', bc: ['#2a2a3a', 2], hat: 'flatcap', hc: ['ink', 1], iris: 'wood' },
    { skin: 'skin', hair: ['straw', 3], hairStyle: 'long', top: 'jacket', c: ['#e8a02a', 3], bottom: 'trousers', bc: ['#2a2a3a', 2], iris: 'sp1' }];

  Stage.run({
    slug: 'lawn-stripes', title: 'LAWN STRIPES', lives: 3, world: { W: WW, H: WH }, scales: [2.0, KP], levels: LV,
    hint: { type: 'drag', x: 150, y: 420, x2: 210, y2: 420 }, uiColors: { edge: '#7ad070', text: '#f0ffe8', panel: 'rgba(14, 34, 20, 0.88)', dim: '#4a6a4a' },
    camera: (G, w) => { const m = w.m || { x: 90, y: BOT }; return { x: Math.max(72, Math.min(108, m.x)), y: m.y + (w.dirUp ? -30 : 30), k: KP }; }, establish: () => ({ x: WW / 2, y: WH / 2, k: 2.0 }),
    setup(G) { return { m: { x: laneX(0), y: BOT, vx: 0 }, rows: [], dirs: [], lane: 0, dirUp: true, inside: 0, total: 0, turn: 0, marks: [], wobs: 0, mowT: 0, drops: [], flash: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.lane = 0; w.dirUp = true; w.m = { x: laneX(0), y: BOT, vx: 0 }; w.inside = 0; w.total = 0; w.turn = 0; w.marks = []; w.wobs = 0;
      w.rows = []; w.dirs = []; for (let k = 0; k < LANES; k++) { w.rows.push(new Float32Array(WH).fill(NaN)); w.dirs.push(k % 2 === 0); }
      w.wet = []; for (let i = 0; i < d.wet; i++) w.wet.push({ x: G.rnd(X0 + 10, X0 + LANES * LW - 10), y: G.rnd(TOP + 20, BOT - 20), r: G.rnd(8, 12.4), f: (G.rand() < 0.5 ? -1 : 1) * d.push * G.rnd(0.7, 1.2), on: !d.sprink, t: G.rnd(0, 4) });
      w.mascot = d.mascot || d.final ? { x: 120, y: 120, tx: 120, ty: 120, t: 0, ph: 0 } : null; w.rainDrift = 0; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (w.wobs === 0 && G.hurtLv === 0 ? 1 : 0); },

    // ---------- the stadium, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0], seat = d.final ? ['#e8423c', '#ffffff'] : ['#3a7ae8', '#ffffff'];
      g.rect(0, 0, WW, WH, '#3aa040', 3);      // the grass around the pitch
      g.rect(X0, TOP, LANES * LW, BOT - TOP, '#4cbc3e', (px, py) => { const x = g.wx(px), y = g.wy(py); return (Math.sin(x * 1.7 + y * 0.6) + Math.sin(y * 2.3 - x * 0.4)) > 1.4 ? 4 : 3; });      // the uncut pitch
      // the stands: rows of seats in the club's colours, on three sides
      const stand = (x0, y0, w0, h0, vert) => { g.rect(x0, y0, w0, h0, '#4a4a5a', 2); for (let yy = y0 + 1; yy < y0 + h0 - 1; yy += 3) for (let xx = x0 + 1; xx < x0 + w0 - 1; xx += 3) { const blk = vert ? Math.floor(yy / 24) : Math.floor(xx / 24); g.rect(xx, yy, 2.2, 2, seat[blk & 1], (px, py) => (g.wy(py) < yy + 0.6 ? 4 : 3)); } };
      stand(0, 0, WW, 30, false); stand(0, 30, 17, WH - 30, true); stand(163, 30, 17, WH - 30, true); stand(0, 296, WW, 24, false);
      g.rect(60, 4, 60, 18, '#1a1a24', 1); g.rect(62, 6, 56, 14, '#2a5aa8', (px, py) => (g.wy(py) < 8 ? 4 : 3), 0, 1); HD.btext(b, d.final ? 'CUP FINAL' : 'MATCH DAY', g.X(90), g.Y(9.5), 'white', 5, 'c');      // the big screen
      // the track and the advertising boards
      g.rect(17, 36, 146, 3, '#2a2a3a', 2); for (let x = 18; x < 162; x += 24) g.rect(x, 36.5, 20, 2, ['#e8423c', '#ffd02a', '#4cc070', '#3a8ee8'][(x / 24 | 0) % 4], 4, 0, 1);
      // the pitch's white lines (the stripes are mown over and around them)
      const ln = (x, y, ww, hh) => g.rect(x, y, ww, hh, 'white', 5); ln(X0 - 1, TOP - 1, LANES * LW + 2, 1); ln(X0 - 1, BOT, LANES * LW + 2, 1); ln(X0 - 1, TOP, 1, BOT - TOP); ln(X0 + LANES * LW, TOP, 1, BOT - TOP); ln(X0, (TOP + BOT) / 2, LANES * LW, 0.8);
      for (let a = 0; a < 90; a++) { const t = a / 90 * HD.TAU; g.rect(90 + Math.cos(t) * 16 - 0.4, (TOP + BOT) / 2 + Math.sin(t) * 16 - 0.4, 0.8, 0.8, 'white', 5); }
      [[TOP, 1], [BOT, -1]].forEach(([y, dir]) => { ln(62, dir > 0 ? y : y - 22, 0.8, 22); ln(118, dir > 0 ? y : y - 22, 0.8, 22); ln(62, dir > 0 ? y + 22 : y - 22, 56.8, 0.8); g.rect(78, dir > 0 ? y - 6 : y, 24, 6, 'white', (px, py) => ((Math.floor(g.wx(px)) + Math.floor(g.wy(py))) & 1 ? 3 : 2)); });
      // the TV camera on its stand, the ON AIR light
      g.rect(150, 280, 10, 8, '#2a2a34', 3); g.rect(146, 282, 6, 3, '#1a1a22', 2); g.rect(154, 288, 1.2, 8, 'ink', 2); g.ell(158.5, 281, 1.2, 1.2, 'red', 5, 0, 1);
      // the stand roof's shadow falls across one corner of the pitch (the sun is low)
      for (let py = Math.round(30 * s); py < Math.round(120 * s); py++) { const y = py / s; for (let px = Math.round(17 * s); px < Math.round(Math.min(163, 17 + (120 - y) * 1.1) * s); px++) { const i = py * b.W + px; if (b.R[i] >= 0 && b.S[i] > 1) b.S[i] -= 1; } }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in, m = w.m; w.mowT -= dt; if (w.mowT <= 0) { G.sfx('mow', 0.5); w.mowT = 0.35; } weather(G, w, dt);
      if (w.mascot) { const c = w.mascot; c.t -= dt; c.ph += dt * 6; const lc = laneX(w.lane); if (c.t <= 0) { do { c.tx = G.rnd(X0 + 10, X0 + LANES * LW - 10); } while (Math.abs(c.tx - lc) < 18); c.ty = G.rnd(TOP + 20, BOT - 20); c.t = G.rnd(3, 5); }
        const dx = c.tx - c.x, dy = c.ty - c.y, dd = Math.hypot(dx, dy), wait = Math.abs(c.x + Math.sign(dx) * 4 - lc) < 13 && Math.abs(c.y - m.y) < 50; c.walk = dd > 2 && !wait; if (dd > 1 && !wait) { c.x += dx / dd * Math.min(dd, 14 * dt); c.y += dy / dd * Math.min(dd, 14 * dt); }      // he waits for the mower to pass before crossing its lane
        if (w.turn <= 0 && Math.hypot(c.x - m.x, c.y - m.y) < 9) { G.hurt('THE MASCOT!', m.x, m.y); c.tx = c.x + (c.x < m.x ? -30 : 30); c.t = 3; } }
      if (d.sprink) w.wet.forEach((p) => { p.t -= dt; if (p.t <= 0) { p.on = !p.on; p.t = p.on ? 3 : G.rnd(2, 4); if (p.on) G.sfx('hiss', 0.6); } });
      if (w.turn > 0) { w.turn -= dt; if (w.turn <= 0) { w.lane = (w.lane + 1) % LANES; w.dirUp = !w.dirUp; m.x = laneX(w.lane); m.vx = 0; w.inside = 0; w.total = 0; m.y = w.dirUp ? BOT : TOP; w.dirs[w.lane] = w.dirUp; w.rows[w.lane].fill(NaN); } return; }
      let push = 0; w.wet.forEach((p) => { if (p.on && Math.hypot(m.x - p.x, (m.y - p.y) * 1.4) < p.r) push += p.f; }); push += w.rainDrift;
      const steer = I.down ? Math.max(-53, Math.min(53, (I.wx - m.x) * 3)) : 0, wob = d.wob * Math.sin(G.t * 1.7 + w.lane * 2.1) + d.wob * 0.5 * Math.sin(G.t * 4.3 + w.lane);
      m.vx = steer + push + wob; m.x += m.vx * dt; w.wob = wob;
      const y0 = m.y; m.y += (w.dirUp ? -1 : 1) * d.sp * dt;
      const row = w.rows[w.lane]; for (let y = Math.floor(Math.min(y0, m.y)); y <= Math.ceil(Math.max(y0, m.y)); y++) if (y >= TOP && y < BOT) row[y] = m.x;      // the stripe stays where the mower went
      const c = laneX(w.lane); w.total += dt; if (Math.abs(m.x - c) < 5.4) w.inside += dt;
      if (m.x < X0 - 2 || m.x > X0 + LANES * LW + 2) { G.hurt('OFF THE PITCH!', m.x, m.y); m.x = c; m.vx = 0; }
      if ((w.dirUp && m.y <= TOP + 1) || (!w.dirUp && m.y >= BOT - 1)) {
        const f = w.inside / Math.max(0.01, w.total);
        if (f >= 0.85) { G.add(Math.round(f * 40) * G.level, m.x, m.y + (w.dirUp ? 13 : -13)); G.callout(f > 0.97 ? 'PERFECT!' : 'STRAIGHT!', 'green'); G.sfx(f > 0.97 ? 'great' : 'good'); w.turn = 0.5; G.sfx('turn'); G.gain(1); }
        else { G.callout('WOBBLY!', 'red'); G.sfx('fail'); w.wobs++; w.marks.push({ x: m.x, y: m.y, t: 0 }); w.turn = 0.5; G.sfx('turn'); }
      }
      w.marks.forEach((k) => (k.t += dt)); w.marks = w.marks.filter((k) => k.t < 1);
    },
    idle(G, w, dt) { weather(G, w, dt); if (w.mascot) w.mascot.ph += dt * 4; },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, d = w.d, m = w.m;
      // the stripes mown so far: light where the mower went up, dark where it came down; every wobble shows
      for (let k = 0; k < LANES; k++) { const row = w.rows[k]; if (!row) continue; const sh = w.dirs[k] ? 4 : 2; for (let y = TOP; y < BOT; y++) { const x = row[y]; if (x === x) g.rect(x - LW / 2, y, LW, 1, '#4cbc3e', sh); } }
      // dew and puddles (a sprinkler shows its spray only while it is on)
      w.wet.forEach((p) => { if (!p.on && d.sprink) { g.ell(p.x, p.y, 1.4, 1.4, '#8a8a9a', 3); return; } g.ell(p.x, p.y, p.r, p.r * 0.7, '#4a9a6a', 2); g.ell(p.x - p.r * 0.3, p.y - p.r * 0.2, p.r * 0.3, p.r * 0.15, '#8ad0c0', 4);
        if (d.sprink) for (let k = 0; k < 10; k++) { const a = G.t * 3 + k * 0.63; g.rect(p.x + Math.cos(a) * p.r * 0.9, p.y + Math.sin(a) * p.r * 0.6 - 2, 0.7, 0.7, '#d8f0ff', 5, 0, 1); } });
      // the next lane's guide pegs
      if (w.turn <= 0) { const c = laneX(w.lane); for (let y = TOP + 4; y < BOT; y += 14) { g.rect(c - 5.4, y, 0.5, 2.6, 'white', 4); g.rect(c + 5, y, 0.5, 2.6, 'white', 4); } }
      // the mascot, Barney the badger, rehearsing his dance
      if (w.mascot) { const c = w.mascot, id = G.id(), bob = c.walk ? Math.abs(Math.sin(c.ph)) * 1.2 : 0; g.shadow(c.x - 2, c.y + 0.5, 6, 1.8); g.ell(c.x, c.y - 7 - bob, 5.4, 7, '#4a4a58', undefined, id); g.ell(c.x, c.y - 6 - bob, 3.2, 4.6, 'white', 4, id); g.ell(c.x, c.y - 16 - bob, 4.6, 4.2, 'white', undefined, id);
        [-1, 1].forEach((sd) => { g.rect(c.x + sd * 2.6 - 0.9, c.y - 19 - bob, 1.8, 6, '#2a2a34', 1, id); g.ell(c.x + sd * 3.6, c.y - 20 - bob, 1.3, 1.4, '#2a2a34', 2, id); g.line(c.x + sd * 4.6, c.y - 10 - bob, c.x + sd * 7.2, c.y - 13 - bob + Math.sin(c.ph + sd) * 2, '#4a4a58', 3, 1.2, id); g.rect(c.x + sd * 1.6 - 0.5, c.y - 16.6 - bob, 1, 1, 'ink', 0, id); });
        g.ell(c.x, c.y - 14 - bob, 0.9, 0.7, 'ink', 1, id); g.rect(c.x - 0.8, c.y - 4 - bob, 1.6, 1.6, '#e8423c', 4, id); b.outline(id); }
      // the mower and Grace walking behind it: her back going up, her face coming down
      { const up = w.dirUp ? -1 : 1, id = G.id(), mx = m.x, my = m.y; g.shadow(mx + 1, my + 1.4, 6.5, 2.4);
        g.rect(mx - 5.4, my - 5, 10.8, 10, '#e86a2a', (px, py) => { const u = g.wx(px) - mx; return u < -4 ? 5 : u > 4 ? 2 : 3; }, id); g.rect(mx - 6.2, my + up * 5 - (up > 0 ? 0 : 3.6), 12.4, 3.6, '#3a3a48', 2, id);
        [[-6.2, -4.4], [4.4, -4.4], [-6.2, 2.2], [4.4, 2.2]].forEach(([ox, oy]) => g.rect(mx + ox, my + oy, 1.8, 2.6, '#1e1e26', 1, id)); g.ell(mx, my - up * 0.8, 3, 2.2, '#c8c8d0', undefined, id); b.outline(id);
        const gy = my - up * 12, id2 = G.id(), r = PP.draw(b, g.X(mx), g.Y(gy + (up > 0 ? -1 : 9)), GRACE, { K: s * 1.0, id: id2, back: w.dirUp, expr: Math.abs(mx - laneX(w.lane)) > 5 ? 'worry' : 'calm', walk: G.t * 2.2, side: 1, arms: [[0.15, 0.2], [0.15, 0.2]] });
        b.line(r.hands[0][0], r.hands[0][1], g.X(mx - 3), g.Y(my - up * 4.5), 'ink', 1, Math.max(1, Math.round(s * 0.35))); b.line(r.hands[1][0], r.hands[1][1], g.X(mx + 3), g.Y(my - up * 4.5), 'ink', 1, Math.max(1, Math.round(s * 0.35))); }
      if (w.turn <= 0 && Math.abs(m.x - laneX(w.lane)) > 5) HD.big(b, '!', g.X(m.x + 8), g.Y(m.y - 12), 14, 'red');
      w.marks.forEach((k) => HD.ring(b, g.X(k.x), g.Y(k.y), 6 + k.t * 20, 'red', 5));
      // the crew on the touchline with rakes, the rain
      CREW.forEach((c, i) => { const x = 21 + i * 140, y = 70 + i * 160; g.shadow(x - 2, y + 0.5, 3.6, 1.2); PP.draw(b, g.X(x), g.Y(y), c, { K: s * 0.95, id: G.id(), expr: 'calm', look: i ? -0.6 : 0.6, breath: Math.sin(G.t * 2 + i) > 0, side: 1, arms: [[0.3, 0.6], [0.9, 1.2]] }); });
      w.drops.forEach((p) => g.rect(p.x, p.y, 0.4, 2.6, '#b8d8f0', 4, 0, 1));
    },
    hud(G, w, ui) {
      ui.text(String(G.score), 12, 10, '#f0ffe8', 'l'); for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 7 + i * 14, on = i < G.got; ui.px(x - 3, 7, 6, 8, on ? '#9ae080' : '#1e3a22'); ui.px(x - 3, 7, 3, 8, on ? '#6ac050' : '#1e3a22'); }
      for (let i = 0; i < 3; i++) { const x = 324 + i * 11, on = i < G.lives; ui.px(x, 8, 7, 6, on ? '#e86a2a' : '#1e3a22'); ui.px(x + 1, 14, 2, 2, on ? '#1e1e26' : '#1e3a22'); ui.px(x + 4, 14, 2, 2, on ? '#1e1e26' : '#1e3a22'); }
      if (Math.floor(G.t * 1.5) % 2 === 0) { ui.px(300, 26, 4, 4, '#ff3a3a'); ui.text('ON AIR', 307, 25, '#ff9a8a', 'l'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(14, 34, 20, 0.92)', '#7ad070');
      ui.text('THE PITCH IS READY', 180, 244, '#7ad070'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT MATCH DAY', 180, 300, '#cfe8c0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#f0ffe8', '#7ad070'); ui.text(d.line, 180, 352, '#cfe8c0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 230, 'rgba(14, 34, 20, 0.88)', '#7ad070');
      ui.big('LAWN STRIPES', 180, 170, 32, '#f0ffe8', '#7ad070'); ui.text('MATCH MORNING AT THE STADIUM', 180, 214, '#cfe8c0');
      ui.text('HOLD AND SLIDE TO STEER THE MOWER', 180, 244, '#f0ffe8'); ui.text('KEEP EACH STRIPE IN ITS LANE', 180, 258, '#f0ffe8'); ui.text('WET GRASS PUSHES YOU OFF LINE', 180, 272, '#9ae0d0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 320, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 338, '#cfe8c0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(14, 34, 20, 0.92)', '#7ad070');
      ui.big(G.won ? 'PICTURE PERFECT' : 'ON TELEVISION', 180, 220, 24, '#f0ffe8', G.won ? '#7ad070' : '#ec7060'); ui.text(G.won ? 'THE FINAL KICKS OFF ON YOUR STRIPES' : 'EVERY WOBBLE ON THE NEWS', 180, 262, '#cfe8c0'); ui.text('SCORE ' + G.score, 180, 282, '#f0ffe8');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 298, '#7ad070'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { mx: w.m.x, my: w.m.y, c: laneX(w.lane), turn: w.turn, wet: w.wet.filter((p) => p.on), up: w.dirUp, wob: w.wob || 0, drift: w.rainDrift || 0, mascot: w.mascot ? { x: w.mascot.x, y: w.mascot.y } : null }; },
    intended(o) { if (o.turn > 0) return { down: false }; let push = o.drift; o.wet.forEach((p) => { if (Math.hypot(o.mx - p.x, (o.my - p.y) * 1.4) < p.r + 9) push += p.f; });
      const tx = o.c - (push + o.wob) / 3, c = o.cam; return { down: true, x: 180 + (tx - c.x) * c.k, y: 400 }; },
  });
  function weather(G, w, dt) { const d = w.d; if (!d) return; if (d.rain) { w.rainDrift = Math.sin(G.t * 0.4) * 12; for (let i = 0; i < 3; i++) w.drops.push({ x: G.cam.x + G.rnd(-80, 80), y: G.cam.y - 140, v: G.rnd(150, 180) }); w.drops.forEach((p) => { p.y += p.v * dt; p.x -= 10 * dt; }); w.drops = w.drops.filter((p) => p.y < G.cam.y + 140); } else { w.drops = []; } }
})();
