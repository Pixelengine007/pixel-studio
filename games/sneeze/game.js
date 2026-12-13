// SNEEZE (arcade #27), new 13 Dec 2026 at the arcade quality bar. A village church on a wedding day, seen from the back over a packed
// congregation. A sneeze keeps coming. Hold to sniff (the tickle rises faster); when the AH... AH... starts, keep holding to swallow it
// (MMPH!, a pressure pip, and it soon comes back) or let go and it comes out: fine under the organ, the choir, the applause or the bells,
// a disaster in the quiet: the whole church turns round at once (a life). Three pips and you cannot swallow any more. Five rounds: the
// wedding; so many flowers; the long vows; any objections? (with a hat full of feathers in front of you); the grand wedding.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, AHT = 0.7, DT = 1 / 60;
  // the nave in perspective: the eye 4 m up at the back, vanishing point (VX, VY), metres to world units at depth t = 1
  const VX = 90, VY = 88, KM = 46, EYE = 4;
  const PY = (t, h) => VY + (EYE - h) * KM * t, PX = (t, X) => VX + X * KM * t, KU = (t) => KP * KM * 0.0607 * t;
  const ROWS = [0.42, 0.52, 0.64, 0.79, 0.97], ME = [112, 300];
  const LV = [
    { name: 'THE WEDDING', line: 'LET IT OUT ONLY WHEN IT IS LOUD', rate: 16, pollen: 5.0, segs: [['ORGAN', 3, 1], ['WELCOME', 3, 0], ['HYMN', 3, 1], ['THE VOWS', 4, 0], ['THE KISS', 3, 1]] },
    { name: 'SO MANY FLOWERS', line: 'THE POLLEN FINDS YOU', rate: 17, pollen: 2.6, segs: [['ORGAN', 3, 1], ['READING', 3, 0], ['CHOIR', 3, 1], ['THE VOWS', 4, 0], ['APPLAUSE', 3, 1]] },
    { name: 'THE LONG VOWS', line: 'HOLD IT IN, BUT NOT FOREVER', rate: 18, pollen: 3.4, segs: [['ORGAN', 3, 1], ['WELCOME', 2.5, 0], ['HYMN', 3, 1], ['THE LONG VOWS', 5.5, 0], ['THE KISS', 2.5, 1], ['SERMON', 3, 0]] },
    { name: 'ANY OBJECTIONS?', line: 'AND A HAT FULL OF FEATHERS', rate: 18, pollen: 3.4, feather: true, segs: [['ORGAN', 3, 1], ['READING', 3, 0], ['ANY OBJECTIONS?', 2.5, 0], ['CHOIR', 3, 1], ['THE VOWS', 4, 0], ['BELLS', 3, 1]] },
    { name: 'THE GRAND WEDDING', line: 'EVERYTHING AT ONCE', rate: 20, pollen: 2.8, feather: true, segs: [['ORGAN', 2.5, 1], ['WELCOME', 2.5, 0], ['HYMN', 2.5, 1], ['READING', 3, 0], ['CHOIR', 2.5, 1], ['THE VOWS', 5, 0], ['THE KISS', 2.5, 1]] },
  ];
  LV.forEach((L) => { L.goal = L.segs.length; L.dur = L.segs.reduce((a, q) => a + q[1], 0); L.time = Math.ceil(L.dur + 4); });
  const FLW = [['#ff8ab0', 'white', '#ff5a8a'], ['#f4c83a', 'white', '#ff9a3a'], ['#5a9ae8', 'white', '#3a6ad0'], ['#c06ae0', '#ffb0e8', '#8a3ad0'], ['#e8303e', '#f4c83a', '#c8202e']];
  S.defineSfx('organ', [{ type: 'triangle', f0: 196, f1: 196, at: 0, dur: 1.1, vol: 0.05 }, { type: 'triangle', f0: 247, f1: 247, at: 0, dur: 1.1, vol: 0.04 }, { type: 'triangle', f0: 294, f1: 294, at: 0, dur: 1.1, vol: 0.035 }, { type: 'triangle', f0: 392, f1: 392, at: 0.02, dur: 1.0, vol: 0.025 }]);
  S.defineSfx('choir', [{ type: 'triangle', f0: 262, f1: 266, at: 0, dur: 1.0, vol: 0.035, att: 0.15 }, { type: 'triangle', f0: 330, f1: 334, at: 0, dur: 1.0, vol: 0.03, att: 0.15 }, { type: 'triangle', f0: 392, f1: 396, at: 0, dur: 1.0, vol: 0.03, att: 0.15 }, { type: 'triangle', f0: 523, f1: 527, at: 0.05, dur: 0.9, vol: 0.015, att: 0.2 }]);
  S.defineSfx('clap', [0, 0.06, 0.13, 0.19, 0.27, 0.33, 0.4, 0.47].map((at, i) => ({ type: 'noise', at, dur: 0.035, vol: 0.05 + (i % 3) * 0.015, bp: 1500 + (i % 4) * 400, q: 1.2 })));
  S.defineSfx('bells', [{ type: 'triangle', f0: 880, f1: 880, at: 0, dur: 1.1, vol: 0.05 }, { type: 'triangle', f0: 1320, f1: 1320, at: 0, dur: 0.7, vol: 0.02 }, { type: 'triangle', f0: 659, f1: 659, at: 0.5, dur: 1.0, vol: 0.045 }]);
  S.defineSfx('sniff', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.05, bp: 3000, q: 1.5 }]);
  S.defineSfx('ah', [{ type: 'triangle', f0: 300, f1: 420, at: 0, dur: 0.25, vol: 0.07 }, { type: 'triangle', f0: 340, f1: 480, at: 0.35, dur: 0.25, vol: 0.07 }]);
  S.defineSfx('choo', [{ type: 'noise', at: 0, dur: 0.25, vol: 0.22, bp: 2600, q: 0.8, att: 0.005 }, { type: 'triangle', f0: 500, f1: 200, at: 0, dur: 0.2, vol: 0.09 }]);
  S.defineSfx('mmph', [{ type: 'triangle', f0: 180, f1: 140, at: 0, dur: 0.18, vol: 0.09 }, { type: 'noise', at: 0, dur: 0.08, vol: 0.06, bp: 600, q: 1 }]);
  S.defineSfx('gasp', [{ type: 'noise', at: 0.05, dur: 0.3, vol: 0.1, bp: 1800, q: 0.6, att: 0.05 }, { type: 'noise', at: 0.3, dur: 0.8, vol: 0.08, bp: 4200, q: 0.8, att: 0.1 }]);

  // ---------- the cast ----------
  const SKINS = ['#f0c8a0', '#e8b08a', '#c88a5a', '#a86a42', '#6a3a22', '#f4d4b4', '#d8a07a'];
  const HAIRS = [['ink', 1], ['wood', 1], ['wood', 2], ['straw', 3], ['#c85a2a', 3], ['white', 4], ['#5a3a2a', 2], ['ink', 2]];
  const DRESS = ['#ff8ab0', '#3ab0a0', '#f4c83a', '#b06ad0', '#5a8ad0', '#ff7a3a', '#e8303e', '#3ac87a', '#ff5a8a', '#8ad0f0', '#c8e050'];
  const SUIT = ['#2a3a5a', '#3a3a4a', '#6a4a32', '#4a5a8a', '#2a4a3a', '#7a7a8a', '#5a2a3a'];
  const IRIS = ['sp1', 'wood', 'rock'];
  function guestSpec(i) {
    const h = (k) => HD.hash(i * 13 + k, 29), pick = (a, k) => a[Math.min(a.length - 1, Math.floor(h(k) * a.length))];
    const woman = h(1) < 0.56, kid = h(2) < 0.1, skin = pick(SKINS, 3), hair = pick(HAIRS, 4); let sp;
    if (woman) { sp = { skin, hair, hairStyle: kid ? 'pigtails' : pick(['bun', 'long', 'bob', 'curls', 'bun'], 5), top: h(6) < 0.65 ? 'dress' : 'blouse', c: [pick(DRESS, 7), 3], iris: pick(IRIS, 8) };
      const hk = h(9); if (!kid && hk < 0.34) { sp.hat = 'bigHat'; sp.hc = [pick(DRESS, 10), 4]; sp.band = pick(DRESS, 11); } else if (!kid && hk < 0.46) { sp.hat = 'boater'; sp.hc = ['#e8d090', 4]; sp.band = pick(DRESS, 12); } }
    else sp = { skin, hair, hairStyle: kid ? 'short' : pick(['short', 'slick', 'curls', 'short', 'bald'], 5), top: 'jacket', c: [pick(SUIT, 7), h(6) < 0.5 ? 2 : 3], neck: h(8) < 0.6 ? 'tie' : 'bow', acc: pick(DRESS, 9), iris: pick(IRIS, 10), tache: !kid && h(11) < 0.18 };
    if (kid) sp.bh = 0.8; if (sp.hairStyle === 'bald') sp.hair = ['white', 3];
    return sp;
  }
  const FEATHER = { skin: '#f0c8a0', hair: ['#5a3a2a', 2], hairStyle: 'bun', top: 'dress', c: ['#8a3ad0', 3], hat: 'bigHat', hc: ['#c83ae0', 3], band: '#f4c83a', iris: 'wood' };
  const YOU = { skin: '#f0c8a0', hair: ['#c8783a', 3], hairStyle: 'curls', top: 'jacket', c: ['#8a8a9a', 3], c2: ['#6a6a7a', 2], neck: 'bow', acc: '#ff6ab0', iris: 'sp1' };
  const GROOM = { skin: '#c88a5a', hair: ['ink', 1], hairStyle: 'short', top: 'jacket', c: ['#2a3a6a', 2], neck: 'tie', acc: '#f4c83a', bottom: 'trousers', bc: ['#2a3a6a', 2], iris: 'wood' };
  const BRIDE = { skin: '#f0c8a0', hair: ['straw', 3], hairStyle: 'bun', top: 'dress', c: ['white', 5], iris: 'sp1' };
  const PRIEST = { skin: '#e8b08a', hair: ['white', 4], hairStyle: 'bald', top: 'whites', c: ['white', 4], c2: ['gold', 4], neck: 'collar', iris: 'wood' };
  const CHOIR = [0, 1, 2].map((k) => ({ skin: SKINS[(k * 3 + 1) % SKINS.length], hair: HAIRS[(k * 2 + 1) % HAIRS.length], hairStyle: ['short', 'bun', 'curls'][k], top: 'whites', c: ['white', 5], c2: ['#c8302a', 3], neck: 'collar', iris: 'wood' }));
  const READER = { skin: '#a86a42', hair: ['ink', 1], hairStyle: 'bob', top: 'blouse', c: ['#3ab0a0', 3], iris: 'wood' };
  // every seat in the five rows in front of you: the same guests all day
  const SEATS = [];
  ROWS.forEach((t, ri) => [-1, 1].forEach((sd) => { const row = []; for (let k = 0; k < 7; k++) { const X = 1.05 + 0.62 * k, x = PX(t, sd * X); if (X > 4.5 || x < -10 || x > WW + 10) break; row.push({ ri, t, sd, k, x, X }); } row.reverse().forEach((q) => SEATS.push(q)); }));
  SEATS.forEach((q, i) => { q.i = i; q.spec = guestSpec(i); q.K = KU(q.t) * (q.spec.bh ? 0.92 : 1); q.pt = PY(q.t, 0.95); q.feet = q.pt + 6.2 * q.K * (q.spec.bh || 1); q.head = q.feet - 24.2 * q.K / KP * (q.spec.bh || 1); q.ex = HD.hash(i, 41) < 0.5 ? 'angry' : HD.hash(i, 41) < 0.76 ? 'worry' : 'fear'; q.shh = HD.hash(i, 43) < 0.3; });
  const FSEAT = SEATS.find((q) => q.ri === 4 && q.sd < 0 && q.k === 0), KID = SEATS.find((q) => q.spec.bh && q.ri >= 2) || SEATS.find((q) => q.ri === 3);
  if (FSEAT) FSEAT.spec = FEATHER;

  let held = false; const PORT = {};
  // the church without flowers and the two crowds (from behind, turned round), made once a page: a new round only copies them
  let BASE = null, LBACK = null, LFRONT = null;
  const over = (d, src) => { const R = src.R, n = R.length, dR = d.R, dS = d.S, dE = d.EM, dI = d.ID, sS = src.S, sE = src.EM, sI = src.ID; for (let i = 0; i < n; i++) if (R[i] >= 0) { dR[i] = R[i]; dS[i] = sS[i]; dE[i] = sE[i]; dI[i] = sI[i]; } };
  function layers(s) { if (BASE && BASE.s === s) return; const mk = () => HD.Buf(Math.ceil(WW * s), Math.ceil(WH * s), true);
    BASE = mk(); BASE.s = s; churchBase(HD.kit(BASE, 0, 0, s), BASE); LBACK = mk(); guests(HD.kit(LBACK, 0, 0, s), LBACK, false); LFRONT = mk(); guests(HD.kit(LFRONT, 0, 0, s), LFRONT, true); }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the ceremony and the sneeze as plain steps, shared by the game and the bot ----------
  const rnd = (st) => { st.r = (st.r * 1103515245 + 12345) & 0x7fffffff; return st.r / 0x7fffffff; };
  function step(st, L, inp, ev) {
    if (st.done) return; st.t += DT; st.segT += DT; let seg = L.segs[st.seg];
    if (st.segT >= seg[1]) { st.segT -= seg[1]; st.seg += 1; ev && ev.push('seg'); if (st.seg >= L.segs.length) { st.seg = L.segs.length - 1; st.done = true; return; } seg = L.segs[st.seg]; }
    st.presT += DT; if (st.pres > 0 && st.presT >= 9) { st.pres -= 1; st.presT = 0; } st.turnT -= DT; st.relief -= DT; st.sneezeT -= DT;
    if (st.t >= st.nextP) { const k = 1 + Math.floor(rnd(st) * 4), sd = rnd(st) < 0.5 ? -1 : 1; st.puffs.push({ k, sd, u: 0 }); st.nextP = st.t + L.pollen * (0.7 + 0.6 * rnd(st)); }
    st.puffs.forEach((p) => { p.u += DT / 1.6; if (p.u >= 1 && !p.hit) { p.hit = true; st.tickle = Math.min(100, st.tickle + 18); ev && ev.push('pollen'); } }); st.puffs = st.puffs.filter((p) => p.u < 1.1);
    if (L.feather) { const k = Math.floor(st.t / 3.1); if (k !== st.fk) { st.fk = k; if (k > 0) { st.tickle = Math.min(100, st.tickle + 12); ev && ev.push('feather'); } } }
    if (st.mode === 'calm') { st.tickle += (L.rate + (inp.hold ? 60 : 0)) * DT; if (st.tickle >= 100) { st.tickle = 100; st.mode = 'ah'; st.ahT = 0; ev && ev.push('ah'); } }
    else if (st.mode === 'ah') { st.ahT += DT; if (st.ahT >= AHT) { st.mode = 'calm';
      if (inp.hold && st.pres < 3) { st.tickle = 50; st.pres += 1; st.presT = 0; st.mm += 1; ev && ev.push('mmph'); }
      else { st.tickle = 0; st.pres = 0; st.sneezeT = 0.45; if (seg[2]) { st.relief = 1.2; ev && ev.push('safe'); } else { st.turnT = 1.8; ev && ev.push('oops'); } } } }
  }
  const fresh = (seed) => ({ t: 0, r: seed, seg: 0, segT: 0, done: false, mode: 'calm', tickle: 0, ahT: 0, pres: 0, presT: 0, mm: 0, turnT: 0, relief: 0, sneezeT: 0, puffs: [], nextP: 1.2, fk: 0 });

  // light falling in: every pixel inside the polygon one step brighter (glowing pixels keep theirs)
  function brighten(b, g, pts, k) { const P = pts.map(([x, y]) => [g.X(x), g.Y(y)]), ya = Math.max(0, Math.floor(Math.min(...P.map((q) => q[1])))), yb = Math.min(b.H, Math.ceil(Math.max(...P.map((q) => q[1]))));
    for (let y = ya; y < yb; y++) { const yc = y + 0.5, xs = []; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; if ((a[1] <= yc) !== (c[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (c[1] - a[1]) * (c[0] - a[0])); } xs.sort((u, v) => u - v);
      for (let j = 0; j + 1 < xs.length; j += 2) { const xa = Math.max(0, Math.round(xs[j])), xb = Math.min(b.W, Math.round(xs[j + 1])); for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1) b.S[i] = Math.max(0, Math.min(5, b.S[i] + k)); } } }
  // the pointed chancel arch as a polygon
  const ARCH = (() => { const pts = [[44.5, 156], [44.5, 75.9]], R = 60; for (let k = 1; k <= 12; k++) { const x = 44.5 + 45.5 * k / 12; pts.push([x, 75.9 - Math.sqrt(R * R - (x - 104.5) ** 2)]); } for (let k = 11; k >= 0; k--) { const x = 135.5 - 45.5 * k / 12; pts.push([x, 75.9 - Math.sqrt(R * R - (x - 75.5) ** 2)]); } pts.push([135.5, 156]); return pts; })();
  const posy = (g, x, y, r, fl) => { g.ell(x, y + r * 0.6, r * 1.3, r * 0.8, '#3a8a3a', 3); for (let q = 0; q < 7; q++) { const a = q * 2.4, d = q ? r * 0.75 : 0; g.ell(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, r * 0.55, r * 0.5, q % 3 === 1 ? fl[1] : fl[0], (px, py) => (g.wy(py) < y + Math.sin(a) * d * 0.7 - r * 0.15 ? 5 : 4)); } };

  // ---------- the church, painted once a round ----------
  function churchBase(g, b) {
    // the nave's front wall: honey stone blocks
    g.rect(0, 0, WW, 160, '#d0965a', (px, py) => { const x = g.wx(px), y = g.wy(py), row = Math.floor(y / 6.2), xo = x + (row % 2) * 6.5, j = ((xo % 13) + 13) % 13, v = HD.hash(row * 31 + Math.floor(xo / 13), 5); return y - row * 6.2 < 0.7 || j < 0.7 ? 2 : v < 0.25 ? 2 : v > 0.82 ? 4 : 3; });
    // the side walls running toward you, in shadow, each with a tall window
    [-1, 1].forEach((sd) => { const xj = PX(0.33, sd * 5), xe = sd < 0 ? 0 : WW, te = Math.abs((xe - VX) / (5 * KM));
      g.poly([[xj, 0], [xj, PY(0.33, 0)], [xe, PY(te, 0)], [xe, 0]], '#b8784a', (px, py) => { const x = g.wx(px), y = g.wy(py), t = Math.abs((x - VX) / (5 * KM)), h = EYE - (y - VY) / (KM * t); return ((h % 0.42) + 0.42) % 0.42 < 0.035 ? 1 : 2; });
      const t1 = 0.345, t2 = 0.372, h1 = 2.4, h2 = 6.4, wp = [[PX(t1, sd * 5), PY(t1, h2)], [PX(t2, sd * 5), PY(t2, h2)], [PX(t2, sd * 5), PY(t2, h1)], [PX(t1, sd * 5), PY(t1, h1)]];
      g.poly(wp.map(([x, y]) => [x - sd * 1, y]), '#6a4a3a', 1); g.poly(wp, sd < 0 ? '#5a8ae8' : '#e85a8a', (px, py) => { const y = g.wy(py), q = Math.floor(y / 5); return (y % 5) < 0.6 ? 1 : (q % 3 === 0 ? 5 : 4); }, 0, 1);
      // the column where the side wall meets the front
      const cw = 0.7 * KM * 0.33, cx = xj - cw / 2; g.rect(cx, 0, cw, PY(0.33, 0) - 0, '#e0b888', (px) => { const q = (g.wx(px) - cx) / cw; return q < 0.15 ? 3 : q < 0.5 ? 5 : q < 0.8 ? 4 : 2; });
      g.rect(cx - 1.2, PY(0.33, 0) - 4, cw + 2.4, 4, '#e0b888', 3); g.rect(cx - 1.2, 54, cw + 2.4, 3, '#e0b888', 4); });
    // the chancel arch: through it the apse, its blue vault with gold stars, the rose window, lancets, the altar
    g.poly(ARCH.map(([x, y]) => [x + (x < 90 ? -4.5 : 4.5), y - 4]), '#e8c8a0', (px, py) => { const x = g.wx(px); return x < 90 ? 4 : 3; });
    g.poly(ARCH, '#c87a5a', (px, py) => { const x = g.wx(px), y = g.wy(py), e = Math.abs(x - 90) / 45.5; return y < 47 ? 1 : e > 0.8 ? 2 : 3; });
    g.poly([[51.9, 47]].concat(ARCH.filter(([, y]) => y < 47), [[128.1, 47]]), '#2a4ab0', (px, py) => { const x = g.wx(px), y = g.wy(py); return Math.abs(x - 90) > 34 ? 2 : y < 30 ? 2 : 3; });
    for (let k = 0; k < 30; k++) { const x = 52 + HD.hash(k, 61) * 76, y = 22 + HD.hash(k, 63) * 22, inA = y > 75.9 - Math.sqrt(Math.max(0, 3600 - (x - (x < 90 ? 104.5 : 75.5)) ** 2)) + 2.5; if (inA) { g.rect(x - 0.9, y - 0.25, 1.8, 0.5, 'gold', 5, 0, 1); g.rect(x - 0.25, y - 0.9, 0.5, 1.8, 'gold', 5, 0, 1); } }
    g.rect(44.5, 46, 91, 2.2, 'gold', (px, py) => (g.wy(py) < 47 ? 5 : 3));
    // the rose window
    { const cx = 90, cy = 60, R = 16.5; g.ell(cx, cy, R + 2.4, R + 2.4, '#e8c8a0', 4); for (let k = 0; k < 12; k++) { const a0 = k / 12 * TAU, a1 = (k + 1) / 12 * TAU, col = ['#e8303e', '#3a6ad0', '#f4c83a', '#3ab07a'][k % 4]; g.poly([[cx, cy], [cx + Math.cos(a0) * R, cy + Math.sin(a0) * R], [cx + Math.cos(a1) * R, cy + Math.sin(a1) * R]], col, (px, py) => (Math.hypot(g.wx(px) - cx, g.wy(py) - cy) > R * 0.78 ? 5 : 4), 0, 1); }
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.line(cx + Math.cos(a) * R * 0.45, cy + Math.sin(a) * R * 0.45, cx + Math.cos(a) * R, cy + Math.sin(a) * R, '#6a4a3a', 1, 0.9); }
      g.ell(cx, cy, R * 0.48, R * 0.48, '#6a4a3a', 1); g.ell(cx, cy, R * 0.42, R * 0.42, '#5a8ae8', 5, 0, 1); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.26; g.ell(cx + Math.cos(a) * R * 0.25, cy + Math.sin(a) * R * 0.25, 1.6, 1.6, '#ff5a8a', 5, 0, 1); } g.ell(cx, cy, 2.4, 2.4, '#f4c83a', 5, 0, 1); }
    // two lancets beside it
    [-1, 1].forEach((sd) => { const x = 90 + sd * 27, y0 = 74, y1 = 112, w = 8; g.rect(x - w / 2 - 1.5, y0 - 1.5, w + 3, y1 - y0 + 3, '#e8c8a0', 4); g.ell(x, y0, w / 2 + 1.5, w / 2 + 1.5, '#e8c8a0', 4);
      g.rect(x - w / 2, y0, w, y1 - y0, sd < 0 ? '#3ab07a' : '#f4c83a', (px, py) => { const y = g.wy(py); return (y % 6) < 0.7 ? 1 : 4; }, 0, 1); g.ell(x, y0, w / 2, w / 2, '#e8303e', 5, 0, 1); g.rect(x - 0.4, y0, 0.8, y1 - y0, '#6a4a3a', 1); });
    // the chancel floor, the altar, candlesticks, the choir stalls, the lectern and the steps
    g.poly([[44.5, PY(0.28, 0.5)], [135.5, PY(0.28, 0.5)], [135.5, PY(0.33, 0.5)], [44.5, PY(0.33, 0.5)]], '#e8d8c0', (px, py) => (((Math.floor(g.wx(px) / 6) + Math.floor(g.wy(py) / 2.6)) % 2) ? 4 : 3));
    g.poly([[PX(0.28, -0.55), PY(0.28, 0.5)], [PX(0.28, 0.55), PY(0.28, 0.5)], [PX(0.36, 0.55), PY(0.36, 0)], [PX(0.36, -0.55), PY(0.36, 0)]], '#c8302a', 3);
    { const t = 0.29, x0 = PX(t, -0.95), x1 = PX(t, 0.95), yT = PY(t, 1.45), yB = PY(t, 0.5); g.rect(x0, yT, x1 - x0, yB - yT, 'white', (px, py) => (g.wy(py) < yT + 1.2 ? 5 : 4)); g.rect(x0 + 4, yT + 3, x1 - x0 - 8, yB - yT - 4, 'gold', (px, py) => { const x = g.wx(px); return (Math.floor(x / 2) % 2) ? 3 : 4; }); g.rect(x0 - 0.8, yT, x1 - x0 + 1.6, 1.4, 'white', 5);
      [-0.62, 0.62].forEach((X) => { const x = PX(t, X); g.rect(x - 0.7, yT - 12, 1.4, 12, 'cream', 5); g.rect(x - 1.6, yT - 1.6, 3.2, 1.6, 'gold', 4); }); }
    { const t = 0.3, x0 = PX(t, 1.55), x1 = PX(t, 3.1), yT = PY(t, 1.4), yB = PY(t, 0.5); g.rect(x0, yT, x1 - x0, yB - yT, '#8a5a32', (px, py) => (g.wy(py) < yT + 1.3 ? 4 : (Math.floor(g.wx(px) / 3.5) % 2 ? 2 : 3))); }
    { const t = 0.32, x = PX(t, -2.2), yT = PY(t, 1.22), yB = PY(t, 0.5); g.rect(x - 1, yT, 2, yB - yT, '#8a5a32', 3); g.poly([[x - 6.5, yT + 1.5], [x + 6.5, yT + 1.5], [x + 5.5, yT - 2], [x - 5.5, yT - 2]], '#8a5a32', 4); g.rect(x - 4, yT - 3.4, 8, 1.6, 'white', 5); g.rect(x - 4, yT - 3.4, 8, 0.6, '#c8302a', 3); g.rect(x - 4, yB - 1.2, 8, 1.2, '#8a5a32', 2); }
    [[0.33, 0.5, 0.345, 0.33], [0.345, 0.33, 0.36, 0.17]].forEach(([ta, ha, tb2, hb]) => { g.poly([[PX(ta, -3), PY(ta, ha)], [PX(ta, 3), PY(ta, ha)], [PX(ta, 3), PY(ta, hb)], [PX(ta, -3), PY(ta, hb)]], '#e8d8c0', 2); g.poly([[PX(ta, -3), PY(ta, hb)], [PX(ta, 3), PY(ta, hb)], [PX(tb2, 3), PY(tb2, hb)], [PX(tb2, -3), PY(tb2, hb)]], '#e8d8c0', 4); });
    g.poly([[PX(0.36, -3), PY(0.36, 0.17)], [PX(0.36, 3), PY(0.36, 0.17)], [PX(0.36, 3), PY(0.36, 0)], [PX(0.36, -3), PY(0.36, 0)]], '#e8d8c0', 2);
    g.poly([[PX(0.33, -0.55), PY(0.33, 0.5)], [PX(0.33, 0.55), PY(0.33, 0.5)], [PX(0.36, 0.55), PY(0.36, 0)], [PX(0.36, -0.55), PY(0.36, 0)]], '#c8302a', (px, py) => { const y = g.wy(py); return [PY(0.33, 0.33), PY(0.345, 0.33), PY(0.345, 0.17), PY(0.36, 0.17)].some((q) => Math.abs(y - q) < 0.7) ? 2 : 3; });
    // light from the rose window falling on the steps in colours
    for (let k = 0; k < 9; k++) { const x = 76 + HD.hash(k, 71) * 28, y = 140 + HD.hash(k, 73) * 13, col = ['#ff6a7a', '#7aa8ff', '#ffe07a', '#7ae0a8'][k % 4]; g.ell(x, y, 2.2, 1, col, 4, 0, 1); }
    // the organ case on the right, a hymn board and candle sconces on the left
    { const x0 = 140, x1 = 162, yT = 62, yB = 128; g.rect(x0 - 2, yT - 4, x1 - x0 + 4, yB - yT + 4, '#6a3a22', (px, py) => (g.wy(py) < yT - 2 ? 4 : 2)); g.poly([[x0 - 3, yT - 4], [x1 + 3, yT - 4], [(x0 + x1) / 2, yT - 12]], '#6a3a22', 3);
      for (let k = 0; k < 7; k++) { const x = x0 + 1 + k * 3, h = 52 - Math.abs(k - 3) * 7, y = yB - 12 - h; g.rect(x, y, 2.4, h, 'gold', (px) => { const q = (g.wx(px) - x) / 2.4; return q < 0.3 ? 5 : q < 0.65 ? 4 : 2; }); g.poly([[x, y + h - 6], [x + 2.4, y + h - 6], [x + 1.2, y + h - 4]], '#3a1806', 0); g.ell(x + 1.2, y, 1.2, 0.5, 'gold', 5); }
      g.rect(x0 - 2, yB - 12, x1 - x0 + 4, 12, '#6a3a22', (px, py) => (g.wy(py) < yB - 11 ? 4 : 3)); }
    { const x0 = 20, y0 = 84; g.rect(x0, y0, 18, 22, '#3a2214', 2); g.rect(x0 + 1, y0 + 1, 16, 20, '#4a2a18', 3); ['27', '114', '305'].forEach((n, k) => HD.btext(b, n, g.X(x0 + 9), g.Y(y0 + 3 + k * 6), 'gold', 5, 'c')); }
    { const x = 30, y = 70; g.rect(x - 0.6, y, 1.2, 6, 'gold', 4); g.rect(x - 2.4, y + 5, 4.8, 1.2, 'gold', 3); g.rect(x - 0.6, y - 5, 1.2, 5, 'cream', 5); }
    // the nave floor: stone flags in perspective, the red carpet up the aisle
    g.rect(0, PY(0.33, 0), WW, 268 - PY(0.33, 0), '#c8a888', (px, py) => { const x = g.wx(px), y = g.wy(py), t = Math.max(0.05, (y - VY) / (EYE * KM)), X = (x - VX) / (KM * t), dep = 4 / t;
      if (Math.abs(X) < 0.55) { const e = Math.abs(X) > 0.47; return e ? 4 : ((dep * 1.4) % 1 < 0.08 ? 2 : 3); }
      const u = X / 0.75, v = dep / 0.75, jw = 0.06 / t + 0.02, fu = ((u % 1) + 1) % 1, fv = ((v % 1) + 1) % 1; if (fu < jw * 0.6 || fv < jw * 0.4) return 1; return HD.hash(Math.floor(u) * 17 + Math.floor(v), 9) < 0.35 ? 2 : HD.hash(Math.floor(u) * 17 + Math.floor(v), 9) > 0.85 ? 4 : 3; });
    // the carpet coloured: drawn again in red over the floor's stripe
    g.poly([[PX(0.33, -0.55), PY(0.36, 0)], [PX(0.33, 0.55), PY(0.36, 0)], [PX(1.3, 0.55), PY(1.3, 0)], [PX(1.3, -0.55), PY(1.3, 0)]], '#c8302a', (px, py) => { const x = g.wx(px), y = g.wy(py), t = Math.max(0.05, (y - VY) / (EYE * KM)), X = Math.abs((x - VX) / (KM * t)); return X > 0.47 ? 4 : (((4 / t) * 1.4) % 1 < 0.08 ? 2 : 3); });
    g.poly([[PX(0.36, -0.55), PY(0.36, 0)], [PX(0.36, -0.47), PY(0.36, 0)], [PX(1.3, -0.47), PY(1.3, 0)], [PX(1.3, -0.55), PY(1.3, 0)]], 'gold', 4); g.poly([[PX(0.36, 0.47), PY(0.36, 0)], [PX(0.36, 0.55), PY(0.36, 0)], [PX(1.3, 0.55), PY(1.3, 0)], [PX(1.3, 0.47), PY(1.3, 0)]], 'gold', 4);
  }
  // the guests from behind (or all turned round), each row with its pew back, the end post and a posy on it
  function guests(g, b, turned) {
    for (let ri = 0; ri < ROWS.length; ri++) { const t = ROWS[ri], yT = PY(t, 0.95), yR = PY(t, 0.87), yB = PY(t, 0.45);
      SEATS.forEach((q) => { if (q.ri !== ri) return; const sp = q.spec, side = q.x < ME[0] ? 1 : -1;
        b.clip = Math.round(g.Y(yT)); PP.draw(b, g.X(q.x), g.Y(q.feet), sp, { K: q.K, id: 10 + q.i, expr: turned ? q.ex : 'calm', look: turned ? clamp((ME[0] - q.x) / 50, -1, 1) * 0.7 : 0, side: turned ? side : q.sd, back: !turned, arms: turned && q.shh ? (side > 0 ? [[2.5, 2.7], [0.3, 0.5]] : [[0.3, 0.5], [2.5, 2.7]]) : [[0.25, 0.5], [0.25, 0.5]] }); b.clip = 0; });
      [-1, 1].forEach((sd) => { const xa = PX(t, sd * 0.75), xb = sd < 0 ? -2 : WW + 2, x0 = Math.min(xa, xb), w = Math.abs(xb - xa);
        g.rect(x0, yR, w, yB - yR, '#9a6438', (px) => { const X = Math.abs((g.wx(px) - VX) / (KM * t)) - 0.75, f = ((X / 0.55) % 1 + 1) % 1; return f < 0.05 ? 1 : 2; });
        g.rect(x0, yT, w, yR - yT, '#9a6438', (px, py) => { const q = (g.wy(py) - yT) / Math.max(0.5, yR - yT); return q < 0.3 ? 5 : q < 0.65 ? 4 : 3; });
        const pw = Math.max(1.2, 0.12 * KM * t), ex = sd < 0 ? xa - pw : xa, yE = PY(t, 1.1); g.rect(ex, yE, pw, yB - yE, '#9a6438', (px) => ((g.wx(px) - ex) / pw < 0.45 ? 4 : 3)); g.ell(ex + pw / 2, yE, pw * 0.75, pw * 0.55, '#9a6438', 5);
      }); }
    // the ledge in front of you: the back of your own pew, hymn books in its rack
    g.rect(0, 266, WW, 6, '#7a4a28', (px, py) => { const q = (g.wy(py) - 266) / 6; return q < 0.25 ? 5 : q < 0.55 ? 4 : 3; }); g.rect(0, 272, WW, WH - 272, '#7a4a28', (px) => ((g.wx(px) % 24) < 0.9 ? 1 : 2));
    [[94, '#8a1a2a'], [99, '#1a5a3a'], [104, '#8a1a2a']].forEach(([x, c]) => { g.rect(x, 256, 4.4, 10, c, (px) => ((g.wx(px) - x) / 4.4 < 0.35 ? 4 : 3)); g.rect(x, 258, 4.4, 0.8, 'gold', 4); g.rect(x, 262, 4.4, 0.8, 'gold', 4); });
  }

  // what changes with the round: the flowers (on the stands, the arch and every pew end) and the sun over everything
  function flowers(g, b, fl) {
    // big flower stands at the corners of the steps, garlands on the arch
    [-1, 1].forEach((sd) => { const x = PX(0.335, sd * 2.7), y = PY(0.335, 1.6); g.rect(x - 0.7, y, 1.4, PY(0.335, 0.33) - y, 'gold', 3); posy(g, x, y - 2, 5.2, fl); posy(g, x + sd * 3, y + 2, 3.4, fl); });
    for (let k = 0; k < 7; k++) { const u0 = k / 7, u1 = (k + 1) / 7, a = ARCH[1 + Math.round(u0 * 24)] || ARCH[1], c = ARCH[1 + Math.round(u1 * 24)] || ARCH[25]; const mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2 + 5;
      for (let q = 0; q <= 8; q++) { const u = q / 8, x = (1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mx + u * u * c[0], y = (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * c[1]; g.ell(x, y - 2, 1.7, 1.4, '#3a8a3a', q % 2 ? 3 : 4); if (q % 4 === 2) g.ell(x, y - 2.2, 1.4, 1.3, fl[q % 8 === 2 ? 0 : 1], 5); } }
  }
  function finish(g, b, fl) {
    ROWS.forEach((t) => [-1, 1].forEach((sd) => { const px0 = PX(t, sd * 0.72), py0 = PY(t, 0.84), r = 0.12 * KM * t, rw = Math.max(0.5, r * 0.18); g.line(px0, py0 + r * 0.6, px0 - r * 0.5, py0 + r * 2.1, fl[2], 4, rw); g.line(px0, py0 + r * 0.6, px0 + r * 0.45, py0 + r * 1.9, fl[2], 3, rw); g.ell(px0 - r * 0.45, py0 + r * 0.55, r * 0.42, r * 0.3, fl[2], 4); g.ell(px0 + r * 0.45, py0 + r * 0.55, r * 0.42, r * 0.3, fl[2], 3); posy(g, px0, py0, r, fl); }));
    // the sun through the high windows on the left
    brighten(b, g, [[0, 18], [14, 18], [112, 266], [80, 266]], 1); brighten(b, g, [[24, 8], [32, 8], [150, 266], [134, 266]], 1);
  }
  // your face in its frame: what the sneeze is doing to you
  function portrait(G, st) {
    const ah = st.mode === 'ah', red = ah && held, pr = st.pres, state = st.sneezeT > 0 ? 'choo' : st.turnT > 0 ? 'oops' : st.relief > 0 ? 'phew' : red ? 'strain' : ah ? 'ah' : st.tickle > 55 ? 'itch' : 'calm', bob = Math.floor(G.t * 4) % 2, key = state + pr + bob;
    if (PORT[key]) return PORT[key]; if (typeof document === 'undefined') return null;
    const PW = 84, PH = 84, b = HD.Buf(PW, PH); HD.clear(b); for (let y = 0; y < PH; y++) b.rect(0, y, PW, 1, '#d8a868', y < 30 ? 4 : y < 60 ? 3 : 2);
    for (let k = 0; k < 3; k++) b.rect(8 + k * 26, 0, 10, PH, '#e8c090', 4);
    const ex = state === 'choo' ? 'fear' : state === 'oops' ? 'worry' : state === 'phew' ? 'smile' : state === 'strain' ? 'angry' : state === 'ah' ? 'fear' : state === 'itch' ? 'worry' : 'calm';
    const arms = state === 'strain' ? [[0.5, 0.6], [2.5, 2.7]] : state === 'oops' ? [[2.5, 2.6], [0.5, 0.6]] : [[0.3, 0.5], [0.3, 0.5]];
    PP.draw(b, 42, 128 + (state === 'ah' ? -2 : 0), YOU, { K: 3.6, id: 10, expr: ex, look: state === 'oops' ? -0.4 : 0, blink: state === 'ah' || state === 'choo' || state === 'strain', side: 1, arms, lean: state === 'ah' ? -0.5 : state === 'choo' ? 0.6 : 0 });
    if (state === 'strain' || pr >= 2) { b.ell(32, 46, 5, 3, '#ff5a5a', 4, 0, 0); b.ell(52, 46, 5, 3, '#ff5a5a', 4, 0, 0); }
    if (pr >= 2 && state !== 'choo') for (let k = 0; k < 2; k++) { b.ell(14 - bob * 2, 30 - k * 8 - bob * 2, 4 - k, 3 - k * 0.5, 'white', 5, 0, 1); b.ell(70 + bob * 2, 30 - k * 8 - bob * 2, 4 - k, 3 - k * 0.5, 'white', 5, 0, 1); }
    if (state === 'itch') { b.line(46, 44, 49, 42, '#8a4a3a', 2, 1); b.line(38, 44, 35, 42, '#8a4a3a', 2, 1); }
    if (state === 'choo') for (let k = 0; k < 14; k++) b.rect(50 + (k * 7) % 30, 38 + ((k * 11) % 26) - 10, 2, 2, '#d8f0ff', 5, 0, 1);
    if (state === 'oops') { b.ell(62, 26, 2.4, 3.4, '#8ad0ff', 5, 0, 1); b.poly([[62, 20], [59.8, 25], [64.2, 25]], '#8ad0ff', 5, 0, 1); }
    const o = new Uint32Array(PW * PH); HD.resolve(b, null, o, { night: 0, hour: G.mood.hour, dim: 0, warmLut: 'normal' });
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const cx = cv.getContext('2d'), im = cx.createImageData(PW, PH); new Uint32Array(im.data.buffer).set(o); cx.putImageData(im, 0, 0); PORT[key] = cv; return cv;
  }
  const note = (g, x, y, c) => { g.ell(x, y, 1.3, 1, c, 5, 0, 1); g.rect(x + 0.9, y - 4.2, 0.6, 4.2, c, 5, 0, 1); g.rect(x + 0.9, y - 4.2, 1.8, 0.6, c, 5, 0, 1); };

  Stage.run({
    slug: 'sneeze', title: 'SNEEZE', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'TOO SLOW',
    hint: { type: 'hold', x: 180, y: 420 }, uiColors: { edge: '#f4c83a', text: '#ffffff', panel: 'rgba(60, 36, 30, 0.92)', dim: '#a88a7a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { st: null, sndT: 0, spray: [], tb: null, n: 1 }; },
    level(G, w, n) { const d = LV[n - 1]; w.d = d; w.n = n; G.goal = d.goal; G.limit = d.time; w.st = fresh(1 + Math.floor(G.rand() * 1e6)); w.spray = []; w.tb = null; held = false;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(0.55, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (w.st && w.st.mm <= 1 ? 1 : 0); },
    paint(G, w, b, g, s) { layers(s); const fl = FLW[(w.n || 1) - 1]; HD.copyWin(b, BASE, 0, 0); flowers(g, b, fl);
      // the same church with everyone turned round to glare at you, kept for the moment you sneeze in the quiet
      const tb = HD.Buf(b.W, b.H, true); HD.copyWin(tb, b, 0, 0); over(b, LBACK); finish(g, b, fl); over(tb, LFRONT); finish(HD.kit(tb, 0, 0, s), tb, fl); w.tb = tb; },

    // ---------- the play ----------
    update(G, w, dt) {
      const d = w.d, st = w.st, I = G.in;
      w.spray.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.94; p.life -= dt; }); w.spray = w.spray.filter((p) => p.life > 0);
      if (G.punch) return;
      const hold = !!(I.down && G.mode === 'play'); held = hold; const ev = []; step(st, d, { hold }, ev);
      const seg = d.segs[st.seg], name = seg[0]; w.sndT -= dt;
      if (seg[2] && !st.done && w.sndT <= 0) { const snd = name === 'HYMN' || name === 'CHOIR' ? 'choir' : name === 'APPLAUSE' || name === 'THE KISS' ? 'clap' : name === 'BELLS' ? 'bells' : 'organ'; G.sfx(snd); if (snd === 'choir') G.sfx('organ'); w.sndT = snd === 'clap' ? 0.5 : 1.05; }
      if (hold && st.mode === 'calm' && Math.floor(st.t * 5) !== Math.floor((st.t - DT) * 5)) G.sfx('sniff');
      ev.forEach((e) => {
        if (e === 'seg') { G.gain(1); if (G.mode === 'play' && !st.done) G.float(d.segs[st.seg][2] ? 'LOUD NOW' : 'QUIET NOW', 90, 204, d.segs[st.seg][2] ? 'gold' : 'sp1'); }
        else if (e === 'ah') G.sfx('ah');
        else if (e === 'mmph') { G.sfx('mmph'); G.shake(1.5, 0.15); G.add(20, ME[0] - 10, 252); G.float('MMPH!', ME[0] - 10, 240, 'cream'); }
        else if (e === 'safe' || e === 'oops') { G.sfx('choo'); for (let k = 0; k < 34; k++) w.spray.push({ x: ME[0] - 6 + G.rand() * 6, y: ME[1] - 30, vx: (G.rand() - 0.62) * 110, vy: -70 - G.rand() * 120, life: 0.6 + G.rand() * 0.5 });
          if (e === 'safe') { G.add(100 * G.level, ME[0] - 10, 238); }
          else { G.sfx('gasp'); G.hurt(name === 'ANY OBJECTIONS?' ? 'AN OBJECTION?!' : 'SHHH!'); } }
      });
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const d = w.d, st = w.st, t = G.t, turn = st.turnT > 0, seg = d.segs[st.seg], name = seg[0], loud = !!seg[2] && G.mode === 'play';
      if (turn && w.tb) HD.copyWin(b, w.tb, 0, 0);
      // dust in the sunbeams, candle flames
      for (let k = 0; k < 16; k++) { const u = (t * 0.035 + k * 0.0625) % 1, lane = k % 2, x = (lane ? 28 : 7) + u * (lane ? 114 : 90) + Math.sin(t * 0.7 + k * 1.7) * 2.5, y = 14 + u * 250; g.rect(x, y, 0.6, 0.6, 'white', 5, 0, 1); }
      [[PX(0.29, -0.62), PY(0.29, 1.45) - 12], [PX(0.29, 0.62), PY(0.29, 1.45) - 12], [30, 65]].forEach(([x, y], k) => { const f = Math.sin(t * 11 + k * 2.1) * 0.35; g.ell(x + f * 0.3, y - 1.2, 0.9, 1.7 + f * 0.4, '#ffc24a', 5, 0, 1); g.ell(x, y - 0.8, 0.45, 0.8, 'white', 5, 0, 1); });
      // the priest behind the altar
      { const tt = 0.29, gest = (name === 'WELCOME' || name === 'SERMON' || name === 'ANY OBJECTIONS?') && !turn, a = gest ? 1.6 + Math.sin(t * 2.2) * 0.5 : 0.5; b.clip = Math.round(g.Y(PY(tt, 1.45)));
        PP.draw(b, g.X(VX), g.Y(PY(tt, 0.85)), PRIEST, { K: KU(tt), id: G.id(), expr: turn ? 'angry' : name === 'ANY OBJECTIONS?' ? 'worry' : 'calm', look: turn ? 0.4 : 0, side: 1, arms: [[gest ? a : 0.5, 0.8], [0.5, 0.8]] }); b.clip = 0; posy(g, VX, PY(tt, 1.45) - 3, 3.2, FLW[w.n - 1]); }
      // the choir in its stall, singing in the hymns
      { const tt = 0.3, sing = (name === 'HYMN' || name === 'CHOIR') && loud; b.clip = Math.round(g.Y(PY(tt, 1.4)));
        CHOIR.forEach((sp, k) => PP.draw(b, g.X(PX(tt, 1.9 + k * 0.5)), g.Y(PY(tt, 0.5) - (sing ? Math.max(0, Math.sin(t * 6 + k)) * 0.5 : 0)), sp, { K: KU(tt), id: G.id(), expr: turn ? 'angry' : sing ? 'smile' : 'calm', look: turn ? -0.5 : -0.3, side: -1, arms: [[0.12, 0.2], [0.12, 0.2]] })); b.clip = 0;
        CHOIR.forEach((sp, k) => { const x = PX(tt, 1.9 + k * 0.5), y = PY(tt, 1.4); g.poly([[x - 2.6, y - 0.4], [x, y - 1.2], [x + 2.6, y - 0.4], [x + 2.6, y + 0.6], [x - 2.6, y + 0.6]], 'white', 5); g.rect(x - 0.2, y - 1.2, 0.4, 1.8, '#c8302a', 3); });
        if (sing) for (let k = 0; k < 5; k++) { const u = (t * 0.5 + k * 0.2) % 1; note(g, 116 + k * 4 + Math.sin(t * 2 + k) * 3, 110 - u * 34, k % 2 ? 'white' : 'gold'); } }
      // the reader at the lectern
      if (name === 'READING' && !turn) { const tt = 0.32; b.clip = Math.round(g.Y(PY(tt, 1.22) - 3.6)); PP.draw(b, g.X(PX(tt, -2.2)), g.Y(PY(tt, 0.5)), READER, { K: KU(tt), id: G.id(), expr: 'calm', look: 0, side: 1, arms: [[0.9, 1.2], [0.9, 1.2]] }); b.clip = 0; }
      // the organ playing: notes rising from the pipes
      if (loud && (name === 'ORGAN' || name === 'HYMN' || name === 'CHOIR')) for (let k = 0; k < 6; k++) { const u = (t * 0.6 + k / 6) % 1; note(g, 146 + (k % 3) * 6 + Math.sin(t * 2.6 + k) * 3, 60 - u * 40, k % 2 ? 'gold' : 'white'); }
      if (loud && name === 'BELLS') for (let k = 0; k < 4; k++) { const u = (t * 0.7 + k / 4) % 1, x = 40 + k * 34 + Math.sin(t * 3 + k) * 4, y = 60 - u * 30, sw = Math.sin(t * 8 + k) * 0.6; g.poly([[x - 2.4 - sw, y + 2.6], [x + 2.4 - sw, y + 2.6], [x + 1.4, y - 1.6], [x - 1.4, y - 1.6]], 'gold', 5, 0, 1); g.ell(x, y - 1.8, 1.4, 1, 'gold', 4, 0, 1); }
      // the couple: facing the altar, holding hands in the vows, kissing, or turned round to stare at you
      { const tt = 0.31, yF = PY(tt, 0.5), K = KU(tt), vows = name.indexOf('VOWS') >= 0 && !turn, kiss = name === 'THE KISS' && loud && !turn, lean = kiss ? 0.75 : vows ? 0.25 : 0;
        if (turn) { g.poly([[95, yF - 22], [99, yF - 22], [103, yF], [93, yF + 1]], 'white', 4, 0, 1); }
        PP.draw(b, g.X(84 + (kiss ? 2.6 : vows ? 1 : 0)), g.Y(yF), GROOM, { K, id: G.id(), expr: turn ? 'angry' : 'smile', look: turn ? 0.5 : 0, side: 1, back: !turn, lean: turn ? 0 : lean, arms: vows || kiss ? [[0.4, 0.5], [1.2, 0.4]] : [[0.3, 0.5], [0.3, 0.5]] });
        PP.draw(b, g.X(96 - (kiss ? 2.6 : vows ? 1 : 0)), g.Y(yF), BRIDE, { K, id: G.id(), expr: turn ? 'angry' : 'smile', look: turn ? 0.3 : 0, side: -1, back: !turn, lean: turn ? 0 : -lean, arms: vows || kiss ? [[1.2, 0.4], [0.4, 0.5]] : [[0.5, 0.9], [0.5, 0.9]] });
        if (!turn) { const hx = 96 - (kiss ? 2.6 : vows ? 1 : 0) - lean * 2, hy = yF - 23.5; g.poly([[hx - 2, hy], [hx + 2, hy], [hx + 4.5, yF + 1], [hx + 1, yF + 6], [hx - 3.5, yF + 1]], 'white', (px, py) => (g.wy(py) < hy + 4 ? 5 : 4)); }
        if (kiss) for (let k = 0; k < 4; k++) { const u = (t * 0.5 + k / 4) % 1, x = 90 + Math.sin(t * 2 + k * 1.6) * 6, y = yF - 26 - u * 30, r = 1.2 + u * 0.8; g.ell(x - r * 0.5, y, r * 0.6, r * 0.6, '#ff5a8a', 5, 0, 1); g.ell(x + r * 0.5, y, r * 0.6, r * 0.6, '#ff5a8a', 5, 0, 1); g.poly([[x - r * 1.05, y + 0.2], [x + r * 1.05, y + 0.2], [x, y + r * 1.4]], '#ff5a8a', 5, 0, 1); } }
      // the guests clap in the applause and the kiss
      if (loud && (name === 'APPLAUSE' || name === 'THE KISS') && !turn) SEATS.forEach((q) => { if (HD.hash(q.i, 47) < 0.45) return; const ph = Math.sin(t * 18 + q.i * 1.3) > 0, sp = q.K / KP * 1.6, hy = q.head - 4.5 * q.K / KP + Math.sin(t * 3 + q.i) * 0.6;
        g.ell(q.x - (ph ? 0.4 : 1.3) * sp, hy, 0.9 * sp, 1.1 * sp, q.spec.skin, 4); g.ell(q.x + (ph ? 0.4 : 1.3) * sp, hy, 0.9 * sp, 1.1 * sp, q.spec.skin, 3); });
      // a child in front keeps turning round to look at you
      if (!turn && KID && (t % 6) > 4.6 && G.mode === 'play') { const q = KID; b.clip = Math.round(g.Y(q.pt)); PP.draw(b, g.X(q.x), g.Y(q.feet), q.spec, { K: q.K, id: G.id(), expr: 'smile', look: clamp((ME[0] - q.x) / 50, -1, 1) * 0.8, side: q.x < ME[0] ? 1 : -1, arms: [[0.25, 0.5], [0.25, 0.5]] }); b.clip = 0; }
      // the hat full of feathers right in front of you, swinging down at your nose every few seconds
      if (d.feather && FSEAT) { const q = FSEAT, ph = (st.t % 3.1) / 3.1, dip = Math.pow(Math.max(0, Math.cos(ph * TAU)), 3), cx = q.x + 2, cy = q.head - 6.5 * q.K / KP;
        for (let p = 0; p < 4; p++) { const col = ['#c83ae0', '#f4c83a', '#3ac8b0', '#ff5a8a'][p]; let x = cx + (p - 1.5) * 2.2, y = cy, a = -1.25 + (p - 1.5) * 0.28 + Math.sin(t * 2.2 + p) * 0.08;
          for (let s2 = 0; s2 < 9; s2++) { const nx = x + Math.cos(a) * 3.6, ny = y + Math.sin(a) * 3.6; g.line(x, y, nx, ny, col, 4, 0.9); if (s2 > 1) { g.line(nx, ny, nx + Math.cos(a + 1.4) * 2.2, ny + Math.sin(a + 1.4) * 2.2, col, 5, 0.6); g.line(nx, ny, nx + Math.cos(a - 1.4) * 1.6, ny + Math.sin(a - 1.4) * 1.6, col, 3, 0.6); } x = nx; y = ny; a += 0.12 + dip * 0.14 + p * 0.01; } } }
      // a few in the quiet say so, when it turns
      if (turn) SEATS.forEach((q) => { if (!q.shh || q.ri < 2 || HD.hash(q.i, 49) < 0.4) return; const bx = q.x, by = q.head - 8 * q.K / KP; g.rect(bx - 6.5, by - 2.6, 13, 5.2, 'white', 5, 0, 1); g.poly([[bx - 1, by + 2.6], [bx + 2, by + 2.6], [bx + 0.5, by + 4.5]], 'white', 5, 0, 1); HD.btext(b, 'SHH', g.X(bx), g.Y(by) - 3, '#3a3a5a', 0, 'c'); });
      // pollen drifting from the posies toward you
      st.puffs.forEach((p) => { const tt = ROWS[p.k], x0 = PX(tt, p.sd * 0.72), y0 = PY(tt, 0.82), u = clamp(p.u, 0, 1), x = x0 + (ME[0] - x0) * u * u, y = y0 + (ME[1] - 40 - y0) * u, r = 1 + u * 4; for (let q = 0; q < 6; q++) g.ell(x + Math.cos(q * 1.3 + t * 3) * r, y + Math.sin(q * 1.7 + t * 2) * r, 0.6 + u * 0.8, 0.6 + u * 0.8, '#f4d23a', 5, 0, 1); });
      // the sneeze itself
      w.spray.forEach((p) => g.ell(p.x, p.y, 0.7 + p.life, 0.7 + p.life, p.life > 0.5 ? 'white' : '#bfe4ff', 5, 0, 1));
    },
    hud(G, w, ui) {
      const d = w.d, st = w.st, seg = d.segs[st.seg]; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffe8d0', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#4a3a30'); })); }
      // the order of service: loud (gold) and quiet (blue) parts, a marker moving along
      { const x0 = 40, x1 = 320, tot = d.dur; let x = x0, el = 0; ui.px(x0 - 2, 26, x1 - x0 + 3, 14, '#2a1a12'); d.segs.forEach((q, i) => { const wd = (x1 - x0) * q[1] / tot; ui.px(x, 28, wd - 1, 10, q[2] ? (i < st.seg ? '#8a7020' : '#f4c83a') : (i < st.seg ? '#2a4a70' : '#5a8ad0')); x += wd; if (i < st.seg) el += q[1]; });
        const mx = x0 + (x1 - x0) * clamp((el + st.segT) / tot, 0, 1); ui.px(mx - 1, 22, 3, 22, '#ffffff'); }
      ui.box(84, 46, 192, 40, 'rgba(40, 24, 20, 0.88)', seg[2] ? '#f4c83a' : '#5a8ad0');
      ui.big(seg[0], 180, 49, seg[0].length > 12 ? 14 : 18, '#ffffff', seg[2] ? '#f4c83a' : '#8ab0e8'); ui.text(seg[2] ? 'LOUD: LET IT OUT' : 'QUIET: HOLD IT IN', 180, 73, seg[2] ? '#ffe8a0' : '#bcd4f4');
      // the tickle and the pressure; your face
      ui.box(14, 528, 150, 64, 'rgba(40, 24, 20, 0.88)', '#c8a070'); ui.text('TICKLE', 50, 536, '#ffe8d0'); const tk = st.tickle / 100; ui.px(24, 548, 130, 9, '#1a0e0a'); ui.px(25, 549, 128 * tk, 7, tk > 0.8 ? '#ff4a3a' : tk > 0.5 ? '#ff9a3a' : '#f4d23a');
      ui.text('PRESSURE', 58, 566, '#ffe8d0'); for (let i = 0; i < 3; i++) { const on = i < st.pres; ui.px(106 + i * 16, 562, 12, 12, '#1a0e0a'); ui.px(107 + i * 16, 563, 10, 10, on ? '#ff3a3a' : '#5a3a30'); }
      if (st.mode === 'ah') ui.big(Math.floor(G.t * 6) % 2 ? 'AH...' : 'AH... AH...', 180, 470, 22, '#ffffff', '#ff8a6a');
      else if (st.sneezeT > 0) ui.big('ACHOO!', 180, 466, 28, '#ffffff', st.turnT > 0 ? '#ff5a5a' : '#f4c83a');
      const pc = portrait(G, st); if (pc) { ui.px(258, 500, 92, 92, '#d8a03a'); ui.px(260, 502, 88, 88, '#7a4a1a'); ui.image(pc, 262, 504); }
      const u = Math.min(1, G.rt / G.limit); ui.px(40, 612, 280, 8, '#1a0e0a'); ui.px(42, 614, 276 * (1 - u), 4, '#f4c83a'); ui.text(d.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 8) { ui.box(30, 392, 300, 18, 'rgba(60, 36, 30, 0.9)', '#f4c83a'); ui.text('HOLD TO SNIFF OR TO SWALLOW IT, LET GO TO SNEEZE', 180, 398, '#ffffff'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(60, 36, 30, 0.92)', '#f4c83a');
      ui.text('NOBODY NOTICED!', 180, 244, '#f4c83a'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffe8d0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#f4c83a'); ui.text(d.line, 180, 352, '#ffe8d0'); },
    titlePanel(G, w, ui) { ui.box(30, 150, 300, 236, 'rgba(60, 36, 30, 0.9)', '#f4c83a');
      ui.big('SNEEZE', 180, 168, 36, '#ffffff', '#f4c83a'); ui.text('A WEDDING, A BACK PEW, A TICKLE', 180, 214, '#ffe8d0');
      ui.text('HOLD TO SNIFF, OR TO SWALLOW A SNEEZE', 180, 238, '#ffffff'); ui.text('LET GO AND IT COMES OUT', 180, 252, '#ffffff'); ui.text('ONLY WHEN THE CHURCH IS LOUD', 180, 270, '#f4c83a');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 326, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 344, '#ffe8d0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 200, 280, 170, 'rgba(60, 36, 30, 0.92)', '#f4c83a');
      ui.big(G.won ? 'NOT A SOUND' : 'ASKED TO LEAVE', 180, 220, 22, '#ffffff', G.won ? '#f4c83a' : '#c8a090'); ui.text(G.won ? 'YOU SNEEZED ONLY UNDER THE ORGAN' : 'THE WHOLE CHURCH TURNED ROUND', 180, 264, '#ffe8d0'); ui.text('SCORE ' + G.score, 180, 284, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 300, '#f4c83a'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 340, '#ffffff'); },
    observe(G, w) { return { st: w.st, lv: G.level, punch: !!G.punch }; },
    intended(o) {
      if (o.punch || !o.st) return { down: false };
      const st = o.st, L = LV[o.lv - 1], seg = L.segs[st.seg], left = seg[1] - st.segT, loud = !!seg[2];
      let hold = false;
      if (st.mode === 'ah') hold = !(loud && left > AHT - st.ahT + 0.06);
      else if (loud && left > 1.7 && st.tickle >= 22) hold = true;
      return { down: hold, x: 180, y: 420 };
    },
  });
})();
