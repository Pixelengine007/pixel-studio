// TRAMPOLINE RESCUE (arcade #22), new 13 Dec 2026 at the arcade quality bar. A comic city emergency at dusk: smoke from a brick block,
// residents waving HELP! from the windows and jumping. Slide the two firefighters' trampoline along the street (drag, or the arrow keys)
// and bounce each one across to the rescue van's open back and its mattress. Where they land on the trampoline steers the bounce
// (right of centre sends them further); the very edge throws them off. A missed jumper lands on their bottom, OOF (a life), unhurt.
// Five rounds: the first floors; all floors; Ginger the cat bounces high; gusts of wind; everyone out (granny floats under her umbrella).
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, GY = 300, TY = 287, HALF = 15, VMOVE = 130, GRAV = 220, VAN = 146, TMIN = 24, TMAX = 130, DT = 1 / 60;
  const COLS = [19, 45], FLOORS = [86, 126, 166, 206, 246];
  const LV = [
    { name: 'FIRST FLOORS', line: 'SLIDE THE TRAMPOLINE UNDER THEM', goal: 4, time: 32, par: 18, gap: 3.6, floors: [3, 4], kinds: ['man', 'woman'] },
    { name: 'ALL FLOORS', line: 'HIGHER FLOORS FALL FASTER', goal: 5, time: 36, par: 22, gap: 3.3, floors: [0, 1, 2, 3, 4], kinds: ['man', 'woman', 'kid'] },
    { name: 'GINGER', line: 'THE CAT BOUNCES HIGH', goal: 5, time: 36, par: 22, gap: 3.1, floors: [0, 1, 2, 3, 4], kinds: ['man', 'cat', 'woman', 'cat'] },
    { name: 'GUSTS', line: 'THE WIND PUSHES THEM', goal: 5, time: 36, par: 22, gap: 3.0, floors: [0, 1, 2, 3, 4], kinds: ['man', 'woman', 'big', 'kid'], wind: true },
    { name: 'EVERYONE OUT', line: 'GRANNY BRINGS HER UMBRELLA', goal: 6, time: 40, par: 26, gap: 2.7, floors: [0, 1, 2, 3, 4], kinds: ['gran', 'man', 'big', 'cat', 'woman', 'kid'] },
  ];
  S.defineSfx('help', [{ type: 'triangle', f0: 700, f1: 900, at: 0, dur: 0.12, vol: 0.05 }, { type: 'triangle', f0: 760, f1: 960, at: 0.16, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('boing', [{ type: 'sine', f0: 120, f1: 320, at: 0, dur: 0.22, vol: 0.13 }, { type: 'triangle', f0: 320, f1: 220, at: 0.16, dur: 0.16, vol: 0.05 }]);
  S.defineSfx('saved', [{ type: 'triangle', f0: 523, f1: 523, at: 0, dur: 0.1, vol: 0.07 }, { type: 'triangle', f0: 784, f1: 784, at: 0.1, dur: 0.18, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.05, bp: 900, q: 0.7 }]);
  S.defineSfx('oof', [{ type: 'triangle', f0: 220, f1: 110, at: 0, dur: 0.22, vol: 0.1 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.08, bp: 500, q: 0.8 }]);
  S.defineSfx('meow', [{ type: 'sawtooth', f0: 700, f1: 1100, at: 0, dur: 0.12, vol: 0.04, bp: 1600 }, { type: 'sawtooth', f0: 1100, f1: 600, at: 0.12, dur: 0.2, vol: 0.04, bp: 1600 }]);
  const FIRE = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'short', top: 'jacket', c: ['#d8302a', 3], c2: ['#f4d23a', 4], bottom: 'trousers', bc: ['#2a2a3a', 2], hat: 'helmet', hc: ['#f4c81a', 4], shoes: ['ink', 1], iris: 'wood' };
  const FIRE2 = Object.assign({}, FIRE, { skin: '#f0c8a0', hair: ['#c85a2a', 3], tache: true });
  const LOOK = {
    man: { skin: '#e8b08a', hair: ['wood', 1], hairStyle: 'short', top: 'tee', c: ['#3a8ad0', 3], sleeves: 'short', bottom: 'shorts', bc: ['#c8a060', 3], iris: 'wood' },
    woman: { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'long', top: 'dress', c: ['#ff6a9a', 3], iris: 'wood' },
    kid: { skin: '#f0c8a0', hair: ['#e8b040', 3], hairStyle: 'curls', top: 'tee', c: ['#7ad04a', 3], sleeves: 'short', bottom: 'shorts', bc: ['#3a4ad0', 3], bh: 0.76, bw: 0.9, iris: 'sp1' },
    big: { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'bald', top: 'tee', c: ['white', 4], sleeves: 'short', bottom: 'trousers', bc: ['#3a5a8a', 3], bw: 1.3, belly: 1, tache: true, iris: 'wood' },
    gran: { skin: '#f0c8a0', hair: ['white', 4], hairStyle: 'bun', top: 'blouse', c: ['#b06ad0', 3], bottom: 'skirt', bc: ['#5a3a7a', 2], iris: 'wood' },
  };
  const BOUNCE = { man: 1, woman: 1, kid: 1.05, big: 0.86, gran: 0.9, cat: 1.2 };
  let SB = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the rescue as plain steps, shared by the game and the bot ----------
  const wind = (L, t) => (L.wind ? 26 * Math.sin(t * 0.6) : 0);
  const rnd = (st) => { st.r = (st.r * 1103515245 + 12345) & 0x7fffffff; return st.r / 0x7fffffff; };
  // one step of a jumper in the air; returns a word for what happened
  function move(j, st, L, t) {
    j.vx += wind(L, t) * DT; j.vy += GRAV * DT; if (j.kind === 'gran' && j.vy > 62) j.vy = 62;      // her umbrella
    j.x += j.vx * DT; const py = j.y; j.y += j.vy * DT; j.ang += j.spin * DT;
    if (j.vy > 0 && py < TY && j.y >= TY && Math.abs(j.x - st.tx) <= HALF) { const off = (j.x - st.tx) / HALF;
      if (Math.abs(off) > 0.82) { j.vy = -95; j.vx = Math.sign(off) * 75; j.spin = Math.sign(off) * 12; return 'edge'; }
      j.vy = -Math.max(175, 0.78 * j.vy) * BOUNCE[j.kind]; j.vx = j.vx * 0.9 + off * 34; j.bounces += 1; j.spin = (j.kind === 'gran' ? 0 : 4 + Math.abs(off) * 8) * (off < 0 ? -1 : 1); return 'bounce'; }
    if (j.x >= VAN && j.y >= 262) return 'saved';
    if (j.x > 188) return 'saved';
    if (j.y >= GY - 3) return 'oof';
    return null;
  }
  // inp: { target: the world x the finger points at (or null), left, right }
  function step(st, L, inp, ev) {
    st.t += DT; st.dip = Math.max(0, st.dip - DT * 4);
    const sp = VMOVE * DT, tg = inp.target !== null && inp.target !== undefined ? clamp(inp.target, TMIN, TMAX) : inp.left ? TMIN : inp.right ? TMAX : null; st.moving = 0;
    if (tg !== null) { const dx = tg - st.tx; if (Math.abs(dx) > 0.3) { st.tx += clamp(dx, -sp, sp); st.moving = Math.sign(dx); } }
    if (st.t >= st.next) { const free = []; L.floors.forEach((f) => COLS.forEach((c, ci) => { if (!st.js.some((j) => j.mode === 'lean' && j.f === f && j.c === ci)) free.push([f, ci]); }));
      if (free.length) { const [f, ci] = free[Math.floor(rnd(st) * free.length)]; st.js.push({ kind: L.kinds[st.n % L.kinds.length], f, c: ci, x: COLS[ci] + 3, y: FLOORS[f] + 8, vx: 0, vy: 0, mode: 'lean', t: 0, ang: 0, spin: 0, bounces: 0, id: st.n }); st.n += 1; ev && ev.push('help'); }
      st.next = st.t + L.gap * (0.8 + 0.4 * rnd(st)); }
    for (const j of st.js) {
      j.t += DT;
      if (j.mode === 'lean') { if (j.t >= 0.9) { j.mode = 'fly'; j.t = 0; j.vx = 24 + 14 * rnd(st); j.vy = -40; j.spin = j.kind === 'gran' ? 0 : 3 + rnd(st) * 3; ev && ev.push('jump'); } continue; }
      if (j.mode !== 'fly') continue;
      const e = move(j, st, L, st.t);
      if (e === 'bounce') { st.dip = 1; ev && ev.push('bounce:' + j.id); }
      else if (e === 'edge') { st.dip = 1; ev && ev.push('edge:' + j.id); }
      else if (e === 'saved') { j.mode = 'saved'; j.t = 0; ev && ev.push('saved:' + j.id); }
      else if (e === 'oof') { j.mode = 'oof'; j.t = 0; j.y = GY; ev && ev.push('oof:' + j.id); }
    }
    st.js = st.js.filter((j) => !((j.mode === 'saved' && j.t > 0.6) || (j.mode === 'oof' && j.t > 1.4)));
  }
  const fresh = (L, seed) => ({ t: 0, tx: TMAX, dip: 0, moving: 0, js: [], next: 0.3, n: 0, r: (seed * 7919 + 17) & 0x7fffffff });
  // the bot: where does a jumper next come down to the trampoline's height (or does it reach the van by itself)?
  function landing(j, st, L) { const c = Object.assign({}, j), s2 = { tx: -999 }; let t = st.t;
    for (let k = 0; k < 500; k++) { const pre = Object.assign({}, c), t0 = t, py = c.y; const e = move(c, s2, L, t); t += DT; if (e === 'saved') return { van: true, t }; if (e === 'oof') return { x: c.x, t, ground: true }; if (c.vy > 0 && py < TY && c.y >= TY) return { x: c.x, t, pre, t0 }; } return null; }

  // ---------- a figure turned to any angle: drawn upright in a small picture, then copied turned about its middle ----------
  function spin(dst, src, sx0, sy0, dx0, dy0, a) {
    const ca = Math.cos(a), sn = Math.sin(a); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; Object.values(src.box).forEach((q) => { bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); bx1 = Math.max(bx1, q[2] + 1); by1 = Math.max(by1, q[3] + 1); }); if (bx0 > bx1) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]].forEach(([cx, cy]) => { const u = cx - sx0, v = cy - sy0, X = dx0 + ca * u - sn * v, Y = dy0 + sn * u + ca * v; x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); });
    const ya = Math.max(Math.floor(y0), dst.top || 0), yb = Math.min(Math.ceil(y1) + 1, dst.H, dst.clip || dst.H), xa = Math.max(Math.floor(x0), 0), xb = Math.min(Math.ceil(x1) + 1, dst.W), SW = src.W, SH = src.H;
    for (let Y = ya; Y < yb; Y++) for (let X = xa; X < xb; X++) { const du = X + 0.5 - dx0, dv = Y + 0.5 - dy0, su = Math.floor(sx0 + ca * du + sn * dv), sv = Math.floor(sy0 - sn * du + ca * dv); if (su < 0 || sv < 0 || su >= SW || sv >= SH) continue;
      const si = sv * SW + su; if (src.R[si] < 0) continue; const di = Y * dst.W + X; dst.R[di] = src.R[si]; dst.S[di] = src.S[si]; dst.EM[di] = src.EM[si]; dst.ID[di] = src.ID[si]; }
  }
  function shadeEll(b, cx, cy, rx, ry, k) { const ya = Math.max(0, Math.floor(cy - ry)), yb = Math.min(b.H, Math.ceil(cy + ry)); for (let y = ya; y < yb; y++) { const dy = (y + 0.5 - cy) / ry; if (Math.abs(dy) >= 1) continue; const hw = rx * Math.sqrt(1 - dy * dy), xa = Math.max(0, Math.round(cx - hw)), xb = Math.min(b.W, Math.round(cx + hw));
    for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1) b.S[i] = Math.max(0, Math.min(5, b.S[i] + k)); } }
  // a ginger cat, drawn upright in its own little picture
  function cat(b, x, y, K, id, up) { const g = HD.kit(b, x, y, K, K); g.ell(0, -4, 4.6, 3.2, '#e8903a', (px, py, nx, ny) => (Math.sin(Math.atan2(ny, nx) * 4) > 0.6 ? 2 : ny < -0.3 ? 4 : 3), id); g.ell(3.6, -7.4, 2.6, 2.4, '#e8903a', 4, id);
    g.poly([[2, -9], [2.6, -11.6], [3.8, -9.4]], '#e8903a', 3, id); g.poly([[4.2, -9.4], [5.4, -11.6], [5.6, -8.8]], '#e8903a', 3, id); g.rect(4.2, -8, 0.8, 0.8, 'ink', 0, id); g.rect(5.4, -7.6, 0.7, 0.7, 'ink', 0, id);
    [[-3, 1], [-1, 1], [1.6, 1], [3.2, 1]].forEach(([lx], k) => g.line(lx, -2, lx + (up ? (k % 2 ? 1.6 : -1.6) : 0), up ? -0.2 : 0, '#e8903a', 3, 0.9, id)); g.line(-4.4, -4.6, -7, -8 + (up ? -1 : 2), '#c8702a', 3, 1.0, id); b.outline(id); }

  Stage.run({
    slug: 'trampoline-rescue', title: 'TRAMPOLINE RESCUE', lives: 3, world: { W: WW, H: WH }, scales: [KP, 3.0], levels: LV, far: true,
    hint: { type: 'swipe', x: 230, y: 560, x2: 130, y2: 560 }, uiColors: { edge: '#ffb03a', text: '#ffffff', panel: 'rgba(60, 24, 30, 0.92)', dim: '#a87a7a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null, smoke: [], smokeT: 0, burn: [] }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.st = fresh(d, 1 + Math.floor(G.rand() * 1e6)); w.smoke = []; w.burn = [[0, 0], [1, 2], [0, 4 - (n % 2)]].filter(([c, f]) => !d.floors.includes(f) || n > 1).slice(0, 2);
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.8, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.rt <= w.d.par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0); },

    // ---------- the street: the brick block with its windows and hedge, the pavement, the hydrant and the rescue van ----------
    paint(G, w, b, g, s) {
      g.rect(0, 50, 60, GY - 50, '#b8503a', (px, py) => { const x = g.wx(px), y = g.wy(py), row = Math.floor(y / 3.2), jx = ((x + (row % 2) * 4) % 8 + 8) % 8; return y - row * 3.2 < 0.55 || jx < 0.55 ? 2 : x > 56 ? 2 : HD.hash(Math.floor((x + (row % 2) * 4) / 8), row) < 0.25 ? 4 : 3; });
      g.rect(0, 46, 62, 6, '#e8d8b8', (px, py) => (g.wy(py) < 47.5 ? 5 : 3)); g.rect(8, 30, 14, 16, '#8a7a6a', 3); g.rect(6, 28, 18, 3, '#6a5a4a', 2); [10, 20].forEach((x) => g.line(x, 46, x - 1, 36, '#6a5a4a', 2, 0.8));
      FLOORS.forEach((fy) => COLS.forEach((cx) => { g.rect(cx - 8, fy - 12, 16, 22, '#f0e0c0', (px, py) => (g.wy(py) < fy - 11 ? 5 : 4)); g.rect(cx - 6.4, fy - 10.4, 12.8, 18.8, '#2a2236', 2); g.rect(cx - 0.4, fy - 10.4, 0.8, 18.8, '#f0e0c0', 4); g.rect(cx - 9, fy + 9.6, 18, 2.2, '#e8d8b8', 4); }));
      g.rect(0, GY - 14, 58, 14, '#2e8a3a', (px, py) => { const x = g.wx(px), y = g.wy(py); return y < GY - 13 + Math.abs(Math.sin(x * 0.5)) * 2 ? 4 : HD.hash(Math.floor(x / 2), Math.floor(y / 2)) < 0.3 ? 2 : 3; });
      g.rect(0, GY, WW, 4, '#b8b8c0', (px, py) => (g.wy(py) < GY + 1 ? 5 : 3)); g.rect(0, GY + 4, WW, WH - GY - 4, '#4a4a58', (px, py) => (HD.hash(px >> 1, py >> 1) < 0.08 ? 2 : 3)); for (let x = 6; x < WW; x += 22) g.rect(x, GY + 11, 10, 1.4, '#f4d23a', 4);
      g.rect(108, GY - 9, 5, 9, '#d8302a', (px) => (g.wx(px) < 110 ? 4 : 3)); g.ell(110.5, GY - 9.6, 3, 1.6, '#d8302a', 4); g.rect(106.6, GY - 6, 7.8, 1.6, '#d8302a', 3);
      // the rescue van, its back doors open on a mattress
      g.rect(VAN + 4, 252, 40, GY - 252 - 4, 'white', (px, py) => (g.wy(py) < 254 ? 5 : 4)); g.rect(VAN + 4, 272, 40, 4, '#d8302a', 3); g.rect(VAN + 18, 258, 10, 8, '#7ac8e8', 4);
      g.rect(VAN, 266, 8, 26, '#2a2a3a', 1); g.rect(VAN - 1, 282, 10, 10, '#3a8ad0', (px, py) => ((Math.floor(g.wy(py)) % 3) === 0 ? 5 : 3)); g.poly([[VAN - 8, 258], [VAN, 254], [VAN, 294], [VAN - 8, 290]], 'white', 4); g.rect(VAN - 6, 266, 4, 4, '#d8302a', 4);
      [[VAN + 12, GY - 1], [VAN + 34, GY - 1]].forEach(([x, y]) => { g.ell(x, y, 5, 5, '#2a2a30', 2); g.ell(x, y, 2.2, 2.2, '#a8a8b0', 4); });
    },
    // the dusk sky and the city behind
    far(G, w, b, cam, s) {
      const SK = [[70, '#3a3a8a'], [140, '#6a4aa0'], [200, '#a8509a'], [250, '#e0688a'], [300, '#ff8a6a'], [340, '#ffae5a'], [640, '#ffd070']];
      let y0 = 0; for (const q of SK) { b.rect(0, y0, 360, q[0] - y0, q[1], 3, 0, 1); y0 = q[0]; }
      for (let i = 0; i < 9; i++) { const x = 110 + i * 30 + (i * 7) % 11, h = 80 + (i * 53) % 140; b.rect(x, 600 - h, 26, h + 40, i % 2 ? '#5a3a72' : '#6a4282', 3, 0, 1); for (let yy = 610 - h; yy < 590; yy += 10) for (let xx = x + 4; xx < x + 22; xx += 6) if (HD.hash(xx, yy) < 0.35) b.rect(xx, yy, 2, 3, '#ffd27a', 4, 0, 1); }
    },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in;
      w.smokeT -= dt; if (w.smokeT <= 0) { w.smokeT = 0.12; w.smoke.push({ x: 8 + G.rand() * 46, y: 48, r: 3, t: 0, max: 13, life: 6 }); w.burn.forEach(([c, f]) => { if (G.rand() < 0.35) w.smoke.push({ x: COLS[c], y: FLOORS[f] - 10, r: 1.6, t: 0, max: 6, life: 2.4 }); }); }
      w.smoke = w.smoke.filter((q) => { q.t += dt; q.y -= 16 * dt; q.x += (6 + wind(d, st.t) * 0.3) * dt; q.r = Math.min(q.max, q.r + 3.2 * dt); return q.t < q.life && q.y > -20; });
      if (G.punch) return;
      const ev = []; step(st, d, { target: I.down && G.mode === 'play' ? I.wx : null, left: I.left, right: I.right }, ev);
      ev.forEach((e) => { const [k, id] = e.split(':'), j = st.js.find((q) => q.id === +id);
        if (k === 'help') G.sfx('help');
        else if (k === 'bounce') { G.sfx('boing'); if (j && j.kind === 'cat') G.sfx('meow'); }
        else if (k === 'edge') { G.sfx('boing'); G.float('THE EDGE!', st.tx, TY - 30, 'white'); }
        else if (k === 'saved') { G.sfx('saved'); G.add(100 * G.level + (j ? j.bounces * 25 * G.level : 0), VAN + 6, 248); G.float('SAVED!', VAN, 240, 'gold'); G.gain(1); }
        else if (k === 'oof') { G.sfx('oof'); G.hurt(j && j.kind === 'cat' ? 'MIAOW!' : 'OOF!'); if (G.mode === 'play' && j) G.closeUp(j.x, GY - 12, 3.0, 0.35); }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t;
      // the fire's glow on the bricks, flames in the burning windows, smoke rolling up
      w.burn.forEach(([c, f]) => { const x = COLS[c], y = FLOORS[f]; shadeEll(b, g.X(x), g.Y(y), 16 * g.K, 18 * g.K, 1); for (let k = 0; k < 4; k++) { const fx = x - 4.5 + k * 3, h = 7 + Math.abs(Math.sin(t * 9 + k * 1.7)) * 6; g.poly([[fx - 1.8, y + 8], [fx + 1.8, y + 8], [fx + Math.sin(t * 7 + k) * 0.8, y + 8 - h]], k % 2 ? '#ffb03a' : '#ff6a2a', 5, 0, 1); g.poly([[fx - 0.8, y + 8], [fx + 0.8, y + 8], [fx, y + 8 - h * 0.55]], '#fff0a0', 5, 0, 1); } });
      w.smoke.forEach((q) => { const u = q.t / q.life; g.ell(q.x, q.y, q.r * 1.2, q.r, '#9a8ab0', u < 0.25 ? 4 : u < 0.6 ? 3 : 2); });
      // residents at the windows, waving, with a HELP! bubble; then in the air, tumbling, with a shadow under them on the street
      if (!SB) SB = HD.Buf(120, 120, true);
      for (const j of st.js) {
        const K = g.K * 0.95;
        if (j.mode === 'lean') { const x = COLS[j.c], y = FLOORS[j.f]; b.clip = Math.round(g.Y(y + 9)); if (j.kind === 'cat') cat(b, g.X(x), g.Y(y + 9), K, G.id(), true); else PP.draw(b, g.X(x), g.Y(y + 16), LOOK[j.kind], { K, id: G.id(), expr: 'fear', look: 0.5, side: 1, arms: [[2.6 + Math.sin(t * 12) * 0.3, 0.3], [2.6 - Math.sin(t * 12) * 0.3, 0.3]] }); b.clip = 0;
          if (Math.floor(t * 4) % 2 === 0 || j.t > 0.6) { g.rect(x - 9, y - 24, 18, 8, 'white', 5, 0, 1); g.poly([[x - 2, y - 16.2], [x + 2, y - 16.2], [x, y - 13.4]], 'white', 5, 0, 1); HD.btext(b, 'HELP!', g.X(x), g.Y(y - 22.6), '#d8302a', 3, 'c'); } continue; }
        if (j.mode === 'saved') continue;
        if (j.mode === 'oof') { if (j.kind === 'cat') cat(b, g.X(j.x), g.Y(GY), K, G.id(), false); else PP.draw(b, g.X(j.x), g.Y(GY + 6), LOOK[j.kind], { K, id: G.id(), expr: 'worry', look: 0, side: 1, arms: [[0.9, 0.4], [0.9, 0.4]] });
          for (let k = 0; k < 3; k++) { const a = t * 6 + k * 2.1; g.rect(j.x + Math.cos(a) * 6 - 0.6, GY - 26 + Math.sin(a) * 1.6, 1.2, 1.2, 'gold', 5, 0, 1); } continue; }
        const hgt = Math.max(0, GY - j.y); shadeEll(b, g.X(j.x), g.Y(GY + 1.5), Math.max(2, 7 - hgt * 0.02) * g.K, 1.6 * g.K, -1);
        if (j.kind === 'gran') { PP.draw(b, g.X(j.x), g.Y(j.y + 12), LOOK.gran, { K, id: G.id(), expr: 'hope', look: 0.4, side: 1, arms: [[2.9, 0.1], [0.5, 0.6]] }); const ux = j.x + 1, uy = j.y - 22; g.line(ux, uy, ux, j.y - 10, '#5a3a2a', 3, 0.6); g.ell(ux, uy, 11, 5, '#e8303e', (px, py, nx, ny) => (g.wy(py) > uy + 1 ? 2 : nx * 0.5 - ny * 0.6 > 0.2 ? 4 : 3)); g.rect(ux - 11, uy, 22, 1.4, '#e8303e', 2); continue; }
        HD.clear(SB); if (j.kind === 'cat') cat(SB, 60, 66, K, G.id(), true); else PP.draw(SB, 60, 60 + 13 * K, LOOK[j.kind], { K, id: G.id(), expr: 'fear', look: 0, side: 1, arms: [[2.4, 0.2], [2.4, 0.2]] });
        spin(b, SB, 60, 60, g.X(j.x), g.Y(j.y), j.ang);
      }
      // the trampoline and the two firefighters holding it
      { const x = st.tx, dip = st.dip * 4, K = g.K * 1.0, walk = st.moving ? t * 5 : null;
        PP.draw(b, g.X(x - HALF - 3), g.Y(GY), FIRE, { K, id: G.id(), expr: dip > 1 ? 'hope' : 'calm', look: 0.8, side: 1, walk, arms: [[0.35, 0.4], [1.2, 0.2]] });
        [x - HALF + 2, x - 5, x + 5, x + HALF - 2].forEach((lx) => g.line(lx, TY + 2, lx + (lx < x ? -1.5 : 1.5), GY - 1, '#7a7a8a', 3, 0.8));
        for (let k = 0; k < 12; k++) { const a0 = Math.PI + k / 12 * Math.PI, a1 = a0 + Math.PI / 12; g.line(x + Math.cos(a0) * HALF, TY + Math.sin(a0) * 3.4, x + Math.cos(a1) * HALF, TY + Math.sin(a1) * 3.4, k % 2 ? '#a82a24' : '#c8c8c8', 3, 1.6); }
        g.ell(x, TY + 0.6 + dip * 0.5, HALF - 1.6, 2.6 + dip * 0.5, '#2a4a8a', (px, py) => (g.wy(py) > TY + 1 + dip * 0.5 ? 2 : 3)); g.ell(x, TY + 0.6 + dip * 0.5, 3.4, 1.0, '#f4d23a', 4);
        for (let k = 0; k < 12; k++) { const a0 = k / 12 * Math.PI, a1 = a0 + Math.PI / 12; g.line(x + Math.cos(a0) * HALF, TY + Math.sin(a0) * 3.4, x + Math.cos(a1) * HALF, TY + Math.sin(a1) * 3.4, k % 2 ? '#e8303a' : 'white', 4, 1.8); }
        PP.draw(b, g.X(x + HALF + 3), g.Y(GY), FIRE2, { K, id: G.id(), expr: dip > 1 ? 'hope' : 'calm', look: -0.8, side: -1, walk, arms: [[1.2, 0.2], [0.35, 0.4]] }); }
    },
    hud(G, w, ui) {
      const d = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffd8a8', 'l');
      for (let i = 0; i < G.goal; i++) { const x = 180 - (G.goal - 1) * 10 + i * 20, on = i < G.got; ui.px(x - 5, 6, 10, 10, on ? '#f0c8a0' : '#4a2a30'); ui.px(x - 5, 6, 10, 3, on ? '#5a3a2a' : '#3a1a20'); if (on) { ui.px(x - 3, 10, 2, 2, '#1a1010'); ui.px(x + 1, 10, 2, 2, '#1a1010'); } ui.px(x - 6, 16, 12, 4, on ? '#3a8ad0' : '#3a1a20'); }
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#4a2a2e'); })); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a0a0c'); ui.px(42, 614, 276 * (1 - u), 4, u > 0.8 ? '#ff6a5a' : '#ffb03a'); ui.text(d.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 10) { ui.box(60, 200, 240, 18, 'rgba(60, 24, 30, 0.88)', '#ffb03a'); ui.text('DRAG TO MOVE THE TRAMPOLINE', 180, 206, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(60, 24, 30, 0.92)', '#ffb03a');
      ui.text('EVERYONE SAFE!', 180, 244, '#ffb03a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffe0c8'); ui.big(d.name, 180, 314, d.name.length > 12 ? 18 : 22, '#ffffff', '#ffb03a'); ui.text(d.line, 180, 352, '#ffe0c8'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(60, 24, 30, 0.9)', '#ffb03a');
      ui.big('TRAMPOLINE', 180, 164, 28, '#ffffff', '#ffb03a'); ui.big('RESCUE', 180, 194, 28, '#ffffff', '#ff5a3a'); ui.text('TWO FIREFIGHTERS AND A BIG TRAMPOLINE', 180, 230, '#ffe0c8');
      ui.text('DRAG LEFT AND RIGHT TO CATCH THEM', 180, 252, '#ffffff'); ui.text('BOUNCE THEM INTO THE VAN', 180, 266, '#ffffff'); ui.text('THE EDGE THROWS THEM OFF', 180, 284, '#ffb03a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#ffe0c8'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(60, 24, 30, 0.92)', '#ffb03a');
      ui.big(G.won ? 'NOBODY LEFT INSIDE' : 'STILL SOME SMOKE', 180, 220, 20, '#ffffff', G.won ? '#ffb03a' : '#c89a9a'); ui.text(G.won ? 'THE WHOLE BLOCK SAFE IN THE VAN' : 'TOO MANY BRUISED BOTTOMS', 180, 264, '#ffe0c8'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#ffb03a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (o.punch || !o.st) return { down: false };
      const st = o.st, L = LV[o.lv - 1]; let best = null;
      for (const j of st.js) { if (j.mode !== 'fly') continue; const p = landing(j, st, L); if (!p || p.van || p.x > TMAX + HALF + 2) continue; if (!best || p.t < best.p.t) best = { j, p }; }
      if (!best) return { down: true, x: 200, y: 560 };
      // pick where on the trampoline to take them: the spot whose bounce reaches the van, else the one that comes down nearest it
      let pick = 0, ps = -1e9; for (let off = -0.6; off <= 0.61; off += 0.15) { const tx = clamp(best.p.x - off * HALF, TMIN, TMAX), o2 = (best.p.x - tx) / HALF; if (Math.abs(o2) > 0.8) continue; const c = Object.assign({}, best.p.pre), s2 = { tx }; const e1 = move(c, s2, L, best.p.t0); if (e1 !== 'bounce') continue; const q = landing(c, { t: best.p.t0 + DT }, L);
        const sc = q && q.van ? 1000 - Math.abs(o2) * 20 : q && !q.ground ? -Math.abs(q.x - 110) : -500; if (sc > ps) { ps = sc; pick = tx; } }
      return { down: true, x: pick * 2, y: 560 };
    },
  });
})();
