// BRICK TOSS (arcade #11), rebuilt 13 Dec 2026 to the arcade quality bar. A red-brick terrace going up in the old town, one morning a floor.
// You are Pat, the labourer at the bottom of the scaffold, tossing bricks up to the bricklayers. Swipe up: a longer swipe throws harder.
// The brick must stop right at the catcher's hands: too hard and it sails over the scaffold, too soft and it drops back on the foreman.
// The camera frames each throw, near or far. Five days: the first floor; up the scaffold; the walking brickie; the high planks; topping out.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 240, WH = 520, PX = 120, PY = 500, GRAV = 400, FLOORS = [448, 396, 344, 292, 240];
  const LV = [
    { name: 'THE FIRST FLOOR', line: 'THROW IT RIGHT TO THEIR HANDS', goal: 5, time: 28, par: 18, lv: [0, 1], move: 0 },
    { name: 'UP THE SCAFFOLD', line: 'HIGHER MEANS HARDER', goal: 6, time: 28, par: 20, lv: [0, 1, 2], move: 0 },
    { name: 'THE WALKING BRICKIE', line: 'THROW WHEN SHE IS ABOVE YOU', goal: 6, time: 30, par: 22, lv: [1, 2], move: 18 },
    { name: 'THE HIGH PLANKS', line: 'ALL THE WAY UP', goal: 7, time: 30, par: 23, lv: [2, 3], move: 24 },
    { name: 'TOPPING OUT', line: 'THE LAST BRICK GOES ON THE ROOF', goal: 7, time: 30, par: 23, lv: [2, 3, 4], move: 30, flag: true },
  ];
  S.defineSfx('toss', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.12, bp: 1400, q: 1 }]);
  S.defineSfx('clack', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.2, bp: 2400, q: 1.4 }, { type: 'triangle', f0: 900, f1: 700, at: 0, dur: 0.06, vol: 0.08 }]);
  S.defineSfx('bonk', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.24, bp: 600, q: 1 }, { type: 'triangle', f0: 260, f1: 120, at: 0, dur: 0.14, vol: 0.12 }]);
  const vOf = (L) => Math.max(0, Math.min(480, 98 + L * 3.2));      // L: the swipe's length in screen pixels, divided by 2.25 (the feel does not change with the zoom)
  const PAT = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'short', top: 'tee', c: ['#e8a02a', 3], sleeves: 'short', bottom: 'trousers', bc: ['#3a4a6a', 2], hat: 'hardhat', hc: ['#ffd02a', 3], apron: ['#c8f040', 4], shoes: ['wood', 2], iris: 'wood' };
  const FOREMAN = { skin: 'skin', hair: ['wood', 2], hairStyle: 'short', top: 'shirt', c: ['#7ab8e8', 3], sleeves: 'long', bottom: 'trousers', bc: ['#5a5a6a', 2], hat: 'hardhat', hc: ['white', 4], apron: ['#ff8a3a', 4], tache: true, belly: 0.8, bw: 1.1, iris: 'wood' };
  const BRICKIES = [{ skin: 'skin', hair: ['red', 2], hairStyle: 'bob', top: 'tee', c: ['#3a8ee8', 3], sleeves: 'short', bottom: 'trousers', bc: ['#3a3a4a', 2], hat: 'hardhat', hc: ['#ff7a2a', 3], apron: ['#c8f040', 4], iris: 'sp3' },
    { skin: 'skinB', hair: ['ink', 1], hairStyle: 'short', top: 'tee', c: ['#e8423c', 3], sleeves: 'short', bottom: 'trousers', bc: ['#3a3a4a', 2], hat: 'hardhat', hc: ['#ffd02a', 3], apron: ['#c8f040', 4], tache: true, iris: 'wood' },
    { skin: '#e8b48a', hair: ['straw', 3], hairStyle: 'bun', top: 'tee', c: ['#4cc070', 3], sleeves: 'short', bottom: 'trousers', bc: ['#3a3a4a', 2], hat: 'hardhat', hc: ['#ffd02a', 3], apron: ['#c8f040', 4], iris: 'sp1' }];
  let plan = null;
  function newCatcher(G, w) { const lv = G.pick(w.d.lv); w.c = { lv, y: FLOORS[lv], x: w.d.move ? G.rnd(100, 140) : PX, dir: G.rand() < 0.5 ? -1 : 1, catchT: 0, spec: BRICKIES[(w.n++) % BRICKIES.length] }; }

  Stage.run({
    slug: 'brick-toss', title: 'BRICK TOSS', lives: 3, world: { W: WW, H: WH }, scales: [1.4, 1.75, 2.25], levels: LV,
    hint: { type: 'swipe', x: 200, y: 560, x2: 200, y2: 470 }, uiColors: { edge: '#ff8a3a', text: '#fff2e8', panel: 'rgba(40, 24, 20, 0.88)', dim: '#6a5048' },
    camera: (G, w) => { const c = w.c || { y: FLOORS[1] }, top = c.y - 34, bot = PY + 6, span = bot - top, k = span < 150 ? 2.25 : span < 210 ? 1.75 : 1.4; return { x: PX, y: (top + bot) / 2 - 8, k }; },
    establish: () => ({ x: PX, y: 360, k: 1.4 }),
    setup(G) { return { br: null, c: null, n: 0, throwT: 0, bonkT: 0, joyT: 0, clouds: [{ x: 40, y: 140 }, { x: 180, y: 90 }] }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.br = null; newCatcher(G, w); G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the street and the terrace going up, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0];
      g.rect(0, 0, WW, WH, '#8ac8f0', (px, py) => { const y = g.wy(py); return y < 120 ? 5 : y < 260 ? 4 : 3; });      // the morning sky
      g.rect(170, 70, 3, 300, '#ffb02a', (px) => (g.wx(px) > 171.5 ? 3 : 4)); g.rect(110, 70, 120, 3, '#ffb02a', 4); for (let x = 112; x < 228; x += 6) g.line(x, 73, x + 6, 70, '#ffb02a', 3, 0.6); g.line(214, 73, 214, 150, 'ink', 1, 0.4); g.rect(208, 150, 12, 6, '#7a7a8a', 3);      // a tower crane behind
      [[-10, 300, 70, 220, '#c8a890'], [174, 260, 76, 260, '#b8b0c8'], [0, 380, 40, 140, '#e0c0a0']].forEach(([x, y, ww, hh, c]) => { g.rect(x, y, ww, hh, c, 2); for (let yy = y + 8; yy < y + hh - 6; yy += 16) for (let xx = x + 6; xx < x + ww - 8; xx += 14) g.rect(xx, yy, 7, 9, '#6a8ab0', 3); });      // neighbours, in the morning haze
      // the terrace going up: red brick, window holes; finished up to the third floor, bare walls above
      g.rect(56, 236, 128, 264, '#c0563c', (px, py) => { const y = g.wy(py), x = g.wx(px), row = Math.floor(y / 3), off = row & 1 ? 3 : 0; return (y % 3) < 0.45 ? 2 : (((x + off) % 6) < 0.45 ? 2 : (row % 5 === 2 ? 4 : 3)); });
      for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) { const wx = 70 + k * 38, wy = 300 + f * 52; g.rect(wx, wy, 22, 28, '#3a2a2a', 1); g.rect(wx - 1, wy + 28, 24, 2, '#e8dcc8', 4); }
      // the scaffold: poles, ledgers, planks on every floor, ladders
      [60, 100, 140, 180].forEach((x) => g.rect(x - 1, 236, 2, 266, '#9a9aac', (px) => (g.wx(px) > x ? 4 : 3)));
      FLOORS.forEach((fy, i) => { if (i === 4 && !d.flag) return; g.rect(54, fy, 132, 4, '#c89a5a', (px, py) => (g.wy(py) < fy + 1 ? 4 : (Math.floor(g.wx(px) / 11) & 1 ? 3 : 2))); g.rect(54, fy + 4, 132, 1.2, '#9a9aac', 3); for (let x = 60; x < 184; x += 40) g.line(x, fy + 5, x + 40, fy + 50, '#8a8a9c', 3, 0.7); });
      for (let f = 0; f < 4; f++) { const lx = f % 2 ? 66 : 168; for (let y = FLOORS[f]; y < (f ? FLOORS[f - 1] : PY); y += 5) g.rect(lx, y, 8, 0.8, '#a88a5a', 3); g.rect(lx, FLOORS[f], 1, (f ? FLOORS[f - 1] : PY) - FLOORS[f], '#a88a5a', 3); g.rect(lx + 7, FLOORS[f], 1, (f ? FLOORS[f - 1] : PY) - FLOORS[f], '#a88a5a', 3); }
      // the street: pavement, a pallet of bricks, a cement mixer
      g.rect(0, 500, WW, 20, '#9a9aa8', (px, py) => (g.wy(py) < 501 ? 4 : (Math.floor(g.wx(px) / 12) & 1 ? 3 : 2))); g.rect(0, 500, WW, 0.8, 'ink', 1);
      g.rect(80, 486, 22, 14, '#c0563c', (px, py) => ((Math.floor(g.wy(py) / 3) + Math.floor(g.wx(px) / 5)) & 1 ? 3 : 4)); g.rect(78, 498, 26, 2, 'wood', 3);
      g.ell(168, 488, 9, 8, '#e8783a', undefined); g.rect(160, 494, 16, 3, '#5a5a6a', 3); g.ell(164, 499, 2.4, 2.4, 'ink', 2); g.ell(174, 499, 2.4, 2.4, 'ink', 2);
      if (d.flag) { g.rect(183, 196, 1.2, 44, 'ink', 2); g.poly([[184, 197], [200, 202], [184, 207]], '#e8423c', 4); }      // the topping-out flag on the roof
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in, c = w.c; w.throwT = Math.max(0, w.throwT - dt); w.bonkT = Math.max(0, w.bonkT - dt); w.joyT = Math.max(0, w.joyT - dt);
      w.clouds.forEach((cl) => { cl.x += 4 * dt; if (cl.x > WW + 30) cl.x = -30; });
      if (d.move) { c.x += c.dir * d.move * dt; if (c.x < 100) c.dir = 1; if (c.x > 140) c.dir = -1; }
      if (c.catchT > 0) { c.catchT -= dt; if (c.catchT <= 0) newCatcher(G, w); }
      if (!w.br && I.released && I.swipe && I.swipe.dy < -18) { w.br = { x: PX, y: PY - 22, vy: -vOf(-I.swipe.dy / 2.25), spin: 0 }; w.throwT = 0.3; G.sfx('toss'); }
      const b2 = w.br; if (!b2) return;
      b2.vy += GRAV * dt; b2.y += b2.vy * dt; b2.spin += dt * 10;
      const hands = c.y - 22;
      if (b2.vy > -27 && b2.y < hands + 13) {      // the brick stops near the top of its flight: is it at the catcher's hands?
        if (Math.abs(b2.y - hands) < 8 && Math.abs(c.x - PX) < 11.6 && c.catchT <= 0) { w.br = null; c.catchT = 0.6; w.joyT = 0.8; const off = Math.abs(b2.y - hands); G.add((20 - Math.round(off * 2.25)) * G.level, c.x, hands - 9); G.sfx('clack'); G.float(off < 2.7 ? 'PERFECT!' : 'GOT IT!', c.x, hands - 15, 'white'); G.gain(1); return; } }
      if (b2.y < c.y - 120) { w.br = null; G.callout('TOO HARD!', 'red'); G.sfx('fail'); return; }
      if (b2.vy > 0 && b2.y > PY - 22) { w.br = null; w.bonkT = 1.2; G.burst(PX + 13, PY - 27, 14, ['#c0563c', '#e8a080'], 40); G.hurt('ON THE FOREMAN!', PX + 13, PY - 27); G.sfx('bonk'); }
    },
    idle(G, w, dt) { w.clouds.forEach((cl) => { cl.x += 4 * dt; if (cl.x > WW + 30) cl.x = -30; }); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, c = w.c, I = G.in;
      w.clouds.forEach((cl) => { g.ell(cl.x, cl.y, 16, 4, 'white', 5); g.ell(cl.x + 7, cl.y - 3, 9, 3.5, 'white', 5); });
      // the catcher on their plank, arms up, the brick in their hands for a moment after a catch
      { const id = G.id(), K = s * 1.0, arms = [[2.7, 0.2], [2.7, 0.2]], r = PP.draw(b, g.X(c.x), g.Y(c.y), c.spec, { K, id, expr: c.catchT > 0 ? 'smile' : 'hope', look: 0, blink: Math.sin(G.t * 1.3) > 0.97, breath: Math.sin(G.t * 2.2) > 0, side: 1, arms });
        if (c.catchT > 0) g.rect(c.x - 3.6, c.y - 33, 7.2, 3.4, '#c0563c', 4); HD.ring(b, g.X(c.x), g.Y(c.y - 22), 4 * s, 'white', 5); }
      // Pat at the bottom with the pallet, the foreman beside with his clipboard
      { const id = G.id(), K = s * 1.05, thr = w.throwT > 0; PP.draw(b, g.X(PX), g.Y(PY), PAT, { K, id, expr: w.bonkT > 0 ? 'fear' : w.joyT > 0 ? 'smile' : 'calm', look: 0, breath: Math.sin(G.t * 3) > 0, side: 1, arms: thr ? [[2.9, 0.1], [2.9, 0.1]] : [[1.0, 1.2], [1.0, 1.2]] });
        if (!w.br && !thr) g.rect(PX - 3.6, PY - 21, 7.2, 3.4, '#c0563c', 4); }
      { const id = G.id(), K = s * 1.05; const r = PP.draw(b, g.X(PX + 15), g.Y(PY), FOREMAN, { K, id, expr: w.bonkT > 0 ? 'fear' : w.br && w.br.vy > 0 ? 'worry' : 'calm', look: -0.4, breath: Math.sin(G.t * 2) > 0, side: 1, arms: w.bonkT > 0 ? [[2.8, 1.7], [2.8, 1.7]] : [[0.5, 1.4], [0.3, 0.6]] });
        const [hx, hy] = r.hands[0]; b.rect(hx - 2 * K, hy - 4 * K, 4 * K, 5 * K, '#e8dcc8', 4); if (w.bonkT > 0) for (let k = 0; k < 3; k++) { const a = G.t * 6 + k * 2.1; g.rect(PX + 15 + Math.cos(a) * 5, PY - 33 + Math.sin(a) * 1.6, 1, 1, 'gold', 5, 0, 1); } }
      // the brick in the air, turning; while aiming, a dotted line shows how high it will go
      if (w.br) { const k = w.br, a = k.spin, cs = Math.cos(a), sn = Math.sin(a), hw = 3.6, hh = 1.7; g.poly([[k.x - cs * hw + sn * hh, k.y - sn * hw - cs * hh], [k.x + cs * hw + sn * hh, k.y + sn * hw - cs * hh], [k.x + cs * hw - sn * hh, k.y + sn * hw + cs * hh], [k.x - cs * hw - sn * hh, k.y - sn * hw + cs * hh]], '#c0563c', 4); }
      else if (I.down && I.dy < -10) { const v = vOf(-I.dy / 2.25), apex = PY - 22 - v * v / (2 * GRAV); for (let y = PY - 26; y > apex; y -= 4) g.rect(PX - 0.5, y, 1, 1.6, 'white', 5, 0, 1); g.rect(PX - 3, apex, 6, 1, 'white', 5, 0, 1); }
    },
    hud(G, w, ui) {
      ui.text(String(G.score), 12, 10, '#fff2e8', 'l'); for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 8 + i * 16, on = i < G.got; ui.px(x - 5, 8, 10, 5, on ? '#c0563c' : '#3a2a26'); ui.px(x - 5, 8, 10, 1, on ? '#e8a080' : '#3a2a26'); }
      for (let i = 0; i < 3; i++) { const x = 322 + i * 11, on = i < G.lives; ui.px(x, 9, 8, 4, on ? '#ffd02a' : '#3a2a26'); ui.px(x + 1, 6, 6, 3, on ? '#ffd02a' : '#3a2a26'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(40, 24, 20, 0.92)', '#ff8a3a');
      ui.text('A FLOOR LAID', 180, 244, '#ff8a3a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('THE NEXT MORNING', 180, 300, '#e8d8d0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff2e8', '#ff8a3a'); ui.text(d.line, 180, 352, '#e8d8d0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 230, 'rgba(40, 24, 20, 0.88)', '#ff8a3a');
      ui.big('BRICK TOSS', 180, 170, 34, '#fff2e8', '#ff8a3a'); ui.text('A TERRACE GOING UP, ONE FLOOR A DAY', 180, 214, '#e8d8d0');
      ui.text('SWIPE UP TO TOSS A BRICK', 180, 244, '#fff2e8'); ui.text('LONGER SWIPE, HIGHER TOSS', 180, 258, '#fff2e8'); ui.text('TOO SOFT AND IT HITS THE FOREMAN', 180, 272, '#ffb08a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 320, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 338, '#e8d8d0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(40, 24, 20, 0.92)', '#ff8a3a');
      ui.big(G.won ? 'TOPPED OUT!' : 'HARD HATS ON', 180, 220, 26, '#fff2e8', G.won ? '#ff8a3a' : '#ec7060'); ui.text(G.won ? 'THE FLAG FLIES OVER THE ROOF' : 'THE FOREMAN HAS HAD ENOUGH', 180, 262, '#e8d8d0'); ui.text('SCORE ' + G.score, 180, 282, '#fff2e8');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 298, '#ff8a3a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { cx: w.c.x, cy: w.c.y, dir: w.c.dir, move: w.d.move, busy: !!w.br || w.c.catchT > 0 }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 4; if (k >= 1) { const p = plan; plan = null; return { down: false, x: 200, y: p.y1 }; } return { down: true, x: 200, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (o.busy) return { down: false };
      const h = (PY - 22) - (o.cy - 22), v = Math.sqrt(2 * GRAV * h), L = (v - 98) / 3.2 * 2.25, tA = v / GRAV + 4 / 60;
      let x = o.cx, dir = o.dir; for (let t = 0; t < tA; t += 1 / 60) { x += dir * o.move / 60; if (x < 100) dir = 1; if (x > 140) dir = -1; }
      if (Math.abs(x - PX) > 4) return { down: false };
      plan = { y0: 600, y1: 600 - L, f0: f }; return { down: true, x: 200, y: 600 };
    },
  });
})();
