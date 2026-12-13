// GREENHOUSE GOAL (arcade #35), new 13 Dec 2026 at the arcade quality bar. A back-garden kickabout with the goal right in front of
// Dad's greenhouse. You're the keeper: tap where a shot is going and you dive there. Every shot you don't stop, even the wild ones wide
// of the goal, goes through a pane of glass (a life). Rounds: kickabout, wide ones, curlers, two at once, the big kid.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60, GL = 168, DIVE = 0.26, DOWN = 0.32, REACH = 19, PX0 = 8, PX1 = 172, PY0 = 92, PY1 = 166;
  const LV = [
    { name: 'KICKABOUT', line: 'TAP WHERE THE SHOT IS GOING', goal: 5, gap: 2.1, T: 0.95, x0: 46, x1: 134, hi: 24, curve: 0, chip: 0, two: false },
    { name: 'WIDE ONES', line: 'THEY MISS THE GOAL. NOT THE GREENHOUSE', goal: 6, gap: 1.9, T: 0.9, x0: 16, x1: 164, hi: 34, curve: 0, chip: 0, two: false },
    { name: 'CURLERS', line: 'THEY BEND. WATCH WHERE THEY END', goal: 6, gap: 1.9, T: 0.9, x0: 20, x1: 160, hi: 34, curve: 34, chip: 0, two: false },
    { name: 'TWO AT ONCE', line: 'TWO KIDS, ONE KEEPER', goal: 8, gap: 1.5, T: 0.85, x0: 18, x1: 162, hi: 34, curve: 18, chip: 0, two: true },
    { name: 'THE BIG KID', line: 'POWER SHOTS AND CHIPS', goal: 8, gap: 1.7, T: 0.66, x0: 16, x1: 164, hi: 46, curve: 24, chip: 0.35, two: false },
  ];
  LV.forEach((L) => { L.time = Math.ceil(L.goal * L.gap * 2.4 + 8); });
  S.defineSfx('kick', [{ type: 'triangle', f0: 180, f1: 90, at: 0, dur: 0.08, vol: 0.12 }, { type: 'noise', at: 0, dur: 0.05, vol: 0.08, bp: 900, q: 1 }]);
  S.defineSfx('dive', [{ type: 'noise', at: 0, dur: 0.16, vol: 0.06, bp: 1400, q: 0.8 }]);
  S.defineSfx('save', [{ type: 'triangle', f0: 220, f1: 120, at: 0, dur: 0.09, vol: 0.12 }, { type: 'noise', at: 0, dur: 0.07, vol: 0.09, bp: 700, q: 1 }, { type: 'triangle', f0: 660, f1: 880, at: 0.1, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('glass', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.2, bp: 5000, q: 0.7, att: 0.003 }, { type: 'triangle', f0: 2600, f1: 1800, at: 0, dur: 0.12, vol: 0.06 }, { type: 'triangle', f0: 3200, f1: 2200, at: 0.08, dur: 0.1, vol: 0.05 }, { type: 'triangle', f0: 2000, f1: 1400, at: 0.16, dur: 0.14, vol: 0.05 }]);
  S.defineSfx('post', [{ type: 'triangle', f0: 1200, f1: 1100, at: 0, dur: 0.3, vol: 0.07 }]);
  const KEEP = { skin: '#e8b08a', hair: ['wood', 1], hairStyle: 'short', top: 'jacket', c: ['#f4c020', 3], c2: ['#2a2a3a', 2], bottom: 'shorts', bc: ['#2a2a3a', 2], shoes: ['#2a2a3a', 2], iris: 'wood', bh: 0.92 };
  const KIDS = [{ skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'short', top: 'tee', c: ['#e8303e', 3], bottom: 'shorts', bc: ['white', 4], iris: 'wood', bh: 0.9 }, { skin: '#f0c8a0', hair: ['straw', 3], hairStyle: 'pigtails', top: 'tee', c: ['#3a7ae8', 3], bottom: 'shorts', bc: ['white', 4], iris: 'sp1', bh: 0.85 }, { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'curls', top: 'tee', c: ['#2ab05a', 3], bottom: 'shorts', bc: ['#2a2a3a', 2], iris: 'wood', bh: 1.05 }];
  const DAD = { skin: '#f0c8a0', hair: ['wood', 2], hairStyle: 'short', top: 'shirt', c: ['#8ab0e0', 3], tache: true, iris: 'wood' };
  const PANES = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) PANES.push({ r, c, x: PX0 + c * (PX1 - PX0) / 9, y: PY0 + r * (PY1 - PY0) / 4, w: (PX1 - PX0) / 9, h: (PY1 - PY0) / 4 });
  const paneAt = (x, y) => PANES.findIndex((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);

  // ---------- painting ----------
  function paintAll(G, w, b, g) {
    // sky, trees and the fence behind the greenhouse
    for (let k = 0; k < 7; k++) g.rect(0, k * 9, WW, 10, ['#3a8ae8', '#4a96ea', '#5aa4ee', '#6ab0f0', '#7ebcf2', '#94caf4', '#a8d6f6'][k], 3, 0, 1);
    for (let k = 0; k < 7; k++) { const x = k * 30 - 6; g.ell(x, 44, 22, 16, '#2a7a3a', (px, py, nx, ny) => (nx < -0.2 && ny < 0 ? 4 : 3)); }
    g.rect(0, 52, WW, 18, '#8a5a32', (px) => ((Math.floor(g.wx(px) / 6) % 2) ? 3 : 4));
    // the greenhouse: roof glass, the front of panes in white frames, plants inside
    g.poly([[2, 92], [178, 92], [164, 58], [16, 58]], '#c8e4f4', (px, py) => { const x = g.wx(px), y = g.wy(py); return ((x + y * 0.6) % 22) < 3 ? 5 : 4; }, 0, 0);
    for (let k = 0; k <= 8; k++) { const x = 16 + k * 18.5; g.line(x, 58, 2 + k * 22, 92, 'white', 5, 1); } g.rect(14, 56, 152, 3, 'white', 5); g.rect(0, 90, WW, 3, 'white', 5);
    g.rect(PX0, PY0, PX1 - PX0, PY1 - PY0, '#7ab0a0', (px, py) => { const x = g.wx(px), y = g.wy(py); return ((x * 0.7 + y) % 26) < 4 ? 4 : 3; });
    for (let k = 0; k < 8; k++) { const x = 16 + k * 21, y = 150; g.rect(x - 4, y, 8, 8, '#c86a3a', 3); for (let q = 0; q < 6; q++) g.ell(x + Math.sin(q * 2) * 3, y - 4 - q * 6, 4, 3, '#3a8a3a', 3); for (let q = 0; q < 3; q++) g.ell(x - 2 + q * 2.4, y - 10 - q * 9, 1.6, 1.6, '#e8303e', 4); }
    g.rect(PX0, PY0 + 34, PX1 - PX0, 3, '#8a6a4a', 3);
    PANES.forEach((p) => { g.rect(p.x, p.y, p.w, 1.2, 'white', 5); g.rect(p.x, p.y, 1.2, p.h, 'white', 5); g.line(p.x + 3, p.y + p.h - 3, p.x + p.w * 0.5, p.y + 3, '#e0f4ff', 5, 0.6); });
    g.rect(PX1 - 1, PY0, 2, PY1 - PY0, 'white', 5); g.rect(PX0, PY1 - 1, PX1 - PX0, 3, 'white', 4);
    // the lawn in stripes running toward us
    g.rect(0, 166, WW, WH - 166, '#3ab03e', (px, py) => { const x = g.wx(px), y = g.wy(py), u = (x - 90) / (1 + (y - 120) * 0.012), band = Math.floor(u / 18 + 20) % 2; return band ? 4 : 3; });
    // a flowerbed along the greenhouse
    g.rect(0, 166, WW, 6, '#6a4a2a', 3); for (let k = 0; k < 36; k++) { const x = 2 + k * 5, c = ['#e8303e', '#f4c020', '#ff8ab0', '#9a6ae0', '#ff7a20'][k % 5]; g.ell(x, 167 - (k % 2), 1.8, 1.6, '#3a8a3a', 3); g.ell(x + 0.6, 165.6 - (k % 2), 1.4, 1.3, c, 4); }
    // the goal's net, then the posts and bar
    for (let k = 0; k <= 14; k++) g.line(56 + k * 4.85, 134, 58 + k * 4.6, 166, '#e8e8f0', 4, 0.4); for (let k = 0; k <= 6; k++) g.line(56, 134 + k * 5.3, 124, 134 + k * 5.3, '#e8e8f0', 4, 0.4);
    g.rect(55, 132, 2.6, 37, 'white', 5); g.rect(122.4, 132, 2.6, 37, 'white', 5); g.rect(55, 132, 70, 2.6, 'white', 5); g.ell(56.3, 169, 3, 1, '#2a7a2a', 2); g.ell(123.7, 169, 3, 1, '#2a7a2a', 2);
    // a paddling pool and a garden gnome on the lawn
    g.ell(152, 252, 22, 8, '#3a8ae8', (px, py, nx, ny) => (ny < -0.4 ? 5 : 4)); g.ell(152, 252, 18, 6, '#5ac8f0', 4, 0, 1); g.ell(146, 250, 5, 1.6, 'white', 5, 0, 1); g.ell(152, 252, 22, 8, '#ff5a8a', 3); g.ell(152, 252, 19.6, 6.6, '#5ac8f0', 4, 0, 1);
    g.rect(30, 228, 6, 9, '#3a7ae8', 4); g.ell(33, 226, 3.4, 3, '#f0c8a0', 4); g.ell(33, 228.4, 3, 2, 'white', 5); g.poly([[29.6, 225], [36.4, 225], [33, 216]], '#e8303e', 4); g.ell(33, 237, 4, 1.2, '#2a7a2a', 2);
    // an apple tree at the side, the kitchen window where Dad watches
    g.rect(166, 150, 6, 60, '#6a4a2a', 3); g.ell(170, 140, 20, 18, '#3a8a3a', (px, py, nx, ny) => (nx < 0 && ny < 0 ? 4 : 3)); for (let k = 0; k < 6; k++) g.ell(158 + HD.hash(k, 3) * 24, 128 + HD.hash(k, 5) * 22, 1.8, 1.8, '#e8303e', 4);
    g.rect(0, 196, 24, 60, '#e8d8c0', (px) => (g.wx(px) > 21 ? 3 : 4)); g.rect(2, 204, 18, 22, '#5a7a9a', 3); g.rect(0, 202, 22, 2, 'white', 5);
  }

  // ---------- drawing ----------
  function ball(g, x, y, s, spin) { const r = 3.4 * s; g.ell(x, y, r, r, 'white', (px, py, nx, ny) => (nx < -0.3 && ny < -0.3 ? 5 : nx > 0.4 || ny > 0.4 ? 3 : 4)); for (let k = 0; k < 3; k++) { const a = spin + k * 2.1; g.ell(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.3, r * 0.3, '#1a1a24', 1); } }
  function shotPos(sh, u) { const e = u, x = sh.x0 + (sh.tx - sh.x0) * e + sh.curve * Math.sin(Math.PI * e), y = sh.y0 + (sh.ty - sh.y0) * e - sh.arc * Math.sin(Math.PI * e); return [x, y, 1 - e * 0.55]; }

  Stage.run({
    slug: 'greenhouse-goal', title: 'GREENHOUSE GOAL', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'TEATIME',
    hint: { type: 'tap', x: 180, y: 290 }, uiColors: { edge: '#f4c020', text: '#ffffff', panel: 'rgba(20, 60, 30, 0.9)', dim: '#8aa88a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { shots: [], k: { x: 90, st: 'ready', t: 0 }, broken: [], saves: 0 }; },
    level(G, w, n) { const L = LV[n - 1]; w.d = L; w.n = n; G.goal = L.goal; G.limit = L.time; w.saves = 0; w.t = 0; w.shots = []; w.next = 1.2; w.nk = 0; w.kp = { x: 90, x0: 90, tx: 90, jump: 0, tj: 0, st: 'ready', t: 0, lean: 0 }; w.broken = []; w.shards = []; w.dad = 0; w.kick = [0, 0];
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.55, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (G.hurtLv <= 1 ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); },

    // ---------- the play ----------
    update(G, w, dt) {
      const L = w.d, I = G.in, kp = w.kp; if (G.punch) return; w.t += DT; w.dad -= DT;
      w.shards.forEach((d) => { d.vy += 260 * DT; d.x += d.vx * DT; d.y += d.vy * DT; d.life -= DT; }); w.shards = w.shards.filter((d) => d.life > 0);
      // a tap: the keeper dives for that spot
      if (G.mode === 'play' && I.pressed && kp.st === 'ready') { kp.x0 = kp.x; kp.tx = Math.max(14, Math.min(166, I.wx)); kp.tj = Math.max(0, Math.min(34, (GL - 18) - I.wy)); kp.st = 'dive'; kp.t = 0; G.sfx('dive'); }
      if (kp.st === 'dive') { kp.t += DT; const e = Math.min(1, kp.t / DIVE), ee = 1 - (1 - e) * (1 - e); kp.x = kp.x0 + (kp.tx - kp.x0) * ee; kp.jump = kp.tj * Math.sin(Math.min(1, e * 1.2) * Math.PI * 0.5); kp.lean = Math.max(-1, Math.min(1, (kp.tx - kp.x0) / 28)) * ee; if (e >= 1) { kp.st = 'down'; kp.t = 0; } }
      else if (kp.st === 'down') { kp.t += DT; if (kp.t > 0.22) { kp.jump *= 0.82; kp.lean *= 0.86; } if (kp.t >= DOWN + 0.1) { kp.st = 'ready'; kp.t = 0; } }
      else { kp.lean *= 0.85; kp.jump *= 0.8; }
      // the kids line up shots: a run-up, the kick, the flight
      w.next -= DT; if (w.next <= 0 && G.mode === 'play') { const who = L.two ? (w.nk++ % 2) : (L.chip ? 2 : 0), sx = L.two ? (who ? 128 : 52) : 90 + (G.rand() - 0.5) * 40;
        const tx = L.x0 + G.rand() * (L.x1 - L.x0), ty = GL - 6 - G.rand() * L.hi, chip = L.chip && G.rand() < L.chip, curve = L.curve ? (G.rand() < 0.5 ? -1 : 1) * L.curve * (0.6 + G.rand() * 0.4) : 0;
        w.shots.push({ who, x0: sx, y0: 286, tx, ty: chip ? GL - 30 - G.rand() * 12 : ty, curve: chip ? 0 : curve, arc: chip ? 70 : 8 + G.rand() * 10, T: chip ? L.T * 1.35 : L.T, st: 'run', t: 0, spin: 0 });
        w.next = L.two ? (w.nk % 2 ? 0.75 : L.gap * 1.3) : L.gap * (0.85 + G.rand() * 0.3); }
      w.shots.forEach((sh) => { sh.t += DT;
        if (sh.st === 'run') { if (sh.t >= 0.5) { sh.st = 'fly'; sh.t = 0; G.sfx('kick'); w.kick[sh.who % 2] = 0.25; } }
        else if (sh.st === 'fly') { sh.spin += DT * 12; if (sh.t >= sh.T) { // at the line: in reach, or through the glass
            const hx = kp.x, hy = GL - 20 - kp.jump; if (Math.hypot(sh.tx - hx, (sh.ty - hy) * 0.8) < REACH) { sh.st = 'saved'; sh.t = 0; sh.vx = (sh.tx - hx) * 3 + (G.rand() - 0.5) * 60; sh.vy = 40; w.saves += 1; G.sfx('save'); G.add(100 * G.level, sh.tx, sh.ty - 10); G.float('SAVE!', sh.tx, sh.ty - 18, 'gold'); G.gain(1); }
            else if (Math.abs(sh.tx - 56.3) < 2.2 && sh.ty > 132 || Math.abs(sh.tx - 123.7) < 2.2 && sh.ty > 132) { sh.st = 'saved'; sh.t = 0; sh.vx = (G.rand() - 0.5) * 80; sh.vy = 60; G.sfx('post'); G.float('POST!', sh.tx, sh.ty - 14, 'cream'); }
            else { sh.st = 'glass'; sh.t = 0; const pi = paneAt(sh.tx, Math.min(PY1 - 1, sh.ty - 4)); if (pi >= 0 && !w.broken.includes(pi)) w.broken.push(pi); G.sfx('glass'); G.shake(4, 0.3); w.dad = 2.2; for (let k = 0; k < 16; k++) w.shards.push({ x: sh.tx, y: sh.ty - 4, vx: (G.rand() - 0.5) * 90, vy: -30 - G.rand() * 60, life: 0.9 }); G.hurt('CRASH!'); } } }
        else if (sh.st === 'saved') { sh.vy += 200 * DT; sh.tx += sh.vx * DT; sh.ty += sh.vy * DT * 0.6; sh.spin += DT * 10; }
      });
      w.shots = w.shots.filter((sh) => !(sh.st === 'saved' && sh.t > 1.2) && !(sh.st === 'glass' && sh.t > 0.6));
      w.kick = w.kick.map((v) => v - DT);
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, t = G.t, kp = w.kp;
      // broken panes: dark holes with jagged glass round the edges
      w.broken.forEach((pi) => { const p = PANES[pi], cx = p.x + p.w / 2, cy = p.y + p.h / 2; g.rect(p.x + 1.2, p.y + 1.2, p.w - 1.2, p.h - 1.2, '#2a3a3a', 1);
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, ex = cx + Math.cos(a) * p.w * 0.5, ey = cy + Math.sin(a) * p.h * 0.5; g.poly([[ex, ey], [cx + Math.cos(a + 0.3) * p.w * 0.22, cy + Math.sin(a + 0.3) * p.h * 0.22], [cx + Math.cos(a - 0.3) * p.w * 0.36, cy + Math.sin(a - 0.3) * p.h * 0.36]], '#c8e4f4', 4); } });
      // Dad at the kitchen window, furious after a crash
      if (w.dad > 0) { b.clip = Math.round(g.Y(226)); PP.draw(b, g.X(11), g.Y(240), DAD, { K: 2.0, id: G.id(), expr: 'angry', side: 1, look: 0.6, arms: [[2.6, 0.4], [0.3, 0.5]] }); b.clip = 0; }
      // the keeper on the line: side-stepping, stretching, jumping
      { const md = kp.st === 'dive' ? 'fear' : w.shots.some((s2) => s2.st === 'fly') ? 'worry' : 'calm', reach = kp.st !== 'ready', ax = kp.tx >= kp.x0 ? 1 : -1;
        const arms = reach ? (kp.tj > 14 ? [[2.9, 0.1], [2.9, 0.1]] : ax > 0 ? [[0.8, 0.3], [2.0, 0.1]] : [[2.0, 0.1], [0.8, 0.3]]) : [[1.1, 0.8], [1.1, 0.8]];
        g.ell(kp.x, GL + 1, 8, 1.8, '#2a7a2a', 2); if (kp.st === 'dive') for (let k = 0; k < 4; k++) g.line(kp.x - ax * (6 + k * 3), GL - 26 + k * 5 - kp.jump, kp.x - ax * (14 + k * 4), GL - 26 + k * 5 - kp.jump, 'white', 5, 0.6, 0, 1);
        const r = PP.draw(b, g.X(kp.x), g.Y(GL - kp.jump), KEEP, { K: 2.5, id: G.id(), expr: md, side: 1, back: false, arms, lean: kp.lean * 1.0 });
        r.hands.forEach((hp) => { const hx = (hp[0] - g.X(0)) / g.K, hy = (hp[1] - g.Y(0)) / g.K; g.ell(hx, hy, 2.4, 2.4, '#3ac83a', (px, py, nx, ny) => (nx < -0.2 ? 5 : 3)); }); }
      // the balls in flight with their shadows, the saved ones bouncing away
      w.shots.forEach((sh) => { if (sh.st === 'run') return; if (sh.st === 'fly') { const u = Math.min(1, sh.t / sh.T), [x, y, s] = shotPos(sh, u), gy = sh.y0 + (GL - sh.y0) * u; g.ell(x, gy + 1, 3 * s, 1 * s, '#2a7a2a', 2); ball(g, x, y, s * 1.6, sh.spin); }
        else if (sh.st === 'saved') { ball(g, sh.tx, sh.ty, 0.8, sh.spin); } });
      w.shards.forEach((d) => g.poly([[d.x, d.y], [d.x + 2, d.y + 1], [d.x + 0.5, d.y + 2.6]], '#d8f0ff', 5, 0, 1));
      // the kids taking their shots, backs to us
      const kids = L.two ? [[52, 0], [128, 1]] : [[90, L.chip ? 2 : 0]]; kids.forEach(([x, who], i) => { const sh = w.shots.find((s2) => s2.who === (L.two ? i : who) && s2.st === 'run'), run = sh ? sh.t / 0.5 : 0, kicked = w.kick[i] > 0, kx = (sh ? sh.x0 : x);
        PP.draw(b, g.X(kx - 4 + run * 3), g.Y(308 - run * 8), KIDS[who], { K: 3.0, id: G.id(), expr: 'smile', side: 1, back: true, walk: sh ? run * 3 : undefined, arms: kicked ? [[1.4, 0.2], [1.6, 0.2]] : [[0.4, 0.5], [0.4, 0.5]] });
        if (sh) ball(g, sh.x0, 286, 1.6, 0); });
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffe0a0', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#3a3a50'); })); }
      ui.box(110, 26, 140, 22, 'rgba(20, 60, 30, 0.88)', '#f4c020'); ui.text('SAVES ' + w.saves + ' / ' + L.goal, 180, 33, '#ffffff');
      ui.text(L.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 9) { ui.box(30, 470, 300, 34, 'rgba(20, 60, 30, 0.92)', '#f4c020'); ui.text('TAP WHERE THE SHOT IS GOING', 180, 476, '#ffffff'); ui.text('THE KEEPER DIVES THERE', 180, 490, '#ffe0a0'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(20, 60, 30, 0.92)', '#f4c020');
      ui.text('CLEAN SHEET!', 180, 244, '#f4c020'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffe0a0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#f4c020'); ui.text(d.line, 180, 352, '#ffe0a0'); },
    titlePanel(G, w, ui) { ui.box(30, 380, 300, 150, 'rgba(20, 60, 30, 0.9)', '#f4c020');
      ui.big('GREENHOUSE GOAL', 180, 394, 24, '#ffffff', '#f4c020'); ui.text('YOU\'RE IN GOAL. DAD\'S GREENHOUSE', 180, 428, '#ffe0a0'); ui.text('IS RIGHT BEHIND YOU. TAP TO DIVE', 180, 442, '#ffffff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 486, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 504, '#ffe0a0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 380, 280, 160, 'rgba(20, 60, 30, 0.92)', '#f4c020');
      ui.big(G.won ? 'NOT ONE PANE' : 'GO INSIDE', 180, 398, 22, '#ffffff', G.won ? '#f4c020' : '#a8b8a0'); ui.text(G.won ? 'THE GREENHOUSE IS SAFE' : 'DAD HAS SEEN THE GREENHOUSE', 180, 440, '#ffe0a0'); ui.text('SCORE ' + G.score, 180, 460, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 476, '#f4c020'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 510, '#ffffff'); },
    observe(G, w) { return { lv: G.level, punch: !!G.punch, ready: w.kp && w.kp.st === 'ready', shots: (w.shots || []).map((sh) => ({ st: sh.st, t: sh.t, T: sh.T, tx: sh.tx, ty: sh.ty })) }; },
    intended(o, f) {
      if (o.punch || !o.ready || f % 2) return { down: false };
      let best = null; o.shots.forEach((sh) => { if (sh.st === 'fly' && sh.T - sh.t > DIVE * 0.6 && (!best || sh.T - sh.t < best.T - best.t)) best = sh; });
      if (!best || best.T - best.t > DIVE + 0.16) return { down: false };
      return { down: true, x: best.tx * KP, y: (best.ty + 2) * KP };
    },
  });
})();
