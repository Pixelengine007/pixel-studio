// WASP JAM (arcade #5), rebuilt 13 Dec 2026 to the arcade quality bar. A hot afternoon in the hay meadow below the old apple tree.
// You are Grandma Rose, guarding the family picnic. Tap the grass to set out a jam jar: every wasp flies to the nearest sweet thing.
// Tap a jar to screw the lid on and trap the wasps inside, but a jar left to fill up calls in the whole nest. Three wasps on the picnic: stung!
// Five afternoons: the picnic; the lemonade (sweeter than jam); the wind; two nests; the birthday cake.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, WH = 284, KP = 2.25, PIC = [89, 240];
  const LV = [
    { name: 'THE PICNIC', line: 'LURE THEM AWAY WITH JAM', goal: 12, time: 32, par: 22, gap: 0.5, sp: 21, jars: 2, pull: 0.85, cap: 8 },
    { name: 'THE LEMONADE', line: 'THE JUG IS SWEETER THAN JAM', goal: 16, time: 32, par: 24, gap: 0.42, sp: 23, jars: 2, pull: 0.98, cap: 8, jug: true },
    { name: 'THE WIND', line: 'PUT THE JARS WHERE THEY DRIFT', goal: 18, time: 32, par: 25, gap: 0.36, sp: 25, jars: 3, pull: 0.95, cap: 7, wind: true },
    { name: 'TWO NESTS', line: 'THEY COME FROM BOTH SIDES', goal: 22, time: 32, par: 26, gap: 0.3, sp: 28, jars: 3, pull: 1.0, cap: 7, two: true },
    { name: 'THE BIRTHDAY CAKE', line: 'NOTHING IS SWEETER THAN CAKE', goal: 26, time: 34, par: 28, gap: 0.26, sp: 30, jars: 3, pull: 1.05, cap: 6, cake: true, two: true },
  ];
  const NESTS = [[21, 40], [139, 46]];
  S.defineSfx('buzz', [{ type: 'sawtooth', f0: 210, f1: 230, at: 0, dur: 0.25, vol: 0.05 }, { type: 'sawtooth', f0: 420, f1: 470, at: 0, dur: 0.25, vol: 0.03 }]);
  S.defineSfx('lid', [{ type: 'triangle', f0: 1200, f1: 900, at: 0, dur: 0.05, vol: 0.09 }, { type: 'triangle', f0: 1500, f1: 1500, at: 0.07, dur: 0.06, vol: 0.08 }]);
  S.defineSfx('swarm', [{ type: 'sawtooth', f0: 180, f1: 260, at: 0, dur: 0.9, vol: 0.12, att: 0.2 }, { type: 'square', f0: 988, f1: 988, at: 0, dur: 0.1, vol: 0.06 }, { type: 'square', f0: 740, f1: 740, at: 0.14, dur: 0.1, vol: 0.06 }]);
  S.defineSfx('ouch', [{ type: 'square', f0: 900, f1: 500, at: 0, dur: 0.14, vol: 0.09 }, { type: 'noise', at: 0, dur: 0.1, vol: 0.12, bp: 2000, q: 1 }]);
  const ROSE = { skin: 'skin', hair: ['white', 3], hairStyle: 'bun', top: 'blouse', c: ['#a8d8e8', 3], bottom: 'skirt', bc: ['#6a5a9a', 2], apron: ['#f2e8d0', 4], apronKind: 'waist', hat: 'boater', hc: ['straw', 4], band: '#e86a8a', shoes: ['wood', 2], iris: 'sp1' };
  const FAMILY = [
    { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'short', top: 'shirt', c: ['#f2e8c8', 4], sleeves: 'rolled', bottom: 'trousers', bc: ['#5a6a8a', 2], iris: 'wood' },
    { skin: 'skin', hair: ['red', 2], hairStyle: 'long', top: 'dress', c: ['#f2a83a', 3], iris: 'sp3' },
    { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'pigtails', top: 'tee', c: ['#e8423c', 3], sleeves: 'short', bottom: 'shorts', bc: ['#3a8ee8', 3], acc: 'gold', bw: 0.84, bh: 0.7, iris: 'wood' },
  ];
  let lastTap = -99;
  const sweetsOf = (w) => { const d = w.d, out = w.jars.map((j) => ({ x: j.x, y: j.y - 4.4, j })); out.push({ x: PIC[0], y: PIC[1] - 4.4, j: null, k: d.jug || d.cake ? (d.cake ? 0.8 : 0.88) : 1 }); return out; };

  Stage.run({
    slug: 'wasp-jam', title: 'WASP JAM', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.2], levels: LV,
    hint: { type: 'tap', x: 140, y: 300 }, uiColors: { edge: '#ffc23a', text: '#fff6dc', panel: 'rgba(36, 30, 12, 0.88)', dim: '#6a6040' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { ws: [], jars: [], spawn: 0, sting: 0, swarm: 0, atPic: 0, ouchT: 0, placeT: 0, wind: 0, windT: 3, swarmed: false, bfly: [{ x: 40, y: 150, p: 0 }, { x: 120, y: 190, p: 2 }] }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.ws = []; w.jars = []; w.spawn = 0.5; w.atPic = 0; w.sting = 0; w.swarm = 0; w.swarmed = false; w.wind = 0; w.windT = 3; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the meadow, drawn once at each scale ----------
    paint(G, w, b, g, s) {
      const d = w.d || LV[0];
      g.rect(0, 0, WW, 30, '#9ad8f4', (px, py) => (g.wy(py) < 10 ? 5 : g.wy(py) < 20 ? 4 : 3));      // a strip of hot sky over the hill
      g.ell(120, 22, 26, 5, 'white', 5); g.ell(132, 19, 14, 4, 'white', 5);
      for (let px = 0; px < Math.ceil(WW * s); px++) { const x = px / s, y = 24 + Math.sin(x / 26) * 3 + Math.sin(x / 9) * 1.2; g.rect(x, y, 1 / s, 30 - y + 2, '#7ab84a', 3); }      // the hill beyond
      g.rect(0, 30, WW, WH - 30, '#9ec84a', (px, py) => { const x = g.wx(px), y = g.wy(py), n = Math.sin(x * 0.21 + y * 0.05) + Math.sin(y * 0.37 - x * 0.08); return n > 1.3 ? 4 : n < -1.3 ? 2 : 3; });      // the hay meadow
      for (let i = 0; i < 160; i++) { const x = (i * 37.7) % WW, y = 34 + (i * 53.3) % (WH - 40); if (Math.hypot(x - PIC[0], y - PIC[1]) < 30) continue; g.line(x, y, x + 0.8, y - 3, '#c8d860', 4, 0.5); g.line(x + 1.2, y, x + 1.4, y - 2.4, '#7aa840', 3, 0.5); }      // tufts
      for (let i = 0; i < 40; i++) { const x = (i * 71.3) % WW, y = 40 + (i * 97.1) % (WH - 50); if (Math.hypot(x - PIC[0], y - PIC[1]) < 32) continue; g.ell(x, y, 1.5, 1.3, i % 3 ? '#e8423c' : '#5a8ae8', 4); g.rect(x - 0.3, y - 0.3, 0.6, 0.6, 'ink', 1); }      // poppies and cornflowers
      [[21, 40], d.two ? [139, 46] : null].forEach((nt) => { if (!nt) return; const [tx, ty] = nt, lft = tx < 80;      // the apple tree, and the paper nest hanging from it
        g.shadow(tx + 10, ty + 34, 24, 7); g.rect(tx - 2.2, ty + 4, 4.4, 30, 'wood', (px) => (g.wx(px) > tx + 0.8 ? 3 : 2)); g.line(tx, ty + 10, tx + (lft ? 9 : -9), ty - 2, 'wood', 2, 1.6);
        g.ell(tx + (lft ? 4 : -4), ty - 6, 22, 14, '#3a8a3a', (px, py, nx, ny) => (nx - ny > 0.7 ? 4 : nx - ny > -0.2 ? 3 : 2)); g.ell(tx + (lft ? 12 : -12), ty - 12, 11, 8, '#4a9a40', (px, py, nx, ny) => (nx - ny > 0.3 ? 4 : 3));
        for (let k = 0; k < 7; k++) g.ell(tx + (lft ? 4 : -4) + Math.cos(k * 1.7) * 15, ty - 6 + Math.sin(k * 2.3) * 9, 1.4, 1.4, 'red', 4);
        g.line(tx, ty + 1, tx, ty + 4, 'ink', 2, 0.4); g.ell(tx, ty + 9, 5.4, 6.4, '#d8c8a0', (px, py, nx, ny) => ((Math.floor(g.wy(py) * 1.4) % 3) === 0 ? 2 : nx > 0.3 ? 4 : 3)); g.ell(tx, ty + 13.6, 1.4, 1, 'ink', 0); });
      [[16, 150], [146, 118], [140, 204]].forEach(([hx, hy]) => { g.shadow(hx - 3, hy + 5, 9, 3); g.ell(hx, hy, 8, 6, '#e8c050', (px, py, nx, ny) => { const r = Math.hypot(nx, ny); return r > 0.85 ? 2 : (Math.floor(r * 5) & 1) ? 3 : 4; }); });      // round hay bales
      g.rect(0, 68, WW, 2, '#a89060', 3); for (let x = 2; x < WW; x += 12) g.rect(x, 63, 1.4, 7, 'wood', 3);      // a field fence along the top
      // the picnic: a checked blanket, a basket, sandwiches, a cake or a jug
      g.rect(PIC[0] - 32, PIC[1] - 10, 64, 26, 'white', (px, py) => { const cx = Math.floor((g.wx(px) - PIC[0] + 64) / 5), cy = Math.floor((g.wy(py) - PIC[1] + 30) / 3.2); return (cx + cy) & 1 ? 4 : 3; });
      for (let px = Math.round((PIC[0] - 32) * s); px < Math.round((PIC[0] + 32) * s); px++) for (let py = Math.round((PIC[1] - 10) * s); py < Math.round((PIC[1] + 16) * s); py++) { const cx = Math.floor((px / s - PIC[0] + 64) / 5), cy = Math.floor((py / s - PIC[1] + 30) / 3.2); if (((cx & 1) ^ (cy & 1)) === 0 || (cx & 1)) b.put(px, py, 'red', ((cx + cy) & 1) ? 3 : 4); }
      g.rect(PIC[0] + 14, PIC[1] - 4, 14, 9, '#c8a060', (px, py) => (g.wy(py) < PIC[1] - 3 ? 4 : (Math.floor(g.wx(px) * 1.5) & 1 ? 3 : 2))); g.line(PIC[0] + 15, PIC[1] - 4, PIC[0] + 21, PIC[1] - 10, 'wood', 3, 0.6); g.line(PIC[0] + 27, PIC[1] - 4, PIC[0] + 21, PIC[1] - 10, 'wood', 3, 0.6);
      [[-20, 4], [-12, 8], [2, 10]].forEach(([dx, dy]) => { g.ell(PIC[0] + dx, PIC[1] + dy, 4, 1.6, 'white', 4); g.poly([[PIC[0] + dx - 2.6, PIC[1] + dy - 0.6], [PIC[0] + dx + 2.6, PIC[1] + dy - 0.6], [PIC[0] + dx, PIC[1] + dy - 2.6]], '#f4d890', 4); });
      if (d.cake) { g.ell(PIC[0] - 2, PIC[1] + 2, 6, 2, 'white', 4); g.rect(PIC[0] - 7, PIC[1] - 5, 10, 6, '#f4a8c0', (px) => (g.wx(px) > PIC[0] + 1 ? 3 : 4)); g.ell(PIC[0] - 2, PIC[1] - 5, 5, 1.6, 'cream', 5); for (let k = 0; k < 4; k++) g.rect(PIC[0] - 5.5 + k * 2.4, PIC[1] - 9, 0.7, 3, ['#3a8ee8', '#ffd02a', '#4cc070', '#e8423c'][k], 4); }
      else if (d.jug) { g.rect(PIC[0] - 5, PIC[1] - 9, 7, 10, '#fff2a0', (px) => (g.wx(px) > PIC[0] ? 4 : 5)); g.rect(PIC[0] - 5, PIC[1] - 9, 7, 2.5, '#d8f0f8', 5); g.line(PIC[0] + 2, PIC[1] - 7, PIC[0] + 4, PIC[1] - 4, '#d8f0f8', 4, 0.6); }
      else g.ell(PIC[0] - 2, PIC[1] + 1, 4, 3.4, '#e86a3a', undefined);
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in; w.ouchT = Math.max(0, w.ouchT - dt); w.placeT = Math.max(0, w.placeT - dt); flutter(w, dt);
      if (G.punch) { w.ws.forEach((wsp) => { wsp.t += dt; }); return; }
      if (d.wind) { w.windT -= dt; if (w.windT <= 0) { w.wind = w.wind ? 0 : (G.rand() < 0.5 ? -1 : 1) * 16; w.windT = w.wind ? 3.5 : G.rnd(2.5, 4); } }
      w.spawn -= dt; if (w.spawn <= 0) { const nt = d.two && G.rand() < 0.5 ? NESTS[1] : NESTS[0]; w.ws.push({ x: nt[0] + G.rnd(-2.7, 2.7), y: nt[1] + 15, t: G.rand() * 6, jar: null }); w.spawn = d.gap * G.rnd(0.7, 1.3) * (w.swarm > 0 ? 0.25 : 1); }
      w.swarm -= dt;
      if (I.released) {
        const hit = w.jars.find((j) => Math.hypot(j.x - I.wx, j.y - 2.7 - I.wy) < 11.6);
        if (hit) { const nn = hit.n; hit.closed = true; G.add(nn * 5 * G.level, hit.x, hit.y - 13); G.sfx('lid'); if (nn >= 5) G.sfx('great'); w.ws = w.ws.filter((x) => x.jar !== hit); w.capped = (w.capped || []).concat([{ x: hit.x, y: hit.y, n: nn, t: 0 }]); if (nn) G.gain(nn); }
        else if (I.wy > 75 && I.wy < 267 && w.jars.length < d.jars && Math.hypot(I.wx - PIC[0], I.wy - PIC[1]) > 31) { w.jars.push({ x: I.wx, y: I.wy, n: 0, t: 0 }); w.placeT = 0.4; w.placeAt = [I.wx, I.wy]; G.sfx('tap'); }
      }
      w.jars = w.jars.filter((j) => !j.closed); w.capped = (w.capped || []).filter((c) => (c.t += dt) < 1.4);
      const sweets = sweetsOf(w); let atPic = 0;
      w.ws.forEach((wsp) => { wsp.t += dt;
        if (wsp.jar) { wsp.x = wsp.jar.x + Math.cos(wsp.t * 7) * 2.2; wsp.y = wsp.jar.y - 5.3 + Math.sin(wsp.t * 9) * 1.3; return; }
        let best = null, bd = 1e9; sweets.forEach((sw) => { const dd = Math.hypot(sw.x - wsp.x, sw.y - wsp.y) * (sw.j ? d.pull : sw.k); if (dd < bd) { bd = dd; best = sw; } });
        const dx = best.x - wsp.x, dy = best.y - wsp.y, dd = Math.hypot(dx, dy) || 1;
        wsp.x += (dx / dd * d.sp + Math.cos(wsp.t * 5) * 13 + w.wind) * dt; wsp.y += (dy / dd * d.sp + Math.sin(wsp.t * 6.3) * 13) * dt; wsp.dir = dx >= 0 ? 1 : -1;
        if (dd < 5.3) { if (best.j) { if (best.j.n < d.cap) { wsp.jar = best.j; best.j.n++;
          if (best.j.n >= d.cap) { G.callout('THE NEST IS COMING!', 'red'); w.swarm = 3; G.sfx('swarm'); best.j.closed = true; G.burst(best.j.x, best.j.y - 4, 20, ['gold', 'ink'], 45); w.ws = w.ws.filter((x) => x.jar !== best.j); for (let k = 0; k < d.cap; k++) w.ws.push({ x: best.j.x, y: best.j.y - 4, t: G.rand() * 6, jar: null });
            if (!w.swarmed && !S.fixed) { w.swarmed = true; G.closeUp(NESTS[0][0] + 20, NESTS[0][1] + 30, 3.2, 0.7); } } } } else atPic++; } });
      w.atPic = atPic;
      if (atPic >= 3) { w.sting += dt; if (w.sting > 0.8) { w.sting = 0; G.hurt('STUNG!', PIC[0], PIC[1] - 9); G.sfx('ouch'); w.ouchT = 1.2; w.ws = w.ws.filter((x) => x.jar || Math.hypot(x.x - PIC[0], x.y - PIC[1]) > 17.8); } } else w.sting = Math.max(0, w.sting - dt);
      if (G.rand() < dt * 2 && w.ws.length) G.sfx('buzz', 0.4);
    },
    idle(G, w, dt) { flutter(w, dt); w.ws.forEach((wsp) => { wsp.t += dt; }); },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const s = g.s, d = w.d;
      // butterflies over the meadow, the wind's streaks
      w.bfly.forEach((f) => { const fl = Math.sin(f.p * 14) > 0; g.ell(f.x - 1, f.y - (fl ? 1 : 0), 1.2, fl ? 1.4 : 0.6, '#ffd02a', 5, 0, 1); g.ell(f.x + 1, f.y - (fl ? 1 : 0), 1.2, fl ? 1.4 : 0.6, '#ffd02a', 5, 0, 1); });
      if (w.wind) for (let k = 0; k < 8; k++) { const y = 80 + k * 22, x = ((G.t * w.wind * 6 + k * 41) % 200 + 200) % 200 - 20; g.rect(x, y, 10, 0.5, 'white', 5, 0, 1); }
      // the family at the picnic: they eat, and flinch when wasps come
      const fear = w.atPic >= 2 || w.ouchT > 0;
      FAMILY.forEach((c, i) => { const x = PIC[0] - 22 + i * 14, y = PIC[1] - 6, id = G.id(), K = s * 0.95;
        PP.draw(b, g.X(x), g.Y(y), c, { K, id, expr: w.ouchT > 0 ? 'fear' : fear ? 'worry' : 'smile', look: fear ? -0.6 : 0.3 * (i - 1), blink: Math.sin(G.t * 1.2 + i * 2) > 0.97, breath: Math.sin(G.t * 2 + i) > 0, side: 1, arms: w.ouchT > 0 ? [[2.6 + Math.sin(G.t * 20 + i) * 0.4, 0.4], [2.6 + Math.cos(G.t * 20 + i) * 0.4, 0.4]] : fear ? [[1.6, 1.2], [1.6, 1.2]] : [[0.6, 1.4], [0.5, 1.5]] }); });
      for (let cx = 0; cx < 12; cx++) for (let cy = 0; cy < 2; cy++) { const x0 = PIC[0] - 30 + cx * 5, y0 = PIC[1] - 2 + cy * 3.2, red = (cx + cy) & 1; g.rect(x0, y0, 5, 3.2, red ? 'red' : 'white', red ? 3 : 4); }      // the near edge of the blanket over their laps
      // the jars, filling with wasps; a full one shakes before it calls the nest
      w.jars.forEach((j) => { const id = G.id(), f = j.n / d.cap, sh = f > 0.7 ? Math.sin(G.t * 40) * 0.5 : 0, x = j.x + sh; g.shadow(j.x, j.y + 0.4, 4.8, 1.3);
        g.rect(x - 4.4, j.y - 11.5, 8.8, 11.5, '#d8eef8', (px) => { const u = g.wx(px) - x; return u < -3.2 ? 5 : u > 3 ? 3 : 4; }, id); g.rect(x - 4, j.y - 5.3, 8, 5.3, '#c8304a', (px, py) => (g.wy(py) < j.y - 4.6 ? 4 : 3), id);
        g.rect(x - 4.9, j.y - 12.9, 9.8, 1.8, '#e8e4f0', 4, id); g.rect(x - 2.7, j.y - 9.8, 5.4, 3.1, '#f6f0d8', 4, id); g.rect(x - 1.8, j.y - 8.8, 3.6, 0.6, '#c8304a', 3, id); b.outline(id, false);
        g.rect(j.x - 5.3, j.y + 1.8, 10.6, 1.3, '#3a3020', 1, 0, 1); g.rect(j.x - 5.3, j.y + 1.8, 10.6 * f, 1.3, f > 0.7 ? 'red' : 'gold', 4, 0, 1); });
      (w.capped || []).forEach((c) => { const k = c.t / 1.4; g.rect(c.x - 4.4, c.y - 11.5 + k * 6, 8.8, 11.5, '#d8eef8', 4); g.rect(c.x - 4.9, c.y - 12.9 + k * 6, 9.8, 1.8, 'gold', 5); if (c.n) HD.btext(b, '+' + c.n, g.X(c.x), g.Y(c.y - 18 - k * 8), 'gold', 5, 'c'); });
      // the wasps: striped, with a sting and buzzing wings
      w.ws.forEach((wsp) => { const fl = Math.sin(wsp.t * 40) > 0, x = wsp.x, y = wsp.y, d2 = wsp.dir || 1, id = G.id(), q = 1.5;
        g.ell(x - 0.4 * q, y - (1.3 + (fl ? 0.5 : 0)) * q, 1.4 * q, 0.9 * q, '#e8f4ff', 5, 0, 1); g.ell(x + 0.9 * q, y - (1.3 + (fl ? 0 : 0.5)) * q, 1.4 * q, 0.9 * q, '#e8f4ff', 5, 0, 1);
        g.ell(x, y, 1.8 * q, 1.1 * q, '#ffd030', undefined, id); g.rect(x - 0.5 * q, y - 0.9 * q, 0.45 * q, 2 * q, 'ink', 1, id); g.rect(x + 0.45 * q, y - 0.9 * q, 0.45 * q, 2 * q, 'ink', 1, id); g.ell(x + 1.8 * q * d2, y - 0.4 * q, 0.75 * q, 0.75 * q, 'ink', 1, id); g.rect(x - 2.2 * q * d2 - 0.25, y, 0.6 * q, 0.4 * q, 'ink', 1, id); b.outline(id); });
      // Grandma Rose with a jar in hand, at the bottom of the meadow
      { const id = G.id(), K = s * 1.08, x = 140, y = 280, put = w.placeT > 0; const r = PP.draw(b, g.X(x), g.Y(y), ROSE, { K, id, expr: fear ? 'worry' : 'calm', look: -0.7, blink: Math.sin(G.t * 1.1) > 0.97, breath: Math.sin(G.t * 2.2) > 0, side: 1, arms: put ? [[1.3, 0.2], [0.4, 0.6]] : [[0.4, 1.0], [0.5, 1.3]] });
        if (!put && w.jars.length < d.jars) { const [hx, hy] = r.hands[1]; b.rect(hx - 2 * K, hy - 5 * K, 4 * K, 5 * K, '#d8eef8', 4); b.rect(hx - 2 * K, hy - 2.4 * K, 4 * K, 2.4 * K, '#c8304a', 3); } }
    },
    hud(G, w, ui) {
      ui.text(String(G.score), 12, 10, '#fff6dc', 'l'); const lw = 120; ui.px(180 - lw / 2, 8, lw, 6, '#3a3020'); ui.px(180 - lw / 2, 8, Math.round(lw * G.got / G.goal), 6, '#ffd030'); ui.text(G.got + '/' + G.goal, 180 + lw / 2 + 4, 8, '#fff6dc', 'l');
      for (let i = 0; i < 3; i++) { const x = 324 + i * 11, on = i < G.lives; ui.px(x, 8, 7, 7, on ? '#c8304a' : '#3a3020'); ui.px(x, 7, 7, 2, on ? '#e8e4f0' : '#3a3020'); }
      const free = w.d.jars - w.jars.length; for (let i = 0; i < w.d.jars; i++) ui.px(14 + i * 9, 22, 6, 7, i < free ? '#d8eef8' : '#3a3020');
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(36, 30, 12, 0.92)', '#ffc23a');
      ui.text('THE PICNIC IS SAFE', 180, 244, '#ffc23a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('ANOTHER AFTERNOON', 180, 300, '#e8e0b8'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff6dc', '#ffc23a'); ui.text(d.line, 180, 352, '#e8e0b8'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 230, 'rgba(36, 30, 12, 0.88)', '#ffc23a');
      ui.big('WASP JAM', 180, 170, 36, '#fff6dc', '#ffc23a'); ui.text("GRANDMA ROSE'S PICNIC", 180, 216, '#e8e0b8');
      ui.text('TAP THE GRASS TO SET OUT A JAM JAR', 180, 246, '#fff6dc'); ui.text('TAP A JAR TO PUT THE LID ON', 180, 260, '#fff6dc'); ui.text('A FULL JAR CALLS THE WHOLE NEST', 180, 274, '#ffb08a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 320, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 338, '#e8e0b8'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(36, 30, 12, 0.92)', '#ffc23a');
      ui.big(G.won ? 'HAPPY BIRTHDAY!' : 'EVERYBODY RUN!', 180, 220, 24, '#fff6dc', G.won ? '#ffc23a' : '#ec7060'); ui.text(G.won ? 'NOT ONE STING ON THE CAKE' : 'THE WASPS TOOK ' + LV[G.level - 1].name, 180, 262, '#e8e0b8'); ui.text('SCORE ' + G.score, 180, 282, '#fff6dc');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 298, '#ffc23a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { const T = (x, y) => G.toScreen(x, y); return { punch: !!G.punch, jars: w.jars.map((j) => { const p = T(j.x, j.y); return { x: p[0], y: p[1], n: j.n }; }), ws: w.ws.filter((x) => !x.jar).map((x) => { const p = T(x.x, x.y); return { x: p[0], y: p[1] }; }), max: w.d.jars, cap: w.d.cap, pic: T(PIC[0], PIC[1]), two: !!w.d.two, wind: w.wind }; },
    intended(o, f) {
      if (f - lastTap < 8 || f % 2 || o.punch) return { down: false };
      const full = o.jars.find((j) => j.n >= Math.min(5, o.cap - 1)); if (full) { lastTap = f; return { down: true, x: full.x, y: full.y - 6 }; }
      const spots = o.two ? [[110, 250], [250, 250], [180, 360]] : [[110, 250], [260, 330], [180, 400]];
      if (o.jars.length < Math.min(o.two ? 3 : 2, o.max)) { lastTap = f; const sp = spots.find((p) => !o.jars.some((j) => Math.hypot(j.x - p[0], j.y - p[1]) < 30)) || spots[0]; return { down: true, x: sp[0] - o.wind * 1.5, y: sp[1] }; }
      const late = o.ws.filter((x) => Math.hypot(x.x - o.pic[0], x.y - o.pic[1]) < 60).length; if (late >= 2 && o.jars.length) { const j = o.jars.slice().sort((a, c) => c.n - a.n)[0]; if (j.n >= 2) { lastTap = f; return { down: true, x: j.x, y: j.y - 6 }; } }
      return { down: false };
    },
  });
  function flutter(w, dt) { w.bfly.forEach((f, i) => { f.p += dt; f.x += Math.cos(f.p * 0.9 + i) * 10 * dt; f.y += Math.sin(f.p * 1.3 + i * 2) * 8 * dt; if (f.x < 5) f.x = 5; if (f.x > 155) f.x = 155; if (f.y < 80) f.y = 80; if (f.y > 220) f.y = 220; }); }
})();
