// SCOOP TOSS (arcade #13), new 13 Dec 2026 at the arcade quality bar. Luca's ice-cream van crawls through a pastel suburb on the hottest day
// of the summer and the kids run after it with empty cones held high. Swipe back from the hatch to flick a scoop: the longer and steeper the
// swipe, the further and higher it flies. Land it on the cone (the dotted scoops show what each cone still wants), not on the kid's head.
// Five streets: Maple Street; the park gates (pigeons); the bike gang (fast kids); the dog; the heatwave (stacks melt).
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio;
  const WW = 160, WH = 284, KP = 2.6, GY = 226, LP = [109.4, 185], GRAV = 230, KID = 1.25, CR = 5.6, SH = 4.4, SR = 2.6, GAIN = 2.7, VMAX = 210, VAN = 42;      // KID: the kids' size; SR: a scoop's radius
  const LV = [
    { name: 'MAPLE STREET', line: 'FLICK BACK TO THE CONES', goal: 4, time: 36, par: 22, orders: [1, 1], most: 2, hour: 0.4 },
    { name: 'THE PARK GATES', line: 'THE PIGEONS ARE HUNGRY TOO', goal: 5, time: 44, par: 28, orders: [1, 2], most: 3, pigeons: true, hour: 0.42 },
    { name: 'THE BIKE GANG', line: 'THEY WILL NOT SLOW DOWN', goal: 5, time: 46, par: 30, orders: [2, 2], most: 3, bikes: true, hour: 0.44 },
    { name: 'THE DOG', line: 'HE WANTS A SCOOP AS WELL', goal: 5, time: 50, par: 34, orders: [2, 3], most: 3, dog: true, hour: 0.46 },
    { name: 'THE HEATWAVE', line: 'SERVE THEM BEFORE IT MELTS', goal: 5, time: 54, par: 38, orders: [3, 3], most: 3, pigeons: true, dog: true, melt: true, hour: 0.48 },
  ];
  const FLAV = ['#ff8ab0', '#fff0c8', '#8ae0b8', '#9a6440', '#ffe06a'];
  S.defineSfx('toss', [{ type: 'noise', at: 0, dur: 0.14, vol: 0.08, bp: 1600, q: 0.8 }]);
  S.defineSfx('plop', [{ type: 'sine', f0: 520, f1: 260, at: 0, dur: 0.1, vol: 0.12 }, { type: 'noise', at: 0, dur: 0.05, vol: 0.06, bp: 900, q: 1 }]);
  S.defineSfx('yum', [{ type: 'triangle', f0: 660, f1: 660, at: 0, dur: 0.09, vol: 0.08 }, { type: 'triangle', f0: 880, f1: 880, at: 0.09, dur: 0.09, vol: 0.08 }, { type: 'triangle', f0: 1320, f1: 1320, at: 0.18, dur: 0.16, vol: 0.08 }]);
  S.defineSfx('splat', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.16, bp: 500, q: 0.7 }, { type: 'sine', f0: 180, f1: 90, at: 0, dur: 0.12, vol: 0.1 }]);
  S.defineSfx('coo', [{ type: 'sine', f0: 420, f1: 360, at: 0, dur: 0.12, vol: 0.07 }, { type: 'sine', f0: 400, f1: 340, at: 0.16, dur: 0.14, vol: 0.06 }]);
  S.defineSfx('woof', [{ type: 'sawtooth', f0: 300, f1: 160, at: 0, dur: 0.1, vol: 0.12, bp: 900 }, { type: 'sawtooth', f0: 280, f1: 150, at: 0.15, dur: 0.1, vol: 0.1 }]);
  S.defineSfx('tune', [[0, 784], [0.16, 659], [0.32, 523], [0.48, 659], [0.64, 784], [0.8, 1047], [1.04, 988], [1.2, 880]].map(([at, f]) => ({ type: 'square', f0: f, f1: f, at, dur: 0.13, vol: 0.035 })));
  const KIDS = [
    { skin: 'skin', hair: ['straw', 3], hairStyle: 'pigtails', top: 'tee', c: ['#ff7aa0', 3], sleeves: 'short', bottom: 'shorts', bc: ['#3a6aa8', 3], bw: 0.92, bh: 0.72, iris: 'wood' },
    { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'short', top: 'tee', c: ['#4ac0e8', 3], sleeves: 'short', bottom: 'shorts', bc: ['#e8b03a', 3], hat: 'flatcap', hc: ['#e84a3a', 3], bw: 0.95, bh: 0.7, iris: 'wood' },
    { skin: '#e0b088', hair: ['wood', 2], hairStyle: 'bob', top: 'dress', c: ['#ffd02a', 4], bw: 0.9, bh: 0.72, iris: 'wood' },
    { skin: 'skin', hair: ['wood', 1], hairStyle: 'curls', top: 'tee', c: ['#7ad05a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#5a4a8a', 2], bw: 1.0, bh: 0.7, iris: 'wood' },
    { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'bun', top: 'blouse', c: ['#c86aff', 3], bottom: 'skirt', bc: ['#ff7a6a', 3], bw: 0.9, bh: 0.74, iris: 'wood' },
    { skin: 'skin', hair: ['#d8783a', 3], hairStyle: 'short', top: 'tee', c: ['#ff9a3a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#2a8a6a', 3], bw: 1.05, bh: 0.68, iris: 'rock' },
  ];
  const LUCA = { skin: 'skin', hair: ['ink', 1], hairStyle: 'slick', top: 'whites', c: ['white', 4], apron: true, hat: 'boater', hc: ['straw', 4], band: '#ff8ab0', tache: true, iris: 'wood' };
  const HOUSE = ['#ffd84a', '#ffaa78', '#b89af0', '#7ac8f8', '#9ae07a', '#ff9ab8'];
  const hsh = (a, c) => { let h = (a * 374761393 + c * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  let plan = null;

  // where a kid's raised hand is (the cone's tip), worked out the way the figure is drawn, so the cone in the picture is the cone that counts
  function hand(kid) { const sp = KIDS[kid.k], KX = KID * (sp.bw || 1), KY = KID * (sp.bh || 1), f = Math.floor(kid.ph * 2) & 3, lift = f === 1 || f === 3 ? 1 : 0, ay = -18.5 - lift, a = 3.0, a2 = 3.08;
    const ex = 4.3 + Math.sin(a) * 4.7, ey = ay + Math.cos(a) * 4.7, hx = ex + Math.sin(a2) * 5.85, hy = ey + Math.cos(a2) * 5.85; return [kid.x + hx * KX, kid.y + hy * KY]; }
  const slot = (kid, n) => { const [hx, hy] = hand(kid); return [hx, hy - 8.8 - n * SH]; };      // the centre of the n-th scoop on the cone
  const headOf = (kid) => { const sp = KIDS[kid.k], KY = KID * (sp.bh || 1), f = Math.floor(kid.ph * 2) & 3, lift = f === 1 || f === 3 ? 1 : 0; return [kid.x + 0.4 * KID * (sp.bw || 1), kid.y + (-25.69 - lift) * KY]; };
  const HEADR = 2.9 * KID * 1.45;      // the head as drawn (the figures' heads are 1.45 times life)

  const kidMove = (q, dt) => { const fast = q.bike ? 1.8 : 1; if (q.st === 'in') q.vx = 30 * fast; else if (q.st === 'chase') { const want = Math.max(-22 * fast, Math.min(22 * fast, (q.tx - q.x) * 1.4)); q.vx += (want - q.vx) * Math.min(1, dt * 3); } else q.vx += (-36 - q.vx) * Math.min(1, dt * 3);
    q.x += q.vx * dt; q.ph += dt * (q.bike ? 2.2 : 4.4) * (q.st === 'chase' || q.st === 'in' ? 1 : 0.8); };
  function scoopBall(g, x, y, c, r, id) { g.ell(x, y, r, r, c, (px, py, nx, ny) => (nx * 0.5 - ny * 0.8 > 0.45 ? 5 : nx * 0.5 - ny * 0.8 < -0.55 ? 2 : 3), id); for (let k = 0; k < 5; k++) g.ell(x - r * 0.8 + k * r * 0.4, y + r * 0.72, r * 0.26, r * 0.32, c, 2, id); }
  function cone(g, x, y, id) { g.poly([[x - 2.9, y - 6.8], [x + 2.9, y - 6.8], [x, y + 0.8]], '#e0a860', (px) => (g.wx(px) > x ? 4 : 3), id); g.line(x - 1.6, y - 5.8, x + 0.8, y - 2.1, '#b07838', 2, 0.35, id); g.line(x + 1.6, y - 5.8, x - 0.8, y - 2.1, '#b07838', 2, 0.35, id); g.line(x - 2.2, y - 3.6, x - 0.2, y - 6.4, '#b07838', 2, 0.35, id); g.rect(x - 3.1, y - 7.3, 6.2, 1.2, '#f0c080', 4, id); }

  Stage.run({
    slug: 'scoop-toss', title: 'SCOOP TOSS', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.4], levels: LV, far: true,
    hint: { type: 'swipe', x: 250, y: 470, x2: 170, y2: 400 }, uiColors: { edge: '#ff8ab0', text: '#fff8ee', panel: 'rgba(30, 40, 60, 0.88)', dim: '#5a6a80' },
    camera: () => ({ x: 90, y: 150, k: KP }), establish: () => ({ x: 90, y: 150, k: KP }),
    setup(G) { return { kids: [], scoops: [], splats: [], birds: [], dog: null, dist: 0, ready: 1, readyT: 0, throwT: 0, spawnT: 0, served: 0, tuneT: 0, flav: 0, wipe: 0 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.kids = []; w.scoops = []; w.splats = []; w.birds = []; w.spawnT = 0.4; w.ready = 1; w.readyT = 0; w.served = 0; w.tuneT = 0.3; w.birdT = 3; w.flav = n;
      w.dog = d.dog ? { x: 40, tx: 50, y: GY + 2, vy: 0, z: 0, cool: 0, ph: 0, got: 0 } : null; plan = null;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(d.hour, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the street at kerb height: pavement, kerbs and tarmac, drawn once (what slides past is drawn every frame) ----------
    paint(G, w, b, g, s) {
      g.rect(0, 151, WW, 6, '#e08a6a', (px, py) => (g.wy(py) < 152.2 ? 5 : 4)); g.rect(0, 157, WW, 2.6, '#d8ccb8', (px, py) => (g.wy(py) < 158 ? 5 : 3));
      g.rect(0, 159.6, WW, 72.4, '#76768c', (px, py) => { const y = g.wy(py), x = g.wx(px), hq = hsh(Math.floor(x / 7), Math.floor(y / 2.5)); return y < 163 ? 2 : hq < 0.025 ? 2 : hq > 0.985 ? 4 : 3; });
      g.rect(0, 232, WW, 4, '#d8ccb8', (px, py) => (g.wy(py) < 233 ? 5 : g.wy(py) > 235 ? 2 : 4)); g.rect(0, 236, WW, 48, '#d8866a', (px, py) => (g.wy(py) < 238 ? 2 : g.wy(py) < 240 ? 3 : 4));
    },
    // the far distance, moving slower than the street: sky, clouds, the hills and the town on them
    far(G, w, b, cam, s) {
      const k = cam.k, d = w.dist || 0, hz = Math.round((128 - cam.y) * k + 320);
      for (let y = 0; y < hz; y += 2) b.rect(0, y, 360, 2, 'sky', y < hz * 0.3 ? 2 : y < hz * 0.55 ? 3 : y < hz * 0.8 ? 4 : 5);
      b.ell(300, 70, 22, 22, '#fff4c0', 5, 0, 1); b.ell(300, 70, 15, 15, 'white', 5, 0, 1);
      for (let i = 0; i < 6; i++) { const x = ((i * 83 - d * 0.04 * k - G.t * 2) % 460 + 460) % 460 - 50, y = 34 + (i * 37) % 120, r = 16 + (i % 3) * 6; b.ell(x, y + 4, r * 1.6, r * 0.55, 'white', 4); b.ell(x - r * 0.6, y, r * 0.7, r * 0.6, 'white', 5); b.ell(x + r * 0.3, y - r * 0.3, r * 0.85, r * 0.75, 'white', 5); b.ell(x + r * 1.1, y + 1, r * 0.6, r * 0.5, 'white', 5); }
      const hill = (par, base, amp, f, ramp, sh) => { for (let x = 0; x < 360; x += 2) { const wx = x / k + d * par, top = base - (Math.sin(wx * f) * 0.6 + Math.sin(wx * f * 2.3 + 1) * 0.4) * amp; b.rect(x, Math.round(top), 2, hz + 40 - Math.round(top), ramp, sh); } };
      hill(0.06, hz - 46, 22, 0.011, '#9ac8a8', 4); for (let i = 0; i < 9; i++) { const x = ((i * 61 - d * 0.06 * k) % 540 + 540) % 540 - 90, top = hz - 46 - (Math.sin((x / k + d * 0.06) * 0.011) * 0.6) * 22; if (i % 3 === 0) { b.rect(x, top - 26, 6, 26, '#e8dcc8', 4); b.poly([[x - 1, top - 26], [x + 7, top - 26], [x + 3, top - 40]], '#c8786a', 4); } else { b.rect(x, top - 10, 14, 10, '#f0e2c8', 4); b.poly([[x - 2, top - 10], [x + 16, top - 10], [x + 7, top - 17]], '#d88a6a', 4); } }
      hill(0.14, hz - 14, 12, 0.02, '#7ab87a', 4); for (let i = 0; i < 14; i++) { const x = ((i * 37 - d * 0.14 * k) % 520 + 520) % 520 - 80, y = hz - 14 - (Math.sin((x / k + d * 0.14) * 0.02) * 0.6) * 12; b.ell(x, y - 6, 10, 9, '#5aa85a', 4); b.ell(x + 3, y - 9, 6, 5, '#7ac87a', 5); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, I = G.in; if (G.punch) return;
      w.dist += VAN * dt; w.tuneT -= dt; if (w.tuneT <= 0) { G.sfx('tune'); w.tuneT = 9; }
      w.readyT -= dt; if (!w.ready && w.readyT <= 0) { w.ready = 1; w.flav = (w.flav * 7 + 3) % FLAV.length; } w.throwT -= dt;
      // the flick: the swipe's direction and length are the scoop's direction and speed
      if (w.ready && I.released && I.swipe && I.swipe.len > 16) { const vx = I.swipe.dx / 2.25 * GAIN, vy = I.swipe.dy / 2.25 * GAIN, sp = Math.hypot(vx, vy), k = sp > VMAX ? VMAX / sp : 1;
        w.scoops.push({ x: LP[0], y: LP[1], vx: vx * k, vy: vy * k, c: FLAV[w.flav], t: 0 }); w.ready = 0; w.readyT = 0.42; w.throwT = 0.22; G.sfx('toss'); }
      // kids come running from behind, hold up their cones, and drop back when served, or hit, or tired of waiting
      w.spawnT -= dt; const chasing = w.kids.filter((q) => q.st === 'in' || q.st === 'chase').length;
      if (w.spawnT <= 0 && chasing < d.most && w.served + chasing < d.goal + 2) { const used = w.kids.map((q) => q.k), free = [0, 1, 2, 3, 4, 5].filter((q) => !used.includes(q)), k = free.length ? G.pick(free) : G.pick([0, 1, 2, 3, 4, 5]);
        w.kids.push({ k, x: -14, y: GY + G.rnd(-3, 3), vx: 30, tx: G.rnd(34, 88), st: 'in', n: 0, N: d.orders[0] + Math.floor(G.rand() * (d.orders[1] - d.orders[0] + 1)), ph: G.rand() * 4, t: 0, melt: 0, bike: !!d.bikes, top: [], hat: null, mood: 'hope', moodT: 0 });
        if (d.bikes) w.kids[w.kids.length - 1].y -= 5; w.spawnT = G.rnd(1.6, 2.6); }
      w.kids.forEach((q) => { q.t += dt; q.moodT -= dt; const fast = q.bike ? 1.8 : 1;
        if (q.st === 'in') { if (q.x >= q.tx - 4) { q.st = 'chase'; q.retT = G.rnd(1.2, 2.6) / fast; } }
        else if (q.st === 'chase') { q.retT -= dt; if (q.retT <= 0) { q.retT = G.rnd(1.2, 2.6) / fast; let tx = G.rnd(28, 92); for (let k2 = 0; k2 < 6 && w.kids.some((o) => o !== q && o.st === 'chase' && Math.abs(o.x - tx) < 16); k2++) tx = G.rnd(28, 92); q.tx = tx; }
          if (q.t > 16 && q.n === 0) { q.st = 'sad'; q.mood = 'worry'; G.float('TOO SLOW...', q.x, q.y - 32, 'white'); }
          if (d.melt && q.n > 0 && q.n < q.N) { q.melt += dt; if (q.melt > 6) { q.melt = 2; q.n--; q.top.pop(); const [sx, sy] = slot(q, q.n); w.splats.push({ x: sx, y: GY + 1, c: FLAV[0], t: 0 }); G.float('MELTED!', sx, sy - 6, 'white'); G.sfx('splat'); } } }
        kidMove(q, dt); });
      w.kids = w.kids.filter((q) => q.x > -24);
      // the scoops in the air: on a cone, on a head, in a pigeon, in the dog, or on the road
      w.scoops.forEach((sc) => { if (sc.dead) return; sc.t += dt; sc.vy += GRAV * dt; sc.x += sc.vx * dt; sc.y += sc.vy * dt;
        for (const q of w.kids) { if (q.st !== 'chase' && q.st !== 'in') continue; if (q.n < q.N) { const [sx, sy] = slot(q, q.n); if (sc.vy > -60 && Math.hypot(sc.x - sx, sc.y - sy) < CR) { sc.dead = 1; q.n++; q.top.push(sc.c); q.melt = 0; q.mood = 'smile'; q.moodT = 0.6; G.add(10 * G.level, sx, sy - 6); G.sfx('plop');
            if (q.n >= q.N) { q.st = 'happy'; q.mood = 'smile'; w.served++; G.add(40 * G.level, q.x, q.y - 34); G.float('YUM!', q.x, q.y - 40, 'gold'); G.sfx('yum'); G.burst(sx, sy, 10, ['gold', 'white', '#ff8ab0'], 40, 30, 1); G.gain(1); } return; } }
          const [hx, hy] = headOf(q); if (Math.hypot(sc.x - hx, sc.y - hy) < HEADR) { sc.dead = 1; q.hat = sc.c; q.st = 'sad'; q.mood = 'angry'; G.sfx('splat'); G.float('SPLAT!', hx, hy - 10, 'white'); G.burst(hx, hy - 3, 10, [sc.c, 'white'], 50, 60, 1); G.hurt('ON THE HEAD!', hx, hy); G.closeUp(hx, hy + 4, 3.4, 0.7); return; } }
        for (const bd of w.birds) if (!bd.got && Math.hypot(sc.x - bd.x, sc.y - bd.y) < 4.5) { sc.dead = 1; bd.got = sc.c; bd.vy = -50; G.sfx('coo'); G.float('NICKED!', bd.x, bd.y - 8, 'white'); return; }
        const dg = w.dog; if (dg && dg.cool <= 0 && Math.abs(sc.x - dg.x) < 9 && sc.y > GY - 30 && sc.vy > 0) { dg.z = Math.max(dg.z, 0.01); dg.vy = dg.z < 1 ? -150 : dg.vy; if (Math.hypot(sc.x - dg.x, sc.y - (dg.y - 7 - dg.z)) < 6) { sc.dead = 1; dg.got = sc.c; dg.cool = 1.6; G.sfx('woof'); G.float('WOOF!', dg.x, dg.y - 18 - dg.z, 'white'); return; } }
        if (sc.y > GY - 1) { sc.dead = 1; w.splats.push({ x: sc.x, y: GY + 0.5, c: sc.c, t: 0 }); G.sfx('splat'); }
        if (sc.x < -20 || sc.x > WW + 20) sc.dead = 1; });
      w.scoops = w.scoops.filter((sc) => !sc.dead);
      w.splats.forEach((p) => { p.t += dt; p.x -= VAN * dt; }); w.splats = w.splats.filter((p) => p.x > -20);
      // pigeons cross the street from the telephone wires, slower than the van
      if (d.pigeons) { w.birdT -= dt; if (w.birdT <= 0) { w.birdT = G.rnd(4.5, 7); const dir = G.rand() < 0.5 ? 1 : -1, y0 = G.rnd(150, 178); for (let k = 0; k < 4; k++) w.birds.push({ x: dir > 0 ? -10 - k * 9 : WW + 10 + k * 9, y0: y0 + (k % 2) * 6, y: y0, vx: dir * G.rnd(32, 40), ph: k, vy: 0, got: null }); G.sfx('coo'); } }
      w.birds.forEach((bd) => { bd.ph += dt * 6; bd.x += bd.vx * dt; if (bd.got) { bd.y += bd.vy * dt; } else bd.y = bd.y0 + Math.sin(bd.x * 0.08 + bd.ph * 0.3) * 6; }); w.birds = w.birds.filter((bd) => bd.x > -30 && bd.x < WW + 30 && bd.y > -10);
      // the dog runs among the kids and leaps for anything low enough
      const dg = w.dog; if (dg) { dg.cool -= dt; dg.ph += dt * 6; dg.rt = (dg.rt || 1) - dt; if (dg.rt <= 0) { dg.rt = G.rnd(1, 2.2); dg.tx = G.rnd(22, 92); } dg.x += Math.max(-30, Math.min(30, (dg.tx - dg.x) * 2)) * dt;
        if (dg.z > 0 || dg.vy < 0) { dg.vy += 520 * dt; dg.z -= dg.vy * dt; if (dg.z <= 0) { dg.z = 0; dg.vy = 0; } } if (dg.got && dg.cool < 0.6) dg.got = null; }
    },
    idle(G, w, dt) { w.dist += VAN * dt * 0.5; },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, s = g.s, dist = w.dist, t = G.t;
      // the houses across the road, sliding past a little slower than the road
      const sc = 0.85, hw = 58; for (let i = Math.floor((dist * sc - 20) / hw); i <= Math.floor((dist * sc + WW + 20) / hw); i++) { const x = i * hw - dist * sc, col = HOUSE[Math.floor(hsh(i, 1) * HOUSE.length)], hh = 46 + hsh(i, 2) * 14, top = 151 - hh, id = G.id(), hip = hsh(i, 3) < 0.4;
        g.rect(x + 4, top, hw - 18, hh, col, 4, id); g.rect(x + hw - 14, top, 8, hh, col, 3, id);
        if (hip) { g.poly([[x, top + 1], [x + hw - 2, top + 1], [x + hw - 12, top - 13], [x + 10, top - 13]], '#c86a5a', 3, id); g.poly([[x + 6, top - 9], [x + hw - 8, top - 9], [x + hw - 12, top - 13], [x + 10, top - 13]], '#c86a5a', 4, id); }
        else { g.poly([[x, top + 1], [x + hw / 2 - 1, top + 1], [x + hw / 2 - 1, top - 20]], '#c86a5a', 3, id); g.poly([[x + hw / 2 - 1, top + 1], [x + hw - 2, top + 1], [x + hw / 2 - 1, top - 20]], '#c86a5a', 4, id); }
        if (hsh(i, 4) < 0.6) { g.rect(x + hw - 18, top - 18, 5, 12, '#b85a4a', 3, id); g.rect(x + hw - 19, top - 19, 7, 2, '#a84a3a', 2, id); }
        const door = ['#3a6ad0', '#e84a3a', '#2a8a5a', '#ffd02a'][Math.floor(hsh(i, 5) * 4)]; g.rect(x + 10, 151 - 18, 9, 18, door, 3, id); g.rect(x + 17, 151 - 10, 1, 1, 'gold', 5, id); g.rect(x + 9, 151 - 19, 11, 1.4, 'white', 5, id);
        for (let r = 0; r < (hh > 52 ? 2 : 1); r++) for (let c = 0; c < 2; c++) { const wx = x + 24 + c * 14, wy = top + 6 + r * 20; if (r === 0 && hh <= 52 && c === 0) continue; g.rect(wx, wy, 10, 11, 'white', 5, id); g.rect(wx + 1, wy + 1, 8, 9, '#8ac8e8', 3, id); g.poly([[wx + 1, wy + 1], [wx + 5, wy + 1], [wx + 1, wy + 7]], '#8ac8e8', 5, id); g.rect(wx + 4.5, wy + 1, 1, 9, 'white', 5, id); g.rect(wx - 1, wy + 11, 12, 1.4, 'white', 4, id); if (hsh(i, 8 + r) < 0.6) { g.rect(wx - 0.5, wy + 12.4, 11, 2.4, '#b86a4a', 3, id); for (let f2 = 0; f2 < 5; f2++) g.ell(wx + 0.6 + f2 * 2.3, wy + 12.2, 1.2, 1.1, f2 % 2 ? '#ff4a6a' : '#ffd02a', 4, id); } }
        b.outline(id);
        // the front garden: a hedge or a picket fence, now and then a sprinkler, washing or a cat on the wall
        const kind = Math.floor(hsh(i, 6) * 4);
        if (kind === 0) { g.rect(x + 20, 143, hw - 22, 8, '#3aa83a', 3); g.rect(x + 20, 141, hw - 22, 2, '#3aa83a', 4); for (let k = 0; k < 7; k++) g.rect(x + 22 + hsh(i, 20 + k) * (hw - 26), 144 + hsh(k, i) * 5, 1.3, 1.3, '#3aa83a', 2); }
        else if (kind === 1) { for (let k = 0; k < 8; k++) { const fx = x + 21 + k * 4.4; g.poly([[fx, 151], [fx + 2.6, 151], [fx + 2.6, 142.4], [fx + 1.3, 141], [fx, 142.4]], 'white', 4); } g.rect(x + 20, 145, hw - 22, 1.2, 'white', 3); }
        else if (kind === 2) { g.rect(x + 22, 147, hw - 24, 4, '#b8a888', 3); const sx = x + 38; g.rect(sx - 0.5, 143, 1, 4, '#8a8a92', 2); for (let k = 0; k < 9; k++) { const a = -2.6 + k * 0.32 + Math.sin(t * 3) * 0.3, len = 9 + (k % 3) * 2; for (let q = 1; q < 5; q++) { const u = q / 5; g.rect(sx + Math.cos(a) * len * u - 0.3, 143 + Math.sin(a) * len * u + u * u * 6 - 0.3, 0.7, 0.7, '#d8f0ff', 5); } } }
        else { g.rect(x + 22, 145, hw - 24, 6, '#c8a888', (px, py) => (g.wy(py) < 146 ? 4 : 3)); if (hsh(i, 7) < 0.5) { const cx = x + 40, cy = 145; g.ell(cx, cy - 1.6, 2.6, 1.8, 'ink', 2); g.ell(cx + 2.4, cy - 3, 1.4, 1.3, 'ink', 2); g.poly([[cx + 1.6, cy - 4], [cx + 2.2, cy - 5.4], [cx + 2.6, cy - 4]], 'ink', 2); g.poly([[cx + 2.8, cy - 4], [cx + 3.4, cy - 5.4], [cx + 3.6, cy - 4]], 'ink', 2); g.line(cx - 2.4, cy - 1, cx - 3.6 + Math.sin(t * 2 + i) * 1, cy + 3, 'ink', 2, 0.5); g.rect(cx + 2.8, cy - 3.2, 0.5, 0.5, '#7ad05a', 5); } } }
      // telephone poles and their wires, with pigeons sitting on them
      for (let i = Math.floor((dist * sc - 30) / 90); i <= Math.floor((dist * sc + WW + 30) / 90); i++) { const x = i * 90 - dist * sc + 40; g.rect(x - 1, 58, 2, 94, '#8a6a4a', (px) => (g.wx(px) > x ? 3 : 2)); g.rect(x - 5, 62, 10, 1.4, '#8a6a4a', 3);
        const nx = x + 90; for (let k = 0; k <= 18; k++) { const u = k / 18, wy = 63 + Math.sin(u * Math.PI) * 5; g.rect(x + u * 90, wy, 5, 0.6, 'ink', 1); }
        for (let k = 1; k < 16; k++) { const u = k / 16, wy = 68 + Math.sin(u * Math.PI) * 9, c = ['#ff4a5a', '#ffd02a', '#3a9ae8', '#5ad06a', '#ff8ab0', '#ff9a3a'][(k + i * 3) % 6]; g.poly([[x + u * 90 - 2.2, wy - 0.4], [x + u * 90 + 2.2, wy + 0.4], [x + u * 90 + 0.2, wy + 5.4 + Math.sin(t * 3 + k) * 0.5]], c, 4); }      // bunting for the summer
        if (!d.pigeons || hsh(i, 9) < 0.5) for (let k = 0; k < 3; k++) { const u = 0.25 + k * 0.18 + hsh(i, k) * 0.05, px = x + u * 90, py = 63 + Math.sin(u * Math.PI) * 5 - 2.2; g.ell(px, py, 1.6, 1.4, '#9aa0b0', 3); g.ell(px + 1.2, py - 1.2, 0.9, 0.9, '#8a90a0', 3); g.rect(px + 1.9, py - 1.3, 0.6, 0.4, '#ff9a3a', 4); } void nx; }
      // the road: the white line down the middle and the kerb stones slide past at the van's speed
      for (let x = -((dist) % 26); x < WW; x += 26) g.rect(x, 190, 13, 1.6, 'white', 4);
      for (let x = -((dist) % 9); x < WW; x += 9) g.rect(x, 232, 0.6, 4, '#a89c88', 2);
      for (let x = -((dist * 1.1) % 18); x < WW; x += 18) g.rect(x, 240, 0.7, 44, '#c87a5e', 3); g.rect(0, 252, WW, 0.6, '#c87a5e', 3); g.rect(0, 268, WW, 0.6, '#c87a5e', 3);
      w.splats.forEach((p) => { g.ell(p.x, p.y, 3.6, 1.2, p.c, 3); g.ell(p.x - 1, p.y - 0.4, 1.6, 0.6, p.c, 5); for (let k = 0; k < 3; k++) g.ell(p.x - 3 + k * 3 + hsh(Math.round(p.x), k) * 1.4, p.y + 0.8, 0.8, 0.5, p.c, 2); });
      const items = [];
      // the kids: running with the cone held high; the scoops they still want shown dotted on top
      w.kids.forEach((q) => items.push([q.y, () => { const sp = KIDS[q.k], K = s * KID, id = G.id(), [hx, hy] = hand(q), fl = q.vx > 0 ? 1 : -1;
        g.shadow(q.x, q.y + 0.6, 7.5, 2);
        if (q.bike) { const wy = q.y + 6.5 - 5.6, bc = ['#e84a3a', '#3a8ad0', '#ffb02a', '#2aa86a', '#c86aff', '#ff6a9a'][q.k]; [-7.5, 7.5].forEach((ox) => { g.ell(q.x + ox, wy, 5.6, 5.6, 'ink', 1); g.ell(q.x + ox, wy, 4.2, 4.2, '#c8c8d0', 4); g.ell(q.x + ox, wy, 1, 1, 'ink', 1); const a = q.ph * 3; g.line(q.x + ox - Math.cos(a) * 4, wy - Math.sin(a) * 4, q.x + ox + Math.cos(a) * 4, wy + Math.sin(a) * 4, '#8a8a92', 2, 0.3); });
          g.line(q.x - 7.5, wy, q.x - 1.2, wy - 6.4, bc, 4, 1.1); g.line(q.x - 1.2, wy - 6.4, q.x + 7.5, wy, bc, 4, 1.1); g.line(q.x - 1.2, wy - 6.4, q.x + 5, wy - 7.6, bc, 4, 1.1); g.line(q.x + 5, wy - 7.6, q.x + 7.5, wy, bc, 3, 1); g.rect(q.x + 3.6, wy - 10.2, 3.8, 1.1, 'ink', 2); g.rect(q.x - 3, wy - 7.6, 3.6, 1.1, 'ink', 2); }
        const arms = q.st === 'happy' ? [[0.4, 0.5], [3.0, 0.08]] : q.st === 'sad' ? [[0.3, 1.2], [0.3, 1.2]] : [[0.5, 0.6], [3.0, 0.08]];
        PP.draw(b, g.X(q.x), g.Y(q.y), sp, { K, id, expr: q.st === 'sad' ? q.mood : q.moodT > 0 || q.st === 'happy' ? 'smile' : 'hope', look: q.st === 'sad' || q.st === 'happy' ? -0.6 : 0.6, blink: ((t + q.k) % 3.3) < 0.1, walk: q.ph, side: fl, arms });
        if (q.st !== 'sad') { cone(g, hx, hy, 0); q.top.forEach((c, n) => { const [sx, sy] = slot(q, n), wob = q.N > 2 ? Math.sin(t * 7 + q.k) * 0.3 * n : 0; scoopBall(g, sx + wob, sy, c, SR, 0); if (d.melt && q.melt > 3 && n === q.top.length - 1) g.rect(sx + wob + 1.6, sy + 1.6, 0.9, (q.melt - 3) * 1.6, c, 3); });
          if (q.st !== 'happy') for (let n = q.n; n < q.N; n++) { const [sx, sy] = slot(q, n), on = n === q.n; for (let a = 0; a < 14; a++) { if (a % 2) continue; const an = a / 14 * HD.TAU + t * (on ? 1.4 : 0.5); g.rect(sx + Math.cos(an) * SR - 0.4, sy + Math.sin(an) * SR - 0.4, 0.8, 0.8, on ? 'white' : '#c8d0e0', on ? 5 : 3, 0, on ? 1 : 0); } } }
        if (q.hat) { const [hx2, hy2] = headOf(q); scoopBall(g, hx2, hy2 - HEADR * 0.82, q.hat, SR * 1.25, 0); g.rect(hx2 - 2.2, hy2 - 2.6, 0.9, 3.4 + Math.sin(t * 3) * 0.8, q.hat, 3); g.rect(hx2 + 1.9, hy2 - 2.2, 0.9, 4.2, q.hat, 3); g.rect(hx2 - 0.2, hy2 - 3, 0.8, 2.4, q.hat, 4); } }]));
      // the dog
      if (w.dog) { const dg = w.dog; items.push([dg.y, () => { const x = dg.x, y = dg.y - dg.z, id = G.id(), run = Math.floor(dg.ph) % 2; g.shadow(dg.x, dg.y + 0.4, 5, 1.2);
        g.ell(x, y - 4.5, 4.6, 2.6, '#c89a6a', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), id); g.ell(x + 4.2, y - 6.6, 2.2, 2.0, '#c89a6a', 4, id); g.rect(x + 5.6, y - 6.2, 2, 1.4, '#b88a5a', 3, id); g.rect(x + 7.2, y - 6.4, 0.8, 0.8, 'ink', 0, id); g.ell(x + 3.4, y - 7.8, 0.9, 1.6, '#8a6a4a', 2, id);
        [[-3, run], [-1.4, 1 - run], [2, run], [3.4, 1 - run]].forEach(([ox, up]) => g.rect(x + ox, y - 3, 0.9, dg.z > 0 ? 2 : 3 - up, '#b88a5a', 3, id)); g.line(x - 4.4, y - 5, x - 6.4, y - 7.4 + Math.sin(t * 12) * 0.8, '#c89a6a', 3, 0.7, id); g.rect(x + 5.3, y - 7.6, 0.6, 0.6, 'ink', 0, id); b.outline(id);
        if (dg.got) scoopBall(g, x + 7, y - 6, dg.got, 1.4, 0); }]); }
      // the van, Nonna at the wheel, Luca leaning out of the hatch with the next scoop
      items.push([GY, () => { const bob = Math.round(Math.sin(t * 9) * 0.5 * 2) / 2, x0 = 103, y0 = 157 + bob, id = G.id(), rot = dist / 6;
        g.shadow(130, GY + 1, 28, 2.4);
        g.rect(x0, y0 + 6, 50, 46, '#9ae0c8', 4, id); g.rect(x0 + 50, y0 + 6, 6, 46, '#9ae0c8', 3, id); g.rect(x0, y0 + 52, 56, 12, '#9ae0c8', 2, id); g.rect(x0 + 2, y0, 40, 8, '#fff4e0', (px, py) => (g.wy(py) < y0 + 2 ? 5 : 4), id);
        g.poly([[x0 + 42, y0 + 6], [x0 + 52, y0 + 22], [x0 + 56, y0 + 22], [x0 + 56, y0 + 6]], '#9ae0c8', 4, id); g.poly([[x0 + 44, y0 + 9], [x0 + 51, y0 + 21], [x0 + 55, y0 + 21], [x0 + 55, y0 + 9]], '#8ac8e8', (px, py) => (g.wy(py) < y0 + 14 ? 5 : 3), id);
        g.rect(x0, y0 + 40, 56, 3, '#ff8ab0', 4, id); g.rect(x0, y0 + 44, 56, 1.4, '#ff8ab0', 3, id); g.rect(x0 - 1, y0 + 57, 58, 3, 'white', (px, py) => (g.wy(py) < y0 + 58 ? 5 : 3), id); g.rect(x0 + 55, y0 + 46, 2, 4, '#fff0a0', 5, id);
        HD.btext(b, 'ICES', g.X(x0 + 25), g.Y(y0 + 47), '#ff5a8a', 5, 'c');
        // Nonna: white bun, big sunglasses
        const nx = x0 + 49, ny = y0 + 15; g.ell(nx, ny, 2.6, 3, 'skin', 3, id); g.ell(nx - 1.4, ny - 2.8, 2.2, 1.8, 'white', 4, id); g.ell(nx - 2.8, ny - 3.6, 1.2, 1.2, 'white', 5, id); g.rect(nx - 0.6, ny - 1, 3.4, 1.4, 'ink', 1, id); g.rect(nx + 0.2, ny + 1.4, 1.6, 0.5, '#c8302a', 3, id);
        // the hatch: Luca inside, the counter and the awning over it
        g.rect(x0 + 6, y0 + 15, 32, 23, '#5a6a7a', 2, id); b.outline(id);
        const lid = G.id(), ready = w.ready, th = w.throwT > 0; b.clip = Math.ceil(g.Y(y0 + 37));
        PP.draw(b, g.X(x0 + 21), g.Y(y0 + 50 - bob), LUCA, { K: s * 1.0, id: lid, expr: th ? 'smile' : 'hope', look: -0.7, blink: (t % 3.9) < 0.1, side: -1, arms: th ? [[2.6, 0.2], [0.6, 0.8]] : ready ? [[1.57, 0.3], [0.6, 0.8]] : [[0.9, 1.4], [0.6, 0.8]] });      // his reaching hand is where the next scoop sits (LP)
        b.clip = 0;
        g.rect(x0 + 4, y0 + 36, 36, 3, 'white', (px, py) => (g.wy(py) < y0 + 37 ? 5 : 3)); for (let k = 0; k < 4; k++) { const tx = x0 + 9 + k * 8; g.ell(tx, y0 + 36, 2.6, 1.4, FLAV[k], 4); }
        for (let k = 0; k < 8; k++) g.poly([[x0 + 4 + k * 4.5, y0 + 11], [x0 + 8.5 + k * 4.5, y0 + 11], [x0 + 8.5 + k * 4.5, y0 + 15.6], [x0 + 6.25 + k * 4.5, y0 + 17], [x0 + 4 + k * 4.5, y0 + 15.6]], k % 2 ? 'white' : '#ff8ab0', 4);
        if (ready) scoopBall(g, LP[0], LP[1] + bob, FLAV[w.flav], SR, 0);
        // the giant cone on the roof
        const cx = x0 + 22, cy = y0 - 1; g.poly([[cx - 5, cy - 9], [cx + 5, cy - 9], [cx, cy + 1]], '#e0a860', (px) => (g.wx(px) > cx ? 4 : 3)); scoopBall(g, cx - 2.6, cy - 11, '#ff8ab0', 3.4, 0); scoopBall(g, cx + 2.8, cy - 11.4, '#8ae0b8', 3.4, 0); scoopBall(g, cx, cy - 15.6, '#fff0c8', 3.4, 0); g.ell(cx + 0.6, cy - 19.6, 1.2, 1.2, '#e8302a', 4);
        // wheels turning
        [[x0 + 11, 0], [x0 + 45, 1]].forEach(([wx]) => { g.ell(wx, GY - 5.5 + bob * 0, 6, 6, 'ink', 1); g.ell(wx, GY - 5.5, 3.6, 3.6, '#d0d0d8', 4); for (let k = 0; k < 4; k++) { const a = rot + k * Math.PI / 2; g.rect(wx + Math.cos(a) * 2.2 - 0.4, GY - 5.5 + Math.sin(a) * 2.2 - 0.4, 0.8, 0.8, '#8a8a92', 2); } }); }]);
      items.sort((a, c) => a[0] - c[0]).forEach((it) => it[1]());
      // the scoops in the air, each with its little shadow on the road
      w.scoops.forEach((sc) => { g.ell(sc.x, GY + 0.8, 2, 0.6, 'ink', 1); scoopBall(g, sc.x, sc.y, sc.c, SR, 0); });
      // while you aim: the first part of the arc
      const I = G.in; if (w.ready && I.down && Math.hypot(I.dx, I.dy) > 12 && G.mode === 'play') { let vx = I.dx / 2.25 * GAIN, vy = I.dy / 2.25 * GAIN; const sp = Math.hypot(vx, vy); if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp; } for (let k = 1; k <= 6; k++) { const tt = k * 0.05; g.rect(LP[0] + vx * tt - 0.5, LP[1] + vy * tt + 0.5 * GRAV * tt * tt - 0.5, 1, 1, 'white', 5, 0, 1); } }
      // pigeons, flapping
      w.birds.forEach((bd) => { const up = Math.floor(bd.ph) % 2, f = bd.vx > 0 ? 1 : -1; g.ell(bd.x, bd.y, 2.2, 1.5, '#9aa0b0', 3); g.ell(bd.x + f * 1.8, bd.y - 1.2, 1.1, 1.1, '#7a8090', 3); g.rect(bd.x + f * 2.6 - (f < 0 ? 0.8 : 0), bd.y - 1.2, 0.8, 0.5, '#ff9a3a', 4); g.poly([[bd.x - 1, bd.y - 0.6], [bd.x + 1, bd.y - 0.6], [bd.x - f * 1.5, bd.y - (up ? 4 : -2.4)]], '#c8ccd8', 4); if (bd.got) scoopBall(g, bd.x + f * 2.4, bd.y + 1.6, bd.got, 1.3, 0); });
      // the front: bollards, planters and bins on the near pavement slide past fastest
      for (let i = Math.floor((dist * 1.25 - 20) / 44); i <= Math.floor((dist * 1.25 + WW + 20) / 44); i++) { const x = i * 44 - dist * 1.25, kind = Math.floor(hsh(i, 11) * 3), id = G.id();
        if (kind === 0) { g.rect(x - 1.6, 252, 3.2, 14, '#3a3a4a', (px) => (g.wx(px) > x ? 3 : 2), id); g.rect(x - 2, 251, 4, 1.4, '#e8c050', 4, id); }
        else if (kind === 1) { g.rect(x - 7, 256, 14, 10, '#b86a4a', (px) => (g.wx(px) > x + 3 ? 3 : 4), id); g.ell(x, 253, 8, 4, '#4a9a3a', 3, id); for (let k = 0; k < 5; k++) g.ell(x - 5 + k * 2.5, 251.6 + (k % 2), 1.1, 1, ['#ff5a7a', '#ffd84a', 'white'][k % 3], 4, id); }
        else { g.rect(x - 4, 250, 8, 16, '#2a6a4a', (px) => (g.wx(px) > x + 1 ? 3 : 4), id); g.rect(x - 4.6, 249, 9.2, 2, '#1e5a3e', 3, id); }
        b.outline(id); }
    },
    hud(G, w, ui) {
      const d = w.d; ui.big(String(G.score), 10, 6, 16, '#fff8ee', '#ffd0e0', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 11 + i * 22, on = i < G.got; ui.px(x - 4, 20, 8, 1, '#06040c'); for (let r = 0; r < 9; r++) { const wv = Math.max(1, 8 - r); ui.px(x - wv / 2, 12 + r, wv, 1, on ? '#e0a860' : '#3a4a5a'); } ui.px(x - 4, 7, 8, 6, on ? FLAV[i % FLAV.length] : '#2a3a4a'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a44'); })); }
      // how far down the street: the van moving towards the end of the round
      const u = Math.min(1, G.rt / G.limit), x0 = 40, x1 = 320; ui.px(x0 - 2, 612, x1 - x0 + 4, 8, '#06040c'); ui.px(x0, 614, x1 - x0, 4, '#3a4a5a'); ui.px(x0, 614, (x1 - x0) * u, 4, u > 0.8 ? '#ff5a5a' : '#ff8ab0');
      const vx = x0 + (x1 - x0) * u; ui.px(vx - 6, 604, 12, 8, '#9ae0c8'); ui.px(vx - 6, 610, 12, 2, '#ff8ab0'); ui.px(vx - 4, 612, 3, 3, '#06040c'); ui.px(vx + 2, 612, 3, 3, '#06040c'); ui.px(x1 + 2, 600, 1, 14, '#06040c'); ui.px(x1 + 3, 600, 7, 5, '#ff4a32');
      ui.text(d.name, 180, 624, '#fff8ee');
      if (G.level === 1 && G.rt < 5 && G.mode === 'play') { ui.box(70, 300, 220, 30, 'rgba(30, 40, 60, 0.86)', '#ff8ab0'); ui.text('SWIPE BACK TO FLICK A SCOOP', 180, 306, '#fff8ee'); ui.text('ON THE CONE, NOT THE HEAD', 180, 318, '#ffd0e0'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(30, 40, 60, 0.92)', '#ff8ab0');
      ui.text('EVERYONE SERVED!', 180, 244, '#ff8ab0'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT STREET', 180, 300, '#c8d8f0'); ui.big(d.name, 180, 314, d.name.length > 14 ? 18 : 22, '#fff8ee', '#ff8ab0'); ui.text(d.line, 180, 352, '#c8d8f0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(30, 40, 60, 0.9)', '#ff8ab0');
      ui.big('SCOOP TOSS', 180, 168, 34, '#fff8ee', '#ff8ab0'); ui.text("LUCA'S ICES ON THE HOTTEST DAY", 180, 214, '#c8d8f0');
      ui.text('SWIPE BACK TO FLICK A SCOOP', 180, 242, '#fff8ee'); ui.text('LONGER AND STEEPER GOES FURTHER', 180, 256, '#fff8ee'); ui.text('LAND IT ON THE CONE', 180, 274, '#ffd0e0'); ui.text('NOT ON THE KID', 180, 286, '#ffd0e0');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#c8d8f0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(30, 40, 60, 0.92)', '#ff8ab0');
      ui.big(G.won ? 'SOLD OUT!' : 'MELTED...', 180, 220, 28, '#fff8ee', G.won ? '#ff8ab0' : '#8aa0c0'); ui.text(G.won ? 'EVERY KID IN TOWN HAS AN ICE' : 'TOO MANY SCOOPS ON HEADS', 180, 264, '#c8d8f0'); ui.text('SCORE ' + G.score, 180, 284, '#fff8ee');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ff8ab0'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { ready: w.ready, kids: w.kids, birds: w.birds, dog: w.dog, scoops: w.scoops.length, lv: G.level, rt: G.rt, lives: G.lives, punch: !!G.punch }; },
    intended(o, f) {
      if (plan) { const k = (f - plan.f0) / 4; if (k >= 1) { const p = plan; plan = null; return { down: false, x: p.x1, y: p.y1 }; } return { down: true, x: plan.x0 + (plan.x1 - plan.x0) * k, y: plan.y0 + (plan.y1 - plan.y0) * k }; }
      if (!o.ready || o.punch || o.scoops > 1) return { down: false };
      // for each kid still waiting, try flight times frame by frame: the scoop leaves when the swipe ends (4 frames on), and everyone is moved
      // the way the game moves them; keep the first throw that lands in the next empty scoop and passes no pigeon, dog or other head on the way
      const DT = 1 / 60; let best = null;
      for (const q of o.kids) { if (q.st !== 'chase' || q.n >= q.N) continue;
        for (let n = 22; n <= 70; n += 3) { if (q.retT < (n + 5) * DT + 0.05) break; const fk = o.kids.map((k) => Object.assign({}, k)), fq = fk[o.kids.indexOf(q)];
          for (let k = 0; k < 4 + n; k++) fk.forEach((k2) => kidMove(k2, DT)); const [sx, sy] = slot(fq, q.n);
          const vx = (sx - LP[0]) / (n * DT), vy = (sy - LP[1] - GRAV * DT * DT * n * (n + 1) / 2) / (n * DT); if (Math.hypot(vx, vy) > VMAX * 0.97 || vy > -20) continue;
          const sk = o.kids.map((k) => Object.assign({}, k)); for (let k = 0; k < 4; k++) sk.forEach((k2) => kidMove(k2, DT));
          let x = LP[0], y = LP[1], svy = vy, hit = null; for (let k = 1; k <= n + 8 && !hit; k++) { sk.forEach((k2) => kidMove(k2, DT)); svy += GRAV * DT; x += vx * DT; y += svy * DT;
            for (const k2 of sk) { if (k2.st !== 'chase' && k2.st !== 'in') continue; if (k2.n < k2.N) { const [cx, cy] = slot(k2, k2.n); if (svy > -60 && Math.hypot(x - cx, y - cy) < CR - 0.8) { hit = k2.k === q.k ? 'ok' : 'other'; break; } } const [hx, hy] = headOf(k2); if (Math.hypot(x - hx, y - hy) < HEADR + 1) { hit = 'head'; break; } }
            if (hit) break; const tt = (k + 4) * DT; for (const bd of o.birds) { const bx = bd.x + bd.vx * tt, by = bd.y0 + Math.sin(bx * 0.08 + (bd.ph + tt * 6) * 0.3) * 6; if (!bd.got && Math.hypot(x - bx, y - by) < 7) hit = 'bird'; }
            if (o.dog && Math.abs(x - o.dog.x) < 14 && y > GY - 36) hit = 'dog'; if (y > GY - 1) hit = 'road'; }
          if (hit === 'ok') { const sc = n * DT - q.t * 0.03; if (!best || sc < best.sc) best = { sc, vx, vy }; break; } } }
      if (!best) return { down: false };
      const dx = best.vx / GAIN * 2.25, dy = best.vy / GAIN * 2.25; plan = { x0: 250, y0: 470, x1: 250 + dx, y1: 470 + dy, f0: f }; return { down: true, x: 250, y: 470 };
    },
  });
})();
