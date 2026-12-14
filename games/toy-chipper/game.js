// VERSION 2: feed points count only when the yard is clear (a jam spills 25% of the unbanked, a lost round forfeits 60%); points scale by fuel efficiency (x0.58 for one stick .. x1.2 for a full mouth).
// VERSION 2 polish: readable end panel, hint clear of bin, bin labeled.
// Chipper Tangle (toy). Pick-up sticks, but the stick you pull drags every branch hooked to it.
// Tap a stick: its whole hooked tangle goes into the chipper. Tap a knot: unhook it. Tap a glove or a hedgehog: lift it out.
// A tangle with more bulk than the mouth holds may jam (the chipper stalls while the truck clock runs, the clump is spat back worse).
// Plain Canvas 2D, drawn with shared/hd.js, logic in fixed steps from the seeded rng, no drawing in ?mode=bot.
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD, W = 360, H = 640, DT = 1 / 60;
  const YARD = { x0: 22, x1: 338, y0: 198, y1: 590 };
  const MOUTH = { x: 95, y: 170 };
  const TL = 85;                 // seconds until the truck leaves
  const FUEL0 = 210;
  const KIND = { thin: { bulk: 1, t: 3, r: 10, len: [70, 105] }, thick: { bulk: 2, t: 5, r: 11, len: [60, 90] }, thorn: { bulk: 3, t: 5, r: 12, len: [45, 65] } };
  const JAM_LOSS = 0.25, LOSS_FORFEIT = 0.6;   // v2: feed points are unbanked until the yard is clear; a jam spills a share, a lost round forfeits a share
  const HOOK_P = 0.65;           // chance that two plain sticks lying across each other are hooked
  const WAVES = [
    { at: 0, thin: 12, thick: 9, thorn: 0, name: '' },
    { at: 14, thin: 3, thick: 0, thorn: 4, name: 'THORNY BRASH!', ramp: 'tent' },
    { at: 30, thin: 3, thick: 0, thorn: 3, glove: 1, hedge: 1, name: 'SOMETHING IS BURIED!', ramp: 'gold' },
    { at: 46, thin: 2, thick: 1, thorn: 5, glove: 1, cap: 6, name: 'DULL BLADE: MOUTH 6', ramp: 'red' },
  ];
  const sq = (f0, f1, at, dur, vol, type) => ({ type: type || 'square', f0, f1, at, dur, vol });
  const SFX = {
    grab: [sq(520, 760, 0, 0.07, 0.09, 'triangle')],
    snip: [sq(1500, 1100, 0, 0.04, 0.08), sq(900, 700, 0.04, 0.04, 0.05)],
    chip: [{ type: 'noise', at: 0, dur: 0.5, vol: 0.2, bp: 1800, q: 0.7 }, sq(260, 200, 0, 0.5, 0.07, 'sawtooth')],
    jam: [{ type: 'noise', at: 0, dur: 0.3, vol: 0.3, bp: 1100, q: 0.5 }, sq(520, 70, 0, 0.45, 0.14, 'sawtooth')],
    lift: [sq(988, 988, 0, 0.06, 0.1), sq(1319, 1319, 0.06, 0.12, 0.1)],
    wave: [sq(988, 988, 0, 0.08, 0.08), sq(740, 740, 0.1, 0.08, 0.08), sq(988, 988, 0.2, 0.1, 0.08)],
    busy: [sq(440, 440, 0, 0.05, 0.06)],
    over: [sq(523, 494, 0, 0.18, 0.1), sq(415, 392, 0.2, 0.2, 0.1), sq(330, 196, 0.42, 0.5, 0.1)],
    fin: [523, 659, 784, 1047, 1319].map((f, i) => sq(f, f, i * 0.07, 0.12, 0.09)),
  };
  Object.keys(SFX).forEach((k) => S.defineSfx(k, SFX[k]));

  let st = null, rand = null, fx = null, parts = [];
  let cl = null;                 // cached tangles
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

  // ---------- geometry ----------
  function segInt(a, b) {
    const d1x = a.x2 - a.x1, d1y = a.y2 - a.y1, d2x = b.x2 - b.x1, d2y = b.y2 - b.y1, den = d1x * d2y - d1y * d2x;
    if (Math.abs(den) < 1e-6) return null;
    const t = ((b.x1 - a.x1) * d2y - (b.y1 - a.y1) * d2x) / den, u = ((b.x1 - a.x1) * d1y - (b.y1 - a.y1) * d1x) / den;
    if (t < 0.04 || t > 0.96 || u < 0.04 || u > 0.96) return null;
    return { x: a.x1 + d1x * t, y: a.y1 + d1y * t };
  }
  function distSeg(px, py, b) {
    const dx = b.x2 - b.x1, dy = b.y2 - b.y1, l2 = dx * dx + dy * dy;
    const t = l2 ? clamp(((px - b.x1) * dx + (py - b.y1) * dy) / l2, 0, 1) : 0;
    return Math.hypot(px - (b.x1 + dx * t), py - (b.y1 + dy * t));
  }

  // ---------- the round ----------
  function reset(seed) {
    seed = seed || S.seed || 1;
    rand = S.rng(seed * 7919 + 11); fx = S.rng(seed + 99); parts = []; cl = null;
    st = { seed, t: 0, mode: S.fixed ? 'play' : (st && st.mode === 'play' ? 'play' : 'title'), fuel: FUEL0, C: 7, br: [], hooks: [], items: [], nid: 1, waves: 0, feed: null, banner: null,
      score: 0, chipped: 0, over: false, won: false, reason: '', step: 0, emptyT: 0, endT: 0, taps: 0, feeds: 0, jams: 0, lifts: 0, cuts: 0, pend: 0, busyFlash: 0, shake: 0, hintI: 0, hintT: 0, truckX: 0, bonus: 0 };
    spawnWave(0);
    st.banner = null;
  }

  function addHook(a, b, pt, taps, thorn) { st.hooks.push({ id: st.nid++, a: a.id, b: b.id, x: pt.x, y: pt.y, taps, thorn }); }
  function byId(id) { for (let i = 0; i < st.br.length; i++) if (st.br[i].id === id) return st.br[i]; return null; }

  function mkBranch(kind, drop) {
    const k = KIND[kind], len = k.len[0] + rand() * (k.len[1] - k.len[0]), ang = rand() * Math.PI;
    let cx, cy;
    if (st.br.length && st.waves > 0) {      // later brash lands on the pile, so it hooks into what is there
      let sx = 0, sy = 0; st.br.forEach((o) => { sx += (o.x1 + o.x2) / 2; sy += (o.y1 + o.y2) / 2; });
      cx = sx / st.br.length + (rand() - 0.5) * 190; cy = sy / st.br.length + (rand() - 0.5) * 230;
    } else { cx = 80 + rand() * 200; cy = 270 + rand() * 250; }
    const hx = Math.cos(ang) * len / 2, hy = Math.sin(ang) * len / 2, ex = Math.abs(hx), ey = Math.abs(hy);
    cx = clamp(cx, YARD.x0 + 8 + ex, YARD.x1 - 8 - ex); cy = clamp(cy, YARD.y0 + 8 + ey, YARD.y1 - 8 - ey);
    const b = { id: st.nid++, kind, bulk: k.bulk, x1: cx - hx, y1: cy - hy, x2: cx + hx, y2: cy + hy, feed: false, drop: drop ? 1 : 0, seed: Math.floor(rand() * 1000) };
    st.br.forEach((o) => {
      if (o.feed) return;
      const pt = segInt(b, o); if (!pt) return;
      const thorn = kind === 'thorn' || o.kind === 'thorn';
      if (thorn) addHook(b, o, pt, 2, true); else if (rand() < HOOK_P) addHook(b, o, pt, 1, false);
    });
    st.br.push(b);
    return b;
  }
  function placeItem(kind) {
    const b = st.br[Math.floor(rand() * st.br.length) % st.br.length], t = 0.25 + rand() * 0.5;
    st.items.push({ id: st.nid++, kind, x: b.x1 + (b.x2 - b.x1) * t + (rand() - 0.5) * 10, y: b.y1 + (b.y2 - b.y1) * t + (rand() - 0.5) * 10, lift: -1 });
  }
  function spawnWave(i) {
    const w = WAVES[i];
    st.waves = i + 1; st.step = i; cl = null;
    if (w.cap) st.C = w.cap;
    const first = i === 0, kinds = [];
    for (let n = 0; n < (w.thick || 0); n++) kinds.push('thick');
    for (let n = 0; n < (w.thin || 0); n++) kinds.push('thin');
    for (let n = 0; n < (w.thorn || 0); n++) kinds.push('thorn');
    for (let n = kinds.length - 1; n > 0; n--) { const j = Math.floor(rand() * (n + 1)); const tmp = kinds[n]; kinds[n] = kinds[j]; kinds[j] = tmp; }
    kinds.forEach((k) => mkBranch(k, !first));
    for (let n = 0; n < (w.glove || 0); n++) placeItem('glove');
    for (let n = 0; n < (w.hedge || 0); n++) placeItem('hedgehog');
    if (first) ensureTangle();
    if (w.name) { st.banner = { txt: w.name, ramp: w.ramp || 'gold', t: 2.4 }; S.sfx('wave'); }
  }

  // the first pile always holds a tangle or two bigger than the mouth: sticks lying across a neighbouring tangle get hooked until it is so
  function ensureTangle() {
    for (let guard = 0; guard < 40; guard++) {
      cl = null; const c = clumps().slice().sort((p, q) => q.bulk - p.bulk);
      if (c[0].bulk >= 11 && c[1] && c[1].bulk >= 8) break;
      const target = c[0].bulk < 11 ? c[0] : c[1], other = (id) => !target.ids.includes(id), cand = [];
      st.br.forEach((a) => { if (!target.ids.includes(a.id)) return; st.br.forEach((b) => { if (other(b.id) && !(c[0] !== target && c[0].ids.includes(b.id))) { const pt = segInt(a, b); if (pt) cand.push([a, b, pt]); } }); });
      if (!cand.length) break;
      const [a, b, pt] = cand[Math.floor(rand() * cand.length)]; addHook(a, b, pt, 1, false);
    }
    cl = null;
  }

  // tangles: branches joined by hooks
  function clumps() {
    if (cl) return cl;
    const list = st.br.filter((b) => !b.feed), idx = new Map(); list.forEach((b, i) => idx.set(b.id, i));
    const par = list.map((_, i) => i), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    st.hooks.forEach((h) => { if (idx.has(h.a) && idx.has(h.b)) par[find(idx.get(h.a))] = find(idx.get(h.b)); });
    const m = new Map();
    list.forEach((b, i) => { const r = find(i); let c = m.get(r); if (!c) { c = { ids: [], bulk: 0, n: 0, cx: 0, cy: 0, item: false, minY: 1e9, maxY: -1e9 }; m.set(r, c); } c.ids.push(b.id); c.bulk += b.bulk; c.n += 1; c.cx += (b.x1 + b.x2) / 2; c.cy += (b.y1 + b.y2) / 2; c.minY = Math.min(c.minY, b.y1, b.y2); c.maxY = Math.max(c.maxY, b.y1, b.y2); });
    const out = [...m.values()]; out.forEach((c) => { c.cx /= c.n; c.cy /= c.n; });
    st.items.forEach((it) => { if (it.lift >= 0) return; list.forEach((b, i) => { if (distSeg(it.x, it.y, b) <= 22) { const c = m.get(find(i)); c.item = c.item || it.kind; if (it.kind === 'hedgehog') c.item = 'hedgehog'; } }); });
    cl = out; return cl;
  }
  const clumpOf = (id) => clumps().find((c) => c.ids.includes(id));

  // ---------- actions ----------
  function tap(x, y) {
    if (st.mode !== 'play' || st.over) return;
    st.taps += 1;
    let bi = null, bd = 17;
    st.items.forEach((it) => { if (it.lift >= 0) return; const d = Math.hypot(x - it.x, y - it.y); if (d < bd) { bd = d; bi = it; } });
    if (bi) { bi.lift = 0; st.score += 15; st.lifts += 1; cl = null; S.sfx('lift'); return; }
    let bh = null; bd = 13;
    st.hooks.forEach((h) => { const a = byId(h.a); if (!a || a.feed) return; const d = Math.hypot(x - h.x, y - h.y); if (d < bd) { bd = d; bh = h; } });
    if (bh) { cutHook(bh); return; }
    for (let i = st.br.length - 1; i >= 0; i--) {
      const b = st.br[i]; if (b.feed || b.drop > 0.1) continue;
      if (distSeg(x, y, b) <= KIND[b.kind].r) {
        if (st.feed) { st.busyFlash = 0.35; S.sfx('busy'); return; }
        startFeed(clumpOf(b.id)); return;
      }
    }
  }
  function cutHook(h) {
    h.taps -= 1; S.sfx('snip');
    if (h.taps > 0) { h.shake = 0.25; return; }
    st.hooks.splice(st.hooks.indexOf(h), 1); st.cuts += 1; cl = null;
    // the two sides slide a little apart so the cut can be seen
    const ca = clumpOf(h.a), cb = clumpOf(h.b);
    if (ca && cb && ca !== cb) {
      let dx = ca.cx - cb.cx, dy = ca.cy - cb.cy; const l = Math.hypot(dx, dy) || 1; dx = dx / l * 5; dy = dy / l * 5;
      shift(ca.ids, dx, dy); shift(cb.ids, -dx, -dy);
    }
    cl = null;
  }
  function shift(ids, dx, dy) {
    ids.forEach((id) => { const b = byId(id); b.x1 += dx; b.x2 += dx; b.y1 += dy; b.y2 += dy; });
    st.hooks.forEach((h) => { if (ids.includes(h.a) && ids.includes(h.b)) { h.x += dx; h.y += dy; } });
  }
  function startFeed(c) {
    const B = c.bulk, over = B - st.C, p = over <= 0 ? 0 : Math.min(0.95, 0.2 * over), r = rand();
    const hedge = c.item === 'hedgehog', glove = c.item === 'glove';
    const jam = !hedge && (glove || r < p);
    const minY = c.minY, maxY = c.maxY;
    const ax = MOUTH.x - c.cx, ay = (MOUTH.y + 10) - minY, by = (MOUTH.y - 4) - maxY;
    const durA = Math.max(0.35, Math.hypot(ax, ay) / 300), durB = Math.max(0.5, (maxY - minY + 14) / 170);
    st.feed = { ids: c.ids.slice(), B, n: c.n, phase: 'a', t: 0, ax, ay, by, durA, durB, ox: 0, oy: 0, jam, hedge, glove, over: Math.max(0, over), stall: glove ? 3.5 : Math.min(5, 2.2 + 0.5 * Math.max(0, over)), jt: 0, sp: 0, lx: 0, ly: 0, fx0: 0, fy0: 0 };
    c.ids.forEach((id) => { byId(id).feed = true; });
    st.fuel -= 6 + 0.5 * B; st.feeds += 1; cl = null; S.sfx('grab');
  }
  function endRound(won, reason) {
    st.over = true; st.won = won; st.reason = reason; st.endT = 0; st.feed = st.feed;
    if (!won) { st.score = Math.max(0, st.score - Math.round(LOSS_FORFEIT * st.pend)); st.pend = 0; }
    if (won) { st.bonus = Math.round((TL - st.t) * 3 + Math.max(0, st.fuel) * 2); st.score += st.bonus; S.sfx('fin'); } else S.sfx('over');
  }
  function removeClump(f) {
    st.br = st.br.filter((b) => !f.ids.includes(b.id));
    st.hooks = st.hooks.filter((h) => !f.ids.includes(h.a) && !f.ids.includes(h.b));
    st.items = st.items.filter((it) => it.lift >= 0 || true);
    cl = null;
  }
  function updateFeed(dt) {
    const f = st.feed; if (!f) return;
    if (f.phase === 'a') {
      f.t += dt; const u = ease(f.t / f.durA); f.ox = f.ax * u; f.oy = f.ay * u;
      if (f.t >= f.durA) { f.phase = 'b'; f.t = 0; f.ox = f.ax; f.oy = f.ay; }
    } else if (f.phase === 'b') {
      f.t += dt; const u = Math.min(1, f.t / f.durB), e = u * (2 - u) * 0.35 + u * 0.65;      // steady pull, a little quicker at the start
      f.oy = f.ay + (f.by - f.ay) * e;
      if (S.mode !== 'bot') for (let n = 0; n < Math.min(4, 1 + f.B / 3) && f.oy < f.ay - 6; n++) emitChip(f);
      if ((f.jam || f.hedge) && f.ay - f.oy >= 28) {
        if (f.hedge) { f.oy = f.ay - 28; st.shake = 0.6; S.sfx('jam'); endRound(false, 'A HEDGEHOG WENT IN'); st.feed = null; releaseAll(f); return; }
        f.phase = 'jam'; f.jt = 0; f.oy = f.ay - 28; st.jams += 1; st.shake = 0.5; S.sfx('jam');
        st.banner = { txt: 'JAMMED!', ramp: 'red', t: Math.min(f.stall, 2.2) }; st.score = Math.max(0, st.score - 30 - Math.round(JAM_LOSS * st.pend)); st.pend = Math.round(st.pend * (1 - JAM_LOSS));
      } else if (u >= 1) {
        S.sfx('chip'); st.chipped += f.B;
        const pts = Math.round(10 * f.B * (1 + 0.25 * (f.n - 1)) * Math.max(0.4, Math.min(1.2, 0.4 + 2.4 * f.B / (6 + 0.5 * f.B) * 0.5)));
        st.score += pts; st.pend += pts;
        removeClump(f); st.feed = null;
        if (st.br.length === 0) st.pend = 0;
        if (f.n >= 4) st.banner = { txt: f.n + ' AT ONCE!', ramp: 'sp3', t: 1.1 };
      }
    } else if (f.phase === 'jam') {
      f.jt += dt;
      if (f.jt >= f.stall) {
        f.phase = 'spit'; f.sp = 0; f.fx0 = f.ox; f.fy0 = f.oy;
        // spat back in a worse tangle: every link a tap tighter, and fresh links where sticks lie across each other
        const ids = f.ids; let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, sx = 0, sy = 0;
        ids.forEach((id) => { const b = byId(id); sx += (b.x1 + b.x2) / 2; sy += (b.y1 + b.y2) / 2; minX = Math.min(minX, b.x1, b.x2); maxX = Math.max(maxX, b.x1, b.x2); minY = Math.min(minY, b.y1, b.y2); maxY = Math.max(maxY, b.y1, b.y2); });
        const cx = sx / ids.length, cy = sy / ids.length;
        let tx = clamp(110 + fx() * 140, YARD.x0 + 8 + (cx - minX), YARD.x1 - 8 - (maxX - cx)), ty = clamp(450 + fx() * 80, YARD.y0 + 8 + (cy - minY), YARD.y1 - 8 - (maxY - cy));
        f.lx = tx - cx; f.ly = ty - cy;
        st.hooks.forEach((h) => { if (ids.includes(h.a) && ids.includes(h.b)) h.taps = Math.min(3, h.taps + 1); });
        let extra = 0;
        for (let i = 0; i < ids.length && extra < 2; i++) for (let j = i + 1; j < ids.length && extra < 2; j++) {
          const a = byId(ids[i]), b = byId(ids[j]); if (st.hooks.some((h) => (h.a === a.id && h.b === b.id) || (h.a === b.id && h.b === a.id))) continue;
          const pt = segInt(a, b); if (pt) { addHook(a, b, pt, 2, false); extra += 1; }
        }
      }
    } else if (f.phase === 'spit') {
      f.sp += dt / 0.5; const u = ease(f.sp);
      f.ox = f.fx0 + (f.lx - f.fx0) * u; f.oy = f.fy0 + (f.ly - f.fy0) * u - Math.sin(u * Math.PI) * 30;
      if (f.sp >= 1) {
        f.ids.forEach((id) => { const b = byId(id); b.x1 += f.lx; b.x2 += f.lx; b.y1 += f.ly; b.y2 += f.ly; });
        st.hooks.forEach((h) => { if (f.ids.includes(h.a) && f.ids.includes(h.b)) { h.x += f.lx; h.y += f.ly; } });
        releaseAll(f); st.feed = null;
      }
    }
  }
  function releaseAll(f) { f.ids.forEach((id) => { const b = byId(id); if (b) b.feed = false; }); cl = null; }
  function emitChip(f) {
    parts.push({ x: 200 + fx() * 4, y: 88 + fx() * 6, vx: 90 + fx() * 110, vy: -70 + fx() * 50, life: 0, r: fx() < 0.5 ? 'straw' : 'plank' });
    if (fx() < 0.5) parts.push({ x: MOUTH.x - 30 + fx() * 60, y: MOUTH.y - 4, vx: (fx() - 0.5) * 80, vy: -20 - fx() * 40, life: 0.5, r: 'dust' });
  }

  function update(dt) {
    st.t += dt;
    if (st.shake > 0) st.shake -= dt;
    if (st.busyFlash > 0) st.busyFlash -= dt;
    if (st.banner) { st.banner.t -= dt; if (st.banner.t <= 0) st.banner = null; }
    st.br.forEach((b) => { if (b.drop > 0) b.drop = Math.max(0, b.drop - dt / 0.45); });
    st.hooks.forEach((h) => { if (h.shake > 0) h.shake -= dt; });
    st.items.forEach((it) => { if (it.lift >= 0) it.lift += dt / 0.5; });
    st.items = st.items.filter((it) => it.lift < 1);
    if (S.mode !== 'bot') {
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life += dt; p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > 148 && p.x > 205 || p.life > 1.4) parts.splice(i, 1); }
    }
    updateFeed(dt);
    if (st.over) return;
    // the next load of brash comes on a clock, or early once the yard is clear
    if (st.waves < WAVES.length) {
      if (st.br.length === 0 && !st.feed) st.emptyT += dt; else st.emptyT = 0;
      if (st.t >= WAVES[st.waves].at || st.emptyT > 1.2) { spawnWave(st.waves); st.emptyT = 0; }
    }
    if (st.waves >= WAVES.length && st.br.length === 0 && !st.feed) { endRound(true, 'ALL HOME BEFORE THE TRUCK LEFT'); return; }
    if (st.t >= TL) { endRound(false, 'THE TRUCK LEFT'); return; }
    if (st.fuel <= 0 && !st.feed) { endRound(false, 'OUT OF FUEL'); }
  }

  // ---------- drawing ----------
  const BG = HD.Buf(W, H, true), B = HD.Buf(W, H);
  let octx, img, o32, cv, ctx, K = 3;
  function txt(str, x, y, ramp, align, k) { return HD.btext(B, str, x, y, ramp || 'white', 5, align, k || 1); }

  function paintBG() {
    const b = BG;
    b.rect(0, 0, W, 190, 'moonsky', (x, y) => (y < 60 ? 3 : y < 120 ? 4 : 5));      // morning sky in three clean bands
    for (let i = 0; i < 9; i++) b.ell(20 + i * 42, 150 + (i % 2) * 8, 34, 28, 'leaf', (px, py, nx, ny) => (ny < -0.2 ? 4 : ny < 0.4 ? 3 : 2));      // hedge along the back
    b.rect(0, 172, W, 468, 'leaf', (x, y) => (y < 176 ? 4 : 3));
    // the yard: trodden green with a log border
    b.rect(YARD.x0 - 8, YARD.y0 - 8, YARD.x1 - YARD.x0 + 16, YARD.y1 - YARD.y0 + 16, 'plank', (x, y) => (y < YARD.y0 - 5 ? 4 : y > YARD.y1 + 4 ? 1 : 2), 0);
    b.rect(YARD.x0 - 5, YARD.y0 - 5, YARD.x1 - YARD.x0 + 10, YARD.y1 - YARD.y0 + 10, 'ink', 0);
    b.rect(YARD.x0, YARD.y0, YARD.x1 - YARD.x0, YARD.y1 - YARD.y0, 'meadow', (x, y) => { const v = HD.fbm(x / 38, 3) + HD.fbm(y / 38, 9); return v < 0.62 ? 2 : v < 1.0 ? 3 : 4; });
    for (let i = 0; i < 60; i++) { const x = YARD.x0 + 6 + HD.hash(i, 5) * (YARD.x1 - YARD.x0 - 12), y = YARD.y0 + 6 + HD.hash(i, 8) * (YARD.y1 - YARD.y0 - 12); b.rect(x, y, 1, 3, 'meadow', 5); b.rect(x + 2, y + 1, 1, 2, 'meadow', 5); }
    // chipper body (the mouth is drawn live, it changes size)
    b.rect(18, 60, 154, 112, 'ink', 0);
    b.rect(20, 62, 150, 108, 'gold', (x, y) => (y < 66 ? 5 : y < 90 ? 4 : y < 150 ? 3 : 2));
    b.rect(20, 62, 4, 108, 'gold', 5); b.rect(166, 62, 4, 108, 'gold', 1);
    b.rect(36, 44, 66, 20, 'ink', 0); b.rect(38, 46, 62, 18, 'rock', (x, y) => (y < 50 ? 5 : 3));      // engine cover
    for (let i = 0; i < 5; i++) b.rect(44 + i * 11, 50, 7, 3, 'ink', 1);
    b.rect(118, 36, 12, 28, 'ink', 0); b.rect(120, 38, 8, 26, 'rock', 4);      // exhaust
    b.rect(24, 168, 142, 8, 'ink', 0); b.rect(26, 168, 138, 5, 'rock', 3);      // base
    b.rect(166, 80, 40, 18, 'ink', 0); b.rect(166, 82, 38, 14, 'rock', (x, y) => (y < 86 ? 5 : 3));      // chute to the truck
    for (let y = 0; y < 3; y++) b.rect(200, 82 + y * 5, 6, 3, 'rock', 2);
    // truck
    b.rect(208, 92, 108, 62, 'ink', 0); b.rect(210, 94, 104, 58, 'wood', (x, y) => (y < 98 ? 5 : y < 140 ? 3 : 2)); b.rect(212, 100, 100, 46, 'ink', 1);      // bed (inside dark, filled live)
    b.rect(316, 108, 38, 46, 'ink', 0); b.rect(318, 110, 34, 42, 'sp1', (x, y) => (y < 116 ? 5 : y < 140 ? 3 : 2)); b.rect(332, 114, 18, 16, 'ink', 0); b.rect(334, 116, 14, 12, 'sp1', 5);      // cab
    b.rect(316, 150, 38, 6, 'ink', 0);
    [[232, 156], [334, 156]].forEach(([wx, wy]) => { b.ell(wx, wy, 12, 12, 'ink', 0); b.ell(wx, wy, 9, 9, 'rock', 2); b.ell(wx, wy, 4, 4, 'rock', 4); });
    // bin for lifted things
    b.rect(292, 600, 56, 30, 'ink', 0); b.rect(294, 602, 52, 26, 'plank', (x, y) => (y < 606 ? 4 : 2));
    b.rect(296, 604, 48, 4, 'ink', 1);      // the bin's dark opening
    HD.btext(b, 'BIN', 320, 612, 'cream', 5, 'c', 2);      // label: where lifted things go
  }

  function lineB(x1, y1, x2, y2, ramp, sh, t) { B.line(x1, y1, x2, y2, ramp, sh, t, 0, 0); }
  function drawBranch(b, ox, oy) {
    const k = KIND[b.kind], dy = oy - (b.drop || 0) * 280, x1 = b.x1 + ox, y1 = b.y1 + dy, x2 = b.x2 + ox, y2 = b.y2 + dy;
    lineB(x1, y1, x2, y2, 'ink', 0, k.t + 2);
    if (b.kind === 'thin') lineB(x1, y1, x2, y2, 'straw', 3, 3);
    else if (b.kind === 'thick') { lineB(x1, y1, x2, y2, 'plank', 3, 5); lineB(x1 + 1, y1 - 1, x2 + 1, y2 - 1, 'plank', 5, 1); }
    else {
      lineB(x1, y1, x2, y2, 'tent', 3, 5); lineB(x1 + 1, y1 - 1, x2 + 1, y2 - 1, 'tent', 5, 1);
      const len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
      for (let i = 0, s = 1; i * 10 + 8 < len - 4; i++, s = -s) { const px = x1 + (x2 - x1) * ((i * 10 + 8) / len), py = y1 + (y2 - y1) * ((i * 10 + 8) / len); lineB(px + nx * s * 3, py + ny * s * 3, px + nx * s * 7, py + ny * s * 7, 'cream', 4, 1); }
    }
    // a cut end and a knot of leaves at the tip
    B.rect(Math.round(x1) - 1, Math.round(y1) - 1, 2, 2, 'cream', 3, 0, 0);
  }
  function drawHook(h, ox, oy) {
    const x = h.x + ox, y = h.y + oy + (h.shake > 0 ? Math.sin(h.shake * 90) * 1.5 : 0);
    if (h.thorn) { B.ell(x, y, 7, 7, 'ink', 0); B.ell(x, y, 5.5, 5.5, 'red', 4, 0, 1); } else { B.ell(x, y, 6, 6, 'ink', 0); B.ell(x, y, 4.5, 4.5, 'gold', 4, 0, 1); }
    if (h.taps > 1) for (let i = 0; i < h.taps; i++) B.rect(Math.round(x - h.taps + i * 2.4 + 0.5), Math.round(y) - 1, 2, 3, 'cream', 5, 0, 1);
    else B.rect(Math.round(x) - 1, Math.round(y) - 1, 2, 3, 'wood', 1, 0, 1);
  }
  function drawItem(it) {
    const lf = it.lift >= 0 ? it.lift : 0, x = it.x + (318 - it.x) * ease(lf), y = it.y + (612 - it.y) * ease(lf) - Math.sin(lf * Math.PI) * 50;
    if (it.kind === 'glove') {
      B.ell(x, y + 3, 11, 9, 'ink', 0); B.ell(x, y + 3, 9.5, 7.5, 'cream', undefined, 0, 0);
      for (let i = 0; i < 4; i++) { const fx0 = x - 8 + i * 5.4; B.line(fx0, y - 2, fx0 - 1 + i * 0.6, y - 14 - (i === 1 || i === 2 ? 3 : 0), 'ink', 0, 1, 0, 0); B.line(fx0, y - 2, fx0 - 1 + i * 0.6, y - 13 - (i === 1 || i === 2 ? 3 : 0), 'cream', 4, 4, 0, 0); }
      B.rect(Math.round(x) - 9, Math.round(y) + 8, 18, 5, 'rope', 3, 0, 0); B.rect(Math.round(x) - 9, Math.round(y) + 8, 18, 1, 'ink', 0, 0, 0);
    } else {
      B.ell(x, y, 17, 12, 'ink', 0); B.ell(x, y, 15.5, 10.5, 'dirt', undefined, 0, 0);
      for (let i = -6; i <= 6; i++) { const sx = x + i * 2.2, sy = y - 9 - (6 - Math.abs(i)) * 0.6; B.line(sx, sy + 3, sx + i * 0.3, sy - 4, 'rock', 5, 1, 0, 0); }
      B.ell(x - 12, y + 3, 6, 5, 'ink', 0); B.ell(x - 12, y + 3, 4.5, 3.8, 'skinB', 4, 0, 0); B.rect(Math.round(x) - 14, Math.round(y) + 1, 2, 2, 'ink', 0, 0, 0); B.rect(Math.round(x) - 18, Math.round(y) + 4, 2, 2, 'ink', 0, 0, 0);
    }
  }
  function drawBadges() {
    const placed = [];
    clumps().forEach((c) => {
      if (c.n < 2 && c.bulk <= st.C) return; if (c.n < 2) return;
      let x = c.cx, y = c.cy; for (let k = 0; k < 6; k++) { if (placed.some((p) => Math.abs(p[0] - x) < 24 && Math.abs(p[1] - y) < 14)) y += 13; else break; }
      placed.push([x, y]);
      const over = c.bulk - st.C, ramp = over <= 0 ? 'sp3' : over <= 2 ? 'gold' : 'red', s = String(c.bulk), w = s.length * 6 + 5;
      B.rect(Math.round(x - w / 2) - 1, Math.round(y) - 7, w + 2, 15, 'ink', 0, 0, 1);
      B.rect(Math.round(x - w / 2), Math.round(y) - 6, w, 13, ramp, 3, 0, 1);
      HD.btext(B, s, x, y - 3, 'white', 5, 'c', 1);
    });
  }
  function drawMouthAndHUD() {
    // mouth: its width is the number the badges are measured against
    const mw = st.C * 13 + 8, mx = MOUTH.x - mw / 2;
    B.rect(mx - 3, 128, mw + 6, 44, 'ink', 0); B.rect(mx, 131, mw, 41, 'deep', 1);
    for (let i = 0; i <= st.C; i++) B.rect(Math.round(mx + 4 + i * 13) - 1, 122, 2, 7, 'cream', 4, 0, 1);      // one tick per unit of bulk the mouth takes
    for (let i = 0; i < st.C; i++) B.rect(Math.round(mx + 4 + i * 13) + 2, 124, 9, 3, 'gold', 5, 0, 1);
    txt('MOUTH ' + st.C, MOUTH.x, 100, 'ink', 'c', 1);
    const lamp = st.feed && st.feed.phase === 'jam';
    B.ell(36, 78, 7, 7, 'ink', 0); B.ell(36, 78, 5.5, 5.5, lamp ? 'red' : 'velvet', lamp && Math.floor(st.t * 6) % 2 ? 5 : 4, 0, 1);
    // truck bed filling with chips
    const fill = clamp(st.chipped / 70, 0, 1), fh = Math.round(fill * 42);
    if (fh > 0) { B.rect(214, 144 - fh, 96, fh, 'straw', 3, 0, 0); B.rect(214, 144 - fh, 96, 2, 'straw', 5, 0, 0); for (let i = 0; i < 6; i++) B.ell(226 + i * 16, 144 - fh, 9, 3, 'straw', 5, 0, 0); }
    B.rect(208, 90, 108, 6, 'ink', 0); B.rect(210, 92, 104, 3, 'wood', 4);
    // HUD
    const tl = clamp(1 - st.t / TL, 0, 1);
    txt('TRUCK', 8, 6, 'white', 'l'); B.rect(46, 5, 106, 11, 'ink', 0, 0, 1); B.rect(48, 7, 102, 7, 'ink', 2, 0, 1); B.rect(48, 7, Math.round(102 * tl), 7, tl > 0.25 ? 'sp1' : 'red', 4, 0, 1);
    txt('FUEL', 166, 6, 'white', 'l'); B.rect(196, 5, 78, 11, 'ink', 0, 0, 1); B.rect(198, 7, 74, 7, 'ink', 2, 0, 1); const fl = clamp(st.fuel / FUEL0, 0, 1); B.rect(198, 7, Math.round(74 * fl), 7, fl > 0.25 ? 'gold' : 'red', 4, 0, 1);
    txt(String(st.score), 352, 6, 'gold', 'r');
    txt('LOAD ' + st.waves + '/' + WAVES.length, 8, 20, 'cream', 'l', 2);
    if (st.busyFlash > 0) txt('BUSY', MOUTH.x, 182, 'red', 'c', 1);
    if (st.banner && st.mode === 'play') { const w = txt(st.banner.txt, 180, 206, st.banner.ramp, 'c', 2); void w; }
    // the hint, one line at a time
    const h = hint(); if (h && !st.over) txt(h, 148, 612, 'white', 'c', 1);      // centred left of the bin (bin starts at x 292, the longest hint ends at 283)
  }
  function hint() {
    const c = clumps(); const big = c.some((q) => q.bulk > st.C);
    if (st.t < 9 && st.feeds === 0) return 'TAP A STICK: IT DRAGS EVERYTHING HOOKED TO IT';
    if (big && st.cuts === 0) return 'OVER THE MOUTH MAY JAM: TAP A KNOT TO UNHOOK';
    if (st.waves >= 2 && st.cuts < 3 && st.t < 40) return 'RED KNOTS TAKE TWO TAPS';
    if (st.items.length && st.lifts === 0) return 'TAP THE GLOVE OR HEDGEHOG TO LIFT IT OUT';
    return '';
  }
  function drawPanel(lines, y0, h, x0, pw) {
    x0 = x0 === undefined ? 40 : x0; pw = pw || 280;
    B.rect(x0, y0 - 2, pw, h + 4, 'ink', 0, 0, 1); B.rect(x0 + 2, y0, pw - 4, h, 'ink', 2, 0, 1); B.rect(x0 + 2, y0, pw - 4, 2, 'gold', 4, 0, 1); B.rect(x0 + 2, y0 + h - 2, pw - 4, 2, 'gold', 2, 0, 1);
    lines.forEach((l) => txt(l.t, 180, y0 + l.y, l.r || 'white', 'c', l.k || 1));
  }
  function render() {
    const sx = st.shake > 0 ? Math.round((fx() - 0.5) * 6) : 0;
    B.R.set(BG.R); B.S.set(BG.S); B.EM.set(BG.EM); B.ID.set(BG.ID); B.top = 0;
    const f = st.feed;
    st.items.forEach((it) => { if (it.lift < 0) drawItem(it); });
    st.br.forEach((b) => { if (!b.feed) drawBranch(b, 0, 0); });
    st.hooks.forEach((h) => { const a = byId(h.a); if (a && !a.feed) drawHook(h, 0, 0); });
    drawBadges();
    st.items.forEach((it) => { if (it.lift < 0) { const r = 15 + Math.floor(st.t * 3) % 3; for (let a = 0; a < 40; a++) if (a % 5 !== 0) B.put(it.x + Math.cos(a / 40 * HD.TAU) * r, it.y + Math.sin(a / 40 * HD.TAU) * r, 'gold', 5, 0, 1); } else drawItem(it); });
    if (f) {
      B.top = MOUTH.y; const jx = f.phase === 'jam' ? Math.sin(st.t * 70) * 2 : 0, jy = f.phase === 'jam' ? Math.cos(st.t * 83) * 1.5 : 0;
      f.ids.forEach((id) => { const b = byId(id); if (b) drawBranch(b, f.ox + jx, f.oy + jy); });
      st.hooks.forEach((h) => { if (f.ids.includes(h.a) && f.ids.includes(h.b)) drawHook(h, f.ox + jx, f.oy + jy); });
      B.top = 0;
    }
    drawMouthAndHUD();
    parts.forEach((p) => B.rect(Math.round(p.x), Math.round(p.y), 3, 3, p.r, p.r === 'dust' ? 4 : 3, 0, 1));
    if (st.mode === 'title') drawPanel([{ t: 'CHIPPER TANGLE', y: 14, r: 'gold', k: 2 }, { t: 'TAP A STICK: ALL HOOKED GO IN', y: 44 }, { t: 'TAP A KNOT: UNHOOK IT', y: 60 }, { t: 'NUMBER OVER THE MOUTH MAY JAM', y: 76 }, { t: 'BEFORE THE TRUCK LEAVES', y: 92 }, { t: 'TAP TO START', y: 116, r: 'gold' }], 250, 138);
    if (st.over) {
      // large light text on the dark panel; the reason wraps to lines of at most 26 characters (size 2)
      const words = String(st.reason).split(' '), rl = []; let cur = '';
      words.forEach((w) => { if (cur && (cur + ' ' + w).length > 26) { rl.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }); if (cur) rl.push(cur);
      let y = 14; const l = [{ t: st.won ? 'YARD CLEAR' : 'ROUND OVER', y, r: st.won ? 'sp3' : 'red', k: 3 }]; y += 30;
      rl.forEach((t) => { l.push({ t, y, r: 'white', k: 2 }); y += 18; }); y += 6;
      l.push({ t: 'SCORE ' + st.score, y, r: 'gold', k: 2 }); y += 22;
      l.push({ t: 'FED ' + st.feeds + '   JAMS ' + st.jams, y, r: 'cream', k: 2 }); y += 22;
      if (st.won) { l.push({ t: 'BONUS ' + st.bonus, y, r: 'cream', k: 2 }); y += 22; }
      y += 6; l.push({ t: 'TAP TO TRY AGAIN', y, r: 'gold', k: 2 });
      drawPanel(l, 230, y + 14 + 6, 20, 320);
    }
    HD.resolve(B, null, o32, { night: false, bg: 0xff3a2a20 });
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0c0a1c'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.drawImage(octx.canvas, sx * K, 0, W * K, H * K);
  }

  // ---------- page, input, tools ----------
  function boot() {
    const root = document.getElementById('game') || document.body; root.innerHTML = '';
    cv = document.createElement('canvas'); ctx = cv.getContext('2d'); root.appendChild(cv);
    const off = document.createElement('canvas'); off.width = W; off.height = H; octx = off.getContext('2d'); img = octx.createImageData(W, H); o32 = new Uint32Array(img.data.buffer);
    function layout() {
      const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * s), cssH = Math.floor(H * s);
      K = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W))); cv.width = W * K; cv.height = H * K; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated'; cv.style.touchAction = 'none';
      const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none';
    }
    layout(); window.addEventListener('resize', layout);
    if (!S.fixed) {
      const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; S.unlockAudio(); });
      cv.addEventListener('pointermove', pos);
      const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    const hasSeed = new URLSearchParams(location.search).has('seed');
    reset(S.fixed || hasSeed ? S.seed : (Date.now() & 0xffff) + 1);
    paintBG();
    function tick() {
      S.input.update();
      if (st.mode === 'title') { if (S.input.pressed) st.mode = 'play'; return; }
      if (st.over) { st.endT += DT; update(DT); if (S.input.pressed && st.endT > 0.8) { const m = st.mode; reset(st.seed + 1); st.mode = m; } return; }
      if (S.input.pressed) tap(S.input.x, S.input.y);
      update(DT);
    }
    S.registerApi({ observe, status, reset: (seed) => { reset(seed); st.mode = 'play'; }, policies: { intended: (o, f) => policy(o, f, 'intended'), greedy: (o, f) => policy(o, f, 'greedy'), single: (o, f) => policy(o, f, 'single') } });
    if (S.fixed) { S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } }; S.ready = true; render(); }
    else {
      let acc = 0, last = performance.now();
      const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= 1000 / 60 && n < 6) { S.frameIndex += 1; tick(); acc -= 1000 / 60; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); };
      S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } }; S.ready = true; requestAnimationFrame(frame);
    }
  }

  function observe() {
    return {
      t: st.t, left: TL - st.t, fuel: st.fuel, C: st.C, busy: !!st.feed, jammed: !!(st.feed && st.feed.phase === 'jam'), over: st.over, step: st.step, score: st.score, waves: st.waves,
      branches: st.br.map((b) => ({ id: b.id, kind: b.kind, bulk: b.bulk, r: KIND[b.kind].r, x1: b.x1, y1: b.y1, x2: b.x2, y2: b.y2, ok: !b.feed && b.drop <= 0.1 })),
      hooks: st.hooks.filter((h) => { const a = byId(h.a); return a && !a.feed; }).map((h) => ({ a: h.a, b: h.b, x: h.x, y: h.y, taps: h.taps, thorn: h.thorn })),
      items: st.items.filter((it) => it.lift < 0).map((it) => ({ kind: it.kind, x: it.x, y: it.y })),
      clumps: clumps().map((c) => ({ ids: c.ids.slice(), bulk: c.bulk, n: c.n, cx: c.cx, cy: c.cy, item: c.item, over: c.bulk > st.C })),
    };
  }
  function status() { return { state: st.over ? (st.won ? 'won' : 'lost') : 'playing', over: st.over, won: st.won, score: st.score, step: st.step, time: st.t, reason: st.reason, fuel: Math.round(st.fuel), feeds: st.feeds, jams: st.jams, cuts: st.cuts, left: st.br.length }; }

  // ---------- the test player ----------
  // intended: lift what hides, feed the biggest tangle the mouth takes, cut the rest down while the chipper works.
  // greedy: always feed the biggest tangle. single: cut everything apart, feed one stick at a time.
  function policy(o, f, mode) {
    if (f % 30 !== 0) return { down: false };
    const a = think(o, mode); return a ? { down: true, x: a.x, y: a.y } : { down: false };
  }
  function think(o, mode) {
    if (o.over) return null;
    if (o.items.length) return { x: o.items[0].x, y: o.items[0].y };
    const byid = {}; o.branches.forEach((b, i) => { byid[b.id] = b; b.i = i; });
    const idle = !o.busy;
    const live = o.clumps.filter((c) => c.ids.every((id) => byid[id] && byid[id].ok));
    const aim = (c) => {      // a point on one of the tangle's sticks that no stick above it, knot or item takes the tap from
      const cand = c.ids.map((id) => byid[id]).sort((p, q) => q.i - p.i);
      for (const b of cand) for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
        const x = b.x1 + (b.x2 - b.x1) * t, y = b.y1 + (b.y2 - b.y1) * t;
        if (o.branches.some((q) => q.i > b.i && q.ok && distSeg(x, y, q) <= q.r + 1)) continue;
        if (o.hooks.some((h) => Math.hypot(x - h.x, y - h.y) < 15)) continue;
        return { x, y };
      }
      const b = cand[0]; return { x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2 };
    };
    const cut = (c) => {      // the hook whose removal leaves the best piece that fits the mouth
      const hs = o.hooks.filter((h) => c.ids.includes(h.a) && c.ids.includes(h.b)); if (!hs.length) return null;
      let best = null, bs = -1e9;
      hs.forEach((h) => {
        const seen = new Set([h.a]), q = [h.a];
        while (q.length) { const x = q.pop(); hs.forEach((g) => { if (g === h) return; const y = g.a === x ? g.b : g.b === x ? g.a : null; if (y !== null && !seen.has(y)) { seen.add(y); q.push(y); } }); }
        let s;
        if (seen.has(h.b)) s = -100 - h.taps * 6;      // not a bridge
        else {
          const sa = [...seen].reduce((u, id) => u + byid[id].bulk, 0), sb = c.bulk - sa, fit = Math.max(sa <= o.C ? sa : 0, sb <= o.C ? sb : 0);
          s = (fit > 0 ? 100 + fit * 5 : 50 - Math.max(sa, sb)) - h.taps * 6;
        }
        if (s > bs) { bs = s; best = h; }
      });
      return best ? { x: best.x, y: best.y } : null;
    };
    const safe = live.filter((c) => !c.item && c.bulk <= o.C).sort((p, q) => q.bulk - p.bulk);
    const oversize = live.filter((c) => !c.item && c.bulk > o.C).sort((p, q) => p.bulk - q.bulk);
    if (mode === 'greedy') { if (!idle) return null; const all = live.filter((c) => !c.item).sort((p, q) => q.bulk - p.bulk); return all.length ? aim(all[0]) : null; }
    if (mode === 'single') {
      if (idle) { const s1 = live.filter((c) => c.n === 1 && !c.item); if (s1.length) return aim(s1[0]); }
      const multi = live.filter((c) => c.n > 1 && !c.item).sort((p, q) => q.bulk - p.bulk);
      for (const c of multi) { const k = cut(c); if (k) return k; }
      return null;
    }
    if (idle && safe.length && (safe[0].bulk >= 4 || !oversize.length)) return aim(safe[0]);
    for (const c of oversize) { const k = cut(c); if (k) return k; }
    if (idle && safe.length) return aim(safe[0]);
    return null;
  }

  boot();
})();
