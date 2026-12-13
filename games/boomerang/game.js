// BOOMERANG (arcade #10), rebuilt 13 Dec 2026 to the arcade quality bar. Harvest time on a terraced orange grove at golden hour.
// You are Nico, who knocks the high fruit down with his grandfather's old boomerang while Grandpa sits on a crate and coaches.
// Swipe up to throw: the boomerang knocks down every fruit on its loop and curves back; tap as it comes home to catch it, or it bonks you.
// Five evenings: the oranges; the rotten ones (leave them); the magpies (they knock it off course); the wind; the harvest festival.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, WH = 284, KP = 2.25, PX = 80, PY = 249, FLY = 1.7;
  const LV = [
    { name: 'THE ORANGES', line: 'KNOCK DOWN THE HIGH FRUIT', goal: 5, time: 26, par: 18, fruit: 10, rot: 0, birds: 0 },
    { name: 'THE ROTTEN ONES', line: 'LEAVE THE BROWN ONES ALONE', goal: 6, time: 26, par: 19, fruit: 11, rot: 2, birds: 0 },
    { name: 'THE MAGPIES', line: 'THEY KNOCK IT OFF COURSE', goal: 6, time: 26, par: 20, fruit: 12, rot: 2, birds: 2 },
    { name: 'THE WIND', line: 'IT BENDS THE LOOP', goal: 7, time: 26, par: 21, fruit: 12, rot: 3, birds: 1, wind: true },
    { name: 'THE HARVEST FESTIVAL', line: 'THE WHOLE VILLAGE IS WATCHING', goal: 8, time: 28, par: 22, fruit: 14, rot: 4, birds: 2, fest: true },
  ];
  const TREES = [[31, 111], [80, 89], [129, 111]];
  S.defineSfx('whirr', [{ type: 'sawtooth', f0: 300, f1: 520, at: 0, dur: 0.3, vol: 0.05 }, { type: 'noise', at: 0, dur: 0.3, vol: 0.08, bp: 1800, q: 1.5 }]);
  S.defineSfx('thwack', [{ type: 'noise', at: 0, dur: 0.07, vol: 0.2, bp: 1300, q: 1 }, { type: 'triangle', f0: 600, f1: 300, at: 0, dur: 0.08, vol: 0.08 }]);
  S.defineSfx('catch', [{ type: 'triangle', f0: 700, f1: 1200, at: 0, dur: 0.08, vol: 0.08 }, { type: 'triangle', f0: 1200, f1: 1200, at: 0.08, dur: 0.1, vol: 0.06 }]);
  S.defineSfx('caw', [{ type: 'sawtooth', f0: 900, f1: 600, at: 0, dur: 0.12, vol: 0.07 }, { type: 'sawtooth', f0: 850, f1: 560, at: 0.16, dur: 0.12, vol: 0.06 }]);
  const NICO = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'curls', top: 'tee', c: ['#f2f2ec', 4], sleeves: 'short', bottom: 'shorts', bc: ['#3a6ab0', 2], shoes: ['#e8423c', 3], bw: 0.9, bh: 0.84, iris: 'wood' };
  const GRANDPA = { skin: '#c88a5a', hair: ['white', 3], hairStyle: 'bald', top: 'shirt', c: ['#e8d8b0', 4], sleeves: 'rolled', bottom: 'trousers', bc: ['#6a5a3a', 2], hat: 'flatcap', hc: ['#5a4a3a', 2], tache: true, iris: 'wood' };
  const VILLAGE = [{ skin: 'skin', hair: ['red', 2], hairStyle: 'bun', top: 'dress', c: ['#e86a8a', 3], iris: 'sp3' }, { skin: 'skinB', hair: ['ink', 1], hairStyle: 'short', top: 'shirt', c: ['#4aa07a', 3], bottom: 'trousers', bc: ['#2a3a5a', 2], iris: 'wood' }, { skin: '#e8b48a', hair: ['wood', 2], hairStyle: 'pigtails', top: 'tee', c: ['#ffd02a', 3], sleeves: 'short', bottom: 'skirt', bc: ['#3a8ee8', 3], bw: 0.82, bh: 0.7, iris: 'sp1' }];
  let plan = null, waitCatch = false;
  function boomAt(b, t) { const k = Math.sin(Math.PI * t), sd = Math.sin(2 * Math.PI * t) * 0.38, wnd = (b.wind || 0) * Math.sin(Math.PI * t) * 18; return [PX + b.D * (k * b.ux + sd * -b.uy) + wnd, PY - 13 + b.D * (k * b.uy + sd * b.ux)]; }
  function addFruit(G, w, rot) { const tr = G.pick(TREES), a = G.rand() * HD.TAU, r = G.rnd(4.4, 20); w.fruit.push({ x: tr[0] + Math.cos(a) * r * 1.2, y: tr[1] - 13 + Math.sin(a) * r * 0.7, rot, kind: G.pick(['orange', 'orange', 'lemon']), sw: G.rand() * 6 }); }

  Stage.run({
    slug: 'boomerang', title: 'BOOMERANG', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.0], levels: LV,
    hint: { type: 'swipe', x: 180, y: 520, x2: 150, y2: 380 }, uiColors: { edge: '#ff9a3a', text: '#fff2dc', panel: 'rgba(44, 24, 14, 0.88)', dim: '#6a5040' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { fruit: [], falling: [], birds: [], b: null, crates: 0, joyT: 0, bonkT: 0, wind: 0, windT: 3, catchT: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.b = null; w.falling = []; w.fruit = []; w.birds = []; w.wind = 0; w.windT = 3;
      for (let i = 0; i < d.fruit; i++) addFruit(G, w, i < d.rot);
      for (let i = 0; i < d.birds; i++) w.birds.push({ x: G.rnd(0, WW), y: G.rnd(124, 169), dir: G.rand() < 0.5 ? -1 : 1, sp: G.rnd(18, 31), t: G.rand() * 6 }); G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the grove at golden hour, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0];
      g.rect(0, 0, WW, 60, '#ff9a5a', (px, py) => { const y = g.wy(py); return y < 12 ? 5 : y < 26 ? 4 : y < 42 ? 3 : 2; });      // a warm evening sky
      g.ell(124, 50, 13, 13, '#ffe8a0', 5, 0, 1);      // the low sun
      for (let px = 0; px < Math.ceil(WW * s); px++) { const x = px / s, y = 46 + Math.sin(x / 22) * 5 + Math.sin(x / 7) * 1.5; g.rect(x, y, 1 / s, 70 - y, '#a87a6a', 2); }      // far hills in haze
      g.rect(98, 50, 22, 12, '#f2e0c0', (px) => (g.wx(px) > 116 ? 3 : 4)); g.poly([[96, 51], [122, 51], [109, 43]], '#d0603a', (px) => (g.wx(px) > 109 ? 3 : 4)); g.rect(103, 55, 3, 3, '#3a2a2a', 1); g.rect(111, 55, 3, 3, '#3a2a2a', 1);      // the farmhouse
      for (let k = 0; k < 5; k++) { const y0 = 60 + k * 54; g.rect(0, y0, WW, 54, '#9eb846', (px, py) => { const x = g.wx(px), y = g.wy(py), n = Math.sin(x * 0.31 + y * 0.07) + Math.sin(y * 0.43 - x * 0.11); return y - y0 < 1.4 ? 2 : n > 1.3 ? 4 : n < -1.3 ? 2 : 3; }); g.rect(0, y0 + 50, WW, 4, '#b89a7a', (px, py) => (g.wy(py) < y0 + 51 ? 4 : (Math.floor(g.wx(px) / 3) + Math.floor(g.wy(py) / 1.5)) & 1 ? 3 : 2)); }      // terraces with dry-stone walls
      for (let i = 0; i < 90; i++) { const x = (i * 37.7) % WW, y = 64 + (i * 53.3) % 210; g.line(x, y, x + 0.6, y - 2.4, '#c8d860', 4, 0.5); }      // tufts
      TREES.forEach(([x, y]) => { g.shadow(x - 10, y + 50, 22, 6); g.rect(x - 2.4, y + 4, 4.8, 46, 'wood', (px) => (g.wx(px) > x + 0.6 ? 3 : 2));      // the orange trees
        [[-15, -9, 15], [15, -10, 14], [0, -22, 18], [0, -4, 16]].forEach(([dx, dy, r]) => g.ell(x + dx, y + dy, r, r * 0.9, '#3e8a32', (px, py, nx, ny) => (nx * 0.6 - ny * 0.7 > 0.4 ? 4 : nx * 0.6 - ny * 0.7 > -0.3 ? 3 : 2)));
        for (let k = 0; k < 22; k++) { const a = k * 2.4, r = 6 + (k * 7) % 14; g.ell(x + Math.cos(a) * r * 1.1, y - 12 + Math.sin(a) * r * 0.8, 2.6, 1.8, '#4caa3a', k % 3 ? 4 : 5); } });      // leaf clusters catching the low sun
      [[16, 236], [140, 232], [124, 250]].forEach(([cx, cy]) => { g.rect(cx - 7, cy - 6, 14, 8, '#c89a5a', (px, py) => (g.wy(py) < cy - 5 ? 4 : (Math.floor(g.wy(py)) % 3 === 0 ? 2 : 3))); for (let k = 0; k < 4; k++) g.ell(cx - 4.5 + k * 3, cy - 6.6, 1.6, 1.4, '#f08a2a', 4); });      // crates of oranges
      if (d.fest) { for (let x = 0; x <= WW; x += 1) g.rect(x, 64 + Math.sin(x / WW * Math.PI) * 6, 1, 0.5, 'ink', 2); for (let x = 4; x < WW; x += 9) g.poly([[x, 64.4 + Math.sin(x / WW * Math.PI) * 6], [x + 7, 64.4 + Math.sin((x + 7) / WW * Math.PI) * 6], [x + 3.5, 70 + Math.sin((x + 3.5) / WW * Math.PI) * 6]], ['#e8423c', '#ffd02a', '#3a8ee8', '#4cc070'][(x / 9 | 0) % 4], 4); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in; w.joyT -= dt; w.bonkT -= dt; w.catchT -= dt;
      if (d.wind) { w.windT -= dt; if (w.windT <= 0) { w.wind = w.wind ? 0 : (G.rand() < 0.5 ? -1 : 1); w.windT = w.wind ? 4 : G.rnd(2, 4); } }
      w.birds.forEach((bd) => { bd.t += dt; bd.x += bd.dir * bd.sp * dt; bd.y += Math.sin(bd.t * 2) * 4.4 * dt; if (bd.x < -9) bd.x = WW + 9; if (bd.x > WW + 9) bd.x = -9; if (bd.hit) { bd.hit -= dt; if (bd.hit <= 0) bd.hit = 0; } });
      if (!w.b && I.released && I.swipe && I.swipe.len > 30 && I.swipe.dy < -10) { const sw = I.swipe, L = sw.len; w.b = { ux: sw.dx / L, uy: sw.dy / L, D: Math.max(71, Math.min(187, L / KP * 2.4)), t: 0, wind: w.wind, hits: 0 }; G.sfx('whirr'); }
      else if (w.b && I.pressed && w.b.t > 0.6) { const [bx, by] = boomAt(w.b, w.b.t); if (Math.hypot(bx - PX, by - (PY - 13)) < 34) { G.add(5 * G.level, PX, PY - 31); G.float('CATCH!', PX, PY - 37, 'white'); G.sfx('catch'); w.catchT = 0.5; w.b = null; } }
      if (w.b) { const bm = w.b; bm.t += dt / FLY; const [bx, by] = boomAt(bm, Math.min(1, bm.t));
        if (G.rand() < 0.6) G.parts.push({ x: bx, y: by, vx: 0, vy: 0, r: 'cream', life: 0.25, s: 0.8, g: 0 });
        w.fruit.forEach((f) => { if (!f.down && Math.hypot(f.x - bx, f.y - by) < (f.rot ? 5.8 : 8)) { f.down = true; w.falling.push({ x: f.x, y: f.y, vy: -13, vx: G.rnd(-9, 9), f }); G.sfx('thwack');
          if (f.rot) { G.float('YUCK!', f.x, f.y - 4, 'wood'); G.sfx('splat'); G.hurt('ROTTEN!', f.x, f.y); } else { bm.hits++; w.joyT = 1; G.add(10 * G.level * bm.hits, f.x, f.y - 4); G.gain(1); } } });
        w.birds.forEach((bd) => { if (Math.hypot(bd.x - bx, bd.y - by) < 7 && !bd.hit) { bd.hit = 0.6; bd.dir *= -1; bm.t = Math.max(bm.t, 0.5); bm.D *= 0.8; G.burst(bd.x, bd.y, 10, ['white', 'ink'], 35); G.float('SQUAWK!', bd.x, bd.y - 5, 'white'); G.sfx('caw'); } });
        if (w.b && bm.t >= 1) { w.b = null; w.bonkT = 1; G.hurt('BONK!', PX, PY - 22); G.sfx('thud'); } }
      w.fruit = w.fruit.filter((f) => !f.down);
      while (!w.b && w.fruit.length < d.fruit) addFruit(G, w, w.fruit.filter((f) => f.rot).length < d.rot && G.rand() < 0.5);
      w.falling.forEach((fl) => { fl.vy += 222 * dt; fl.x += fl.vx * dt; fl.y += fl.vy * dt; if (fl.y > 262) { fl.y = 262; fl.vy *= -0.35; fl.vx *= 0.6; fl.rest = (fl.rest || 0) + dt; } }); w.falling = w.falling.filter((fl) => !(fl.rest > 1.5));
    },
    idle(G, w, dt) { w.birds.forEach((bd) => { bd.t += dt; }); w.fruit.forEach((f) => { f.sw += dt * 2; }); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, d = w.d;
      const fruitDraw = (x, y, f) => { const id = G.id(), c = f.rot ? '#8a6a3a' : f.kind === 'orange' ? '#f08a2a' : '#f2d83a'; g.line(x, y - 2.8, x + 0.4, y - 4.4, 'wood', 2, 0.5); g.ell(x + 1, y - 3.4, 1.4, 0.7, '#3e7a32', 3, id); g.ell(x, y, 2.6, 2.6, c, (px, py, nx, ny) => (nx - ny > 0.6 ? 5 : nx - ny > -0.3 ? 4 : 3), id); if (f.rot) { g.rect(x - 1, y - 0.4, 0.6, 0.6, '#4a3a2a', 1); g.rect(x + 0.8, y + 0.8, 0.6, 0.6, '#4a3a2a', 1); } b.outline(id); };
      w.fruit.forEach((f) => { f.sw += 0.03; fruitDraw(f.x + Math.sin(f.sw) * 0.5, f.y, f); });
      w.falling.forEach((fl) => fruitDraw(fl.x, fl.y, fl.f));
      // magpies: black and white, with long tails
      w.birds.forEach((bd) => { const id = G.id(), fl = Math.sin(bd.t * 14) > 0, x = bd.x, y = bd.y, dd = bd.dir; g.ell(x, y, 3, 1.6, 'ink', 1, id); g.ell(x + 0.6 * dd, y + 0.4, 1.6, 0.9, 'white', 5, id); g.ell(x + 2.8 * dd, y - 0.8, 1.3, 1.2, 'ink', 1, id); g.rect(x + 3.8 * dd - (dd < 0 ? 1.2 : 0), y - 1, 1.2, 0.6, 'gold', 4, id); g.line(x - 2.6 * dd, y, x - 6 * dd, y - 0.6, 'ink', 2, 0.7, id);
        g.poly([[x - 1, y - 0.6], [x + 1.4, y - 0.6], [x + 0.2 * dd, y - (fl ? 4.4 : -2)]], '#2a3a6a', 2, id); b.outline(id); });
      // the wind's streaks
      if (w.wind) for (let k = 0; k < 7; k++) { const y = 70 + k * 26, x = ((G.t * w.wind * 70 + k * 37) % 200 + 200) % 200 - 20; g.rect(x, y, 9, 0.5, 'white', 5, 0, 1); }
      // Grandpa on his crate, coaching; at the festival, the village watches from the terrace
      { const id = G.id(), joy = w.joyT > 0; PP.draw(b, g.X(140), g.Y(226), GRANDPA, { K: s * 0.95, id, expr: w.bonkT > 0 ? 'worry' : joy ? 'smile' : 'calm', look: -0.7, blink: Math.sin(G.t * 1.1) > 0.97, breath: Math.sin(G.t * 2) > 0, side: 1, arms: joy ? [[2.7, 0.2], [2.7, 0.2]] : [[0.5, 1.4], [0.5, 1.4]] }); }
      if (d.fest) VILLAGE.forEach((c, i) => { const x = 12 + i * 11, y = 226; PP.draw(b, g.X(x), g.Y(y), c, { K: s * 0.9, id: G.id(), expr: w.joyT > 0 ? 'smile' : w.bonkT > 0 ? 'fear' : 'hope', look: 0.6, breath: Math.sin(G.t * 2 + i) > 0, side: 1, arms: w.joyT > 0 ? [[2.7, 0.3], [2.7, 0.3]] : undefined }); });
      // Nico, and the boomerang in flight (a warning ring as it comes home)
      const coming = w.b && w.b.t > 0.6, id = G.id(), me = PP.draw(b, g.X(PX), g.Y(PY), NICO, { K: s * 1.05, id, expr: w.bonkT > 0 ? 'fear' : coming ? 'hope' : w.joyT > 0 ? 'smile' : 'calm', look: 0, breath: Math.sin(G.t * 3) > 0, side: 1, arms: w.b ? [[0.4, 0.3], coming ? [2.6, 0.3] : [0.3, 0.4]] : w.catchT > 0 ? [[0.4, 0.4], [2.8, 0.2]] : [[0.3, 0.4], [2.2, 0.6]] });
      const boom = (x, y, a) => { const c = Math.cos(a), sn = Math.sin(a), q = s; b.line(x - c * 4 * q - sn * 1.8 * q, y - sn * 4 * q + c * 1.8 * q, x, y, '#c8843a', 4, Math.max(2, Math.round(1.3 * q))); b.line(x, y, x + c * 4 * q - sn * 1.8 * q, y + sn * 4 * q + c * 1.8 * q, '#a8682a', 3, Math.max(2, Math.round(1.3 * q))); };
      if (w.b) { const [bx, by] = boomAt(w.b, Math.min(1, w.b.t)); boom(g.X(bx), g.Y(by), w.b.t * 40); if (coming) HD.ring(b, g.X(PX), g.Y(PY - 13), 30 + Math.sin(G.t * 20) * 3, 'white', 5); }
      else boom(me.hands[1][0], me.hands[1][1] - 4, 0.6);
      if (w.bonkT > 0) for (let k = 0; k < 3; k++) { const a = G.t * 6 + k * 2.1; g.rect(PX + Math.cos(a) * 5 - 0.5, PY - 30 + Math.sin(a) * 1.6, 1, 1, 'gold', 5, 0, 1); }      // stars round his head after a bonk
    },
    hud(G, w, ui) {
      ui.text(String(G.score), 12, 10, '#fff2dc', 'l'); for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 7 + i * 14, on = i < G.got; ui.px(x - 3, 7, 6, 7, on ? '#f08a2a' : '#3a2a20'); ui.px(x - 1, 5, 2, 2, on ? '#3e7a32' : '#3a2a20'); }
      for (let i = 0; i < 3; i++) { const x = 322 + i * 11, on = i < G.lives; ui.px(x, 10, 8, 3, on ? '#c8843a' : '#3a2a20'); ui.px(x + 3, 6, 3, 5, on ? '#a8682a' : '#3a2a20'); }
      if (w.wind) ui.text(w.wind > 0 ? 'WIND >>' : '<< WIND', 180, 22, '#fff2dc');
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(44, 24, 14, 0.92)', '#ff9a3a');
      ui.text('A FULL BASKET', 180, 244, '#ff9a3a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('THE NEXT EVENING', 180, 300, '#e8d8c0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff2dc', '#ff9a3a'); ui.text(d.line, 180, 352, '#e8d8c0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 230, 'rgba(44, 24, 14, 0.88)', '#ff9a3a');
      ui.big('BOOMERANG', 180, 170, 34, '#fff2dc', '#ff9a3a'); ui.text("GRANDPA'S ORANGE GROVE", 180, 214, '#e8d8c0');
      ui.text('SWIPE UP TO THROW', 180, 244, '#fff2dc'); ui.text('IT KNOCKS DOWN FRUIT AND COMES BACK', 180, 258, '#fff2dc'); ui.text('TAP TO CATCH IT, OR IT BONKS YOU', 180, 272, '#ffb08a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 320, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 338, '#e8d8c0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(44, 24, 14, 0.92)', '#ff9a3a');
      ui.big(G.won ? 'BRAVO, NICO!' : 'BONK!', 180, 220, 28, '#fff2dc', G.won ? '#ff9a3a' : '#ec7060'); ui.text(G.won ? 'THE BEST HARVEST IN YEARS' : 'GRANDPA TAKES THE BOOMERANG BACK', 180, 264, '#e8d8c0'); ui.text('SCORE ' + G.score, 180, 284, '#fff2dc');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ff9a3a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { let dist = 999; if (w.b) { const [bx, by] = boomAt(w.b, Math.min(1, w.b.t)); dist = Math.hypot(bx - PX, by - (PY - 13)) * KP; }
      return { b: w.b ? { t: w.b.t, dist } : null, fruit: w.fruit.filter((f) => !f.rot).map((f) => ({ x: f.x, y: f.y })), rot: w.fruit.filter((f) => f.rot).map((f) => ({ x: f.x, y: f.y })), wind: w.wind }; },
    intended(o, f) {
      if (o.b) { plan = null; if (o.b.t > 0.6 && o.b.dist < 56 && !waitCatch) { waitCatch = true; return { down: true, x: 180, y: 560 }; } if (waitCatch) { waitCatch = false; return { down: false }; } return { down: false }; }
      waitCatch = false;
      if (plan) { const k = (f - plan.f0) / 6; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      let best = null, bs = -1;
      for (let a = -1.25; a <= 1.25; a += 0.05) for (const D of [80, 107, 133, 160, 187]) {
        const bb = { ux: Math.sin(a), uy: -Math.cos(a), D, wind: o.wind }; let sc = 0, bad = 0;
        for (let i = 1; i < 40; i++) { const [x, y] = boomAt(bb, i / 40); o.fruit.forEach((fr) => { if (Math.hypot(fr.x - x, fr.y - y) < 6.2) sc++; }); o.rot.forEach((fr) => { if (Math.hypot(fr.x - x, fr.y - y) < 8.9) bad++; }); }
        if (!bad && sc > bs) { bs = sc; best = { a, D }; } }
      if (!best) best = { a: 0, D: 80 };
      const L = best.D / 2.4 * KP; plan = { x0: 180, y0: 540, x1: 180 + Math.sin(best.a) * L, y1: 540 - Math.cos(best.a) * L, f0: f };
      return { down: true, x: plan.x0, y: plan.y0 };
    },
  });
})();
