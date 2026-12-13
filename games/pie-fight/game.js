// PIE FIGHT (arcade #3), rebuilt 13 Dec 2026 to the arcade quality bar: a silent-film comedy in five reels, shot on a bakery set.
// You are Pip, the new apprentice. Tap where your pie should land: it flies for a moment, so lead a walker. A rival raising a pie throws
// it at you unless your pie reaches him first. Every miss splats whoever stands nearest, and they join the fight against you.
// Reels: the first pie; waiters in the way; the wedding cake you must not hit; the mayor nobody splats; the grand finale.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, WH = 284, PX = 80, PY = 262, ROWS = [121, 163, 205], RS = [1.0, 1.12, 1.25], KP = 2.25;
  const LV = [
    { name: 'THE NEW APPRENTICE', line: 'BAKER BUN THROWS THE FIRST PIE', riv: 2, bys: 3, gap: 4.6, wind: 1.8, walk: 0, goal: 5, time: 34, par: 24 },
    { name: 'THE LUNCH RUSH', line: 'WAITERS IN THE WAY', riv: 2, bys: 5, gap: 3.8, wind: 1.4, walk: 3.6, waiters: 2, goal: 7, time: 34, par: 28 },
    { name: 'THE WEDDING CAKE', line: 'WHATEVER YOU DO, NOT THE CAKE', riv: 3, bys: 4, gap: 3.6, wind: 1.3, walk: 6.2, cake: true, goal: 8, time: 36, par: 30 },
    { name: "THE MAYOR'S TEA", line: 'NOBODY SPLATS THE MAYOR', riv: 3, bys: 5, gap: 3.4, wind: 1.25, walk: 8.9, mayor: true, goal: 9, time: 36, par: 31 },
    { name: 'THE GRAND FINALE', line: 'EVERYBODY IS IN IT NOW', riv: 4, bys: 5, gap: 3.1, wind: 1.15, walk: 10.7, constable: true, goal: 12, time: 40, par: 35 },
  ];
  S.defineSfx('slide', [{ type: 'sine', f0: 520, f1: 1480, at: 0, dur: 0.22, vol: 0.09 }]);
  S.defineSfx('wah', [{ type: 'sawtooth', f0: 392, f1: 370, at: 0, dur: 0.16, vol: 0.07 }, { type: 'sawtooth', f0: 330, f1: 233, at: 0.18, dur: 0.34, vol: 0.07 }]);
  S.defineSfx('honk', [{ type: 'square', f0: 440, f1: 415, at: 0, dur: 0.12, vol: 0.09 }, { type: 'square', f0: 330, f1: 311, at: 0.14, dur: 0.2, vol: 0.09 }]);
  // ---------- the cast: this film's clothes on the studio's figures ----------
  const SKINS = ['skin', 'skinB', '#e8b48a', '#c88a5a', '#f2c8a4'];
  const BAKER = (G, bun) => ({ skin: bun ? 'skin' : G.pick(SKINS), hair: [bun ? 'wood' : G.pick(['wood', 'ink', 'straw', 'red']), 2], hairStyle: 'short', top: 'whites', c: ['white', 4], bottom: 'trousers', bc: ['#8a8aa0', 2], hat: 'chef', hc: ['white', 4], tache: bun || G.rand() < 0.4, belly: bun ? 0.9 : G.rnd(0, 0.5), bw: bun ? 1.18 : G.rnd(0.92, 1.08), bh: G.rnd(0.95, 1.05), iris: 'wood', role: 'baker' });
  const GUESTS = [
    (G) => ({ skin: G.pick(SKINS), hair: ['straw', 3], hairStyle: 'bun', top: 'dress', c: ['sp2', 3], hat: 'bigHat', hc: ['#f4d8e8', 3], band: 'sp4', shoes: ['wine', 2], bw: 0.94, iris: 'sp1', role: 'lady' }),
    (G) => ({ skin: G.pick(SKINS), hair: ['wood', 1], hairStyle: 'short', top: 'jacket', c: ['#7ab8d8', 2], c2: ['#7ab8d8', 3], bottom: 'trousers', bc: ['cream', 3], hat: 'boater', hc: ['straw', 4], band: 'red', neck: 'tie', acc: 'red', iris: 'wood', role: 'gent' }),
    (G) => ({ skin: G.pick(SKINS), hair: [G.pick(['wood', 'ink', 'red']), 2], hairStyle: 'pigtails', top: 'tee', c: ['#f2a8c0', 3], sleeves: 'short', bottom: 'skirt', bc: ['#8ad0b0', 2], acc: '#f2a8c0', bw: 0.82, bh: 0.7, iris: 'sp3', role: 'girl' }),
    (G) => ({ skin: 'skin', hair: ['white', 3], hairStyle: 'bald', top: 'jacket', c: ['#a8784a', 2], c2: ['#a8784a', 3], bottom: 'trousers', bc: ['#6a5a3a', 2], tache: true, neck: 'bow', acc: 'sp3', bw: 1.08, bh: 0.92, iris: 'rock', role: 'old' }),
    (G) => ({ skin: G.pick(SKINS), hair: ['ink', 1], hairStyle: 'bob', top: 'blouse', c: ['#f6e8a0', 3], bottom: 'skirt', bc: ['#6a7ab8', 2], hat: 'scarf', hc: ['#e86a6a', 3], shoes: ['wine', 2], bw: 0.92, iris: 'wood', role: 'aunt' }),
    (G) => ({ skin: G.pick(SKINS), hair: ['straw', 2], hairStyle: 'curls', top: 'shirt', c: ['#a8d8a0', 3], sleeves: 'rolled', bottom: 'shorts', bc: ['#8a6a4a', 2], hat: 'flatcap', hc: ['#8a6a4a', 2], bw: 0.84, bh: 0.74, iris: 'sp1', role: 'boy' }),
  ];
  const WAITER = (G) => ({ skin: G.pick(SKINS), hair: ['ink', 1], hairStyle: 'short', top: 'waistcoat', c: ['ink', 1], bottom: 'trousers', bc: ['ink', 1], neck: 'bow', acc: 'ink', bw: 0.92, bh: G.rnd(1.0, 1.08), iris: 'wood', tache: G.rand() < 0.3, role: 'waiter' });
  const MAYOR = () => ({ skin: 'skin', hair: ['white', 2], hairStyle: 'short', top: 'jacket', c: ['ink', 2], c2: ['ink', 3], bottom: 'trousers', bc: ['ink', 1], hat: 'top', hc: ['ink', 1], band: 'red', tache: true, belly: 1, bw: 1.2, neck: 'bow', acc: 'red', iris: 'wood', role: 'mayor' });
  const CONSTABLE = () => ({ skin: 'skin', hair: ['wood', 1], hairStyle: 'short', top: 'uniform', c: ['#3a4a8a', 2], bottom: 'trousers', bc: ['#3a4a8a', 1], hat: 'helmet', hc: ['#3a4a8a', 2], tache: true, bh: 1.06, iris: 'wood', role: 'constable' });
  const PIP = { skin: 'skin', hair: ['red', 3], hairStyle: 'curls', top: 'shirt', c: ['white', 4], sleeves: 'rolled', bottom: 'trousers', bc: ['#6a5a8a', 2], apron: ['cream', 4], neck: 'kerchief', acc: 'red' };

  function guest(G, row, x, rival, spec, extra) {
    return Object.assign({ row, x, y: ROWS[row], rs: RS[row], dir: G.rand() < 0.5 ? -1 : 1, spec, rival: !!rival, state: 'idle', t: 0, cd: G.rnd(1.2, 2.6), enter: 0, cream: 0, ph: G.rand() * 6, look: 0, mood: 'smile', blinkT: G.rnd(1, 4) }, extra || {});
  }
  const crowd = (w) => w.guests.filter((p) => p.state !== 'gone');
  function nextGuest(G, w) { if (!w.bag || !w.bag.length) { w.bag = GUESTS.map((f, i) => i); for (let i = w.bag.length - 1; i > 0; i--) { const j = Math.floor(G.rand() * (i + 1)); [w.bag[i], w.bag[j]] = [w.bag[j], w.bag[i]]; } } return GUESTS[w.bag.pop()](G); }
  const aim = (p) => [p.x, p.y - 14 * p.rs];      // where a pie must land to splat them

  Stage.run({
    slug: 'pie-fight', title: 'PIE FIGHT', lives: 3, world: { W: WW, H: WH }, scales: [KP, 2.6, 3.0, 3.4], levels: LV,
    hint: { type: 'tap', x: 230, y: 270 }, uiColors: { edge: '#e8c98e', text: '#fff4dc', panel: 'rgba(28, 18, 14, 0.9)', dim: '#6a5a50' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { street: [], streetT: 1, guests: [], pies: [], decals: [], cd: 0, throwT: 0, lens: null, misses: 0, door: 0, lastHit: [180, 300], cake: null, closeUps: 0 }; },
    level(G, w, n) {
      const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.pies = []; w.guests = []; w.lens = null; w.misses = 0; w.cd = 0.4; w.cake = d.cake ? { x: 80, y: 182, hit: 0 } : null; w.closeUps = 0;
      const n0 = d.riv + d.bys, per = [0, 0, 0], spots = []; for (let i = 0; i < n0; i++) per[i % 3]++;
      per.forEach((k, row) => { for (let j = 0; j < k; j++) { let x = 18 + (j + 0.5) * (124 / k) + G.rnd(-5, 5); if (w.cake && row === 1 && Math.abs(x - 80) < 16) x += x < 80 ? -16 : 16; spots.push([row, x]); } });
      for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(G.rand() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
      spots.forEach((sp, i) => { const rival = i < d.riv, spec = rival ? (d.constable && i === 0 ? CONSTABLE() : BAKER(G, n === 1 && i === 0)) : (d.mayor && i === d.riv ? MAYOR() : (d.waiters && i < d.riv + d.waiters ? WAITER(G) : nextGuest(G, w)));
        const p = guest(G, sp[0], sp[1], rival, spec, { vip: spec.role === 'mayor', waiter: spec.role === 'waiter' }); if (n === 1 && i === 0) p.cd = 1.2; w.guests.push(p); });
    },
    retry(G, w) { this.level(G, w, G.level); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (w.misses === 0 && G.hurtLv === 0 ? 1 : 0); },

    // ---------- the set, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      g.rect(0, 0, WW, 7, 'wood', (px, py) => (g.wy(py) > 5.5 ? 1 : g.wy(py) < 1.5 ? 4 : 3));                                              // the ceiling's moulding
      g.rect(0, 7, WW, 88, '#f8e2c4', (px, py) => { const x = g.wx(px), u = ((x % 10) + 10) % 10; return u < 5 ? 3 : (u < 5.6 || u > 9.4 ? 3 : 4); });   // striped wallpaper
      for (let x = 0; x < WW; x += 10) g.rect(x + 5, 7, 5, 88, '#f2a8a4', (px) => (g.wx(px) - x - 5 < 0.6 ? 2 : 3));
      g.rect(0, 70, WW, 3, 'wood', (px, py) => (g.wy(py) < 70.8 ? 4 : 2)); g.rect(0, 73, WW, 22, 'wood', (px, py) => { const x = g.wx(px) % 20; return x < 0.7 ? 1 : x > 19.3 ? 4 : 3; });   // the dado rail and the panels below it
      // the shop window and the street outside: pale, a little hazy
      g.rect(5, 18, 46, 48, 'wood', 2); g.rect(7, 20, 42, 44, '#bcd8ec', (px, py) => { const y = g.wy(py); return y < 30 ? 5 : y < 44 ? 4 : 3; });
      [[8, 38, 14, 26, '#e8c0c8'], [23, 34, 12, 30, '#c8d8b0'], [36, 40, 13, 24, '#d8c8e8']].forEach(([x, y, ww, hh, c]) => { g.rect(x, y, ww, hh, c, 3); g.rect(x - 0.5, y - 2, ww + 1, 2, c, 2); for (let yy = y + 3; yy < 62; yy += 7) for (let xx = x + 2; xx < x + ww - 2; xx += 4.5) g.rect(xx, yy, 2.4, 3.2, '#8aa8c8', 2); });
      g.rect(7, 58, 42, 6, '#c8c0b0', (px, py) => (g.wy(py) < 59 ? 4 : 3)); g.rect(15.5, 40, 1.2, 20, 'ink', 2); g.ell(16.1, 39, 2, 1.4, 'ink', 3); g.ell(16.1, 40.3, 1.1, 0.9, 'gold', 5, 0, 1);      // the pavement and a street lamp
      g.rect(27.6, 20, 1.2, 44, 'wood', 3); g.rect(7, 41, 42, 1.2, 'wood', 3); g.rect(5, 64, 46, 3, 'wood', (px, py) => (g.wy(py) < 64.8 ? 4 : 2));     // mullions, the sill
      for (let i = 0; i < 6; i++) g.rect(9 + i * 6.8, 22, 1.2, 4, i % 2 ? 'gold' : 'red', 4);      // painted letters on the glass, too small to read, as from inside
      // the clock over the kitchen doors (its hands are drawn with the play: they run with the reel)
      g.ell(80, 32, 12.5, 12.5, 'wood', (px, py, nx, ny) => (nx - ny > 0.6 ? 4 : nx - ny > -0.4 ? 3 : 2)); g.ell(80, 32, 10.6, 10.6, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 5 : 4));
      for (let i = 0; i < 12; i++) { const a = i / 12 * HD.TAU; g.rect(80 + Math.sin(a) * 8.8 - 0.5, 32 - Math.cos(a) * 8.8 - 0.5, 1, 1, 'ink', i % 3 ? 2 : 1); }
      g.rect(64, 48, 32, 46, 'wood', 1); [[65, 1], [80.5, -1]].forEach(([x0]) => { g.rect(x0, 54, 14.5, 32, '#c88a5a', (px, py) => { const x = g.wx(px) - x0, y = g.wy(py); return x < 0.8 || y < 54.8 ? 4 : x > 13.7 || y > 85.2 ? 2 : 3; }); g.ell(x0 + 7.25, 64, 4, 4, 'wood', 2); g.ell(x0 + 7.25, 64, 3, 3, '#ffe6b0', (px, py, nx, ny) => (nx - ny > 0 ? 5 : 4), 0, 1); });
      // shelves of bread and cakes
      g.rect(102, 18, 54, 70, 'wood', (px, py) => (g.wx(px) < 103 || g.wx(px) > 155 ? 2 : 1));
      [38, 58, 78].forEach((sy, k) => { g.rect(102, sy, 54, 2.5, 'wood', (px, py) => (g.wy(py) < sy + 0.8 ? 4 : 3));
        for (let i = 0; i < 6; i++) { const cx = 107.5 + i * 8.6, kind = (i + k * 2) % 4;
          if (kind === 0) g.ell(cx, sy - 3.4, 4, 3.3, 'straw', (px, py, nx, ny) => (ny < -0.3 ? 5 : nx - ny > 0.2 ? 4 : 3));                        // a round loaf
          else if (kind === 1) { g.ell(cx, sy - 2.2, 4.2, 2.2, 'straw', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3)); g.line(cx - 2.5, sy - 3, cx - 1.5, sy - 1.6, 'straw', 2, 0.5); g.line(cx + 0.5, sy - 3, cx + 1.5, sy - 1.6, 'straw', 2, 0.5); }   // a long loaf, scored
          else { const c = kind === 2 ? '#f4c0d0' : '#8a5a3a'; g.rect(cx - 3.8, sy - 6, 7.6, 6, c, (px, py) => (g.wy(py) < sy - 5 ? 5 : g.wx(px) > cx + 2.5 ? 2 : 3)); g.ell(cx, sy - 6, 3.8, 1.2, 'cream', 5); g.ell(cx, sy - 7.4, 0.9, 0.9, 'red', 4); } } });   // cakes with a cherry
      // the display counter: a wooden base and a glass case of cakes
      g.rect(5, 92, 150, 22, '#7a4a32', (px, py) => { const y = g.wy(py), x = (g.wx(px) - 5) % 25; return y < 93 ? 4 : x < 0.7 ? 2 : x > 24.3 ? 4 : 3; });
      g.rect(5, 82, 150, 10, '#d8eef4', (px, py) => (g.wy(py) < 83 ? 5 : 4)); for (let i = 0; i < 9; i++) { const cx = 14 + i * 16.5; g.ell(cx, 89.5, 5, 2.2, i % 3 === 0 ? '#f4c0d0' : i % 3 === 1 ? '#f6e8c0' : '#8a5a3a', (px, py, nx, ny) => (ny < 0 ? 4 : 3)); g.ell(cx, 87.6, 1, 1, 'red', 4); }
      g.rect(5, 82, 150, 0.8, 'white', 5); g.rect(5, 91.2, 150, 1, '#7a4a32', 4);
      // the floor: checkerboard tiles in perspective (cream and mint), lighter under the lamps
      const vx = 80, vy = 30, x0 = 0, x1 = Math.ceil(WW * s), y0 = Math.round(114 * s), y1 = Math.ceil(WH * s);
      const RCr = HD.RI['#fbe0a8'], RMi = HD.RI['#6ccf9e'];
      for (let py = y0; py < y1; py++) { const wy = g.wy(py + 0.5), dep = 9000 / (wy - vy), row = Math.floor(dep / 4.2);
        for (let px = x0; px < x1; px++) { const wx = g.wx(px + 0.5), u = (wx - vx) / (wy - vy) * 22, col = Math.floor(u), odd = (row + col) & 1, lamp = Math.min(Math.hypot(wx - 40, (wy - 128) * 1.8), Math.hypot(wx - 120, (wy - 128) * 1.8));
          const sun = wy < 196 && wx > 4 + (wy - 114) * 0.55 && wx < 52 + (wy - 114) * 0.55 ? 1 : 0, pool = lamp < 22 ? 2 : lamp < 44 ? 1 : 0;
          const edge = Math.abs(u - Math.round(u)) < 0.6 / s * 22 / (wy - vy) || Math.abs(dep / 4.2 - Math.round(dep / 4.2)) < 0.5 / s * 9000 / 4.2 / ((wy - vy) * (wy - vy));
          b.put(px, py, odd ? RMi : RCr, (edge ? 2 : 3) + Math.max(sun, pool > 1 ? 1 : 0) + (pool > 0 && !edge && sun === 0 && pool === 1 && ((px + py) & 0) === 0 ? 0 : 0)); } }
      // café tables with checked cloths, and their tea things
      [[30, 142], [130, 142], [52, 184], [108, 184]].forEach(([tx, ty]) => {
        g.shadow(tx + 1, ty + 4.2, 8, 1.8); g.rect(tx - 0.8, ty - 3, 1.6, 7, 'wood', 2); g.ell(tx, ty + 4, 4, 1, 'wood', 2);
        g.ell(tx, ty - 4, 11, 3.2, '#f6ead0', (px, py, nx, ny) => { const a = Math.floor((g.wx(px) - tx + 30) / 2.6) + Math.floor((g.wy(py) - ty + 30) / 1.3); return (a & 1 ? 3 : 4) + (ny < -0.3 ? 1 : 0); });
        g.rect(tx - 11, ty - 4, 22, 3, '#f2a8a8', (px, py) => (Math.floor((g.wx(px) - tx + 30) / 2.6) & 1 ? 3 : 4)); g.rect(tx - 11, ty - 1.2, 22, 0.8, '#f2a8a8', 2);
        g.ell(tx - 4, ty - 6, 1.8, 1.5, 'white', (px, py, nx, ny) => (nx - ny > 0 ? 5 : 4)); g.ell(tx + 3, ty - 5.4, 2.4, 0.9, 'white', 4); g.ell(tx + 3, ty - 6.2, 1.8, 0.9, '#f4c0d0', 4); });
      // the front of the stage: Pip's trolley rail
      g.rect(0, 250, WW, 34, '#6a3a26', (px, py) => { const y = g.wy(py); return y < 251 ? 4 : y < 253 ? 3 : 2; }); g.rect(0, 258, WW, 1, '#6a3a26', 1);
      // bunting for the grand opening, strung across under the ceiling
      for (let i = 0; i < 17; i++) { const x0 = i * 10, sag = (x) => 9 + Math.sin(x / WW * Math.PI) * 5; g.poly([[x0, sag(x0)], [x0 + 9, sag(x0 + 9)], [x0 + 4.5, sag(x0 + 4.5) + 6]], ['#e8423c', '#ffc93a', '#3a8ee8', '#4cc070'][i % 4], (px) => (g.wx(px) > x0 + 4.5 ? 4 : 3)); }
      for (let x = 0; x < WW; x += 1) g.rect(x, 9 + Math.sin(x / WW * Math.PI) * 5, 1, 0.6, 'ink', 2);
      // two pendant lamps
      [40, 120].forEach((lx) => { g.line(lx, 7, lx, 15, 'ink', 1, 0.5); g.poly([[lx - 6, 20], [lx + 6, 20], [lx + 3.2, 15], [lx - 3.2, 15]], 'sp3', (px, py) => (g.wx(px) > lx ? 4 : 3)); g.ell(lx, 20.5, 2.4, 1.4, '#fff4c0', 5, 0, 1); });
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in; street(G, w, dt); w.cd -= dt; w.throwT -= dt; if (w.lens) { w.lens.t += dt; if (w.lens.t > 1.5) w.lens = null; }
      crowd(w).forEach((p) => { p.ph += dt * 6; p.blinkT -= dt; if (p.blinkT < -0.12) p.blinkT = G.rnd(1.5, 4.5); if (p.cream > 0) p.cream -= dt * 0.35; });
      w.decals.forEach((s2) => { s2.t += dt; });
      if (G.punch) return;      // a close-up holds the moment: nobody throws while the view is in close
      // aim and throw: the pie goes where the finger is lifted
      w.aim = I.down ? [I.wx, I.wy] : null;
      if (I.released && w.cd <= 0 && I.wy > 14 && I.wy < 246) {
        const tx = I.wx, ty = I.wy, dist = Math.hypot(tx - PX, ty - (PY - 18)) * KP, T = 0.32 + dist / 1100;
        w.pies.push({ x0: PX + 4, y0: PY - 30, tx, ty, t: 0, T, mine: true }); w.cd = 0.3; w.throwT = 0.28; G.sfx('slide');
      }
      // the people
      const live = crowd(w);
      live.forEach((p) => {
        p.t += dt;
        if (p.state === 'splat') { if (p.t > 1.3) { p.state = 'leave'; p.dir = p.x < 80 ? -1 : 1; } return; }
        if (p.state === 'leave') { p.x += p.dir * 31 * dt; if (p.x < -14 || p.x > WW + 14) p.state = 'gone'; return; }
        if (p.enter > 0) { p.enter -= dt; p.x += p.dir * 26 * dt; return; }
        const sp = p.rival ? d.walk : p.waiter ? 16 : 4.4;
        if (sp > 0) { p.x += p.dir * sp * dt; const lo = p.waiter ? -10 : 11, hi = p.waiter ? WW + 10 : WW - 11; if (p.x < lo) { if (p.waiter) { p.x = WW + 8; } else p.dir = 1; } if (p.x > hi) { if (p.waiter) { p.x = -8; } else p.dir = -1; }
          if (w.cake && p.row === 1 && Math.abs(p.x - w.cake.x) < 13 && !p.waiter) p.dir = p.x < w.cake.x ? -1 : 1; p.walking = true; } else p.walking = false;
        p.look = Math.max(-1, Math.min(1, (PX - p.x) / 60));
        if (p.rival) {
          if (p.state === 'idle') { p.cd -= dt; if (p.cd <= 0) { p.state = 'wind'; p.t = 0; G.sfx('tick'); } }
          else if (p.state === 'wind' && p.t >= d.wind) { p.state = 'idle'; p.cd = d.gap * (0.8 + G.rand() * 0.4); p.t = 0;
            w.pies.push({ x0: p.x, y0: p.y - 26 * p.rs, tx: PX + G.rnd(-3, 3), ty: PY - 26, t: 0, T: 0.6, mine: false }); G.sfx('slide', 0.8); }
        }
      });
      // pies in the air
      w.pies.forEach((pie) => {
        pie.t += dt; if (pie.t < pie.T) return; pie.done = true;
        if (!pie.mine) { G.hurt('SPLAT!'); w.lens = { t: 0, x: 150 + G.rnd(-30, 30), y: 300 + G.rnd(-40, 40) }; G.sfx('splat'); return; }
        let best = null, bd = 13.3;
        crowd(w).forEach((p) => { if (p.state === 'splat' || p.state === 'leave' || p.enter > 0) return; const [ax, ay] = aim(p), dd = Math.hypot(ax - pie.tx, ay - pie.ty) * (pie.ty > p.y + 3 ? 2 : 1); if (dd < bd) { bd = dd; best = p; } });
        G.sfx('splat');
        if (w.cake && !best && Math.hypot(pie.tx - w.cake.x, pie.ty - (w.cake.y - 12)) < 11) { w.cake.hit = 1; G.burst(w.cake.x, w.cake.y - 16, 22, ['cream', 'sp2', 'white'], 70); G.sfx('honk'); G.hurt('THE CAKE!'); w.misses++; return; }
        if (!best) { w.decals.push({ x: pie.tx, y: pie.ty, t: 0, wall: pie.ty < 96 }); if (w.decals.length > 40) w.decals.shift(); G.burst(pie.tx, pie.ty, 8, ['cream', 'sp2'], 40); return; }
        best.cream = 1.3; G.burst(best.x, best.y - 26 * best.rs, 14, ['cream', 'sp2', 'straw'], 55); w.lastHit = G.toScreen(best.x, best.y - 20 * best.rs);
        if (best.rival) { best.state = 'splat'; best.t = 0; G.add(10 * G.level, best.x, best.y - 34 * best.rs); G.shake(2, 0.12); G.gain(1); }
        else { w.misses++; G.sfx('wah');
          if (best.vip) { G.float('THE MAYOR!', best.x, best.y - 36, 'red'); G.hurt('THE MAYOR!'); crowd(w).forEach((q) => { if (!q.rival && q.state === 'idle' && q.enter <= 0) { q.rival = true; q.cd = 0.8 + G.rand() * 1.5; } }); }
          best.rival = true; best.vip = false; best.waiter = false; best.state = 'idle'; best.cd = 0.8 + G.rand(); G.float('JOINS IN!', best.x, best.y - 34 * best.rs, 'red');
          if (w.closeUps < 1 && !S.fixed) { w.closeUps++; G.closeUp(best.x, best.y - 18, 3.4, 0.7); } }
      });
      w.pies = w.pies.filter((p) => !p.done);
      // keep the room full: an angry guest takes a side; new guests come in at the sides
      w.door -= dt; const rivals = crowd(w).filter((p) => p.rival && p.state !== 'splat' && p.state !== 'leave').length;
      if (rivals < d.riv && w.door <= 0) { const bys = crowd(w).filter((p) => !p.rival && p.enter <= 0 && !p.vip && p.state === 'idle'); if (bys.length) { const p = G.pick(bys); p.rival = true; p.waiter = false; p.cd = 1 + G.rand(); G.float('GRR!', p.x, p.y - 34 * p.rs, 'red'); w.door = 1.2; } }
      if (crowd(w).filter((p) => !p.rival && p.state !== 'leave').length < d.bys && w.door <= 0) { const row = Math.floor(G.rand() * 3), left = G.rand() < 0.5, p = guest(G, row, left ? -10 : WW + 10, false, d.waiters && G.rand() < 0.5 ? WAITER(G) : nextGuest(G, w)); p.waiter = p.spec.role === 'waiter'; p.dir = left ? 1 : -1; p.enter = 0.9; w.guests.push(p); w.door = 0.8; }
      w.guests = w.guests.filter((p) => p.state !== 'gone');
    },
    idle(G, w, dt) { street(G, w, dt); crowd(w).forEach((p) => { p.ph += dt * 6; p.blinkT -= dt; if (p.blinkT < -0.12) p.blinkT = G.rnd(1.5, 4.5); }); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, d = w.d;
      // the clock's hands run with the reel; the lamps glow
      const fr = G.limit > 0 ? Math.min(1, G.rt / G.limit) : 0, am = fr * HD.TAU, ah = (fr / 12 + 0.25) * HD.TAU;
      g.line(80, 32, 80 + Math.sin(am) * 8, 32 - Math.cos(am) * 8, fr > 0.75 ? 'red' : 'ink', 1, 0.7); g.line(80, 32, 80 + Math.sin(ah) * 5.2, 32 - Math.cos(ah) * 5.2, 'ink', 1, 0.9); g.ell(80, 32, 1, 1, 'gold', 4);
      g.light(40, 24, 46, 1.4); g.light(120, 24, 46, 1.4);
      // people passing in the street, behind the glass (the frame drawn again over their edges)
      w.street.forEach((q) => { if (q.x > 9 && q.x < 47) PP.draw(b, g.X(q.x), g.Y(61), q.spec, { K: s * 0.42, id: 0, walk: q.ph, side: 1 }); });
      g.rect(5, 18, 2, 48, 'wood', 2); g.rect(49, 18, 2, 48, 'wood', 2); g.rect(5, 64, 46, 3, 'wood', (px, py) => (g.wy(py) < 64.8 ? 4 : 2));
      // cream on the floor and the walls
      w.decals.forEach((s2) => { if (s2.wall) { g.ell(s2.x, s2.y, 4.2, 3.4, 'cream', 4); g.rect(s2.x - 2.4, s2.y + 2, 1, Math.min(9, 2 + s2.t * 4), 'cream', 4); g.rect(s2.x + 1.4, s2.y + 2, 1, Math.min(6, 1 + s2.t * 3), 'cream', 4); } else { g.ell(s2.x, s2.y, 6, 2.2, 'cream', (px, py, nx, ny) => (ny < 0 ? 5 : 4)); g.ell(s2.x - 6.5, s2.y + 0.6, 1.2, 0.6, 'sp2', 4); g.ell(s2.x + 7, s2.y - 0.3, 1.4, 0.7, 'cream', 4); } });
      // the wedding cake on its trolley
      if (w.cake) { const c = w.cake, id = G.id(); g.shadow(c.x, c.y + 0.5, 11, 2.2); g.rect(c.x - 10, c.y - 4, 20, 4, 'wood', 3, id); g.ell(c.x - 8, c.y + 0.5, 1.6, 1.6, 'ink', 2, id); g.ell(c.x + 8, c.y + 0.5, 1.6, 1.6, 'ink', 2, id);
        if (!c.hit) { [[0, 8.5, 7], [7, 6.5, 6], [13, 4.6, 5]].forEach(([dy, rx, hh]) => { g.rect(c.x - rx, c.y - 4 - dy - hh, rx * 2, hh, 'white', (px) => (g.wx(px) > c.x + rx * 0.4 ? 5 : g.wx(px) < c.x - rx * 0.6 ? 3 : 4), id); g.ell(c.x, c.y - 4 - dy - hh, rx, 1.2, 'white', 5, id); for (let k = -2; k <= 2; k++) g.ell(c.x + k * rx * 0.4, c.y - 4 - dy - 0.6, 0.8, 0.8, 'sp2', 4, id); });
          g.rect(c.x - 0.6, c.y - 27, 1.2, 3, 'gold', 4, id); g.ell(c.x - 1.3, c.y - 28.4, 1, 1.2, 'ink', 2, id); g.ell(c.x + 1.3, c.y - 28.4, 1, 1.2, 'white', 4, id); }
        else { g.ell(c.x, c.y - 6, 9, 3.5, 'cream', 4, id); g.ell(c.x - 3, c.y - 9, 4, 2.4, 'white', 4, id); g.ell(c.x + 5, c.y - 8, 2, 1.4, 'sp2', 4, id); }
        b.outline(id); }
      // the people, back to front
      crowd(w).slice().sort((a, c) => a.y - c.y).forEach((p) => {
        const K = s * p.rs, wind = p.state === 'wind', splat = p.state === 'splat', id = G.id();
        g.shadow(p.x + 1, p.y + 0.3, 6.5 * p.rs * (p.spec.bw || 1), 1.6 * p.rs);
        let arms; if (wind) arms = [[0.25, 0.3], [Math.PI * 0.94 - Math.min(0.5, p.t / d.wind * 0.5), 0.5 + p.t * 0.2]]; else if (splat) arms = [[2.3 + Math.sin(p.t * 9) * 0.25, 0.5], [2.3 + Math.cos(p.t * 9) * 0.25, 0.5]]; else if (p.waiter && !p.rival) arms = [[0.2, 0.2], [1.95, -1.3]]; else if (p.rival) arms = [[0.25, 0.3], [0.6, 1.6]];
        const expr = splat ? 'splat' : p.rival ? (wind ? 'angry' : 'worry') : (p.vip ? 'smile' : (p.cream > 0 ? 'worry' : 'smile'));
        const r = PP.draw(b, g.X(p.x), g.Y(p.y), p.spec, { K, id, expr: p.rival && !splat ? 'angry' : expr, look: p.look, blink: p.blinkT < 0, breath: Math.sin(p.ph * 0.5) > 0, walk: p.walking || p.enter > 0 || p.state === 'leave' ? p.ph * 0.5 : undefined, arms, side: 1, lean: splat ? -0.9 : wind ? -0.5 * Math.min(1, p.t / d.wind) : 0, cream: p.cream > 0 ? p.cream : 0 });
        if (p.vip) { const hx = r.head[0], hy = r.head[1]; b.line(hx - 4.2 * K, hy + 6.8 * K, hx + 4.0 * K, hy + 13 * K, 'red', 4, Math.max(1, 1.2 * K)); b.line(hx - 2 * K, hy + 8 * K, hx + 2.2 * K, hy + 8.4 * K, 'gold', 5, Math.max(1, 0.4 * K)); }      // the mayor's sash and chain
        if (p.waiter && !p.rival) { const [hx, hy] = r.hands[1]; b.ell(hx, hy - 1.2 * K, 5 * K, 1.1 * K, 'white', (px, py, nx, ny) => (ny < 0 ? 5 : 3)); b.ell(hx - 1.6 * K, hy - 2.6 * K, 1.4 * K, 1.2 * K, 'white', 4); b.ell(hx + 1.8 * K, hy - 2.4 * K, 1.6 * K, 0.8 * K, '#f4c0d0', 4); }
        if (p.rival && !splat && p.state !== 'leave') { const [hx, hy] = r.hands[1]; b.ell(hx, hy - 0.4 * K, 3.2 * K, 1.2 * K, 'white', 3); b.ell(hx, hy - 1.4 * K, 2.7 * K, 1.3 * K, 'cream', (px, py, nx, ny) => (ny < 0 ? 5 : 4));
          if (wind) { const k = p.t / d.wind; HD.big(b, '!', r.head[0], r.head[1] - r.r - 18 - Math.sin(G.t * 18) * 1.5, k > 0.6 ? 18 : 15, 'red'); } }
      });
      // pies in flight: an arc, with a shadow on the floor
      w.pies.forEach((pie) => { const k = pie.t / pie.T, x = pie.x0 + (pie.tx - pie.x0) * k, yl = pie.y0 + (pie.ty - pie.y0) * k, y = yl - Math.sin(k * Math.PI) * (pie.mine ? 26.7 : 22); g.shadow(x, yl + 8, 2.6, 1); g.ell(x, y, 3, 1.2, 'white', 3); g.ell(x, y - 0.9, 2.5, 1.2, 'cream', (px, py, nx, ny) => (ny < 0 ? 5 : 4)); });
      // Pip at the trolley, seen from behind; the pies left on it are the lives
      const id = G.id(), throwing = w.throwT > 0, K = s * 1.12;
      g.rect(108, 244, 34, 10, '#8a5a3a', (px, py) => (g.wy(py) < 245 ? 4 : 3)); g.rect(110, 254, 2, 10, 'ink', 2); g.rect(138, 254, 2, 10, 'ink', 2); g.ell(111, 264, 2.4, 2.4, 'ink', 2); g.ell(139, 264, 2.4, 2.4, 'ink', 2);
      for (let i = 0; i < G.lives; i++) { g.ell(116 + i * 9, 242.5, 4, 1.4, 'white', 3); g.ell(116 + i * 9, 241.5, 3.3, 1.5, 'cream', (px, py, nx, ny) => (ny < 0 ? 5 : 4)); }
      const me = PP.draw(b, g.X(PX), g.Y(PY), PIP, { K, id, back: true, breath: Math.sin(G.t * 3) > 0, arms: throwing ? [[0.4, 0.3], [Math.PI * 0.86, -0.25]] : [[0.3, 0.5], [0.55, 1.2]], side: 1 });
      if (!throwing && w.cd <= 0) { const [hx, hy] = me.hands[1]; b.ell(hx, hy - 0.8 * K, 3.2 * K, 1.2 * K, 'white', 3); b.ell(hx, hy - 1.8 * K, 2.7 * K, 1.3 * K, 'cream', 5); }
      if (w.aim && G.mode === 'play') HD.ring(b, g.X(w.aim[0]), g.Y(w.aim[1]), 6, 'white', 5);
    },

    // ---------- the film: the gate, the iris, the intertitles, a pie on the lens ----------
    hud(G, w, ui) {
      ui.text(String(G.score), 14, 10, '#fff4dc', 'l'); ui.text('REEL ' + G.level, 180, 10, '#e8c98e');
      for (let i = 0; i < G.goal; i++) { const x = 266 + (i % 12) * 7 - (G.goal > 12 ? 0 : 0), y = 9 + Math.floor(i / 12) * 6, done = i < G.got; ui.px(x, y + 2, 6, 2, done ? '#e8e0d0' : '#4a3a34'); ui.px(x + 1, y, 4, 2, done ? '#fff8ea' : '#6a5a50'); }
    },
    clearPanel(G, w, ui) {
      if (G.modeT < 0.6) return; const n = Math.min(G.levels, G.level + 1), d = LV[n - 1];
      ui.px(0, 0, 360, 640, '#120c0a'); card(ui, 30, 180, 300, 230);
      ui.text('REEL ' + G.level + ' DONE', 180, 200, '#e8c98e'); for (let q = 0; q < 3; q++) if (G.modeT > 0.8 + q * 0.2) ui.star(150 + q * 30, 218, q < G.lastStars, true);
      ui.text('REEL ' + n, 180, 262, '#e8c98e'); ui.big(d.name, 180, 280, d.name.length > 14 ? 20 : 24, '#fff4dc', '#e8c98e'); ui.text(d.line, 180, 330, '#d8c8b0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO ROLL', 180, 378, '#fff4dc');
    },
    titlePanel(G, w, ui) {
      card(ui, 28, 150, 304, 236);
      ui.big('PIE FIGHT', 180, 172, 40, '#fff4dc', '#e8c98e'); ui.text('A COMEDY IN FIVE REELS', 180, 232, '#e8c98e');
      ui.text('TAP WHERE YOUR PIE SHOULD LAND', 180, 262, '#fff4dc'); ui.text('EVERY MISS JOINS THE FIGHT', 180, 276, '#fff4dc'); ui.text('HIT THE ONES WITH A PIE UP FIRST', 180, 290, '#fff4dc');
      const nm = LV[Math.min(G.save.open, LV.length) - 1].name; if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 334, '#ffffff'); ui.text('REEL ' + Math.min(G.save.open, LV.length) + ': ' + nm, 180, 352, '#d8c8b0');
    },
    endPanel(G, w, ui) {
      if (G.modeT < 0.5) return; card(ui, 30, 200, 300, 200);
      ui.big(G.won ? 'THE END' : 'SPLATTERED!', 180, 222, 30, G.won ? '#fff4dc' : '#ffd0c4', G.won ? '#e8c98e' : '#ec7060');
      ui.text(G.won ? 'THE BAKERY IS YOURS, PIP' : 'BEATEN AT REEL ' + G.level, 180, 270, '#e8c98e'); ui.text('SCORE ' + G.score, 180, 292, '#fff4dc');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 308, '#e8c98e');
      if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 360, '#ffffff');
    },
    overlay(G, w, ui) {
      // a pie on the lens: cream over the picture, sliding down
      if (w.lens) { const k = w.lens.t, a = Math.max(0, 1 - Math.max(0, k - 0.7) / 0.8), cx = w.lens.x, cy = w.lens.y + k * 26, R = 120 * (0.7 + 0.3 * Math.min(1, k * 6)) * (0.5 + 0.5 * a);
        blobs(ui, cx, cy, R, '#f6ecd8', '#fffaf0'); [[-70, 60, 24], [40, 80, 30], [80, 30, 18]].forEach(([dx, dy, r0]) => blobs(ui, cx + dx * a, cy + dy + k * 40, r0 * a, '#f0e2c8', '#fff6e4')); }
      // the iris: opens at the start of a reel, closes on the last pie of it
      let r = null, ix = 180, iy = 320;
      if (G.mode === 'play' && G.modeT < 0.75) r = Math.pow(G.modeT / 0.75, 1.6) * 420;
      if (G.mode === 'clear' && G.modeT < 0.6) { r = (1 - G.modeT / 0.6) * 420; ix = w.lastHit[0]; iy = w.lastHit[1]; }
      if (r !== null) for (let y = 0; y < 640; y += 2) { const dy = y + 1 - iy, h = r * r - dy * dy; if (h <= 0) { ui.px(0, y, 360, 2, '#06040a'); continue; } const hw = Math.sqrt(h); ui.px(0, y, Math.max(0, Math.round(ix - hw)), 2, '#06040a'); const x1 = Math.round(ix + hw); if (x1 < 360) ui.px(x1, y, 360 - x1, 2, '#06040a'); }
      // the projector's gate: a black frame with rounded corners
      ui.px(0, 0, 360, 3, '#06040a'); ui.px(0, 637, 360, 3, '#06040a'); ui.px(0, 0, 3, 640, '#06040a'); ui.px(357, 0, 3, 640, '#06040a');
      const R0 = 16; for (let y = 0; y < R0; y++) { const e = Math.ceil(R0 - Math.sqrt(R0 * R0 - (R0 - y) * (R0 - y))); if (e <= 0) continue; ui.px(0, y, e, 1, '#06040a'); ui.px(360 - e, y, e, 1, '#06040a'); ui.px(0, 639 - y, e, 1, '#06040a'); ui.px(360 - e, 639 - y, e, 1, '#06040a'); }
    },
    observe(G, w) {
      const k = G.cam.k;
      return { why: G.callT > 1.0 ? G.callTxt : '', cd: w.cd, punch: !!G.punch, guests: crowd(w).filter((p) => p.state !== 'splat' && p.state !== 'leave' && p.enter <= 0).map((p) => { const [ax, ay] = aim(p), sc = G.toScreen(ax, ay); return { x: sc[0], y: sc[1], vx: (p.rival ? w.d.walk : p.waiter ? 16 : 4.4) * p.dir * k, rival: p.rival, vip: !!p.vip, wind: p.state === 'wind' ? p.t : -1 }; }),
        me: G.toScreen(PX, PY - 18), k, cake: w.cake && !w.cake.hit ? G.toScreen(w.cake.x, w.cake.y - 12) : null };
    },
    intended(o, f) {
      const rivals = o.guests.filter((g) => g.rival); if (!rivals.length || o.cd > 0 || o.punch) return { down: false };
      rivals.sort((a, c) => (c.wind - a.wind) || (c.y - a.y)); const g = rivals[0];
      const T = 0.32 + Math.hypot(g.x - o.me[0], g.y - o.me[1]) / 1100; let x = g.x + g.vx * T; if (x < 26 || x > 334) x = g.x - g.vx * T * 0.3;
      return { down: f % 2 === 0, x, y: g.y };
    },
  });
  // the street outside the window: a passer-by now and then, each in the clothes of the town
  function street(G, w, dt) { w.streetT -= dt; if (w.streetT <= 0) { const left = G.rand() < 0.5; w.street.push({ x: left ? 4 : 52, dir: left ? 1 : -1, spec: G.pick(GUESTS)(G), ph: 0, v: G.rnd(6, 10) }); w.streetT = G.rnd(2.5, 6); }
    w.street.forEach((q) => { q.x += q.dir * q.v * dt; q.ph += dt * 3; }); w.street = w.street.filter((q) => q.x > 0 && q.x < 56); }
  // an intertitle card: a dark card with a double border and corner flourishes
  function card(ui, x, y, w, h) { ui.box(x, y, w, h, 'rgba(22, 14, 12, 0.94)'); const c = '#e8c98e'; ui.px(x + 4, y + 4, w - 8, 1, c); ui.px(x + 4, y + h - 5, w - 8, 1, c); ui.px(x + 4, y + 4, 1, h - 8, c); ui.px(x + w - 5, y + 4, 1, h - 8, c);
    ui.px(x + 7, y + 7, w - 14, 1, '#8a6a4a'); ui.px(x + 7, y + h - 8, w - 14, 1, '#8a6a4a'); ui.px(x + 7, y + 7, 1, h - 14, '#8a6a4a'); ui.px(x + w - 8, y + 7, 1, h - 14, '#8a6a4a');
    [[x + 4, y + 4, 1, 1], [x + w - 5, y + 4, -1, 1], [x + 4, y + h - 5, 1, -1], [x + w - 5, y + h - 5, -1, -1]].forEach(([cx, cy, sx, sy]) => { for (let i = 0; i < 6; i++) ui.px(cx + sx * (2 + i), cy + sy * (2 + Math.round(Math.sin(i / 5 * Math.PI) * 3)), 1, 1, c); ui.px(cx + sx * 2, cy + sy * 2, 2, 2, c); }); }
  // round blobs of cream on the lens, in clean rows (no soft edges)
  function blobs(ui, cx, cy, r, c1, c2) { if (r < 1) return; for (let y = Math.floor(cy - r); y < cy + r; y += 2) { const dy = y + 1 - cy, hw = Math.sqrt(Math.max(0, r * r - dy * dy)); ui.px(Math.round(cx - hw), y, Math.round(hw * 2), 2, dy < -r * 0.35 ? c2 : c1); } }
})();
