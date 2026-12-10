// HEARSAY, chapter one: the picture. HD pixel art on a 360-wide screen (taller on tall phones), drawn with the studio's pixel engine:
// every pixel stores a colour ramp and a shade step; light lifts shades in clean rings; the dark is a cold twin of every colour.
// A village of ten houses in the snow at the edge of a pine forest, seen from above and a little in front, so that you look into each room.
// The forest is along the top; the path it comes down is the gap in the trees. Nothing that comes out of the trees is ever drawn: only its footprints.
(function () {
  'use strict';
  const RAMP = {
    skyA: ['#04061a', '#070a22', '#0a0e2a', '#0d1332', '#11183a', '#151e44'],
    pine: ['#03080a', '#07100f', '#0c1a17', '#132620', '#1c352b', '#28483a'],
    leaf: ['#040c12', '#08181c', '#0e2826', '#163a30', '#22503a', '#34704a'],
    fog: ['#18223a', '#232f4a', '#30405a', '#41546c', '#56697e', '#70839a'],
    snow: ['#3a4660', '#56668a', '#7c8fb0', '#a6b8d4', '#cfdcee', '#eef4ff'],
    ice: ['#1e2a44', '#2c3c5c', '#3e5278', '#5a7298', '#7e96b8', '#a8bedc'],
    slate: ['#0e1016', '#1a1d26', '#272c38', '#363c4a', '#4a5262', '#606a7c'],
    bark: ['#0c0806', '#1a110c', '#2a1b12', '#3c2a1c', '#4e3a28', '#625038'],
    wood: ['#120808', '#26120f', '#3e1f18', '#5c3022', '#82472e', '#a8653e'],
    plank: ['#1a0c0a', '#341a12', '#52291a', '#743a24', '#9a5230', '#c0703e'],
    fire: ['#6a1400', '#ac3200', '#e86200', '#ffa018', '#ffd84a', '#fff8c8'],
    cream: ['#2e2228', '#5a464a', '#94807a', '#c8b4a0', '#eadcc4', '#fff8ea'],
    ink: ['#04030a', '#0c0a16', '#181426', '#262038', '#3a3250', '#564c6e'],
    white: ['#262632', '#545468', '#9494a8', '#c6c6d6', '#e6e6f0', '#ffffff'],
    red: ['#1e0610', '#480c1c', '#86142a', '#c42636', '#ec5550', '#ff9284'],
    gold: ['#3a1806', '#6e360a', '#aa6010', '#e29a1c', '#ffd23a', '#fff4a8'],
    straw: ['#2a1a08', '#523610', '#7e561a', '#ac7c2a', '#d4a444', '#f0cc74'],
    rope: ['#2a2014', '#4a3a24', '#6e5836', '#94784a', '#b89a62', '#dcc088'],
    stone: ['#0c0a12', '#16141e', '#22202c', '#302c3a', '#423c4c', '#58506a'],
    sp1: ['#0c3a4a', '#16627a', '#2a94b0', '#5ac8e0', '#a2ecf8', '#e8fcff'],
    sp2: ['#4a1a32', '#7a2a52', '#b84a80', '#e87aa8', '#ffb4d0', '#fff0f6'],
    sp3: ['#14321a', '#245a2c', '#3e8a44', '#6ec06a', '#aee6a0', '#effff0'],
    sp4: ['#26204a', '#3e3478', '#5e50aa', '#8a7ad8', '#beb2f4', '#f2eeff'],
    sp5: ['#4a300a', '#7a5212', '#b07c1e', '#e8b040', '#ffdc7a', '#fff8d8'],
    toad: ['#0f1a0c', '#1e3016', '#30481e', '#466428', '#628434', '#8aa848'],
    tent: ['#14081e', '#261034', '#3e1a50', '#5e2a6c', '#88428a', '#b46aa8'],
    dawnB: ['#7c4664', '#9a5466', '#b86866', '#d48262', '#eaa262', '#f8c878'],
    dust: ['#1a181c', '#2a272c', '#3e3a40', '#57525a', '#766f76', '#9a9296'],
    rock: ['#12121e', '#232434', '#383a4e', '#53566c', '#767a90', '#a4a8ba'],
    velvet: ['#04100c', '#0a2018', '#123326', '#1c4a36', '#2a6448', '#40825e'],
    wine: ['#14040a', '#280812', '#44101c', '#641826', '#882232', '#ac3842'],
    rose: ['#1e0c12', '#36161f', '#52242e', '#70343c', '#8e4a4c', '#ac6660'],
    paper: ['#1a160a', '#2e2812', '#463c1c', '#60542a', '#7c6e3c', '#9a8c54'],
    floor: ['#20160e', '#3e2c1e', '#64503a', '#8c765a', '#b09a7c', '#d2c0a0'],
    birch: ['#1c1812', '#3a3326', '#5e5440', '#86795e', '#aca07e', '#cec4a2'],
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const NAMES = Object.keys(RAMP), RI = {};
  NAMES.forEach((k, i) => { RI[k] = i; });
  // the brightness of every ramp step (for the faces in the band, which keep out of near-black: luma under 24 reads as a hole on a phone)
  const LUMA = new Float32Array(NAMES.length * 6); NAMES.forEach((k, r) => RAMP[k].forEach((hx, sh) => { const v = parseInt(hx.slice(1), 16); LUMA[r * 6 + sh] = 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255); }));
  const COL32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); COL32[i * 6 + s] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; }));
  // what your eyes make of the dark: every colour again, drained and blue
  const COLD32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.74;
    const R = Math.round(r * (1 - m) + l * 0.46 * m), G = Math.round(g * (1 - m) + l * 0.62 * m), B = Math.round(bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m);
    COLD32[i * 6 + s] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
  }));
  // the colour script: dusk turns every colour rose-gold and a little darker; dawn lays a pink-gold light over it
  const tint = (m, fn) => { const T = new Uint32Array(NAMES.length * 6); NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16); const [R, G, B] = fn(r, g, bl); T[i * 6 + s] = ((255 << 24) | (clamp(Math.round(B), 0, 255) << 16) | (clamp(Math.round(G), 0, 255) << 8) | clamp(Math.round(R), 0, 255)) >>> 0; })); return T; };
  const WARM32 = tint(0, (r, g, b) => [r * 0.97 + 10, g * 0.88 + 2, b * 0.8 + 6]);
  const DAWN32 = tint(0, (r, g, b) => [r * 0.86 + 40, g * 0.8 + 22, b * 0.8 + 26]);
  // the blue hour that comes out of the forest at dusk (version 18): cold, and as bright as the rose-gold it replaces (step for step
  // within a few points of luma), so the night's coming shows as colour, not as dark
  const BLUE32 = tint(0, (r, g, b) => [r * 0.72 + 23, g * 0.8 + 23, b * 0.92 + 36]);
  const MIX = new Uint32Array(NAMES.length * 6);
  function mixLut(A, B, a) {
    for (let i = 0; i < MIX.length; i++) { const p = A[i], q = B[i]; const r = (p & 255) + (((q & 255) - (p & 255)) * a), g = ((p >> 8) & 255) + ((((q >> 8) & 255) - ((p >> 8) & 255)) * a), bl = ((p >> 16) & 255) + ((((q >> 16) & 255) - ((p >> 16) & 255)) * a); MIX[i] = ((255 << 24) | (Math.round(bl) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0; }
    return MIX;
  }
  const SINT = new Float32Array(1024); for (let i = 0; i < 1024; i++) SINT[i] = Math.sin(i * Math.PI * 2 / 1024);
  const sn = (a) => SINT[((a * 162.97466) | 0) & 1023];      // sin(a), to 1/1024 of a turn
  function hash(x, s) { const v = Math.sin(x * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
  function hash2(x, y, s) { const v = Math.sin(x * 127.1 + y * 269.5 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
  function noise2(x, y, s) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); const a = hash2(i, j, s), b = hash2(i + 1, j, s), c = hash2(i, j + 1, s), d = hash2(i + 1, j + 1, s); return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy; }
  const FALL = new Float32Array(257); for (let i = 0; i < 257; i++) FALL[i] = Math.pow(Math.max(0, 1 - i / 256), 1.3);

  // ---------- pixel buffer ----------
  function Buf(W, H) {
    const N = W * H;
    const b = { W, H, R: new Int8Array(N).fill(-1), S: new Int8Array(N), EM: new Uint8Array(N), ID: new Uint8Array(N), L: new Float32Array(N), box: {} };
    b.put = (x, y, ramp, sh, id = 0, em = 0) => {
      x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = y * W + x; b.R[i] = typeof ramp === 'number' ? ramp : RI[ramp]; b.S[i] = clamp(sh, 0, 5); b.EM[i] = em; b.ID[i] = id;
      if (id) { const bx = b.box[id] || (b.box[id] = [x, y, x, y]); if (x < bx[0]) bx[0] = x; if (y < bx[1]) bx[1] = y; if (x > bx[2]) bx[2] = x; if (y > bx[3]) bx[3] = y; }
    };
    b.rect = (x, y, w, h, ramp, sh, id, em) => { for (let py = Math.round(y); py < Math.round(y + h); py++) for (let px = Math.round(x); px < Math.round(x + w); px++) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id, em); };
    b.ell = (cx, cy, rx, ry, ramp, sh, id, em) => {
      for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) {
        const nx = (px + 0.5 - cx) / rx, ny = (py + 0.5 - cy) / ry; if (nx * nx + ny * ny > 1) continue;
        b.put(px, py, ramp, sh === undefined ? lit3(nx, ny) : typeof sh === 'function' ? sh(px, py, nx, ny) : sh, id, em);
      }
    };
    b.poly = (pts, ramp, sh, id, em) => {
      const ys = pts.map((p) => p[1]);
      for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
        const Y = py + 0.5, hits = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > Y) !== (yj > Y)) hits.push(((xj - xi) * (Y - yi)) / (yj - yi) + xi); }
        hits.sort((a, c) => a - c);
        for (let k = 0; k + 1 < hits.length; k += 2) for (let px = Math.ceil(hits[k] - 0.5); px <= Math.floor(hits[k + 1] - 0.5); px++) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id, em);
      }
    };
    b.line = (x0, y0, x1, y1, ramp, sh, t = 1, id, em) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let a = 0; a < t; a++) for (let c = 0; c < t; c++) b.put(x + a - (t >> 1), y + c - (t >> 1), ramp, typeof sh === 'function' ? sh(i / n) : sh, id, em); } };
    b.outline = (id, rim = true) => {
      const bx = b.box[id]; if (!bx) return;
      const inside = (xx, yy) => xx >= 0 && yy >= 0 && xx < W && yy < H && b.ID[yy * W + xx] === id;
      const edge = [], rimPx = [];
      for (let y = bx[1]; y <= bx[3]; y++) for (let x = bx[0]; x <= bx[2]; x++) {
        if (!inside(x, y)) continue;
        if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) edge.push([x, y]);
        else if (rim && (!inside(x + 2, y - 1) || !inside(x + 1, y - 2))) rimPx.push(y * W + x);
      }
      edge.forEach(([x, y]) => { const i = y * W + x; b.S[i] = 0; b.EM[i] = 2; });
      rimPx.forEach((i) => { if (b.EM[i] === 0 || b.EM[i] === 3) b.S[i] = Math.min(5, b.S[i] + 1); });
    };
    b.light = (x, y, r, s) => {
      const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.ceil(y + r));
      b.Ld = true; const r2 = r * r; for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const d2 = (px - x) * (px - x) + (py - y) * (py - y); if (d2 < r2) b.L[py * W + px] += s * FALL[(Math.sqrt(d2 / r2) * 256) | 0]; }
    };
    return b;
  }
  // 4-tone ball shading, light from the upper right
  function lit3(nx, ny) { const l = nx * 0.5 - ny * 0.75 + 0.15 * (1 - nx * nx - ny * ny); return l > 0.55 ? 4 : l > 0.05 ? 3 : l > -0.45 ? 2 : 1; }
  // a limb: a tapering tube, shaded across its width like a cylinder lit from the upper right
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id, em) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1);
    for (let py = Math.floor(Math.min(y0, y1) - m); py <= Math.ceil(Math.max(y0, y1) + m); py++) for (let px = Math.floor(Math.min(x0, x1) - m); px <= Math.ceil(Math.max(x0, x1) + m); px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q;
      if (ex * ex + ey * ey > h * h) continue; const s = (ex * 0.8 - ey * 0.6) / h;
      b.put(px, py, ramp, base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0), id, em);
    }
  }
  // a soft shadow on whatever lies under it: one shade down, never on figures or lit things
  function shadow(b, x, y, rx, ry) { for (let py = Math.ceil(y - ry); py <= y + ry; py++) { if (py < 0 || py >= b.H) continue; for (let px = Math.ceil(x - rx); px <= x + rx; px++) { if (px < 0 || px >= b.W) continue; const nx = (px - x) / rx, ny = (py - y) / ry, i = py * b.W + px; if (nx * nx + ny * ny <= 1 && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] -= 1; } } }
  function ring(b, x, y, r, ramp, sh, gap, t0 = 0) { const n = Math.max(12, Math.round(r * 3.2)); for (let i = 0; i < n; i++) { if (gap && ((i + t0) % gap) >= gap / 2) continue; const a = i / n * Math.PI * 2; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, ramp, sh, 0, 1); } }
  function roomLight(b, h, k) {
    const x = h.x, y0 = h.y - 27, W = b.W;
    b.Ld = true;
    for (let py = y0 + 8; py < y0 + 54; py++) for (let px = x - 36; px < x + 36; px++) b.L[py * W + px] += 3.4 * k;
    for (let py = y0 + 54; py < y0 + 54 + 34; py++) { const d = (py - y0 - 54) / 34, hw = 6 + d * 20; for (let px = Math.ceil(x - hw); px <= x + hw; px++) { if (px < 0 || px >= W || py >= b.H) continue; const u = Math.abs(px - x) / hw; b.L[py * W + px] += 2.3 * k * (1 - d) * (u < 0.7 ? 1 : (1 - u) / 0.3); } }
    b.light(x, y0 + 28, 50, 0.9 * k);
  }
  // a dashed frame; each dash has a dark shadow below and to the right, so a pale frame still shows on bright snow
  function dashBox(b, x0, y0, w, h, ramp, sh, t0) { let k = Math.floor(t0 || 0); const dot = (x, y) => { if ((k++ % 7) < 4) { b.put(x + 1, y + 1, 'ink', 1, 0, 1); b.put(x, y, ramp, sh, 0, 1); } }; for (let x = x0; x < x0 + w; x++) dot(x, y0); for (let y = y0; y < y0 + h; y++) dot(x0 + w - 1, y); for (let x = x0 + w - 1; x >= x0; x--) dot(x, y0 + h - 1); for (let y = y0 + h - 1; y >= y0; y--) dot(x0, y); }

  // a cross, 8 x 7 with strokes two pixels wide and a dark rim: a house that refuses, readable without telling red from green
  const CROSS = [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5], [3, 4], [2, 3, 4, 5], [1, 2, 5, 6], [0, 1, 6, 7]];
  function cross(b, x0, y0) {
    CROSS.forEach((cols, r) => cols.forEach((c) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) b.put(x0 + c + dx, y0 + r + dy, 'ink', 0, 0, 1); }));
    CROSS.forEach((cols, r) => cols.forEach((c) => b.put(x0 + c, y0 + r, 'red', 4, 0, 1)));
  }

  // version 20: a tick, the same size and rim as the cross: on a face in the band, "this one would share a roof with the one chosen"
  const TICK = [[6, 7], [5, 6], [0, 4, 5], [0, 1, 3, 4], [1, 2, 3], [2]];
  function tick(b, x0, y0) {
    TICK.forEach((cols, r) => cols.forEach((c) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) b.put(x0 + c + dx, y0 + r + dy, 'ink', 0, 0, 1); }));
    TICK.forEach((cols, r) => cols.forEach((c) => b.put(x0 + c, y0 + r, 'sp3', 3, 0, 1)));
  }
  // version 20 (Thomas, 10 Dec 22:28: "Make it more clear who can and who can't fit together in a house"): once someone is chosen, a
  // badge over every other head answers it: a green tick over everyone alone or outside who would share a roof with them, a red cross
  // over everyone who won't (a feud), wherever they are; nothing over the rest (in a pair: their house is full). 13 x 13, lit by
  // nothing, light from the upper right like everything else; the rim a dark blue, not black (it must not add near-black on a phone)
  const BADGE = {
    ok: ['...ooooooo...', '..oHHHHHHHo..', '.oFFFFFFFHHo.', 'oFFFFFFFFFWHo', 'oFFFFFFFFWWHo', 'oFFFFFFFWWFHo', 'oFFWFFFWWFFHo', 'oSFWWFWWFFFFo', 'oSFFWWWFFFFFo', 'oSFFFWFFFFFFo', '.oSFFFFFFFFo.', '..oSSSSSSSo..', '...ooooooo...'],
    no: ['...ooooooo...', '..oHHHHHHHo..', '.oFFFFFFFHHo.', 'oFFWWFFFWWFHo', 'oFFWWWFWWWFHo', 'oFFFWWWWWFFHo', 'oFFFFWWWFFFHo', 'oSFFWWWWWFFFo', 'oSFWWWFWWWFFo', 'oSFWWFFFWWFFo', '.oSFFFFFFFFo.', '..oSSSSSSSo..', '...ooooooo...'],
  };
  const BADGEP = {};
  Object.keys(BADGE).forEach((k) => {
    const r = k === 'ok' ? 'sp3' : 'red', CC = { o: ['fog', 0], H: [r, k === 'ok' ? 4 : 5], F: [r, 3], S: [r, 2], W: ['white', 5] };
    BADGEP[k] = []; BADGE[k].forEach((row, y) => [...row].forEach((ch, x) => { if (CC[ch]) BADGEP[k].push([x - 6, y - 6, RI[CC[ch][0]], CC[ch][1]]); }));
  });
  function badge(b, cx, cy, kind) { const x0 = Math.round(cx), y0 = Math.round(cy); for (const [dx, dy, r, s] of BADGEP[kind]) b.put(x0 + dx, y0 + dy, r, s, 0, 1); }
  // who gets which badge when s is chosen: 'no' for a foe, 'ok' for someone alone in a house or outside who is no foe; the rest none
  function verdicts(sc, s) {
    const m = new Map();
    sc.v.forEach((p) => { if (!p.alive || p === s) return; if (sc.hasFeud(s.id, p.id)) m.set(p.id, 'no'); else if (p.state === 'out' || (p.state === 'home' && p.house !== null && sc.houses[p.house].occ.length < 2)) m.set(p.id, 'ok'); });
    return m;
  }

  // over someone who stormed out (or had a door shut on them), for the morning: a red mark that says "this one", rimmed dark
  const ANG = ['XX', 'XX', 'XX', 'XX', 'XX', '..', 'XX', 'XX'];
  function anger(b, x0, y0) {
    ANG.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X') for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) b.put(x0 + c + dx, y0 + r + dy, 'ink', 0, 0, 1); }));
    ANG.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X') b.put(x0 + c, y0 + r, 'red', r === 0 ? 5 : 4, 0, 1); }));
  }

  // a speech bubble with one, two, then three dots: someone talking
  function chat(b, x0, y0, dots) {
    b.rect(x0, y0, 11, 7, 'ink', 0, 0, 1); b.rect(x0 + 1, y0 + 1, 9, 5, 'snow', 5, 0, 1); b.put(x0 + 2, y0 + 7, 'ink', 0, 0, 1); b.put(x0 + 3, y0 + 7, 'ink', 0, 0, 1); b.put(x0 + 2, y0 + 6, 'snow', 5, 0, 1);
    for (let k = 0; k < dots; k++) b.put(x0 + 3 + k * 2, y0 + 3, 'ink', 1, 0, 1);
  }
  // over someone who would be taken if night fell now: a frost flake on a dark badge
  const FLAKE = ['...X...', '.X.X.X.', '..XXX..', 'XXX.XXX', '..XXX..', '.X.X.X.', '...X...'];
  function frost(b, x0, y0) {
    FLAKE.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X') for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) b.put(x0 + c + dx, y0 + r + dy, 'ink', 1, 0, 1); }));
    FLAKE.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X') b.put(x0 + c, y0 + r, 'ice', 5, 0, 1); }));
  }

  // ---------- the 5x7 font, with an outline and a drop shadow ----------
  const F5 = { '+': '00000001000010011111001000010000000', A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111', '3': '11111000100010000010000011000101110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000011000101110', '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110', '9': '01110100011000101111000010001001100', '!': '00100001000010000100001000000000100', '.': '00000000000000000000000000110001100', ',': '00000000000000000000011000010001000', "'": '00100001000100000000000000000000000', '-': '00000000000000011111000000000000000', '/': '00001000010001000100010001000010000', ':': '00000011000110000000011000110000000', '?': '01110100010000100010001000000000100', '(': '00010001000100001000010000010000010', ')': '01000001000001000010000100010001000', ' ': '00000000000000000000000000000000000' };
  const TXT = new Map();
  function text(ctx, str, x, y, k, col, outline = '#04030a', align = 'center') {
    str = String(str).toUpperCase(); const w = str.length * 6 * k - k; if (align === 'center') x -= w / 2; if (align === 'right') x -= w; x = Math.round(x); y = Math.round(y);
    if (w <= 0) return;
    const key = str + '|' + k + '|' + col + '|' + outline;
    let c = TXT.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = w + 4; c.height = 7 * k + 4; const g = c.getContext('2d');
      const cells = [];
      [...str].forEach((ch, n) => { const gl = F5[ch] || F5[' ']; for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (gl[r * 5 + q] === '1') cells.push([1 + (n * 6 + q) * k, 1 + r * k]); });
      if (outline) { g.fillStyle = outline; cells.forEach(([cx, cy]) => g.fillRect(cx - 1, cy - 1, k + 2, k + 2)); cells.forEach(([cx, cy]) => g.fillRect(cx + 1, cy + 1, k + 1, k + 1)); }
      g.fillStyle = col; cells.forEach(([cx, cy]) => g.fillRect(cx, cy, k, k));
      if (TXT.size > 600) TXT.clear();
      TXT.set(key, c);
    }
    ctx.drawImage(c, x - 1, y - 1);
  }
  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = '#04030a'; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = '#141a33'; ctx.fillRect(x + 2, y + 1, w - 4, h - 2); ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
    ctx.fillStyle = '#26305a'; ctx.fillRect(x + 2, y + 2, w - 4, 1);
  }
  function band(ctx, h) { ctx.fillStyle = 'rgba(6,8,20,0.66)'; ctx.fillRect(0, 0, 360, h); ctx.fillStyle = 'rgba(234,220,196,0.18)'; ctx.fillRect(0, h, 360, 1); }
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  const wrap = (str, max) => { const out = []; let line = ''; String(str).split(' ').forEach((w) => { if (line && (line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; }); if (line) out.push(line); return out; };

  // ---------- Hearsay ----------
  const TAU = Math.PI * 2, W = 360, STRIP = 64, PINE = RI.pine;
  let cache = null;
  const RU = () => window.HSRules;

  // the twelve: coats, scarves, hats; each a face you can tell from the others at a glance
  const CAST = [
    { coat: ['wine', 3], scarf: ['cream', 4], hat: 'cap', hc: ['ink', 2], skin: 'cream', hair: ['wood', 2] },          // Anna
    { coat: ['ink', 2], scarf: ['red', 3], hat: 'cap', hc: ['rope', 3], skin: 'cream', hair: ['straw', 3] },           // Bram
    { coat: ['rope', 2], scarf: ['sp3', 3], hat: 'none', skin: 'cream', hair: ['white', 4], beard: 1 },                // Cor
    { coat: ['velvet', 2], scarf: ['gold', 3], hat: 'hood', skin: 'rope', hair: ['ink', 1] },                          // Dirk
    { coat: ['sp4', 2], scarf: ['white', 4], hat: 'none', skin: 'cream', hair: ['wood', 1], long: 1 },                 // Els
    { coat: ['sp2', 2], scarf: ['sp1', 3], hat: 'cap', hc: ['sp2', 1], skin: 'cream', hair: ['straw', 4], long: 1 },   // Fenna
    { coat: ['dust', 2], scarf: ['wine', 3], hat: 'cap', hc: ['dust', 1], skin: 'cream', hair: ['dust', 4], beard: 1 },// Gerrit
    { coat: ['plank', 2], scarf: ['velvet', 3], hat: 'hood', skin: 'cream', hair: ['ink', 2] },                        // Hendrik
    { coat: ['sp1', 1], scarf: ['straw', 4], hat: 'cap', hc: ['sp1', 0], skin: 'rope', hair: ['ink', 0] },             // Jan
    { coat: ['stone', 3], scarf: ['red', 4], hat: 'none', skin: 'cream', hair: ['white', 3], beard: 1 },               // Klaas
    { coat: ['rose', 3], scarf: ['sp3', 4], hat: 'hood', skin: 'cream', hair: ['straw', 2], long: 1 },                 // Lotte
    { coat: ['tent', 2], scarf: ['gold', 4], hat: 'cap', hc: ['tent', 1], skin: 'rope', hair: ['ink', 1], long: 1 },   // Marta
  ];
  // a villager in winter clothes, feet at (x, y), about 27 pixels tall (drawn at that size, never stretched);
  // o: id, walk (phase), breath, blink, hop (pixels off the ground), wind (scarf tail stirs), dark (a silhouette while being taken)
  function person(b, x, y, c, o) {
    const K = 1.35, q = (v) => Math.round(v * K);
    if (o.run && (o.run.dir === 'L' || o.run.dir === 'R')) { runner(b, x, y, c, o); return; }
    x = Math.round(x); y = Math.round(y) - (o.hop || 0);
    // walking towards or away from you: a step every 6 px of the way walked, so the feet keep pace with the ground
    const back = !!(o.run && o.run.dir === 'U');
    const id = o.id, em = 3, f = o.run ? Math.floor(o.run.d / 6) & 3 : o.walk !== undefined ? Math.floor(o.walk * 2) & 3 : -1, sw = f < 0 ? 0 : [3, 0, -3, 0][f], lift = f === 1 || f === 3 ? 1 : 0, br = o.breath ? 1 : 0;
    const dark = o.dark, Rm = (r) => (dark ? 'ink' : r), Sh = (s) => (dark ? 0 : s);
    const cr = c.coat[0], cl = c.coat[1], top = y - q(17) - lift - br, hem = y - q(7) - lift, hy = top - 4.5 * K, cw = q(5);
    const R = (x0, y0, w, h, ramp, sh) => b.rect(x0, y0, w, h, Rm(ramp), typeof sh === 'function' ? (px, py) => Sh(sh(px, py)) : Sh(sh), id, em);
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, x0, y0, x1, y1, w0, w1, Rm(ramp), Sh(base), id, em);
    const x0h = x;
    const face = (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return Sh(l > 0.3 ? 4 : l > -0.45 ? 3 : 2); };
    // legs and boots, or a long coat to the ankles
    if (c.long) { for (let r = 0; r < y - hem; r++) { const w = q(4) + Math.floor(r * 0.45), py = hem + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / w; b.put(px, py, Rm(cr), Sh(cl + (u > 0.45 ? 1 : u < -0.6 ? -1 : 0)), id, em); } } R(x - q(4) - 1, y - 1, q(3) + 1, 1, 'ink', 1); R(x + 1, y - 1, q(3) + 1, 1, 'ink', 1); }
    else for (let s2 = 0; s2 < 2; s2++) {
      // running toward or away from you: one foot comes up off the snow, then the other (legs never cross)
      const lx = s2 ? x + q(2) : x - q(2), up = o.run && ((f === 1 && s2 === 0) || (f === 3 && s2 === 1)) ? 3 : 0, fx = o.run ? lx : lx + (s2 ? sw : -sw), fy = y - 2 - up;
      T(lx, hem, fx, fy, 1.6 * K, 1.4 * K, 'ink', s2 ? 2 : 1); R(fx - 2, fy, q(4) + 1, 2, 'ink', (px, py) => (py === fy ? 2 : 0));
    }
    // the coat: narrow at the shoulders, a belt, the right side lit
    for (let r = 0; r < hem - top; r++) { const w = r < 1 ? q(3) : r < 2 ? q(4) : cw, py = top + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / cw; b.put(px, py, Rm(cr), Sh(cl + (u > 0.45 ? 1 : u < -0.55 ? -1 : 0) - (r === q(6) ? 1 : 0)), id, em); } }
    if (!c.long) R(x - cw, hem - 1, 2 * cw, 1, cr, Math.max(0, cl - 1));
    // arms with mittens in the scarf's colour
    [[-1, 0], [1, 1]].forEach(([sd, li]) => { const ax = x + sd * q(6); T(ax, top + q(2), ax + sd * 0.6, top + q(9), 1.5 * K, 1.3 * K, cr, Math.max(0, cl - 1 + li)); R(ax - 1, top + q(9), 3, 2, c.scarf[0], c.scarf[1]); });
    // the scarf, its tail stirring
    R(x - q(4), top, 2 * q(4), 2, c.scarf[0], (px) => (px > x ? c.scarf[1] + 1 : c.scarf[1]));
    if (back) R(x - 1 + (o.wind ? 1 : 0), top + 2, 2, q(4), c.scarf[0], c.scarf[1]); else R(x - q(5) - (o.wind ? 1 : 0), top + 2, 2, q(3) + (o.wind ? 0 : 1), c.scarf[0], c.scarf[1]);
    // the head (it can shake: o.shake moves it a pixel either way)
    { const x = x0h + (o.shake || 0);
    if (back) {
      const hc = c.hat === 'hood' ? [cr, cl] : c.hair, hs = (px) => Sh(px > x + 1 ? hc[1] + 1 : hc[1]);
      b.ell(x + 0.5, hy, 3.6 * K, 3.9 * K, Rm(hc[0]), hs, id, em);
      if (c.hat === 'hood') b.ell(x + 0.5, hy - K, 4.8 * K, 4.6 * K, Rm(cr), (px) => Sh(px > x + 1 ? cl + 1 : cl), id, em);
      if (c.hat === 'cap') { b.ell(x + 0.5, hy - 2 * K, 4 * K, 2.8 * K, Rm(c.hc[0]), (px) => Sh(px > x + 1 ? c.hc[1] + 1 : c.hc[1]), id, em); b.ell(x + 0.5, hy - 5.4 * K, 1.4, 1.4, Rm(c.scarf[0]), Sh(c.scarf[1] + 1), id, em); }
      if (c.long && c.hat !== 'hood' && c.hat !== 'cap') R(x - q(3), hy, 2 * q(3) + 1, q(5), c.hair[0], c.hair[1]);
    } else {
    b.ell(x + 0.5, hy, 3.6 * K, 3.9 * K, Rm(c.skin), face, id, em);
    if (c.beard) R(x - q(3), hy + 1, 2 * q(3) + 1, q(3), c.hair[0], (px, py) => (py === Math.round(hy) + q(3) ? c.hair[1] - 1 : c.hair[1]));
    if (c.hat === 'cap') { b.ell(x + 0.5, hy - 2 * K, 4 * K, 2.8 * K, Rm(c.hc[0]), (px) => Sh(px > x + 1 ? c.hc[1] + 1 : c.hc[1]), id, em); R(x - q(4), hy - q(1), 2 * q(4) + 1, 1, c.hc[0], Math.max(0, c.hc[1] - 1)); b.ell(x + 1.5, hy - 5.4 * K, 1.4, 1.4, Rm(c.scarf[0]), Sh(c.scarf[1] + 1), id, em); }
    else if (c.hat === 'hood') { b.ell(x + 0.5, hy - K, 4.8 * K, 4.6 * K, Rm(cr), (px, py, nx, ny) => Sh(nx * nx + ny * ny < 0.55 && ny > -0.5 ? -1 : px > x + 1 ? cl + 1 : cl), id, em); b.ell(x + 0.5, hy + 0.3 * K, 3.2 * K, 3.4 * K, Rm(c.skin), face, id, em); if (c.beard) R(x - q(2), hy + q(2), 2 * q(2) + 1, 2, c.hair[0], c.hair[1]); }
    else { b.ell(x + 0.5, hy - 1.5 * K, 3.9 * K, 2.7 * K, Rm(c.hair[0]), (px) => Sh(px > x + 1 ? c.hair[1] + 1 : c.hair[1]), id, em); if (c.long) { R(x - q(4), hy - 1, 2, q(5), c.hair[0], c.hair[1]); R(x + q(4) - 1, hy - 1, 2, q(5), c.hair[0], c.hair[1] + 1); } }
    if (!dark) { const ey = Math.round(hy); if (o.blink) R(x - q(2), ey, 2 * q(2) + 1, 1, 'ink', 1); else { b.put(x - q(2) + 1, ey, 'ink', 0, id, em); b.put(x + q(2), ey, 'ink', 0, id, em); } b.rect(x, ey + q(2), 2, 1, 'red', 2, id, em); }
    }
    }
    b.outline(id, !dark);
  }

  // a villager hurrying left or right, seen from the side. They cover 110 px a second, four times their height: a run. A step is
  // 12 px of the way: the planted foot slides back under the body exactly as fast as the body moves on, so it stays put on the
  // snow, while the other swings through, lifted; the arms swing against the legs, the body leans in and bobs at mid-step.
  function runner(b, x, y, c, o) {
    const K = 1.35, q = (v) => Math.round(v * K), d = o.run.dir === 'R' ? 1 : -1;
    x = Math.round(x); y = Math.round(y) - (o.hop || 0);
    const id = o.id, em = 3, dark = o.dark, Rm = (r) => (dark ? 'ink' : r), Sh = (s) => (dark ? 0 : s);
    const R = (x0, y0, w, h, ramp, sh) => b.rect(x0, y0, w, h, Rm(ramp), typeof sh === 'function' ? (px, py) => Sh(sh(px, py)) : Sh(sh), id, em);
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, x0, y0, x1, y1, w0, w1, Rm(ramp), Sh(base), id, em);
    const S = 12, A = S / 2, steps = o.run.d / S, u = steps - Math.floor(steps), odd = Math.floor(steps) & 1;
    const bob = u > 0.25 && u < 0.75 ? 1 : 0, cr = c.coat[0], cl = c.coat[1];
    const top = y - q(17) - bob, hem = y - q(7) - bob, hw = q(3.5), hy = top - 4.5 * K;
    const plant = d * (A - u * S), swing = d * (-A + u * S), lift = Math.round(Math.sin(u * Math.PI) * 2.5);
    const feet = odd ? [[plant, 0], [swing, lift]] : [[swing, lift], [plant, 0]];      // [far leg, near leg]
    const leg = (k) => {
      const [fx, fl] = feet[k], fy = y - 2 - fl, kx = x + Math.round(fx), sh = k ? 2 : 1;
      if (c.long) { const bx = x + Math.max(-6, Math.min(6, Math.round(fx))); R(bx - (d > 0 ? 1 : 2), fy, 4, 2, 'ink', (px, py) => (py === fy ? sh : 0)); return; }
      T(x + d * (k ? 1 : -1) * 0.5, hem, kx, fy, 1.6 * K, 1.4 * K, 'ink', sh);
      R(kx - (d > 0 ? 1 : 2), fy, 4, 2, 'ink', (px, py) => (py === fy ? sh : 0));
    };
    const arm = (k) => { const a = -feet[k][0] * 0.55, sx = x + d * 0.5; T(sx, top + q(2), sx + a, top + q(8), 1.5 * K, 1.3 * K, cr, Math.max(0, cl - (k ? 0 : 1))); R(Math.round(sx + a) - 1, top + q(8), 3, 2, c.scarf[0], c.scarf[1] - (k ? 0 : 1)); };
    if (!c.long) leg(0);
    arm(0);
    // the coat, side on: narrower than from the front, the shoulders a pixel ahead of the hips; a long coat flares with the stride
    const bottom = c.long ? y - 1 : hem;
    for (let py = top; py < bottom; py++) {
      // a long coat's skirt swings toward the foot that is stepping out
      const sway = c.long && py > hem + 3 ? Math.sign(Math.round(feet[odd ? 1 : 0][0])) : 0;
      const r = py - top, lean = (r < q(5) ? d : 0) + sway, flare = c.long && py > hem ? Math.floor((py - hem) * 0.5) : 0;
      const w = r < 1 ? q(2.5) : hw + flare;
      for (let px = x - w + lean; px < x + w + lean; px++) { const uu = (px - x - lean + 0.5) / (hw + flare); b.put(px, py, Rm(cr), Sh(cl + (uu > 0.4 ? 1 : uu < -0.55 ? -1 : 0) - (r === q(6) ? 1 : 0)), id, em); }
    }
    if (!c.long) R(x - hw + d, hem - 1, 2 * hw, 1, cr, Math.max(0, cl - 1));
    // under a long coat only the boots show, stepping out in front and behind
    if (c.long) leg(0);
    leg(1);
    // the scarf: a band at the neck, its tail streaming out behind
    R(x - q(3) + d, top, 2 * q(3), 2, c.scarf[0], c.scarf[1] + 1);
    for (let k = 0; k < 4; k++) R(x - d * (q(3) + k) + (d > 0 ? -1 : 0), top + 1 + (k >> 1) + ((k + (o.wind ? 1 : 0)) & 1), 1, 2, c.scarf[0], c.scarf[1]);
    // the head in profile: the face toward where they run, an eye and a nose; hair, hood or cap behind and over it
    const hx = x + d, ey = Math.round(hy), face = (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return Sh(l > 0.3 ? 4 : l > -0.45 ? 3 : 2); };
    b.ell(hx + 0.5, hy, 3.4 * K, 3.8 * K, Rm(c.skin), face, id, em);
    if (c.hat === 'hood') { b.ell(hx + 0.5 - d * 1.2, hy - K, 4.6 * K, 4.5 * K, Rm(cr), (px) => Sh(px > hx + 1 ? cl + 1 : cl), id, em); b.ell(hx + 0.5 + d * 1.6, hy + 0.3 * K, 2.4 * K, 3.1 * K, Rm(c.skin), face, id, em); }
    else if (c.hat === 'cap') { b.ell(hx + 0.5 - d * 0.6, hy - 2 * K, 4 * K, 2.8 * K, Rm(c.hc[0]), (px) => Sh(px > hx + 1 ? c.hc[1] + 1 : c.hc[1]), id, em); R(hx - q(3), hy - q(1), 2 * q(3) + 1, 1, c.hc[0], Math.max(0, c.hc[1] - 1)); b.ell(hx + 0.5 - d * 4, hy - 4.4 * K, 1.4, 1.4, Rm(c.scarf[0]), Sh(c.scarf[1] + 1), id, em); R(hx - d * q(3) - (d > 0 ? 1 : 0), hy, 2, q(2), c.hair[0], c.hair[1]); }
    else { b.ell(hx + 0.5 - d * 1.2, hy - 1.2 * K, 3.8 * K, 2.8 * K, Rm(c.hair[0]), (px) => Sh(px > hx + 1 ? c.hair[1] + 1 : c.hair[1]), id, em); R(hx - d * q(3) - (d > 0 ? 1 : 1), hy - 1, 3, c.long ? q(6) : q(3), c.hair[0], c.hair[1]); }
    if (c.beard && c.hat !== 'hood') R(hx - (d > 0 ? 0 : q(3)), hy + 1, q(3) + 1, q(3), c.hair[0], c.hair[1]);
    if (!dark) { if (!o.blink) b.put(hx + d * q(2), ey, 'ink', 0, id, em); else R(hx + d * q(2) - (d > 0 ? 1 : 0), ey, 2, 1, 'ink', 1); b.put(hx + d * (q(3.4) + 1), ey + 1, c.skin, 2, id, em); }
    b.outline(id, !dark);
  }

  // ---------- the village, built once ----------
  // ---------- the twelve as faces (version 15): head and shoulders, about 30 px tall, big enough to read a face on a phone ----------
  // o: { eyes 'open' | 'wide' | 'shut', look -1 (up) | 0, brows 'flat' | 'up' | 'down', mouth 'smile' | 'flat' | 'o' | 'scream',
  // dark (taken: a silhouette, only the scarf keeps its colour), dx (a shake), id }. Drawn emissive: the band is not lit by the night.
  function bust(b, cx, y0, c, o) {
    cx = Math.round(cx + (o.dx || 0)); y0 = Math.round(y0);
    const id = o.id, em = 1, dark = o.dark, Rm = (r) => (dark ? 'fog' : r), Sh = (s) => (dark ? 1 : s), hx = cx + 0.5, hy = y0 + 10;
    const E = (ex, ey2, rx, ry, ramp, fn) => { for (let py = Math.floor(ey2 - ry); py <= Math.ceil(ey2 + ry); py++) for (let px = Math.floor(ex - rx); px <= Math.ceil(ex + rx); px++) { const nx = (px + 0.5 - ex) / rx, ny = (py + 0.5 - ey2) / ry; if (nx * nx + ny * ny > 1) continue; const v = typeof fn === 'function' ? fn(px, py, nx, ny) : fn; if (v >= 0) b.put(px, py, ramp, v, id, em); } };      // an ellipse; a shade below 0 leaves that pixel out
    const lit = (base) => (px, py, nx, ny) => Sh(base + (nx > 0.35 ? 1 : nx < -0.5 ? -1 : 0) + (ny < -0.6 ? 1 : 0));
    // shoulders and coat, then the scarf with its knot
    for (let py = y0 + 18; py <= y0 + 31; py++) { const w = 8.5 + (py - y0 - 18) * 0.3; for (let px = Math.round(cx - w); px <= Math.round(cx + w); px++) { const u = (px - cx) / w; b.put(px, py, Rm(c.coat[0]), Sh(c.coat[1] + (u > 0.45 ? 1 : u < -0.55 ? -1 : 0)), id, em); } }
    for (let py = y0 + 16; py <= y0 + 19; py++) for (let px = cx - 6; px <= cx + 6; px++) b.put(px, py, c.scarf[0], Math.max(0, c.scarf[1] - (dark ? 2 : 0) + (px > cx + 1 ? 1 : 0) - (py === y0 + 19 ? 1 : 0)), id, em);
    for (let py = y0 + 19; py <= y0 + 26; py++) b.rect(cx - 5 + (py > y0 + 23 ? -1 : 0), py, 3, 1, c.scarf[0], Math.max(0, c.scarf[1] - (dark ? 2 : 0) - (py > y0 + 23 ? 1 : 0)), id, em);
    // the head: a hood behind it, the face, a beard, then a cap or hair over the top
    if (c.hat === 'hood') E(hx, hy - 0.5, 8.6, 9, Rm(c.coat[0]), lit(c.coat[1]), id, em);
    E(hx, hy, 6.4, 7.4, Rm(c.skin), (px, py, nx, ny) => Sh(nx * 0.5 - ny * 0.4 > 0.3 ? 4 : nx * 0.5 - ny * 0.4 > -0.35 ? 3 : 2), id, em);
    if (c.beard && !dark) E(hx, hy + 3.5, 6, 4.4, c.hair[0], (px, py, nx, ny) => (py < hy + 1.5 ? -1 : c.hair[1] + (nx > 0.3 ? 1 : 0)), id, em);
    if (c.hat === 'cap') { E(hx, hy - 4.6, 7.2, 5, Rm(c.hc[0]), (px, py, nx, ny) => (py > hy - 2.5 ? -1 : Sh(c.hc[1] + (nx > 0.3 ? 1 : 0) + ((px % 2) && py < hy - 5 ? 0 : 0))), id, em); b.rect(cx - 6, Math.round(hy - 3), 14, 1, Rm(c.hc[0]), Sh(Math.max(0, c.hc[1] - 1)), id, em); E(hx + 1, hy - 10.5, 1.8, 1.8, c.scarf[0], Math.max(0, c.scarf[1] - (dark ? 2 : 0)), id, em); }
    else if (c.hat !== 'hood') { E(hx, hy - 3, 7, 5.6, Rm(c.hair[0]), (px, py, nx, ny) => (py > hy - 3 + (Math.abs(px - hx) > 4 ? 3 : 0) ? -1 : Sh(c.hair[1] + (nx > 0.3 ? 1 : 0))), id, em); if (c.long) { b.rect(cx - 7, Math.round(hy - 3), 2, 10, Rm(c.hair[0]), Sh(c.hair[1]), id, em); b.rect(cx + 6, Math.round(hy - 3), 2, 10, Rm(c.hair[0]), Sh(c.hair[1] + 1), id, em); } }
    else E(hx, hy - 6.5, 7, 3.2, Rm(c.coat[0]), (px, py, nx, ny) => (py > hy - 5 ? -1 : Sh(c.coat[1] + (nx > 0.3 ? 1 : 0))), id, em);
    // the outline: a blue-grey line, not each colour's darkest shade (those are near-black, which reads as a hole on a phone)
    { const bx = b.box[id]; if (bx) { const W2 = 360, ins = (xx, yy) => xx >= 0 && yy >= 0 && xx < W2 && yy < b.H && b.ID[yy * W2 + xx] === id, ed = [];
      for (let y = bx[1]; y <= bx[3]; y++) for (let x = bx[0]; x <= bx[2]; x++) if (ins(x, y) && (!ins(x - 1, y) || !ins(x + 1, y) || !ins(x, y - 1) || !ins(x, y + 1))) ed.push(y * W2 + x);
      const fogI = RI.fog; ed.forEach((k) => { b.R[k] = fogI; b.S[k] = dark ? 0 : 1; b.EM[k] = 1; });
      for (let y = bx[1]; y <= bx[3]; y++) for (let x = bx[0]; x <= bx[2]; x++) { const k = y * W2 + x; if (b.ID[k] !== id) continue; while (b.S[k] < 5 && LUMA[b.R[k] * 6 + b.S[k]] < 24) b.S[k]++; } } }
    if (dark) return;
    // the face: eyes, brows, mouth
    const ey = Math.round(hy) + 1, L = cx - 3, Rx = cx + 2, ink = (x, y) => b.put(x, y, 'ink', 0, id, em);
    if (o.eyes === 'shut') { ink(L, ey); ink(L + 1, ey); ink(Rx, ey); ink(Rx + 1, ey); }
    else if (o.eyes === 'wide') [L, Rx].forEach((ex) => { b.rect(ex, ey - 1, 2, 2, 'white', 5, id, em); ink(ex + (ex === L ? 1 : 0), ey - 1 + (o.look < 0 ? 0 : 1)); });
    else [L, Rx].forEach((ex) => { ink(ex + (ex === L ? 1 : 0), ey - 1); ink(ex + (ex === L ? 1 : 0), ey); });
    const by = ey - 3;
    if (o.brows === 'up') { ink(L, by); ink(L + 1, by - 1); ink(Rx, by - 1); ink(Rx + 1, by); }
    else if (o.brows === 'down') { ink(L, by - 1); ink(L + 1, by); ink(Rx, by); ink(Rx + 1, by - 1); }
    else if (o.brows === 'flat') { ink(L, by); ink(L + 1, by); ink(Rx, by); ink(Rx + 1, by); }
    const my = ey + 4;
    if (o.mouth === 'smile') { b.rect(cx - 1, my, 3, 1, 'wine', 2, id, em); b.put(cx - 2, my - 1, 'wine', 2, id, em); b.put(cx + 2, my - 1, 'wine', 2, id, em); }
    else if (o.mouth === 'o') b.rect(cx, my - 1, 2, 2, 'ink', 0, id, em);
    else if (o.mouth === 'scream') { b.rect(cx - 1, my - 2, 4, 4, 'ink', 0, id, em); b.rect(cx, my + 1, 2, 1, 'red', 3, id, em); }
    else b.rect(cx - 1, my, 3, 1, 'wine', 2, id, em);
  }
  // the band: two rows of six cells along the bottom. Each face sits in a window that says how its night will go: warm (safe under a
  // roof with someone), cold with frost (alone or outside: it would be taken), dark (taken). The one picked has a gold frame, their
  // foes a red frame and a cross. Returns where it is, so ui() can write the names under the faces.
  const CELL = 58, CELLH = 46;
  function bandTop(sc) { return sc.H - 2 * CELLH - 4; }
  function endTop(sc) { return sc.H - 52 - 2 * CELLH; }      // at the end of a week the band sits over the PLAY AGAIN button
  // E (the end of a week): { won, endT }: every face once more, one by one; the taken dark, with when and why written by ui()
  function band12(fb, sc, C, t, ev, gone, frac, night, E) {
    const top = E ? endTop(sc) : bandTop(sc), W0 = (360 - 6 * CELL) / 2, R = RU(), sel = !E && sc.sel !== null ? sc.v[sc.sel] : null, day = !E && sc.phase === 'day';
    // by day pale portraits on the snow (the band keeps the day bright); at night lit windows on a cold band (never near-black)
    { const r0 = RI[night ? 'fog' : 'snow'], sBg = night ? (E ? 2 : 1) : 4; for (let y = Math.max(0, top - 4); y < sc.H; y++) { const a = y * 360, sh = y === top - 4 ? 3 : sBg; fb.R.fill(r0, a, a + 360); fb.S.fill(sh, a, a + 360); fb.EM.fill(1, a, a + 360); fb.ID.fill(0, a, a + 360); } }
    // a cell is drawn once for each look it takes and copied after that (a face changes only with its state, a blink or a shiver)
    const cache = C.cells || (C.cells = new Map()); if (cache.size > 600) cache.clear();
    const kn = sc.knock, knH = kn && kn.heard ? sc.houses[kn.house] : null, hush = knH && kn.settled && sc.left < kn.at + 0.5 && sc.left > kn.at - 1.6;
    sc.v.forEach((p, i) => {
      if (E && E.endT < 0.15 + i * 0.08) return;      // the end: the faces come in one by one
      const x0 = Math.round(W0 + (i % 6) * CELL), y0 = top + Math.floor(i / 6) * CELLH, wx = x0 + 3, wy = y0, ww = CELL - 6, wh = 34;
      const g = gone[p.id], dying = !E && !p.alive && g && t - g.t < 0.8 && t >= g.t, h = p.house !== null ? sc.houses[p.house] : null;
      const safe = p.alive && p.state === 'home' && h && h.occ.length === 2, walking = p.alive && p.state === 'walk', lonely = !E && p.alive && !safe && !walking;
      const stormed = !E && p.alive && p.state === 'out' && p.door !== null && day && frac > 0.8;
      // the window
      // the window (night) or the paper (day): warm for safe, cold for alone or outside, dark for taken, red while being taken
      let ramp, s0, s1, fr, fs;
      if (!p.alive && !dying) { ramp = 'fog'; s0 = 3; s1 = 3; fr = 'fog'; fs = 1; }      // an empty window with their shadow in it
      else if (dying) { ramp = 'red'; s0 = 2; s1 = ((t * 12) | 0) % 2 ? 4 : 3; fr = 'red'; fs = 1; }
      else if (night) {
        if (safe) { ramp = 'straw'; s0 = hush && knH === h ? 0 : 1; s1 = s0 + 1; fr = 'wood'; fs = 2; }      // a step under the village's own lit rooms
        else if (lonely) { ramp = 'ice'; s0 = 0; s1 = 1; fr = 'fog'; fs = 0; }
        else { ramp = 'slate'; s0 = 2; s1 = 3; fr = 'fog'; fs = 0; }
      } else if (lonely) { ramp = 'snow'; s0 = 4; s1 = 5; fr = 'ice'; fs = 2; }
      else { ramp = 'cream'; s0 = 4; s1 = 5; fr = safe ? 'wood' : 'stone'; fs = safe ? 3 : 4; }
      // the face, and what it shows
      const o = { id: 30 + i, eyes: 'open', brows: '', mouth: 'flat', look: 0, dx: 0 };
      if (!p.alive && !dying) o.dark = true;
      else if (dying) { o.eyes = 'wide'; o.brows = 'up'; o.mouth = 'scream'; o.dx = [1, -1][((t * 30) | 0) % 2]; }
      else if (night) {
        if (lonely) { o.eyes = 'wide'; o.look = -1; o.brows = 'up'; o.mouth = 'o'; o.dx = ((t * 9 + i) | 0) % 2; }
        else if (hush && knH === h) { o.eyes = 'shut'; o.brows = 'down'; o.mouth = 'flat'; }
        else { o.eyes = ((t * 0.4 + i * 0.17) % 1) < 0.06 ? 'shut' : 'open'; o.brows = 'up'; }
      } else if (stormed) { o.brows = 'down'; o.mouth = 'flat'; }
      else if (lonely) { o.brows = 'up'; o.mouth = 'o'; if (day && frac < 0.25) { o.eyes = 'wide'; o.dx = ((t * 9 + i) | 0) % 2; } }
      else if (safe) { o.mouth = 'smile'; o.eyes = ((t * 0.37 + i * 0.13) % 1) < 0.045 ? 'shut' : 'open'; }
      if (E) {
        // the end of the week: a taken face flashes red as it comes in, then stays dark; a won week's survivors smile on warm paper
        // and bob in a wave once all are in; a lost week's few look grim in cold windows
        const rv = E.endT - 0.15 - i * 0.08, fl = rv < 0.14;
        Object.assign(o, { eyes: 'open', brows: '', mouth: 'flat', look: 0, dx: 0, dark: !p.alive });
        if (!p.alive) { ramp = fl ? 'red' : 'fog'; s0 = 3; s1 = 3; fr = fl ? 'red' : 'fog'; fs = 1; }
        else if (E.won) { ramp = 'cream'; s0 = 4; s1 = 5; fr = 'wood'; fs = 3; o.mouth = 'smile'; o.eyes = ((t * 0.37 + i * 0.13) % 1) < 0.045 ? 'shut' : 'open'; }
        else { ramp = 'ice'; s0 = 1; s1 = 2; fr = 'fog'; fs = 1; o.brows = 'down'; }
      }
      const lift = E ? (E.won && p.alive && E.endT > 1.3 ? Math.max(0, Math.round(2.4 * Math.sin(t * 7 - i * 0.6))) : 0) : sel === p && day ? 2 : 0, foe = !!(sel && day && sel !== p && p.alive && sc.hasFeud(sel.id, p.id)), ok = !!(sel && day && sel !== p && lonely && !foe), gk = sel === p && day ? (((t * 6) | 0) % 2 ? 5 : 4) : 0;
      const key = [i, night ? 1 : 0, E ? (E.won ? 'W' : 'L') : '', ramp, s0, s1, fr, fs, o.eyes, o.brows, o.mouth, o.look, o.dx, o.dark ? 1 : 0, lift, lonely && !night && !stormed ? 1 : 0, stormed ? 1 : 0, gk, foe ? 1 : 0, ok ? 1 : 0].join(',');
      const cy0 = y0 - 2, cw = CELL, chh = CELLH, hit = cache.get(key);
      if (hit) { for (let r = 0; r < chh; r++) { const a = (cy0 + r) * 360 + x0, o2 = r * cw; fb.R.set(hit.R.subarray(o2, o2 + cw), a); fb.S.set(hit.S.subarray(o2, o2 + cw), a); fb.EM.set(hit.EM.subarray(o2, o2 + cw), a); } return; }
      fb.rect(wx - 1, wy - 1, ww + 2, wh + 2, fr, fs, 0, 1);
      fb.rect(wx, wy, ww, wh, ramp, (px, py) => { const dx = (wx + ww - 1 - px) / ww, dy = (py - wy) / wh; return dx * dx + dy * dy * 1.6 < 0.3 ? s1 : s0; }, 0, 1);      // its light comes from a lamp in the top right corner
      bust(fb, x0 + CELL / 2, wy + 3 - lift, CAST[p.id], o);
      // the frame round the window clips the bust's shoulders: redraw the sill
      fb.rect(wx - 1, wy + wh, ww + 2, 1, fr, fs, 0, 1); fb.rect(wx - 1, wy + wh + 1, ww + 2, CELLH - wh - 1, night ? 'fog' : 'snow', night ? (E ? 2 : 1) : 4, 0, 1);
      if (lonely && !night && !stormed) frost(fb, wx + 2, wy + 2);
      if (stormed) anger(fb, wx + ww - 5, wy + 3);
      if (gk) { const k = gk; fb.rect(wx - 2, wy - 2, ww + 4, 1, 'gold', k, 0, 1); fb.rect(wx - 2, wy + wh + 1, ww + 4, 1, 'gold', k, 0, 1); fb.rect(wx - 2, wy - 2, 1, wh + 4, 'gold', k, 0, 1); fb.rect(wx + ww + 1, wy - 2, 1, wh + 4, 'gold', k, 0, 1); }
      else if (foe) { fb.rect(wx - 2, wy - 2, ww + 4, 1, 'red', 4, 0, 1); fb.rect(wx - 2, wy + wh + 1, ww + 4, 1, 'red', 4, 0, 1); fb.rect(wx - 2, wy - 2, 1, wh + 4, 'red', 4, 0, 1); fb.rect(wx + ww + 1, wy - 2, 1, wh + 4, 'red', 4, 0, 1); cross(fb, wx + ww - 9, wy + 2); }
      else if (ok) { fb.rect(wx - 2, wy - 2, ww + 4, 1, 'sp3', 3, 0, 1); fb.rect(wx - 2, wy + wh + 1, ww + 4, 1, 'sp3', 3, 0, 1); fb.rect(wx - 2, wy - 2, 1, wh + 4, 'sp3', 3, 0, 1); fb.rect(wx + ww + 1, wy - 2, 1, wh + 4, 'sp3', 3, 0, 1); tick(fb, wx + ww - 9, wy + 3); }
      const keep = { R: new Int8Array(cw * chh), S: new Int8Array(cw * chh), EM: new Uint8Array(cw * chh) };
      for (let r = 0; r < chh; r++) { const a = (cy0 + r) * 360 + x0; keep.R.set(fb.R.subarray(a, a + cw), r * cw); keep.S.set(fb.S.subarray(a, a + cw), r * cw); keep.EM.set(fb.EM.subarray(a, a + cw), r * cw); }
      cache.set(key, keep);
    });
  }
  // ---------- the hearsay as faces (version 17): the morning's report and the first day's warning were lines of names ("STORMED
  // OUT: ELS ON COR, ANNA ON LOTTE, ..."). Now a pale board along the bottom: each one taken an empty window with the reason, each
  // feud two angry faces with a red crack between them (the one who stormed out in a cold window with the red mark). The rules'
  // own words are read for who (sc.news), so the board says exactly what the report said. ----------
  const FW = 36, FH = 34;
  // one face in a window, drawn once for each look it takes and copied after that
  function faceTile(fb, C, cx, wy, cast, o) {
    cx = Math.round(cx); const wx = cx - FW / 2, x0 = wx - 2, y0 = wy - 2, w = FW + 4, h = FH + 5, cache = C.cells || (C.cells = new Map());
    const key = ['H', o.id, o.ramp, o.s0, o.fr, o.fs, o.eyes, o.brows, o.mouth, o.dx || 0, o.dark ? 1 : 0, o.mark ? 1 : 0].join(','), hit = cache.get(key);
    if (hit) { for (let r = 0; r < h; r++) { const a = (y0 + r) * 360 + x0, o2 = r * w; fb.R.set(hit.R.subarray(o2, o2 + w), a); fb.S.set(hit.S.subarray(o2, o2 + w), a); fb.EM.set(hit.EM.subarray(o2, o2 + w), a); } return; }
    fb.rect(wx - 1, wy - 1, FW + 2, FH + 2, o.fr, o.fs, 0, 1);
    fb.rect(wx, wy, FW, FH, o.ramp, (px, py) => { const dx = (wx + FW - 1 - px) / FW, dy = (py - wy) / FH; return dx * dx + dy * dy * 1.6 < 0.3 ? Math.min(5, o.s0 + 1) : o.s0; }, 0, 1);
    bust(fb, cx, wy + 3, cast, o);
    fb.rect(wx - 1, wy + FH, FW + 2, 1, o.fr, o.fs, 0, 1);
    if (o.mark) anger(fb, wx + FW - 5, wy + 3);
    const keep = { R: new Int8Array(w * h), S: new Int8Array(w * h), EM: new Uint8Array(w * h) };
    for (let r = 0; r < h; r++) { const a = (y0 + r) * 360 + x0; keep.R.set(fb.R.subarray(a, a + w), r * w); keep.S.set(fb.S.subarray(a, a + w), r * w); keep.EM.set(fb.EM.subarray(a, a + w), r * w); }
    cache.set(key, keep);
  }
  // what the board holds, read from the rules' report. first: the first day's warning (the feuds the week starts with)
  function hearRead(sc, first) {
    const who = (n) => sc.v.find((p) => p.name === n), out = { taken: [], pairs: [], lines: [] };
    if (first) { Object.keys(sc.feuds).forEach((k) => { const [a, b] = k.split(':').map((q) => sc.v[+q]); if (a && b) out.pairs.push([a, b]); }); return out; }
    sc.news.forEach((ln) => {
      if (ln.startsWith('TAKEN:')) ln.slice(6).replace(/\.$/, '').split(',').forEach((q) => { const m = /^\s*(\S+)(?: \((\w+)\))?\s*$/.exec(q), pp = m && who(m[1]); if (pp) out.taken.push([pp, m[2] || 'OPENED']); });
      else if (ln.includes('STORMED OUT')) { const re = /(\w+) (?:STORMED OUT )?ON (\w+)/g; let m; while ((m = re.exec(ln))) { const a = who(m[1]), b = who(m[2]); if (a && b) out.pairs.push([a, b]); } }
      else out.lines.push(ln);
    });
    return out;
  }
  // draws the board's faces into the picture and returns where its words go (ui() writes them)
  function hearsay(fb, sc, C, t, first) {
    const R = RU(), since = first ? sc.t : R.MORNING_LEN - sc.left, d = hearRead(sc, first), words = [], rows = [];
    const INK = '#363c4a', BLUE = '#2c3c5c', REDD = '#c42636', ORG = '#c25400', GRN = '#1e7a46';
    if (first) rows.push(['t', 'TWO TO A HOUSE BEFORE DARK.', INK], ['t', 'FEUDS: NEVER UNDER ONE ROOF', ORG], ['p']);
    else {
      d.lines.filter((l) => l.startsWith('NOBODY')).forEach((l) => rows.push(['t', l, GRN]));
      if (d.taken.length) rows.push(['k']);
      d.lines.filter((l) => l.startsWith('IT KNOCKED')).forEach((l) => wrap(l, 27).forEach((w2) => rows.push(['t', w2, BLUE])));
      if (d.pairs.length) rows.push(['t', d.pairs.length > 1 ? 'NEW FEUDS: THEY FELL OUT' : 'A NEW FEUD: THEY FELL OUT', ORG], ['p']);
      d.lines.filter((l) => !l.startsWith('NOBODY') && !l.startsWith('IT KNOCKED')).forEach((l) => wrap(l, 27).forEach((w2) => rows.push(['t', w2, REDD])));
      rows.push(['g']);      // TAP TO GO ON: its room is kept from the start, so the board never jumps
    }
    const hOf = { t: 18, p: 51, k: 50, g: 24 }, h = rows.reduce((a, r) => a + hOf[r[0]], 0) + 12, top = sc.H - h;
    { const r0 = RI.snow; for (let y = Math.max(0, top - 4); y < sc.H; y++) { const a = y * 360; fb.R.fill(r0, a, a + 360); fb.S.fill(y === top - 4 ? 3 : 4, a, a + 360); fb.EM.fill(1, a, a + 360); fb.ID.fill(0, a, a + 360); } }
    let y = top + 6, nid = 30;
    rows.forEach((r) => {
      if (r[0] === 't') words.push([r[1], 180, y + 2, 2, r[2]]);
      else if (r[0] === 'g') { if (since > 0.6) words.push(['TAP TO GO ON', 180, y + 6, 2, Math.sin(t * 4) > -0.3 ? BLUE : '#8a9ab8']); }
      else if (r[0] === 'k') {
        // the taken: an empty window with their shadow and scarf, the reason over it; each flashes red as it comes in
        // (the word TAKEN stands left of them, in the same row: the board stays low)
        const n = d.taken.length, sp = Math.min(54, 268 / n), gw = 68 + sp * (n - 1) + FW, left = Math.round(180 - gw / 2), xs = left + 68 + FW / 2;
        // on a red card: the worst news of the morning is the loudest thing on the board
        { const cx0 = Math.max(0, left - 8), cw2 = Math.min(360 - cx0, gw + 16), rr = RI.red; for (let yy = y - 3; yy < y + 47; yy++) { const a2 = yy * 360 + cx0; fb.R.fill(rr, a2, a2 + cw2); fb.S.fill(3, a2, a2 + cw2); } }
        words.push(['TAKEN', left, y + 12, 2, '#ffffff', null, 'left']);
        d.taken.forEach(([pp, why], i) => {
          const rv = since - 0.1 - i * 0.06; if (rv < 0) return; const fl = rv < 0.14, cx = Math.round(xs + i * sp);      // all in before a tap can go on (0.6 s)
          faceTile(fb, C, cx, y, CAST[pp.id], { id: nid++, dark: true, eyes: 'open', brows: '', mouth: 'flat', ramp: fl ? 'red' : 'fog', s0: 3, fr: fl ? 'red' : 'fog', fs: 1 });
          words.push([why, cx, y + 24, 1, '#ff6470', '#18223a'], [pp.name, cx, y + 37, 1, '#ffd8d0']);
        });
      } else {
        // the feuds: two angry faces, a red crack between them. In the morning they shout as they come in, and the one who stormed
        // out sits in a cold window with the red mark (the other still has the house)
        // each pair on a white card of its own, so four in a row still read as four pairs
        const n = d.pairs.length, gap = 8, pw = FW * 2 + gap, sp = n > 3 ? pw + 8 : Math.min(118, 344 / n), xs = 180 - sp * (n - 1) / 2, y1 = y + 3;
        d.pairs.forEach(([a, b], j) => {
          const rv = since - (first ? 0.3 + j * 0.2 : 0.25 + j * 0.11); if (rv < 0) return;
          const mid = Math.round(xs + j * sp), hot = !first && rv < 0.7, sh = hot ? ((t * 14) | 0) % 2 : 0;
          { const mg = n > 3 ? 3 : 5, cx0 = mid - pw / 2 - mg, cw2 = pw + 2 * mg, r5 = RI.snow; for (let yy = y1 - 3; yy < y1 + 47; yy++) { const a2 = yy * 360 + cx0; fb.R.fill(r5, a2, a2 + cw2); fb.S.fill(5, a2, a2 + cw2); } }
          [a, b].forEach((pp, k) => faceTile(fb, C, mid + (k ? 1 : -1) * (FW + gap) / 2, y1, CAST[pp.id], {
            id: nid++, eyes: 'open', brows: 'down', mouth: hot && sh === k ? 'o' : 'flat', dx: hot ? (sh === k ? (k ? -1 : 1) : 0) : 0,
            ramp: !first && k === 0 ? 'ice' : 'cream', s0: !first && k === 0 ? 3 : 4, fr: 'red', fs: 3, mark: !first && k === 0 }));
          const g2 = Math.min(1, rv / 0.25), yb = y1 + 1 + Math.round((FH - 2) * g2); let ax = mid, ay = y1 + 1;
          for (let q = 1; ay < yb; q++) { const by = Math.min(yb, ay + 5), bx = mid + (q % 2 ? 2 : -2); fb.line(ax, ay, bx, by, 'red', 4, 2, 0, 1); ax = bx; ay = by; }
          words.push([a.name, mid - (FW + gap) / 2, y1 + 37, 1, INK], [b.name, mid + (FW + gap) / 2, y1 + 37, 1, INK]);
        });
      }
      y += hOf[r[0]];
    });
    return { top, words };
  }
  function treeLine(sc) { return RU().TOP + sc.OY + RU().FOREST - 10; }
  function pineTree(b, x, base, h, sh, snowy) {
    const trunk = Math.max(2, Math.round(h * 0.18));
    b.rect(x - 1, base - trunk, 2, trunk, 'bark', 2);
    for (let k = 0; k < h - trunk; k++) { const q = k / (h - trunk), w = Math.floor(q * h * 0.36 + (k % 5 === 4 ? 1 : 0)), py = base - h + k; for (let dx = -w; dx <= w; dx++) b.put(x + dx, py, 'pine', dx > w * 0.3 ? sh + 1 : dx < -w * 0.5 ? sh - 1 : sh); if (snowy && k % 5 === 4 && w > 1) for (let dx = Math.max(-w + 1, 0); dx <= w; dx++) b.put(x + dx, py, 'snow', dx > w * 0.4 ? 5 : 4); }
    b.put(x, base - h, 'pine', sh + 1);
  }
  function build(sc, ctx) {
    const H = sc.H, OY = sc.OY, R = RU(), wb = Buf(W, H), TL = treeLine(sc), LY = sc.laneY;
    // snow everywhere, in soft patches of two shades, bluer in the hollows
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = noise2(x * 0.045, y * 0.045, 3) * 0.7 + noise2(x * 0.11, y * 0.11, 9) * 0.3; wb.put(x, y, 'snow', v > 0.5 ? 5 : v > 0.16 ? 4 : 3); }
    // the forest along the top: rows of pines, the back rows darker, a gap in the middle where the path comes out
    const rows = []; for (let base = TL + 2, k = 0; base - 22 > -18; base -= 9 + (k % 3), k++) rows.push({ base, k });
    rows.reverse().forEach(({ base, k }) => {
      const front = k === 0, sh = front ? 2 : k === 1 ? 2 : k < 4 ? 1 : 1;
      if (k >= 2 && k % 2 === 0) for (let x = 0; x < W; x++) { const h = 2 + Math.round(noise2(x * 0.06, k, 21) * 3); for (let y = base - 10; y < base - 10 + h; y++) { const i = y * W + x; if (y >= 0 && wb.R[i] === RI.pine) wb.put(x, y, 'fog', 2); } }
      for (let x = -6 + ((k * 7) % 11); x < W + 8; x += 11 + Math.floor(hash(x + k * 97, 5) * 8)) { if (front && x > 158 && x < 202) continue; if (!front && x > 166 && x < 194) continue; pineTree(wb, x, base + Math.floor(hash(x, k) * 3), 18 + Math.floor(hash(x, 6 + k) * 16), sh, k < 2); }
    });
    // the floor of the forest, and the path: trodden snow with old prints leading into the dark
    for (let y = 0; y < TL; y++) for (let x = 162; x < 198; x++) { const v = noise2(x * 0.2, y * 0.2, 4); const i = y * W + x; if (wb.R[i] === RI.snow) wb.S[i] = v > 0.5 ? 4 : 3; }
    for (let y = TL - 4; y > 2; y -= 7) { const x = 177 + Math.round(Math.sin(y * 0.3) * 4); wb.rect(x, y, 2, 3, 'ice', 2); wb.rect(x + 5, y - 3, 2, 3, 'ice', 2); }
    // a band of mist where the trees meet the snow
    for (let x = 0; x < W; x++) { const h = 3 + Math.round(noise2(x * 0.05, 0, 11) * 4); for (let y = TL - h; y < TL + 2; y++) { const i = y * W + x; if (y >= 0 && (wb.R[i] === RI.pine || wb.R[i] === RI.bark || wb.R[i] === RI.snow)) wb.put(x, y, 'fog', y < TL - h + 1 ? 4 : 3); } }
    // the lanes: trodden snow, a little lower, with footprints
    const lane = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const e = Math.min(y - y0, y0 + h - 1 - y, x - x0, x0 + w - 1 - x); const v = noise2(x * 0.15, y * 0.15, 7); wb.put(x, y, 'snow', e < 1 ? 4 : v > 0.55 ? 3 : 2); } };
    for (let r = 0; r < 3; r++) lane(16, LY[r] - 7, 328, 14);
    lane(R.LANES_X[0] - 7, LY[3] - 7, R.LANES_X[1] - R.LANES_X[0] + 14, 14);
    R.LANES_X.forEach((lx) => lane(lx - 7, TL - 2, 14, LY[3] - TL + 9));
    const print = (x, y) => { wb.rect(x, y, 2, 3, 'ice', 2); wb.rect(x + 1, y + 1, 1, 1, 'ice', 3); };
    for (let r = 0; r < 3; r++) for (let x = 24; x < 340; x += 13) print(x + Math.floor(hash(x, r) * 4), LY[r] - 4 + Math.floor(hash(x, r + 5) * 7));
    R.LANES_X.forEach((lx, j) => { for (let y = TL + 4; y < LY[3]; y += 12) print(lx - 4 + Math.floor(hash(y, j) * 6), y); });
    // the houses, back row first so that nothing of a front house sits under a back one
    sc.houses.forEach((h, k) => house(wb, h, k));
    // drifts of deeper snow against the sides of the village, a fence post or two, a woodpile
    [[22, LY[0] + 24], [334, LY[1] + 20], [26, LY[2] + 22]].forEach(([x, y], k) => { wb.rect(x - 1, y - 9, 3, 11, 'bark', (px, py) => (py === y - 9 ? 3 : px === x + 1 ? 2 : 1)); wb.rect(x - 2, y - 10, 5, 2, 'snow', 5); });
    const bush = (x, y, r) => { wb.ell(x, y, r, r * 0.7, 'pine', (px, py, nx, ny) => (ny < -0.2 ? 3 : nx > 0.3 ? 2 : 1)); wb.ell(x + 0.5, y - r * 0.45, r * 0.8, r * 0.35, 'snow', (px, py, nx, ny) => (nx > 0.2 ? 5 : 4)); };
    bush(R.LANES_X[0] - 30, LY[3] - 10, 7); bush(R.LANES_X[1] + 30, LY[3] - 12, 6); bush(338, LY[2] - 50, 6); bush(22, LY[1] - 48, 5);
    if (H > LY[3] + 70) {
      const fy = LY[3] + 44;
      for (let x = 14; x < W - 10; x += 14) { if (x > 150 && x < 210) continue; wb.rect(x, fy - 10, 2, 12, 'bark', (px, py) => (px === x ? 1 : 2)); wb.rect(x - 1, fy - 11, 4, 1, 'snow', 5); }
      for (let x = 14; x < W - 10; x++) { if (x > 150 && x < 210) continue; wb.put(x, fy - 7, 'bark', 2); wb.put(x, fy - 3, 'bark', 2); if (x % 2) wb.put(x, fy - 8, 'snow', 5); }
      [[70, fy + 38, 24, 14], [296, fy + 44, 28, 16]].forEach(([x, y, rx, ry]) => { wb.ell(x, y, rx, ry, 'straw', (px, py, nx, ny) => (ny < -0.3 && nx > -0.3 ? 3 : nx > 0.2 ? 2 : 1)); wb.ell(x + 1, y - ry * 0.55, rx * 0.85, ry * 0.4, 'snow', (px, py, nx, ny) => (nx > 0.1 ? 5 : 4)); wb.rect(x - 1, y - ry - 6, 2, 8, 'bark', 2); });
      const wx = 180, wy = fy + 30; wb.ell(wx, wy + 4, 9, 4, 'stone', 1); wb.rect(wx - 9, wy - 6, 18, 10, 'stone', (px, py) => (py === wy - 6 ? 4 : px < wx - 6 ? 2 : px > wx + 5 ? 2 : 3)); wb.rect(wx - 6, wy - 4, 12, 6, 'ink', 1); wb.rect(wx - 8, wy - 20, 2, 14, 'bark', 2); wb.rect(wx + 6, wy - 20, 2, 14, 'bark', 2); wb.poly([[wx - 12, wy - 19], [wx, wy - 26], [wx + 12, wy - 19]], 'slate', 2); wb.poly([[wx - 12, wy - 21], [wx, wy - 28], [wx + 12, wy - 21]], 'snow', 5); wb.rect(wx - 1, wy - 18, 2, 10, 'rope', 3);
      bush(40, fy + 12, 6); bush(330, fy + 8, 7);
    }
    const wp = [R.LANES_X[1] + 54, LY[3] - 26]; for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) { const cx = wp[0] + i * 6 + row * 3, cy = wp[1] + 14 - row * 5; wb.ell(cx, cy, 3, 2.6, 'wood', (px, py, nx, ny) => (nx * nx + ny * ny < 0.45 ? 4 : nx > 0.3 ? 3 : 2)); } wb.rect(wp[0] - 2, wp[1] - 2, 28, 2, 'snow', 5);
    // the strip along the top: a dark plate in a wooden frame, where the day, the clock and the living are written
    const img = ctx.createImageData(W, H);
    // where the evening fog may lie (version 18): snow, prints and mist outside the houses
    const ground = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) { const r = wb.R[i]; ground[i] = r === RI.snow || r === RI.ice || r === RI.fog ? 1 : 0; }
    sc.houses.forEach((h) => { for (let y = Math.max(0, h.y - 36); y < Math.min(H, h.y + 30); y++) ground.fill(0, y * W + Math.max(0, h.x - 40), y * W + Math.min(W, h.x + 41)); });
    return { H, OY, houses: sc.houses, wb, img, out32: new Uint32Array(img.data.buffer), lastT: 0, prints: [], seen: {}, ground };
  }
  // no two houses alike: walls, floorboards, the stove's side, the furniture, the rug, the roof's drift, the thing in the yard
  const HOUSES = [
    { wall: 'wood', floor: 'floor', stove: 'L', items: ['bed', 'shelf'], rug: ['wine', 'oval'], drift: 1, yard: 'barrel' },
    { wall: 'plank', floor: 'birch', stove: 'R', items: ['table', 'chest'], rug: ['velvet', 'rect'], drift: -1, yard: 'sled' },
    { wall: 'bark', floor: 'floor', stove: 'L', items: ['bench', 'loom'], rug: ['rope', 'rect'], drift: 0, yard: 'logs' },
    { wall: 'plank', floor: 'floor', stove: 'R', items: ['bed', 'table'], rug: ['sp4', 'oval'], drift: 1, yard: 'lamp' },
    { wall: 'wood', floor: 'birch', stove: 'L', items: ['chest', 'shelf'], rug: ['wine', 'rect'], drift: -1, yard: 'bucket' },
    { wall: 'bark', floor: 'birch', stove: 'R', items: ['bench', 'bed'], rug: ['velvet', 'oval'], drift: 0, yard: 'broom' },
    { wall: 'wood', floor: 'floor', stove: 'R', items: ['loom', 'table'], rug: ['rose', 'rect'], drift: 1, yard: 'sled' },
    { wall: 'plank', floor: 'birch', stove: 'L', items: ['shelf', 'bench'], rug: ['rope', 'oval'], drift: -1, yard: 'barrel' },
    { wall: 'bark', floor: 'floor', stove: 'L', items: ['table', 'bed'], rug: ['sp4', 'rect'], drift: 0, yard: 'lamp' },
    { wall: 'wood', floor: 'birch', stove: 'R', items: ['chest', 'loom'], rug: ['wine', 'oval'], drift: 1, yard: 'logs' },
  ];
  // furniture along the back wall and in the back corners, out of the way of the two who stand in the middle; side: -1 left, 1 right
  function item(b, kind, x0, y0, side) {
    const lx = side < 0 ? x0 + 6 : x0 + 56, ty = y0 + 17;
    if (kind === 'bed') { b.rect(lx, ty, 14, 18, 'wood', (px, py) => (py === ty ? 4 : 2)); b.rect(lx + 1, ty + 1, 12, 6, 'cream', (px, py) => (py === ty + 1 ? 5 : 4)); b.rect(lx + 1, ty + 7, 12, 10, side < 0 ? 'wine' : 'sp4', (px, py) => (((py - ty) % 3) === 0 ? 2 : px > lx + 8 ? 4 : 3)); }
    else if (kind === 'table') { b.rect(lx, ty + 2, 13, 9, 'wood', (px, py) => (py === ty + 2 ? 5 : px > lx + 9 ? 4 : 3)); b.rect(lx + 1, ty + 11, 1, 3, 'wood', 1); b.rect(lx + 11, ty + 11, 1, 3, 'wood', 1); b.ell(lx + 5, ty + 5, 2, 1.5, 'cream', 5); b.rect(lx + 9, ty + 3, 2, 3, 'gold', 4); }
    else if (kind === 'bench') { b.rect(lx, ty + 1, 13, 4, 'wood', (px, py) => (py === ty + 1 ? 4 : 3)); b.rect(lx + 1, ty + 5, 1, 3, 'wood', 2); b.rect(lx + 11, ty + 5, 1, 3, 'wood', 2); b.rect(lx + 2, ty - 1, 3, 2, 'rope', 4); }
    else if (kind === 'chest') { b.rect(lx + 1, ty + 1, 12, 8, 'plank', (px, py) => (py < ty + 3 ? 4 : px > lx + 9 ? 3 : 2)); b.rect(lx + 1, ty + 4, 12, 1, 'stone', 3); b.rect(lx + 6, ty + 4, 2, 2, 'gold', 4); }
    else if (kind === 'shelf') { b.rect(lx, y0 + 10, 13, 2, 'wood', 4); [['cream', 4], ['red', 3], ['sp1', 3], ['gold', 4]].forEach(([r, sh], k) => b.rect(lx + 1 + k * 3, y0 + 7, 2, 3, r, sh)); b.rect(lx + 2, ty + 2, 8, 6, 'rope', (px, py) => (py === ty + 2 ? 4 : 3)); }
    else if (kind === 'loom') { b.rect(lx, ty, 2, 14, 'wood', 3); b.rect(lx + 11, ty, 2, 14, 'wood', 3); b.rect(lx, ty, 13, 2, 'wood', 4); for (let k = 0; k < 4; k++) b.rect(lx + 3 + k * 2, ty + 2, 1, 9, 'cream', 4); b.rect(lx + 2, ty + 8, 9, 3, 'sp2', 3); }
  }
  function yard(b, kind, x, y) {
    if (kind === 'barrel') { b.ell(x, y, 4, 5, 'wood', (px, py, nx, ny) => (Math.abs(ny) > 0.55 ? 1 : nx > 0.3 ? 4 : 3)); b.ell(x, y - 4, 3.5, 1.6, 'snow', 5); }
    else if (kind === 'sled') { b.rect(x - 7, y - 2, 14, 4, 'plank', (px, py) => (py === y - 2 ? 5 : 3)); b.rect(x - 8, y + 2, 16, 1, 'ink', 2); b.put(x + 8, y + 1, 'ink', 2); b.rect(x - 6, y - 3, 12, 1, 'snow', 5); }
    else if (kind === 'logs') { for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) b.ell(x - 4 + i * 4 + r * 2, y - r * 3, 2.2, 1.8, 'wood', (px, py, nx, ny) => (nx * nx + ny * ny < 0.35 ? 4 : 2)); b.rect(x - 5, y - 5, 10, 1, 'snow', 5); }
    else if (kind === 'lamp') { b.rect(x, y - 14, 1, 15, 'ink', 2); b.rect(x - 2, y - 17, 5, 4, 'ink', 1); b.rect(x - 1, y - 16, 3, 2, 'gold', 3, 0, 0); b.rect(x - 2, y - 18, 5, 1, 'snow', 5); }
    else if (kind === 'bucket') { b.rect(x - 3, y - 4, 6, 5, 'stone', (px) => (px > x ? 4 : 3)); b.rect(x - 3, y - 5, 6, 1, 'ice', 4); b.rect(x - 4, y - 7, 1, 3, 'stone', 2); }
    else if (kind === 'broom') { b.line(x - 4, y - 14, x + 1, y - 2, 'bark', 3); b.poly([[x - 1, y - 3], [x + 4, y - 3], [x + 6, y + 2], [x - 2, y + 2]], 'straw', 4); }
  }
  // one house: a snowy roof, two side walls, and the room seen from above, open at the front where the door is
  function house(b, h, k) {
    const x = h.x, y = h.y, x0 = x - 38, y0 = y - 27, v = HOUSES[k % HOUSES.length], wall = v.wall;
    shadow(b, x0 + 2, y0 + 46, 44, 12);
    // the room: pale scrubbed boards with their seams, the back wall with its window
    b.rect(x0 + 4, y0 + 8, 68, 46, v.floor, (px, py) => (((py - y0) % 6) === 0 ? 2 : ((px - x0) % 23) === 0 && ((py - y0) % 12) < 6 ? 2 : px > x + 20 ? 4 : 3));
    b.rect(x0 + 4, y0 + 8, 68, 8, wall, (px, py) => (py === y0 + 15 ? 0 : px > x + 24 ? 2 : 1));
    b.rect(x - 7, y0 + 9, 14, 7, 'ink', 1); b.rect(x - 7, y0 + 9, 14, 1, 'snow', 3); b.rect(x - 7, y0 + 9, 1, 7, 'snow', 2); b.rect(x + 6, y0 + 9, 1, 7, 'snow', 3);      // the window frame; the glass is lit each frame
    // the stove and its pipe; the fire is lit each frame
    const sx = v.stove === 'L' ? x0 + 8 : x0 + 61; h.stoveX = sx;
    b.rect(sx, y0 + 9, 7, 8, 'stone', (px, py) => (py === y0 + 9 ? 4 : px === sx ? 2 : 3)); b.rect(sx + 2, y0 + 4, 3, 5, 'stone', 2); b.rect(sx + 1, y0 + 12, 5, 3, 'ink', 0);
    // the rug in the middle, where the two stand
    if (v.rug[1] === 'oval') b.ell(x, y + 16, 16, 5, v.rug[0], (px, py, nx, ny) => (nx * nx + ny * ny > 0.62 ? 2 : nx * nx + ny * ny > 0.3 ? 4 : 3));
    else b.rect(x - 15, y + 12, 30, 8, v.rug[0], (px, py) => (py === y + 12 || py === y + 19 ? 2 : (((px - x + 15) >> 2) % 2 ? 4 : 3)));
    // the furniture: one piece on the side away from the stove, one beside it
    item(b, v.items[0], x0, y0, v.stove === 'L' ? 1 : -1);
    if (v.items[1] === 'shelf') item(b, 'shelf', x0, y0, v.stove === 'L' ? -1 : 1);
    // the side walls and the low front wall with the doorway
    b.rect(x0, y0 + 8, 4, 46, wall, (px, py) => (px === x0 ? 1 : px === x0 + 3 ? 3 : 2)); b.rect(x0 + 72, y0 + 8, 4, 46, wall, (px, py) => (px === x0 + 75 ? 1 : px === x0 + 72 ? 4 : 3));
    b.rect(x0, y0 + 50, 76, 4, wall, (px, py) => (py === y0 + 50 ? 4 : py === y0 + 53 ? 1 : 3));
    b.rect(x - 6, y0 + 50, 12, 4, 'ink', 1); b.rect(x - 6, y0 + 53, 12, 1, 'wood', 2); b.rect(x - 7, y0 + 49, 1, 5, 'wood', 1); b.rect(x + 6, y0 + 49, 1, 5, 'wood', 4);
    // the roof: a slab of snow whose lower edge sags, a drift piled at one end, icicles, and a chimney
    for (let px = x0 - 2; px < x0 + 78; px++) {
      const sag = Math.round(noise2(px * 0.18, k, 31) * 2), pile = v.drift ? Math.max(0, Math.round(5 - Math.abs(px - (v.drift > 0 ? x0 + 70 : x0 + 6)) * 0.35)) : 0;
      for (let py = y0 - 14 - pile; py < y0 + 8 + sag; py++) b.put(px, py, 'snow', py < y0 - 12 - pile ? 5 : py > y0 + 5 ? 3 : px > x + 10 ? 5 : 4);
      b.put(px, y0 + 8 + sag, 'slate', 1);
    }
    for (let px = x0 + 2 + (k % 5); px < x0 + 76; px += 7 + (k % 3)) b.rect(px, y0 + 10, 1, 2 + ((px + k) % 3), 'ice', 4);
    const cx = v.stove === 'L' ? x0 + 11 : x0 + 64; b.rect(cx - 3, y0 - 20, 6, 8, 'stone', (px, py) => (py === y0 - 20 ? 1 : px > cx ? 4 : 3)); b.rect(cx - 4, y0 - 21, 8, 1, 'stone', 2); b.rect(cx - 3, y0 - 22, 6, 1, 'snow', 5);
    h.chimney = [cx, y0 - 23];
    // the yard, beside the door
    yard(b, v.yard, x + (k % 2 ? 24 : -24), y0 + 62);
  }

  // ---------- the hand that shows what to do (version 19). Thomas, 10 Dec 2026: "somebody sould understand what he needs to do in the
  // first 5 sec without reading". A pointing hand, its fingertip at the top, drawn over everything and lit by nothing (it is not in the
  // village), with the interface's gold at the cuff; a tap is a gold ring swelling from the fingertip ----------
  const HAND = [
    '........oooo..............',
    '.......omhhho.............',
    '.......omllho.............',
    '.......omllho.............',
    '.......omllho.............',
    '.......omllho.............',
    '.......omllho.............',
    '.......omllho.............',
    '.......omllho.............',
    '.......omllhooooo.........',
    '.......omllhomllhooo......',
    '.......omllhomllhmlho.....',
    '.......omllhomllhmllhooo..',
    '.......omllhmmllhmllhmlho.',
    '...oooomlllhmlllhmlllmllo.',
    '..ommllolllmmllllmlllmllo.',
    '..omllllllllmlllllmlllmlo.',
    '..omlllllllllmllllmllllmo.',
    '...omlllllllllmmmmmmmmmmo.',
    '...omllllllllllllllllllmo.',
    '....omlllllllllllllllllmo.',
    '.....omllllllllllllllllmo.',
    '.....omlllllllllllllllmmo.',
    '......ommllllllllllllmmo..',
    '......ommmmmmmmmmmmmmmmo..',
    '......oggggggggggggggGgo..',
    '......oggggggggggggggggo..',
    '......oKKKKKKKKKKKKKKKKo..',
    '......oooooooooooooooooo..',
  ];
  const HANDC = { o: ['ink', 1], h: ['cream', 5], l: ['cream', 4], m: ['cream', 3], g: ['gold', 4], G: ['gold', 5], K: ['gold', 3] };
  const HANDP = []; HAND.forEach((row, r) => [...row].forEach((ch, c) => { if (HANDC[ch]) HANDP.push([c - 10, r, RI[HANDC[ch][0]], HANDC[ch][1]]); }));
  function hand(b, x, y) { const x0 = Math.round(x), y0 = Math.round(y); for (const [dx, dy, r, s] of HANDP) b.put(x0 + dx, y0 + dy, r, s, 0, 1); }
  // a tap: a gold ring that swells from the fingertip and fades (q 0..1), with a dark shadow so it shows on snow
  function tapRing(b, x, y, q) {
    if (!(q >= 0 && q <= 1)) return;
    const r = 3 + q * 12, n = Math.max(16, Math.round(r * 6.4)), sh = q < 0.45 ? 5 : q < 0.75 ? 4 : 3;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { const a = i / n * TAU, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r); if (pass) b.put(px, py, 'gold', sh, 0, 1); else b.put(px + 1, py + 1, 'ink', 1, 0, 1); }
  }
  // gold dots from the one chosen to where the hand is: "this one, there"
  function dots(b, x0, y0, x1, y1, sh) {
    const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let i = 1; i < n; i++) { const px = Math.round(x0 + (x1 - x0) * i / n), py = Math.round(y0 + (y1 - y0) * i / n); b.rect(px, py, 2, 2, 'ink', 1, 0, 1); b.rect(px - 1, py - 1, 2, 2, 'gold', sh, 0, 1); }
  }
  const ease = (q) => (q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q));
  const mix2 = (a, c, q) => [a[0] + (c[0] - a[0]) * q, a[1] + (c[1] - a[1]) * q];
  // one showing of the move, c seconds into it: the hand comes in from below on the right, taps the one alone (a ring), carries a line
  // of dots to the house and taps where they will stand. real: the taps really choose and send (the start screen), so the hand then
  // leaves; otherwise (the first day's hint) a dashed ring marks the one meant and the hand waits at the house, then it starts again
  function gesture(fb, tip, c, real, H, sx, sy) {
    if (c < 0 || c >= (real ? 1.95 : 2.0)) return;
    const P1 = [sx, sy - 3], P0 = [Math.min(350, sx + 70), Math.min(H - 34, sy + 107)];
    let p = tip, press = false;
    if (c < 0.45) p = mix2(P0, P1, ease(c / 0.45));
    else if (c < 0.7) { p = P1; press = c > 0.47 && c < 0.64; }
    else if (c < 1.25) p = mix2(P1, tip, ease((c - 0.7) / 0.55));
    else if (c < 1.47 || !real) press = c > 1.27 && c < 1.44;
    else p = mix2(tip, [Math.min(372, tip[0] + 60), tip[1] + 100], ease((c - 1.47) / 0.48));
    if (c >= 0.49 && (!real || c < 1.3)) { if (!real) ring(fb, sx, sy - 4, 15, 'gold', 4, 6, Math.floor(c * 20)); dots(fb, sx, sy - 4, p[0], p[1] + 2, 4); }
    tapRing(fb, P1[0], P1[1], (c - 0.49) / 0.35); tapRing(fb, tip[0], tip[1], (c - 1.29) / 0.35);
    hand(fb, p[0], p[1] + (press ? 2 : 0));
  }
  // the move the hand shows: someone alone to the house of someone else alone (never two who feud), the shortest walk, and not a new
  // pair in the house the knock would come to (the first lesson is two to a house; the knock is taught when it comes). tip: where the
  // newcomer will stand, which is where the hand taps
  const alone1 = (sc, p) => p.alive && p.state !== 'walk' && (p.state === 'out' || (p.state === 'home' && p.house !== null && sc.houses[p.house].occ.length === 1));
  function teachTarget(sc, s) {
    let best = null;
    sc.houses.forEach((h) => {
      const q = h.occ[0]; if (h.occ.length !== 1 || q === s || sc.hasFeud(s.id, q.id)) return;
      let edge = null; sc.houses.forEach((c) => { const n = c.occ.length - (c.id === s.house && s.state === 'home' ? 1 : 0); if (n > 0 && (!edge || sc.rank(c) < sc.rank(edge))) edge = c; });
      let len = 0, x = s.x, y = s.y; sc.route(s, h).forEach((w) => { len += Math.hypot(w.x - x, w.y - y); x = w.x; y = w.y; });
      const score = len + (edge === h ? 1000 : 0), sp = sc.slotPos(h, q.slot === 1 ? 0 : 1);
      if (!best || score < best.score) best = { h, len, score, tip: [sp.x, sp.y - 2] };
    });
    return best;
  }
  function teachMove(sc) {
    let best = null;
    // someone with no feud first: their choice shows no red crosses, so the first thing seen is only "there"
    sc.v.forEach((s) => { if (!alone1(sc, s)) return; const tg = teachTarget(sc, s), foes = sc.v.filter((q) => q.alive && q !== s && sc.hasFeud(s.id, q.id)).length; if (tg) tg.score += 150 * foes; if (tg && (!best || tg.score < best.score)) best = Object.assign({ s }, tg); });
    return best;
  }
  // the first day: until you have sent someone, and after that whenever 3 s pass without a tap while someone is still alone, the hand
  // shows a move; once you have chosen someone it taps where they should go. It only draws: the rules are not touched
  function hint(fb, sc, ev, t) {
    // the quiet time counts from your last tap (a choice or a send), not from someone arriving
    const home = sc.v.filter((p) => p.state === 'home').length, key = sc.sel + ':' + sc.log.length, sent = sc.log.some((l) => l[0] === 'send');
    if (ev.hk !== key) { ev.hk = key; ev.hAct = t; }
    if (ev.hHome !== home + ':' + key) { ev.hHome = home + ':' + key; ev.hPlan = null; }
    const from = sent ? ev.hAct + 3 : ev.hAct; if (t < from) return;
    const c = t - from;
    if (sc.sel !== null) {
      const s = sc.v[sc.sel], tg = alone1(sc, s) ? teachTarget(sc, s) : null; if (!tg) return;
      const q = c % 1.2, tip = tg.tip;
      dots(fb, s.x, s.y - 4, tip[0], tip[1] + 2, 4); tapRing(fb, tip[0], tip[1], (q - 0.6) / 0.35);
      hand(fb, tip[0], tip[1] + (q > 0.58 && q < 0.78 ? 2 : q < 0.5 ? Math.round(5 * (1 - q / 0.5)) : 0));
      return;
    }
    let m = teachMove(sc);
    if (!m && sent) {
      // nobody alone has anyone alone to go to (feuds, or a new pair at the forest edge): the intended player's next move
      if (!ev.hPlan) { const lp = sc.lastPairs; ev.hPlan = sc.plan(); sc.lastPairs = lp; }
      const cmd = ev.hPlan.find(([pid, hid]) => { const p = sc.v[pid]; return p.alive && p.state !== 'walk' && !(p.state === 'home' && p.house === hid); });
      if (cmd) { const h = sc.houses[cmd[1]]; m = { s: sc.v[cmd[0]], tip: [h.x, h.y - 2] }; }
    }
    if (!m) return;
    const c2 = c % 2.6;
    if (c2 >= 0.49 && c2 < 2.0) verdicts(sc, m.s).forEach((k, id) => { const p = sc.v[id]; badge(fb, p.x, p.y + 9 - 42, k); });
    gesture(fb, m.tip, c2, false, sc.H, m.s.x, m.s.y);
  }
  // ---------- the start screen shows the game (version 19). It was the village at night, one door open, and six lines of rules to
  // read. Now a copy of the first day plays itself, round after round, drawn by frame() like any day: a hand taps someone alone, then
  // the house of someone else alone; they run there and the window flares; the fog rolls in; at night it comes out of the trees for
  // the two still alone and drags them off; a pink dawn. 4.1 s to the first one taken, 7.2 s a round. The copy has the first day's own
  // houses, people and feuds, so the hand on the first day shows the same move; the rules' scene is never touched. ----------
  const DL = { G0: 0.25, SEL: 0.74, SEND: 1.54, NIGHT: 3.1, MORN: 6.4, LOOP: 7.2 };
  let DEMO = null;
  function demoTick(sc) {
    const R = RU();
    if (!DEMO || DEMO.base !== sc) {
      DEMO = null;
      const D = Object.create(sc);
      D.v = sc.v.map((p) => Object.assign({}, p, { path: [] }));
      D.houses = sc.houses.map((h) => Object.assign({}, h, { occ: h.occ.map((q) => D.v[q.id]) }));
      Object.assign(D, { state: 'playing', phase: 'day', night: 0, left: R.DAY_LEN(1), sel: null, msg: null, log: [], takenNow: [], knock: null, intro: false, endT: 0, demo: true });
      const m = teachMove(D); if (!m) return null;
      const A = m.s, q = m.h.occ[0], P = mkPath([[A.x, A.y]].concat(D.route(A, m.h).map((w) => [w.x, w.y])));
      DEMO = { base: sc, D, occ0: sc.houses.map((h) => h.occ.map((r) => r.id)), p0: sc.v.map((p) => ({ house: p.house, slot: p.slot, x: p.x, y: p.y })),
        a: A.id, hb: m.h.id, slot: q.slot === 1 ? 0 : 1, tip: m.tip, P, walkT: clamp(P.len / 180, 0.5, 1.0),
        lone: D.v.filter((p) => p !== A && p !== q && alone1(D, p)).map((p) => p.id), lastU: -1, t0: sc.t, u: 0 };
    }
    const M = DEMO, D = M.D, u = (sc.t - M.t0) % DL.LOOP;
    if (u < M.lastU && cache) cache.ev = null;      // a new round: forget the last one's events (the taken, the prints, the scarves)
    M.lastU = u; M.u = u; D.t = sc.t;
    // everyone back where the day began, then the script up to u
    D.houses.forEach((h, i) => { h.occ = M.occ0[i].map((id) => D.v[id]); });
    D.v.forEach((p, i) => Object.assign(p, M.p0[i], { alive: true, state: 'home', door: null, target: null, path: [], fade: 0 }));
    const A = D.v[M.a], hB = D.houses[M.hb];
    D.sel = u >= DL.SEL && u < DL.SEND ? M.a : null;
    if (u >= DL.SEND) {
      const h0 = D.houses[M.p0[M.a].house], k = (u - DL.SEND) / M.walkT; h0.occ = h0.occ.filter((r) => r !== A);
      if (k < 1) { const a = along(M.P, k * M.P.len); Object.assign(A, { house: null, state: 'walk', target: M.hb, x: a[0], y: a[1] }); }
      else { const sp = D.slotPos(hB, M.slot); Object.assign(A, { house: M.hb, slot: M.slot, state: 'home', x: sp.x, y: sp.y }); hB.occ.push(A); }
    }
    if (u < DL.NIGHT) {
      const f = u < 2.2 ? 0.95 - u / 2.2 * 0.5 : u < 2.5 ? 0.45 - (u - 2.2) / 0.3 * 0.25 : Math.max(0, 0.2 - (u - 2.5) / (DL.NIGHT - 2.5) * 0.2);
      Object.assign(D, { phase: 'day', night: 0, left: f * R.DAY_LEN(1), takenNow: [] });
    } else {
      const lone = M.lone.map((id) => D.v[id]), morn = u >= DL.MORN;
      lone.forEach((p, i) => { p.at = R.NIGHT_LEN - 1.0 - i * 0.35; p.why = 'ALONE'; });
      Object.assign(D, { phase: morn ? 'morning' : 'night', night: 1, left: morn ? R.MORNING_LEN - (u - DL.MORN) : R.NIGHT_LEN - (u - DL.NIGHT), takenNow: lone });
      lone.forEach((p) => {
        const tu = DL.NIGHT + R.NIGHT_LEN - p.at; if (u < tu) return;
        p.alive = false; p.fade = clamp(1 - (u - tu) * 0.9, 0, 1);
        if (p.house !== null) { const h = D.houses[p.house]; h.occ = h.occ.filter((r) => r !== p); p.house = null; }
      });
    }
    return D;
  }
  function demoHand(fb, sc) { const M = DEMO; if (M && M.D === sc) { const p0 = M.p0[M.a]; gesture(fb, M.tip, M.u - DL.G0, true, sc.H, p0.x, p0.y); } }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    // the start screen: the first day plays itself (version 19), drawn by this same function from a scripted copy of the scene
    if (sc.state === 'ready' && !sc.demo) { const D = demoTick(sc); if (D) return frame(D, ctx); }
    const H = sc.H;
    // a new game (PLAY AGAIN) has new house objects in the same places: keep the drawn village (drawing it again took half a
    // second on a slow phone), give the new houses their chimney and stove, and forget the last game's events
    if (cache && cache.H === H && cache.OY === sc.OY && cache.houses !== sc.houses && cache.houses.length === sc.houses.length && sc.houses.every((h, i) => h.x === cache.houses[i].x && h.y === cache.houses[i].y)) {
      sc.houses.forEach((h, i) => { h.chimney = cache.houses[i].chimney; h.stoveX = cache.houses[i].stoveX; });
      cache.houses = sc.houses; cache.ev = null; cache.lastT = 0; cache.prints = []; cache.seen = {};
    }
    if (!cache || cache.H !== H || cache.OY !== sc.OY || cache.houses !== sc.houses) cache = build(sc, ctx);
    const C = cache, b = C.wb, t = sc.t, R = RU(), playing = sc.state === 'playing', end = sc.state === 'won' || sc.state === 'lost', won = sc.state === 'won';
    if (t < C.lastT || !C.ev || (sc.state === 'playing' && sc.night === 0 && C.ev.all.length)) C.ev = { sel: null, selT: -9, msg: null, shakeT: -9, shakeA: 0, beat: -1, two: {}, flick: {}, puff: null, visits: null, all: [], causes: { ALONE: 0, OUTSIDE: 0, OPENED: 0 } };
    C.lastT = t; const ev = C.ev;
    if (sc.sel !== ev.sel) { if (sc.sel !== null) ev.selT = t; ev.sel = sc.sel; }
    if (sc.msg && sc.msg !== ev.msg) {
      // a door shut in someone's face: the picture jolts and snow slides off that roof
      ev.msg = sc.msg; ev.shakeT = t; ev.shakeA = 2;
      const last = sc.log.slice().reverse().find((l) => l[0] === 'full' || l[0] === 'refused');
      if (last) { const who = sc.v.find((q) => q.letter === last[1]), foe = last[0] === 'refused' ? sc.v.find((q) => q.letter === last[2]) : null; ev.puff = { h: last[0] === 'full' ? last[2] : last[3], t, who: who ? who.id : -1, kind: last[0], foe: foe ? foe.id : -1 }; }
    }
    const fb = C.fb || (C.fb = Buf(W, H));
    fb.R.set(b.R); fb.S.set(b.S); fb.EM.set(b.EM);
    for (const id in fb.box) { const bx = fb.box[id]; for (let y = bx[1]; y <= bx[3]; y++) fb.ID.fill(0, y * W + bx[0], y * W + bx[2] + 1); }
    fb.box = {};
    if (fb.Ld !== false) { fb.L.fill(0); fb.Ld = false; }
    const ready = sc.state === 'ready';
    const night = sc.phase === 'night' && !end, morning = sc.phase === 'morning', day = sc.phase === 'day' && !end;
    const frac = day ? clamp(sc.left / R.DAY_LEN(sc.night + 1), 0, 1) : 1, evening = day && frac < 0.2, glow = night || evening || ready || end;
    const TL = treeLine(sc), target = day ? sc.knockTarget() : null, dusk = day && frac < 0.35;
    if (night && !ev.visits) {
      ev.visits = sc.takenNow.map((p) => { const home = p.state === 'home' && p.house !== null; const h = home ? sc.houses[p.house] : null;
        return home ? { x: h.x, y: h.y + 31, ly: sc.laneY[h.row], at: p.at, who: p.id } : { x: p.x, y: p.y + 9, ly: sc.laneY.reduce((a, c) => (Math.abs(c - p.y) < Math.abs(a - p.y) ? c : a)), at: p.at, who: p.id, out: true }; });
      if (sc.knock) { const h = sc.houses[sc.knock.house]; ev.visits.push({ x: h.x, y: h.y + 31, ly: sc.laneY[h.row], at: sc.knock.at, knock: true }); }
      sc.takenNow.forEach((p) => { ev.causes[p.why || 'OPENED']++; });
      ev.visits.forEach((v) => ev.all.push(v));
      // it, seen: one walk out of the trees for each door (the knock and the one who opens it share one). It stops in the corridor at
      // the corner of the house, never over the people in it: only its arm comes round to the door; a step short of one caught outside
      ev.trips = [];
      ev.visits.forEach((v) => {
        const arr = R.NIGHT_LEN - v.at; let tr = ev.trips.find((q) => q.tx === v.x && q.ty === v.y);
        if (!tr) { const P = trailPts(sc, v.x, v.y, v.ly); tr = { tx: v.x, ty: v.y, P, arr, who: [], knock: false, stop: v.out ? 13 : Math.min(P.len, Math.abs(P.pts[4][0] - P.pts[3][0]) + Math.abs(v.ly - 2 - v.y)), n: ev.trips.length }; ev.trips.push(tr); }
        tr.arr = Math.min(tr.arr, arr); if (v.who !== undefined) tr.who.push(v.who); if (v.knock) tr.knock = true; v.trip = tr;
      });
    }
    if (day && sc.night > 0 && frac < 0.7) ev.visits = null;
    if (day && sc.night === 0) ev.visits = null;
    // the knock: three beats, in time with its sound (three thumps 0.22 s apart); each one jolts the picture a little
    if (night && sc.knock && sc.knock.heard) { const beat = Math.floor((sc.knock.at - sc.left) / 0.22); if (beat < 3 && beat > ev.beat) { ev.beat = beat; ev.shakeT = t; ev.shakeA = 2; } }
    if (!night) ev.beat = -1;
    const nobodyAlone = day && !ready && !sc.alive().some((p) => p.state !== 'home' || !sc.houses[p.house] || sc.houses[p.house].occ.length < 2);
    // the knock's footprints come out of the trees, straight over the snow, in the second before it is heard; they stay until morning
    if (end && !won) ev.all.forEach((v) => trailTo(fb, sc, v.x, v.y, v.ly, 1, 'night'));
    else if (ev.visits && !end) {
      const mode = night ? 'night' : morning || (day && frac > 0.82) ? 'old' : 'fade';
      ev.visits.forEach((v) => { const tr = v.trip, k = !night ? 1 : tr ? walkK(tr, R.NIGHT_LEN - sc.left) * (tr.P.len - tr.stop) / tr.P.len : clamp((v.at + 1.9 - sc.left) / 1.9, 0, 1); if (k > 0) trailTo(fb, sc, v.x, v.y, v.ly, Math.min(1, k), mode); });
    }
    if (night && sc.knock && sc.knock.heard) {
      // each beat lights the door; a new pair opens it wide, an old pair keeps it shut
      const h = sc.houses[sc.knock.house], d = Math.round(h.y - 27 + 50), since = sc.knock.at - sc.left, onBeat = since < 0.66 && (since % 0.22) < 0.09;
      const open = !sc.knock.settled && since > 0.6;
      if (onBeat) { fb.rect(h.x - 6, d, 12, 4, 'white', 4, 0, 1); fb.light(h.x, d + 4, 26, 2.2); }
      if (open) { fb.rect(h.x - 6, d, 12, 4, sc.knock.victim && !sc.knock.victim.alive ? 'ink' : 'fire', sc.knock.victim && !sc.knock.victim.alive ? 0 : 4, 0, 1); if (!(sc.knock.victim && !sc.knock.victim.alive)) fb.light(h.x, d + 6, 40, 2.6); }
    }
    // every house: the window glass, the stove, smoke from the chimney where two sleep; and its light at night
    sc.houses.forEach((h) => {
      const x = h.x, y0 = h.y - 27, two = h.occ.length === 2, old = two && sc.settled(h);
      const hushW = night && sc.knock && sc.knock.settled && sc.knock.house === h.id && sc.left < sc.knock.at + 0.5 && sc.left > sc.knock.at - 1.6;
      fb.rect(x - 6, y0 + 10, 12, 6, two ? 'fire' : 'ice', two ? (px, py) => (hushW ? 1 : old ? (py < y0 + 12 ? 5 : 4) : px > x ? 4 : 3) : (px, py) => (px > x + 2 && py < y0 + 12 ? 2 : 1), 0, two ? 1 : 0);
      fb.rect(x - 1, y0 + 10, 1, 6, 'ink', 1); fb.rect(x - 6, y0 + 13, 12, 1, 'ink', 1);
      if (old) { fb.rect(x + 2, y0 + 11, 1, 3, 'fire', 2, 0, 1); fb.put(x + 2, y0 + 10 + ((t * 6) | 0) % 2, 'fire', 5, 0, 1); fb.put(x + 2, y0 + 9, 'fire', 4, 0, 1); }      // the candle on the sill
      if (two) { const sx = h.stoveX; fb.rect(sx + 1, y0 + 12, 5, 3, 'fire', (px, py) => (py === y0 + 12 ? 3 : ((px + ((t * 8) | 0)) % 3) ? 5 : 4), 0, 1); }
      if (two) { const [cx, cy] = h.chimney; for (let k = 0; k < 4; k++) { const q = ((t * 0.6 + k * 0.25 + h.id * 0.1) % 1); fb.put(cx + Math.round(Math.sin(q * 6 + h.id) * 2.5) + (q > 0.5 ? 1 : 0), cy - 2 - q * 14, 'fog', q < 0.5 ? 4 : 3); } }
      if (night && ev.two[h.id] && !two) ev.flick[h.id] = t;
      if (day && two && ev.two[h.id] === false) (ev.pairT || (ev.pairT = {}))[h.id] = t;      // a pair made just now: its window flares (below)
      ev.two[h.id] = two;
      const hush = night && sc.knock && sc.knock.settled && sc.knock.house === h.id && sc.left < sc.knock.at + 0.5 && sc.left > sc.knock.at - 1.6;
      if (glow && two) roomLight(fb, h, (hush ? 0.3 : old ? 1.25 : 1) * (night && ev.near && ev.near[h.id] && hash(((t * 7) | 0) + h.id * 13, 51) < 0.3 ? 0.3 : 1));      // lamps stutter as it passes (slow and uneven: never a fast flash)
      else if (glow && ev.flick[h.id] !== undefined && t - ev.flick[h.id] < 0.6) roomLight(fb, h, (((t * 22) | 0) % 2 ? 0.9 : 0.15) * (1 - (t - ev.flick[h.id]) / 0.6));
    });
    // the day's reading: where the knock would go; where the chosen one may go
    if (nobodyAlone && target) { const old = sc.settled(target); dashBox(fb, target.x - 42, target.y - 44, 84, 74, old ? 'white' : 'red', old ? 3 : 4, t * 10); }
    // where the chosen one may go: green round a house with room, red round a foe's house (version 20: no cross on the roof any more,
    // the foe has a badge over their head)
    if (sc.sel !== null && day) {
      const s = sc.v[sc.sel];
      sc.houses.forEach((h) => { const foe = h.occ.find((q) => sc.hasFeud(s.id, q.id)); if (foe) dashBox(fb, h.x - 40, h.y - 42, 80, 70, 'red', 4, 0); else if (h.occ.length < 2 && s.house !== h.id) dashBox(fb, h.x - 40, h.y - 42, 80, 70, 'sp3', 3, 0); });
    }
    // version 20: no more red lines from everyone alone to each of their foes (about 25 of them, crossing the village, by the last
    // day); once someone is chosen, a badge over every other head says yes or no instead (drawn after the people and the fog)
    const vs = day && playing && sc.sel !== null && sc.v[sc.sel] ? verdicts(sc, sc.v[sc.sel]) : null, badgeAt = [];
    // the taken: held a moment where they are, then dragged out of the door and along the prints into the trees (1.9 s; the
    // rules took them already, this only shows where they went). ev.gone keeps who, when, why and the way they are dragged.
    const gone = ev.gone || (ev.gone = {}), TLg = treeLine(sc);
    sc.v.forEach((p) => {
      if (p.alive || gone[p.id] || !(night || end)) return;
      const h = (p.house !== null && sc.houses[p.house]) || sc.houseAt(p.x, p.y), ly = h ? sc.laneY[h.row] : sc.laneY.reduce((a, c) => (Math.abs(c - p.y) < Math.abs(a - p.y) ? c : a));
      const x0 = p.x, f0 = p.y + 9, dx = h ? h.x : p.x, cx = RU().LANES_X.reduce((a, c) => (Math.abs(c - dx) < Math.abs(a - dx) ? c : a));
      const pts = [[x0, f0]].concat(h ? [[dx, h.y + 31]] : []).concat([[dx, ly + 4], [cx + 3, ly + 4], [cx + 3, TLg + 6], [180, TLg + 6], [180, TLg - 8]]);
      gone[p.id] = { t, pts, ci: h ? 3 : 0, n: sc.night, why: p.why === 'ALONE' ? 'ALONE' : p.why === 'OUTSIDE' ? 'OUTSIDE' : 'OPENED', x: x0, y: f0 };
    });
    const dragAt = (g) => {
      const q = clamp((t - g.t - 0.35) / 1.55, 0, 1), e = q * q; let len = 0; const seg = [];
      for (let i = 1; i < g.pts.length; i++) { const d = Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1]); seg.push(d); len += d; }
      let d = e * len; for (let i = 1; i < g.pts.length; i++) { if (d <= seg[i - 1]) { const k = seg[i - 1] ? d / seg[i - 1] : 0; return [g.pts[i - 1][0] + (g.pts[i][0] - g.pts[i - 1][0]) * k, g.pts[i - 1][1] + (g.pts[i][1] - g.pts[i - 1][1]) * k]; } d -= seg[i - 1]; }
      return g.pts[g.pts.length - 1];
    };
    // it, seen (version 14): out of the trees to a door, waiting beside it, knocking, reaching in, dragging the taken away, or (an old
    // pair kept still) going back the way it came. Night only, and every place and time comes from the rules (visits, the knock, gone)
    const since = R.NIGHT_LEN - sc.left, figs = [], near = {};
    if (night && ev.trips) ev.trips.forEach((tr) => {
      const P = tr.P, endD = Math.max(0, P.len - tr.stop), fin = along(P, endD), g = tr.who.map((id) => gone[id]).find((q) => q);
      const f = { x: fin[0], y: fin[1], face: 'U', lean: 0, step: 0, reach: null, elbow: null, tilt: ((t * 1.3 + tr.n * 0.5) | 0) % 2 ? 1 : -1, moving: false, n: tr.n };
      const go = (a, back) => { f.x = a[0]; f.y = a[1]; const dx = back ? -a[2] : a[2], dy = back ? -a[3] : a[3]; f.lean = Math.abs(dx) > 0.5 ? Math.sign(dx) * 0.8 : 0; f.face = dy < -0.3 ? 'U' : 'D'; };
      if (g) {
        // it has them: an arm into the room (or to the one outside), then it walks ahead of them into the trees
        const e = t - g.t; if (e >= 1.9) return;
        const v = dragAt(g); f.reach = [v[0] + (v[0] > fin[0] ? -2 : 2), v[1] - 17];
        if (e > 0.35) {
          // from a house it waits at the corner and pulls them to it, then walks ahead of them
          const q = clamp((e - 0.35) / 1.55, 0, 1), P2 = g.P || (g.P = mkPath(g.pts)), dc = g.ci ? (g.dc === undefined ? (g.dc = mkPath(g.pts.slice(0, g.ci + 1)).len) : g.dc) : 0;
          const a = along(P2, Math.max(q * q * P2.len + 18, dc)), w = clamp((e - 0.35) / 0.3, 0, 1);
          go(a); f.x = fin[0] + (a[0] - fin[0]) * w; f.y = fin[1] + (a[1] - fin[1]) * w; f.step = q * 5; f.moving = true;
        }
      } else if (tr.knock && sc.knock && sc.knock.settled && since > tr.arr + 1.45) {
        // they kept still: back the way it came, in lunges, into the trees
        const u = (since - tr.arr - 1.45) / 1.3; if (u >= 1) return;
        const k = lunge(u); go(along(P, endD * (1 - k)), true); f.step = k * 1.5; f.moving = ((u * 3) % 1) < 0.7;
      } else if (since < tr.arr) {
        const s0 = Math.max(0, tr.arr - 1.9), u = (since - s0) / Math.max(0.05, tr.arr - s0), k = walkK(tr, since);
        go(along(P, endD * k)); f.step = k * 1.5; f.moving = ((u * 3) % 1) < 0.7;
      } else {
        // at the door, its back to you, leaning in; on the knock its arm goes to the door three times with the sound. An old pair keeps
        // still: it turns its head to you before it goes
        const s2 = since - tr.arr, side = Math.sign(fin[0] - tr.tx) || -1;
        f.lean = -side * 0.5;
        if (tr.knock && sc.knock) {
          // the arm comes down outside the corner of the house and along its front wall to the door
          if (s2 < 0.66) { f.reach = (s2 % 0.22) < 0.09 ? [tr.tx + side * 6, tr.ty - 6] : [tr.tx + side * 12, tr.ty - 1]; f.elbow = [tr.tx + side * 41, tr.ty]; }
          if (sc.knock.settled && s2 > 1.0) f.face = 'D';
        }
      }
      figs.push(f);
      if (f.moving) sc.houses.forEach((h) => { if (Math.abs(h.x - f.x) < 70 && Math.abs(h.y - 10 - (f.y - 24)) < 60) near[h.id] = 1; });
    });
    ev.near = near; figs.sort((a, c) => a.y - c.y);
    let fi = 0;
    const drawFig = (f) => thing(fb, f.x, f.y, { t, face: f.face, lean: f.lean, step: f.step, tilt: f.tilt, reach: f.reach, elbow: f.elbow, n: f.n, blink: ((t * 0.31 + f.n * 0.2) % 1) < 0.05, rim: f.y < TLg - 2 ? 1 : 2 });
    // at dawn: a jagged red crack between two who just fell out, the one outside the door and the one left in the house
    if (morning && playing) sc.v.forEach((p) => {
      if (!p.alive || p.state !== 'out' || p.door === null || !sc.houses[p.door]) return;
      const q = sc.houses[p.door].occ.find((o) => sc.hasFeud(p.id, o.id)); if (!q) return;
      const x0 = p.x, y0 = p.y - 6, x1 = q.x, y1 = q.y - 6, n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 5)), nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1;
      let ax = x0, ay = y0;
      for (let i = 1; i <= n; i++) { const u = i / n, j = i === n ? 0 : (i % 2 ? 2 : -2), bx = x0 + (x1 - x0) * u + nx / nl * j, by = y0 + (y1 - y0) * u + ny / nl * j; fb.line(ax, ay, bx, by, 'red', 4, 1, 0, 1); ax = bx; ay = by; }
    });
    // the people, back to front; the taken go dark and are dragged away
    const order = sc.v.filter((p) => p.alive || p.fade > 0 || (gone[p.id] && t - gone[p.id].t < 1.9)).sort((a, c) => a.y - c.y);
    order.forEach((p) => {
      let px0 = p.x, feet = p.y + 9; const c = CAST[p.id], id = 10 + p.id;
      if (!p.alive && gone[p.id]) { [px0, feet] = dragAt(gone[p.id]); if (t - gone[p.id].t < 0.35) px0 += [1, -1][((t * 30) | 0) % 2]; }
      if (end && won && p.alive && p.state === 'home' && p.house !== null) { const hh = sc.houses[p.house]; px0 = hh.x + (p.slot ? 12 : -12); feet = sc.laneY[hh.row] + 4; }
      while (fi < figs.length && figs[fi].y <= feet) drawFig(figs[fi++]);
      const lonely = p.alive && (p.state === 'out' || (p.state === 'home' && sc.houses[p.house] && sc.houses[p.house].occ.length < 2));
      const cold = lonely && ((day && frac < 0.5) || night) ? (night ? 1 : (0.5 - frac) * 2) : 0;
      if (cold > 0 && ((t * (5 + cold * 9) + p.id * 0.37) | 0) % 2) px0 += 1;
      if (p.alive) shadow(fb, px0, feet, 9, 2);
      const walking = p.state === 'walk', hq = sc.sel === p.id ? (t - ev.selT) / 0.24 : 1, cheer = end && won && p.alive && sc.endT > 0.6 ? Math.sin(t * 7 - px0 * 0.05) : 0, hop = hq < 1 ? Math.round(4 * Math.sin(Math.PI * hq)) : cheer > 0.55 ? Math.round((cheer - 0.55) * 9) : 0;
      const mv = ev.mv || (ev.mv = {}), m = mv[p.id] || (mv[p.id] = { x: p.x, y: p.y, d: 0, hx: 0, hy: 1 }), mdx = p.x - m.x, mdy = p.y - m.y, md = Math.hypot(mdx, mdy);
      if (md > 0 && md < 40) { m.d += md; m.hx = m.hx * 0.4 + mdx / md * 0.6; m.hy = m.hy * 0.4 + mdy / md * 0.6; }
      m.x = p.x; m.y = p.y;
      const run = walking ? { d: m.d, dir: Math.abs(m.hx) > Math.abs(m.hy) * 0.9 ? (m.hx > 0 ? 'R' : 'L') : m.hy < 0 ? 'U' : 'D' } : undefined;
      const sq2 = ev.puff && ev.puff.who === p.id ? (t - ev.puff.t) / 0.6 : 1;
      person(fb, px0, feet, c, { id, shake: sq2 < 1 ? [1, 0, -1, 0][((t * 18) | 0) % 4] : 0, run, breath: !walking && (Math.floor(t * 1.2 + p.id) & 1), blink: ((t * 0.37 + p.id * 0.13) % 1) < 0.045, hop, wind: (Math.floor(t * 2.5 + p.id * 0.7) & 1), dark: !p.alive });
      if (sc.sel === p.id && day) { const e = clamp((t - ev.selT) / 0.15, 0, 1); ring(fb, px0, feet - 13, 6 + 11 * (1 - (1 - e) * (1 - e)) + Math.round(Math.sin(t * 8)), 'gold', 4, 0); }
      if (vs && vs.has(p.id)) badgeAt.push([px0, feet, vs.get(p.id)]);
      else if (p.alive && p.state === 'out' && (morning || (day && frac > 0.8)) && playing) anger(fb, px0 - 1, feet - 44 - (((t * 5) | 0) & 1));
      else if (lonely && day && playing && !walking && sc.sel !== p.id && !(frac < 0.25 && ((t * 4) | 0) % 2)) frost(fb, px0 + 9, feet - 36 - (((t * 2 + p.id * 0.3) | 0) & 1));      // it blinks as dusk comes
      // breath in the cold: little puffs left behind a runner's head
      if (walking && run && p.alive) { const m2 = mv[p.id], hy0 = feet - 24; for (let i = 1; i <= 2; i++) { if ((Math.floor(m2.d / 9) + i) % 3 === 0) continue; const bx = Math.round(px0 - m2.hx * (4 + 6 * i)), by = Math.round(hy0 - i - m2.hy * (4 + 6 * i)); fb.rect(bx, by, i === 1 ? 2 : 1, i === 1 ? 2 : 1, 'snow', 5, 0, 1); } }      // beside the head, so it never sits in someone else's room
    });
    while (fi < figs.length) drawFig(figs[fi++]);
    // a lost week: it stands in the gap in the trees and looks at the village
    if (end && !won) thing(fb, 180, TLg + 3, { t, face: 'D', tilt: ((t * 0.8) | 0) % 2 ? 1 : -1, n: 7, blink: ((t * 0.31 + 0.5) % 1) < 0.05 });
    // two under one roof talk: now and then a little bubble over one of them, then the other (by day)
    if (day && playing && !vs) sc.houses.forEach((h) => {
      if (h.occ.length !== 2 || h.occ.some((q) => q.state !== 'home')) return;
      const cyc = 5 + (h.id % 3), ph = (t + h.id * 1.7) % cyc; if (ph > 1.1) return;
      const sp = h.occ[Math.floor((t + h.id * 1.7) / cyc) % 2]; if (sc.sel === sp.id) return;
      chat(fb, sp.x + 3, sp.y + 9 - 44, ph < 0.35 ? 1 : ph < 0.7 ? 2 : 3);
    });
    // a pair made: two warm rings swell from the window and sparks go up the chimney (0.7 s)
    Object.keys(ev.pairT || {}).forEach((k) => {
      const q = (t - ev.pairT[k]) / 0.7, h = sc.houses[k]; if (q < 0 || q > 1 || !h) return;
      const wx = h.x, wy = h.y - 27 + 13; ring(fb, wx, wy, 5 + q * 16, 'gold', q < 0.5 ? 5 : 4, 0); if (q > 0.25) ring(fb, wx, wy, 3 + (q - 0.25) * 14, 'fire', 4, 0);
      const [cx, cy] = h.chimney; for (let i = 0; i < 4; i++) { const u = (q * 1.4 + i * 0.22) % 1; fb.rect(cx + Math.round(Math.sin(i * 2.1 + u * 5) * 3), cy - 2 - u * 16, 1, 1, 'gold', 5, 0, 1); }
    });
    // as the light goes, eyes open in the trees: one pair at first, three by dusk, blinking; gone when night falls
    if (day && playing && frac < 0.32) {
      const pairs = frac < 0.12 ? 3 : frac < 0.22 ? 2 : 1, TLe = treeLine(sc);
      for (let i = 0; i < pairs; i++) {
        const ex = [141, 213, 97][i], ey = TLe - 13 - (i % 2) * 6, shut = ((t * 0.9 + i * 0.41) % 1) < 0.08;
        if (!shut) { fb.rect(ex, ey, 2, 2, 'gold', 5, 0, 1); fb.rect(ex + 5, ey, 2, 2, 'gold', 5, 0, 1); fb.light(ex + 3, ey + 1, 9, 2.4); }
      }
    }
    // a scarf for each one taken this week, left in the snow where the prints go into the trees
    { let n = 0; Object.keys(gone).forEach((k) => { const g = gone[k]; if (t - g.t < 2.2) return; const c = CAST[+k], sx = 160 + (n % 5) * 9 + Math.round(hash(+k, 31) * 4) + (n >= 5 ? 4 : 0), sy = treeLine(sc) + 2 + (n >= 5 ? 4 : 0) + Math.round(hash(+k, 37) * 3); n++;
      fb.rect(sx, sy, 6, 2, c.scarf[0], c.scarf[1], 0, 0); fb.put(sx + (n % 2 ? 6 : -1), sy + 1, c.scarf[0], Math.max(0, c.scarf[1] - 1)); }); }
    // snow falling slowly in two depths; it catches the light by the doors at night
    for (let i = 0; i < 70; i++) {
      const near = i < 22, sp = near ? 16 : 7, fx = (hash(i, 1) * (W + 20) + Math.sin(t * (near ? 0.9 : 0.5) + i) * (near ? 5 : 3) + t * (near ? 4 : 2)) % (W + 20) - 10, fy = (hash(i, 2) * H + t * sp) % H;
      if (near) fb.rect(fx, fy, 2, 2, 'snow', 5); else fb.put(fx, fy, 'snow', 4);
    }
    if (ev.puff && t - ev.puff.t < 0.9) { const h = sc.houses[ev.puff.h], d = Math.round(h.y - 27 + 50); fb.rect(h.x - 6, d - 1, 12, 5, 'plank', (px, py) => (py === d - 1 ? 4 : px === h.x - 1 ? 1 : 3)); fb.put(h.x + 3, d + 1, 'gold', 4); }
    if (ev.puff && t - ev.puff.t < 0.7) { const h = sc.houses[ev.puff.h], q = (t - ev.puff.t) / 0.7; for (let i = 0; i < 14; i++) { const px = h.x - 36 + hash(i, 7) * 72, py = h.y - 19 + q * (10 + hash(i, 8) * 14) + q * q * 10; fb.rect(px, py, 2, 2, 'snow', 5); } }
    // the twelve as faces along the bottom (not under the morning's hearsay or the first day's warning, which sit there)
    // the night comes out of the forest (version 18): over the evening a bank of cold fog rolls down from the trees over the snow;
    // behind it the blue hour, the lamps warm in it; it reaches the last row as night falls, so the time left is in the picture and
    // you race it. Only ground is fogged (snow outside the houses, no one standing on it), so people and houses stand in it.
    const fogU = evening && playing ? clamp((0.2 - frac) / 0.2, 0, 1) : 0, FE = C.fogE || (C.fogE = new Int16Array(W));
    let eMin = -1, eMax = -1;
    if (fogU > 0) {
      const G = C.ground, y0 = TL - 4, y1 = bandTop(sc) - 4, ly = y0 + (y1 - y0) * fogU;
      eMin = H; eMax = 0;
      for (let x = 0; x < W; x++) {
        const e = Math.round(ly + 2.5 * sn(x * 0.045 + t * 0.9 + 64) + 1.5 * sn(x * 0.12 - t * 1.4 + 64)); FE[x] = e; if (e < eMin) eMin = e; if (e > eMax) eMax = e;
        // three clean steps from the front back: a white wall, a pale band, a thin cold layer with a ragged top
        const w1 = 3 + (sn(x * 0.31 + t * 2 + 64) > 0.6 ? 1 : 0), w2 = w1 + 4 + Math.round(1.5 + 1.5 * sn(x * 0.07 - t * 0.8 + 64));
        const top = e - w2 - 4 - Math.round(2.5 + 2 * sn(x * 0.09 + t * 1.1 + 64) + 1.2 * sn(x * 0.23 - t * 0.7 + 64));
        for (let y = Math.max(0, top); y <= Math.min(e, y1); y++) {
          const i = y * W + x; if (!G[i] || fb.ID[i]) continue;
          const d = e - y; fb.R[i] = d < w1 ? RI.snow : d < w2 ? RI.snow : RI.ice; fb.S[i] = d < w1 ? 5 : d < w2 ? 4 : 5; fb.EM[i] = 1;
        }
      }
    }
    badgeAt.forEach(([x, f, k]) => badge(fb, x, f - 42, k));
    // the faces from the first moment (version 19: the first day's written warning is gone; the hand shows what to do)
    C.bandOn = playing && (!morning || !!sc.demo);
    C.endBand = !playing && !ready && end;
    C.hear = playing && morning && !sc.demo ? hearsay(fb, sc, C, t, false) : null;
    if (C.bandOn) band12(fb, sc, C, t, ev, gone, frac, night);
    else if (C.endBand) band12(fb, sc, C, t, ev, gone, frac, sc.state !== 'won', { won: sc.state === 'won', endT: sc.endT });
    if (ready) titleArt(fb, sc, C, t);
    // the hand (version 19): on the start screen it plays the first move; on the first day it shows a move until you make one
    if (sc.demo) demoHand(fb, sc);
    else if (playing && day && sc.night === 0) hint(fb, sc, ev, t);
    // light in clean steps
    const R8 = fb.R, S8 = fb.S, EM = fb.EM, L = fb.L, o32 = C.out32;
    const warmA = day && !evening ? clamp((0.4 - frac) / 0.12, 0, 1) : 0, dawnA = day && sc.night > 0 ? clamp((frac - 0.84) / 0.12, 0, 1) : 0;
    const DAYLUT = warmA > 0 ? (warmA >= 1 ? WARM32 : mixLut(COL32, WARM32, warmA)) : dawnA > 0 ? (dawnA >= 1 ? DAWN32 : mixLut(COL32, DAWN32, dawnA)) : COL32;
    const dim = end ? Math.min(2, Math.floor(sc.endT * 3)) : 0;
    // which rule this frame: 'lit' (night, the title, a lost end, dusk's lamps) depends on the light at each pixel; 'flat' (day, dawn, a won end) does not
    const N6 = NAMES.length * 6, LM = 8, cl = (v) => (v < 0 ? 0 : v > 5 ? 5 : v);
    const T = C.tab || (C.tab = { flat: new Uint32Array(N6), lit0: new Uint32Array(N6 * (LM + 1)), lit3: new Uint32Array(N6 * (LM + 1)), bl0: new Uint32Array(N6 * (LM + 1)), bl3: new Uint32Array(N6 * (LM + 1)) });
    // the first 0.6 s of night: the blue hour goes dark in three steps instead of at once
    const nf = night ? Math.max(0, 3 - Math.floor((R.NIGHT_LEN - sc.left) / 0.2)) : 0;
    const litMode = night || ready || evening || (end && !won);
    if (!litMode) {
      const LUT = morning || (end && won) ? DAWN32 : DAYLUT;
      for (let r = 0; r < NAMES.length; r++) { const pine = r === PINE ? 1 : 0; for (let s2 = 0; s2 < 6; s2++) T.flat[r * 6 + s2] = LUT[r * 6 + cl(s2 + pine)]; }
    } else {
      for (let lc = 0; lc <= LM; lc++) for (let r = 0; r < NAMES.length; r++) {
        const pine = r === PINE ? 1 : 0, o = lc * N6 + r * 6;
        for (let s2 = 0; s2 < 6; s2++) {
          let c0, c3;
          if (evening) { c0 = WARM32[r * 6 + cl(s2 - 1 + Math.min(2, lc) + pine)]; c3 = WARM32[r * 6 + cl(s2 - 1 + pine)]; }
          else {
            c3 = lc < 1 ? COLD32[r * 6 + cl(s2 - 2 + Math.min(2, nf))] : COL32[r * 6 + cl(s2 - 1)];
            c0 = lc < 1 ? COLD32[r * 6 + cl(s2 - 4 + nf + (end && !won && dim < 2 ? 2 - dim : 0))] : COL32[r * 6 + cl(s2 - 3 + lc)];
          }
          T.lit0[o + s2] = c0; T.lit3[o + s2] = c3;
          if (fogU > 0) {      // the blue side: cold where no lamp reaches, the lamps' light warm
            T.bl0[o + s2] = lc < 1 ? BLUE32[r * 6 + cl(s2 - 1 + pine)] : WARM32[r * 6 + cl(s2 - 1 + Math.min(2, lc) + pine)];
            T.bl3[o + s2] = lc < 1 ? BLUE32[r * 6 + cl(s2 - 1 + pine)] : WARM32[r * 6 + cl(s2 - 1 + pine)];
          }
        }
      }
    }
    // one table for every case: index = ((emission x (light levels + 1) + light) x ramps + ramp) x 6 + shade
    const LV = LM + 1, AL = T.all || (T.all = new Uint32Array(4 * LV * N6));
    for (let lc = 0; lc < LV; lc++) {
      const src0 = litMode ? T.lit0.subarray(lc * N6, (lc + 1) * N6) : T.flat, src3 = litMode ? T.lit3.subarray(lc * N6, (lc + 1) * N6) : T.flat;
      AL.set(src0, (0 * LV + lc) * N6); AL.set(COL32, (1 * LV + lc) * N6); AL.set(src3, (3 * LV + lc) * N6);
      for (let r = 0; r < NAMES.length; r++) AL.fill(COL32[r * 6], (2 * LV + lc) * N6 + r * 6, (2 * LV + lc) * N6 + r * 6 + 6);
    }
    const n = W * H;
    if (fogU > 0) {
      // rows above the fog are the blue hour, rows below it the dusk; rows the fog's edge crosses are split pixel by pixel
      const AB = T.allB || (T.allB = new Uint32Array(4 * LV * N6));
      for (let lc = 0; lc < LV; lc++) {
        AB.set(T.bl0.subarray(lc * N6, (lc + 1) * N6), (0 * LV + lc) * N6); AB.set(COL32, (1 * LV + lc) * N6); AB.set(T.bl3.subarray(lc * N6, (lc + 1) * N6), (3 * LV + lc) * N6);
        for (let r = 0; r < NAMES.length; r++) AB.fill(COL32[r * 6], (2 * LV + lc) * N6 + r * 6, (2 * LV + lc) * N6 + r * 6 + 6);
      }
      for (let y = 0; y < H; y++) {
        const a = y * W;
        if (y < eMin || y >= eMax) {      // a whole row on one side: one table, no test per pixel
          const TT = y < eMin ? AB : AL;
          for (let i = a; i < a + W; i++) { const r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; } let lc = (L[i] + 0.3) | 0; if (lc > LM) lc = LM; o32[i] = TT[(EM[i] * LV + lc) * N6 + r * 6 + S8[i]]; }
        } else for (let x = 0; x < W; x++) {
          const i = a + x, r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
          let lc = (L[i] + 0.3) | 0; if (lc > LM) lc = LM;
          o32[i] = (y < FE[x] ? AB : AL)[(EM[i] * LV + lc) * N6 + r * 6 + S8[i]];
        }
      }
    } else if (!litMode) {
      for (let i = 0; i < n; i++) { const r = R8[i]; o32[i] = r < 0 ? 0xff000000 : AL[EM[i] * LV * N6 + r * 6 + S8[i]]; }
    } else {
      for (let i = 0; i < n; i++) {
        const r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
        let lc = (L[i] + 0.3) | 0; if (lc > LM) lc = LM;
        o32[i] = AL[(EM[i] * LV + lc) * N6 + r * 6 + S8[i]];
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sq = (t - ev.shakeT) / 0.28, amp = sq < 1 ? ev.shakeA * (1 - sq) : 0;
    if (amp > 0.4) { ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, W, H); ctx.putImageData(C.img, Math.round(Math.sin(t * 90) * amp), Math.round(Math.cos(t * 70) * amp * 0.6)); }
    else ctx.putImageData(C.img, 0, 0);
    ui(sc, ctx, C);
  }

  // ---------- it, seen only at night (version 14): a tall shape of the dark, near twice a villager's height: hunched shoulders higher
  // than its small drooping head, arms to the knees with long fingers, stilt legs under a ragged hem, two gold eyes (the eyes in the
  // trees at dusk). No detail, ever: a silhouette with a cold moon edge on its right and on top, so it reads on dark snow and against a
  // lit room. o: { t, face 'D' (eyes) | 'U' (its back), lean -1..1 (the top leans where it goes), step (legs), tilt -1 | 1, reach [x, y]
  // (one arm stretched to there), blink, n, rim }
  function thing(b, x, f, o) {
    x = Math.round(x); f = Math.round(f);
    const Z = 1.4, GW = 56, GH = 86, OX = 28, OG = 78, g = new Int8Array(GW * GH).fill(-1), id = 60 + ((o.n || 0) % 8), r = Math.round;
    const set = (dx, dy, sh) => { const gx = r(dx) + OX, gy = r(dy) + OG; if (gx >= 0 && gy >= 0 && gx < GW && gy < GH) g[gy * GW + gx] = sh; };
    const seg = (x0, y0, x1, y1, sh, w) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const xx = x0 + (x1 - x0) * i / n, yy = y0 + (y1 - y0) * i / n; set(xx, yy, sh); if (w > 1) set(xx + 1, yy, sh); } };
    const t = o.t, lean = o.lean || 0, sw = Math.sin((o.step || 0) * TAU), tilt = o.tilt || 1, lx = (dy) => r(lean * clamp(-dy / (46 * Z), 0, 1) * 6);
    // the cold comes with it: a pale glow on the snow all round, so its shape stands black against it
    if (o.glow !== 0) b.light(x, f - 24 * Z, o.glow || 40, o.glowS || 3.1);
    shadow(b, x, f, 12, 2);
    // the legs: two thin stilts under the hem; a stride swings them apart
    const lt = r(-15 * Z);
    [-3, 2].forEach((bx, k) => { const sv = k ? -sw : sw; for (let dy = lt; dy <= 0; dy++) { const u = (dy - lt) / -lt, xx = r(bx * Z + sv * 4 * u) + lx(dy); set(xx, dy, 2 + k); set(xx + 1, dy, 2 + k); } });
    // the coat: narrow at the chest, wider and ragged at the knees; the hem flutters, and trails behind it when it moves
    for (let dy = r(-37 * Z); dy <= r(-12 * Z); dy++) {
      const u = dy / Z, w = (4 + (u + 37) / 25 * 2.6) * Z, tr = u > -22 ? r(-lean * 3 * (u + 22) / 10) : 0;
      for (let dx = Math.floor(-w); dx < Math.ceil(w); dx++) {
        if (u > -18) { const rag = (-18 + ((hash(dx + 40, 3) * 6) | 0) + ((((t * 6) | 0) + dx + 9) % 3 === 0 ? -1 : 0)) * Z; if (dy > rag) continue; }
        set(dx + lx(dy) + tr, dy, dx >= 1 ? 3 : 2);
      }
    }
    // hunched shoulders: two humps that stand higher than the neck
    for (let dy = r(-43 * Z); dy <= r(-37 * Z); dy++) for (let dx = r(-6.5 * Z); dx <= r(5.5 * Z); dx++) {
      const ux = dx / Z, uy = dy / Z; if (uy < -40.5 && (ux < -5.5 || ux > 4.5 || (ux > -3 && ux < 2))) continue; if (uy < -39.5 && (ux < -6.2 || ux > 5.2)) continue;
      set(dx + lx(dy), dy, dx >= 1 ? 3 : 2);
    }
    // the small head, drooping to one side, low between them
    const hx = tilt * 2 * Z + lx(-43 * Z), hy = -42.5 * Z, rx = 2.6 * Z, ry = 3.5 * Z;
    for (let dy = r(hy - ry - 1); dy <= r(hy + ry + 1); dy++) for (let dx = -8; dx <= 8; dx++) { const nx = (dx + 0.5 - hx) / rx, ny = (dy + 0.5 - hy) / ry; if (nx * nx + ny * ny <= 1) set(dx, dy, nx > 0.15 ? 3 : 2); }
    // the arms hang to the knees, elbows out, three long fingers; the arm on the side it reaches to is drawn in the world (below)
    const sideR = o.reach ? (o.reach[0] >= x ? 1 : -1) : 0;
    [-1, 1].forEach((sd) => {
      if (sd === sideR) return;
      const sv = sd * sw * 2, sx = sd * 6 * Z + lx(-39 * Z) - (sd > 0 ? 1 : 0), ex = sd * 9 * Z + lx(-27 * Z) + sv * 0.5 - (sd > 0 ? 1 : 0), wx = sd * 8.5 * Z + lx(-12 * Z) + sv - (sd > 0 ? 1 : 0), sh = sd > 0 ? 3 : 2;
      seg(sx, -39 * Z, ex, -27 * Z, sh, 2); seg(ex, -27 * Z, wx, -12 * Z, sh, 2);
      [-1, 0, 1].forEach((fi) => seg(wx + 0.5, -12 * Z, wx + 0.5 + fi * 1.6 + sd * 0.6, -5.5 * Z + (fi === 0 ? 1 : 0), 2, 1));
    });
    // into the world: a cold moon edge where the shape meets the night on its right and over its head and shoulders; the rest is the dark
    const rim = o.rim === undefined ? 2 : o.rim, at = (gx, gy) => gx >= 0 && gy >= 0 && gx < GW && gy < GH && g[gy * GW + gx] >= 0;
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const sh = g[gy * GW + gx]; if (sh < 0) continue;
      const edge = rim > 0 && (!at(gx + 1, gy) || (gy - OG < -36 * Z && !at(gx, gy - 1)));
      if (edge) b.put(x + gx - OX, f + gy - OG, 'ice', rim, id, 1); else b.put(x + gx - OX, f + gy - OG, 'ink', sh + 1, id, 3);      // lit by its own glow: ink 2 and 3, the darkest thing on the snow, its lit side lifted
    }
    // the reaching arm: one long line from the shoulder, moon-edged on top, fingers spread at the end
    if (o.reach) {
      const [qx, qy] = o.reach, sx = x + sideR * 6 * Z + lx(-39 * Z), sy = f - 39 * Z, [kx, ky] = o.elbow || [(sx + qx) / 2, (sy + qy) / 2];
      const ang = Math.atan2(qy - ky, qx - kx);
      [[sx, sy, kx, ky], [kx, ky, qx, qy]].forEach(([ax, ay, cx2, cy2]) => { const n = Math.max(1, Math.ceil(Math.hypot(cx2 - ax, cy2 - ay))); for (let i = 0; i <= n; i++) { const xx = ax + (cx2 - ax) * i / n, yy = ay + (cy2 - ay) * i / n; b.put(xx, yy + 1, 'ink', 4, id, 3); b.put(xx + 1, yy + 1, 'ink', 4, id, 3); b.put(xx, yy, 'ice', Math.max(1, rim), id, 1); } });
      [-0.55, 0, 0.55].forEach((da) => { for (let j = 1; j <= 5; j++) b.put(qx + Math.cos(ang + da) * j, qy + Math.sin(ang + da) * j, 'ink', 4, id, 3); });
    }
    // the eyes: gold, one a pixel lower than the other
    if (o.face !== 'U') { const ex = x + r(hx), ey = f + r(hy); if (!o.blink) { b.put(ex - 1, ey, 'gold', 5, id, 1); b.put(ex + 1, ey + (tilt > 0 ? 1 : 0), 'gold', 5, id, 1); } b.light(ex, ey, 6, 1.2); }
  }
  // its walk to a door: out of the gap in the trees at nightfall (or 1.9 s before it is due there), in three lunges with a stop
  // after each; the prints come with it
  const lunge = (u) => { if (u <= 0) return 0; if (u >= 1) return 1; const i = Math.floor(u * 3), s = Math.min(1, (u * 3 - i) / 0.7); return (i + s * s * (3 - 2 * s)) / 3; };
  const walkK = (tr, since) => { const s0 = Math.max(0, tr.arr - 1.9); return lunge((since - s0) / Math.max(0.05, tr.arr - s0)); };
  function mkPath(pts) { let len = 0; const segs = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (d > 0.5) { segs.push([pts[i - 1], pts[i], d]); len += d; } } return { pts, segs, len }; }
  // a point d along a path, with the way the path runs there (unit vector)
  function along(P, d) {
    for (const [a, c, sd] of P.segs) { if (d <= sd) { const q = Math.max(0, d) / sd; return [a[0] + (c[0] - a[0]) * q, a[1] + (c[1] - a[1]) * q, (c[0] - a[0]) / sd, (c[1] - a[1]) / sd]; } d -= sd; }
    const s = P.segs[P.segs.length - 1]; return s ? [s[1][0], s[1][1], (s[1][0] - s[0][0]) / s[2], (s[1][1] - s[0][1]) / s[2]] : [P.pts[0][0], P.pts[0][1], 0, 1];
  }
  function trailPts(sc, tx, ty, ly) {
    const R = RU(), TL = treeLine(sc), cx = R.LANES_X.reduce((a, c) => (Math.abs(c - tx) < Math.abs(a - tx) ? c : a));
    return mkPath([[180, TL - 6], [180, TL + 4], [cx + 3, TL + 4], [cx + 3, ly - 2], [tx, ly - 2], [tx, ty]]);
  }

  // its footprints: out of the gap in the trees, down the nearer corridor, along the lane to the door; k is how far along they have come
  function trail(fb, sc, h, k, mode) { trailTo(fb, sc, h.x, h.y + 27 + 4, sc.laneY[h.row], k, mode); }
  // its footprints: out of the gap in the trees, down the nearer corridor, along the lane, to (tx, ty); k is how far along they have come.
  // mode 'night': holes in the snow with a moonlit rim (they must read on dark snow: they are all you ever see of it);
  // 'old': the morning after, the same prints in the day's snow; 'fade': fainter, going.
  function trailTo(fb, sc, tx, ty, ly, k, mode) {
    const { pts, segs, len } = trailPts(sc, tx, ty, ly);
    const n = Math.round(len / 8), upto = n * k;
    for (let i = 0; i <= n && i <= upto; i++) {
      let d = i * 8, px = pts[0][0], py = pts[0][1], vertical = true;
      for (const [a, c, sd] of segs) { if (d <= sd) { const q = d / sd; px = a[0] + (c[0] - a[0]) * q; py = a[1] + (c[1] - a[1]) * q; vertical = Math.abs(c[0] - a[0]) < Math.abs(c[1] - a[1]); break; } d -= sd; }
      const side = i % 2 ? 3 : -3, bx = Math.round(vertical ? px + side - 2 : px), by = Math.round(vertical ? py : py + side - 2), w = vertical ? 4 : 5, hh = vertical ? 5 : 4;
      if (mode === 'night') { fb.rect(bx, by, w, hh, 'ink', 0, 0, 1); fb.rect(bx + 1, by + 1, w - 2, hh - 2, 'ink', 1, 0, 1); fb.rect(bx + w - 1, by + 1, 1, hh - 1, 'ice', 3, 0, 1); fb.rect(bx + 1, by + hh - 1, w - 1, 1, 'ice', 2, 0, 1); }
      else if (mode === 'fade') { fb.rect(bx + 1, by + 1, w - 2, hh - 2, 'snow', 3); }
      else { fb.rect(bx, by, w, hh, 'ice', 2); fb.rect(bx + 1, by + 1, w - 2, hh - 2, 'ice', 1); }
      // the newest print while it is still being made: nothing to be seen there but snow kicked up and a breath of cold mist
      if (mode === 'night' && k < 1 && i === Math.floor(upto)) {
        const f = (sc.t * 12) | 0;
        for (let j = 0; j < 5; j++) { const a = hash(j + f, 41) * 6.28, r = 2 + hash(j + f, 43) * 5; fb.put(Math.round(px + Math.cos(a) * r), Math.round(py - 2 - Math.abs(Math.sin(a)) * r), 'snow', 5, 0, 1); }
        for (let j = 0; j < 3; j++) fb.rect(Math.round(px - 4 + j * 3 + Math.sin(sc.t * 3 + j) * 2), Math.round(py - 12 - j * 3 - ((sc.t * 8) % 3)), 3, 1, 'fog', 4, 0, 1);
      }
    }
  }
  // ---------- the start screen: the village at night, one door open, prints leading to it ----------
  function titleArt(fb, sc, C, t) {
    const h = sc.houses[4];
    trail(fb, sc, h, 1, 'night');
    fb.rect(h.x - 6, h.y + 23, 12, 4, 'ink', 0);
    sc.houses.forEach((hh) => { if (hh !== h) roomLight(fb, hh, 1); });
    // it, at the corner of that house: its hand at the open door, its eyes on you
    thing(fb, 128, sc.laneY[h.row] - 2, { t, face: 'D', lean: 0.3, tilt: ((t * 0.7) | 0) % 2 ? 1 : -1, n: 0, blink: ((t * 0.31 + 0.5) % 1) < 0.05, reach: [h.x - 5, h.y + 26], elbow: [h.x - 41, h.y + 32] });
  }

  // ---------- the interface: words in the pixel font over the picture ----------
  function ui(sc, ctx, C) {
    const H = sc.H, t = sc.t, R = RU(), playing = sc.state === 'playing', touch = sc.touch, OY = sc.OY;
    const GOLD = '#ffd23a', RED = '#ff7a6a', PALE = '#eadcc4', DIMC = '#8a92b4', GREEN = '#aee6a0', ORANGE = '#ffb347', SNOW = '#cfdcee';
    const letters = () => sc.v.forEach((p) => {
      if (!p.alive) return;
      // after a won week the survivors stand in the lanes (see frame()): their letters go with them
      let lx = p.x, lyy = p.y + 12;
      if (sc.state === 'won' && p.state === 'home' && p.house !== null && sc.houses[p.house]) { const hh = sc.houses[p.house]; lx = hh.x + (p.slot ? 12 : -12); lyy = sc.laneY[hh.row] + 7; }
      if (lyy > (C.endBand ? endTop(sc) - 70 : C.bandOn ? bandTop(sc) - 12 : C.hear ? C.hear.top - 12 : H)) return;      // never over the band of faces or the end panel above it
      text(ctx, p.letter, lx, lyy, 1, p.state === 'home' ? PALE : '#ffffff', '#04030a');
    });
    // the title (CHAPTER ONE no longer lies over the end of HEARSAY) and the start button
    const title = () => { band(ctx, 66); text(ctx, 'HEARSAY', 12, 10, 6, SNOW, '#0a0e1a', 'left'); text(ctx, 'CHAPTER', 348, 12, 2, DIMC, '#04030a', 'right'); text(ctx, 'ONE', 348, 30, 2, DIMC, '#04030a', 'right'); text(ctx, 'VERSION 21', 348, 52, 1, DIMC, '#04030a', 'right'); };
    const start = (y) => { panel(ctx, 48, y, 264, 37); text(ctx, touch ? 'TAP TO START' : 'CLICK TO START', 180, y + 8, 3, Math.sin(t * 4) > -0.3 ? GOLD : '#aa6010', null); };
    if (sc.state === 'ready') {
      // only when the start screen cannot show the game (it always can): the old words
      title();
      const y = H - 212; panel(ctx, 8, y, 344, 134);
      text(ctx, 'IT TAKES WHO SLEEPS ALONE', 180, y + 10, 2, '#ec5550', null);
      ['TAP SOMEONE, THEN A HOUSE.', 'TWO TO A HOUSE. SOME REFUSE.', 'ALL PAIRED? IT KNOCKS AT THE', 'FOREST EDGE. OLD PAIRS HOLD.', 'SEVEN NIGHTS. KEEP 6 OF 12.'].forEach((s, k) => text(ctx, s, 180, y + 34 + k * 19, 2, PALE, null));
      start(H - 66);
      return;
    }
    letters();
    if (!sc.demo) {
    band(ctx, 74);
    // the strip: the day, the living, the clock, the state of things, and a line of help (both at full size: 27 letters fit)
    const when = !playing ? (sc.state === 'won' ? 'THE SEVENTH DAWN' : `AFTER NIGHT ${sc.night}`) : sc.phase === 'night' ? `NIGHT ${sc.night} OF ${R.NIGHTS}` : sc.phase === 'morning' ? `DAWN ${sc.night}` : `DAY ${Math.min(R.NIGHTS, sc.night + 1)} OF ${R.NIGHTS}`;
    text(ctx, when, 14, 8, 2, PALE, '#04030a', 'left');
    if (playing) text(ctx, `ALIVE ${sc.alive().length} NEED ${R.NEED}`, 346, 8, 2, sc.alive().length < R.NEED + 2 ? RED : PALE, '#04030a', 'right');
    const total = sc.phase === 'day' ? R.DAY_LEN(sc.night + 1) : sc.phase === 'night' ? R.NIGHT_LEN : R.MORNING_LEN, frac = clamp(sc.left / total, 0, 1);
    fill(ctx, '#04030a', 13, 25, 334, 8); fill(ctx, '#262038', 14, 26, 332, 6);
    fill(ctx, sc.phase === 'day' ? (frac < 0.2 ? '#ec5550' : '#cfdcee') : sc.phase === 'night' ? '#3e3478' : '#aee6a0', 14, 26, 332 * frac, 6);
    const outside = sc.alive().filter((p) => p.state !== 'home').length, alone = sc.alive().filter((p) => p.state === 'home' && sc.houses[p.house].occ.length < 2).length;
    if (sc.phase === 'day' && playing) {
      const target = sc.knockTarget(), edgeOld = target && sc.settled(target);
      // the one picked, if nobody without a roof will share with them: say so, and how out of it
      const s = sc.sel !== null ? sc.v[sc.sel] : null;
      const sLoose = s && (s.state === 'out' || (s.state === 'home' && sc.houses[s.house] && sc.houses[s.house].occ.length < 2));
      const nobody = sLoose && !sc.alive().some((q) => q !== s && q.state !== 'walk' && (q.state === 'out' || (q.state === 'home' && sc.houses[q.house].occ.length === 1)) && !sc.hasFeud(s.id, q.id));
      let line = null, col = RED, hint = 'TAP SOMEONE, THEN A HOUSE', hcol = DIMC;
      if (nobody) { line = `NOBODY WILL TAKE ${s.name}`; col = ORANGE; hint = 'SPLIT A PAIR TO MAKE ROOM'; hcol = ORANGE; }
      else if (outside + alone) line = frac < 0.2 ? `DUSK SOON. ${alone + outside} WITHOUT A ROOF` : `${alone} ALONE, ${outside} OUT`;
      else if (edgeOld) { line = frac < 0.2 ? 'DUSK SOON. THE EDGE HOLDS' : 'ALL PAIRED. THE EDGE HOLDS'; col = GREEN; hint = 'A CANDLE MEANS AN OLD PAIR'; }
      else { line = 'NEW PAIR AT THE FOREST EDGE'; col = ORANGE; hint = 'PUT A CANDLE PAIR THERE'; hcol = ORANGE; }
      text(ctx, line, 14, 36, 2, col, '#04030a', 'left');
      text(ctx, hint, 14, 55, 2, hcol, '#04030a', 'left');
    } else if (sc.phase === 'night') { text(ctx, 'NIGHT. THE DOORS ARE SHUT.', 14, 36, 2, DIMC, '#04030a', 'left'); if (sc.knock && sc.knock.heard) {
      // the knock, then what the pair does: an old pair keeps still (and it passes), a new pair opens (and is dragged out, below);
      // on the lane under the house, so its arm at the door stays in sight
      const h = sc.houses[sc.knock.house], since = sc.knock.at - sc.left;
      if (since < 1.0) text(ctx, 'KNOCK KNOCK', clamp(h.x, 70, 290), h.y + 42, 2, '#ffffff', '#04030a');
      else if (sc.knock.settled && since < 3.2) text(ctx, 'THEY KEEP STILL', clamp(h.x, 92, 268), h.y + 42, 2, GREEN, '#04030a');
    } }
    else if (sc.phase === 'morning') text(ctx, 'MORNING. THE HEARSAY.', 14, 36, 2, DIMC, '#04030a', 'left');
    }
    // chapter cards at the turns of the week, big enough to read at a glance: at dusk the night's number (the seventh is THE LAST
    // NIGHT) and what is at stake tonight; at dawn the dawn's number
    if (playing && !sc.demo && (sc.phase === 'night' || sc.phase === 'morning')) {
      const nightP = sc.phase === 'night', since = nightP ? R.NIGHT_LEN - sc.left : R.MORNING_LEN - sc.left, show = nightP ? 1.15 : 1.2;      // gone before the first one is taken (1.2 s into the night)
      if (since >= 0 && since < show) {
        const big = nightP ? (sc.night >= R.NIGHTS ? 'THE LAST NIGHT' : `NIGHT ${sc.night}`) : `DAWN ${sc.night}`, k = big.length > 9 ? 4 : 5;
        const lone = nightP ? (sc.takenNow || []).filter((p) => p.why).length : 0;
        const sub = nightP ? (lone ? `${lone} SLEEP${lone > 1 ? '' : 'S'} ALONE` : 'ALL PAIRED') : '', subc = lone ? RED : GREEN;
        const cy = Math.round(H * 0.4) - (since < 0.15 ? Math.round((0.15 - since) / 0.15 * 10) : 0);
        ctx.fillStyle = 'rgba(4,3,10,0.5)'; ctx.fillRect(0, cy - 12, 360, 7 * k + (sub ? 46 : 24)); ctx.fillStyle = 'rgba(234,220,196,0.25)'; ctx.fillRect(0, cy - 12, 360, 1); ctx.fillRect(0, cy - 12 + 7 * k + (sub ? 46 : 24) - 1, 360, 1);
        text(ctx, big, 180, cy, k, nightP ? '#ffffff' : GOLD, '#04030a');
        if (sub) text(ctx, sub, 180, cy + 7 * k + 12, 2, subc, '#04030a');
      }
    }
    // why each one was taken, over the place they were taken from, while they are dragged away
    const gone = (C.ev && C.ev.gone) || {};
    Object.keys(gone).forEach((k) => { const g = gone[k]; if (t - g.t < 1.9 && t >= g.t) text(ctx, g.why, clamp(g.x, 40, 320), g.y - 44, 2, RED); });
    // the answer at the door, over whoever gives it: the foe inside says NO!, a full house says FULL!
    const pf = C.ev && C.ev.puff;
    if (pf && t - pf.t < 1.4 && t >= pf.t && sc.houses[pf.h]) {
      const hh = sc.houses[pf.h], sp = pf.kind === 'refused' && pf.foe >= 0 ? sc.v[pf.foe] : hh.occ[0];
      if (sp && sp.alive) {
        const word = pf.kind === 'refused' ? 'NO!' : 'FULL!', bw = word.length * 12 + 8, bx = Math.round(clamp(sp.x - bw / 2, 4, 356 - bw)), by = Math.round(sp.y + 9 - 54 - (t - pf.t < 0.12 ? 2 : 0));
        ctx.fillStyle = '#04030a'; ctx.fillRect(bx - 1, by - 1, bw + 2, 22); ctx.fillStyle = '#eadcc4'; ctx.fillRect(bx, by, bw, 20);
        ctx.fillStyle = '#04030a'; ctx.fillRect(Math.round(sp.x) - 3, by + 21, 6, 2); ctx.fillRect(Math.round(sp.x) - 1, by + 23, 3, 2); ctx.fillStyle = '#eadcc4'; ctx.fillRect(Math.round(sp.x) - 2, by + 20, 4, 2);
        text(ctx, word, bx + bw / 2, by + 3, 2, '#c8283a', null);
      }
    }
    // the names under the faces in the band
    if (C.bandOn && playing) {
      const top = bandTop(sc), W0 = (360 - 6 * CELL) / 2;
      sc.v.forEach((p, i) => {
        const g = gone[p.id], dying = !p.alive && g && t - g.t < 0.8 && t >= g.t, h = p.house !== null ? sc.houses[p.house] : null, safe = p.alive && p.state === 'home' && h && h.occ.length === 2;
        // by day dark letters on the pale band, at night pale letters rimmed in the band's own dark blue (neither adds near-black)
        const nt = sc.phase === 'night', col = nt ? (dying ? RED : !p.alive ? '#56697e' : safe || p.state === 'walk' ? PALE : '#a8bedc') : (dying ? '#c42636' : !p.alive ? '#767a90' : safe || p.state === 'walk' ? '#363c4a' : '#2c3c5c');
        text(ctx, p.name, W0 + (i % 6) * CELL + CELL / 2, top + Math.floor(i / 6) * CELLH + 37, 1, col, nt ? '#18223a' : null);
      });
    }
    // a word at the bottom when a door is shut in someone's face
    const BY = sc.laneY[3] + 24;
    if (sc.msg && playing) { const w = sc.msg.str.length * 12 + 16; panel(ctx, 180 - w / 2, BY - 6, w, 20); text(ctx, sc.msg.str, 180, BY, 2, sc.msg.col === '#ff7a6a' ? RED : PALE, null); }
    // the hearsay: what the village says in the morning, and the first day's warning
    if (C.hear && playing) C.hear.words.forEach(([str, x, y, k, col, ol, al]) => text(ctx, str, x, y, k, col, ol || null, al || 'center'));
    if (sc.demo) { title(); start(bandTop(sc) - 46); }
    if (!playing) {
      const won = sc.state === 'won', ev = C.ev || { causes: {} }, cz = ev.causes || {};
      // who was taken is no longer a list of names: the twelve faces under this panel show it (band12 with E), each taken one with
      // the night and the reason written over their dark frame
      const top = Object.keys(cz).sort((a, b) => (cz[b] || 0) - (cz[a] || 0))[0], gone2 = ev.gone || {}, top2 = endTop(sc), W0 = (360 - 6 * CELL) / 2;
      const tip = won ? [] : wrap(top === 'OPENED' ? 'TIP: KEEP A CANDLE PAIR NEAREST THE FOREST' : top === 'OUTSIDE' ? 'TIP: WALKS TAKE TIME. SEND PEOPLE EARLY' : 'TIP: TWO WHO FEUD NEED A PAIR SPLIT FOR THEM', 27);
      const rows = 2 + (tip.length ? tip.length + 0.4 : 0), ph = Math.round(rows * 19 + 16), py = top2 - 7 - ph;
      panel(ctx, 8, py, 344, ph);
      text(ctx, won ? 'THE SEVENTH DAWN' : 'TOO FEW TO BURY THE REST', 180, py + 10, 2, won ? GREEN : RED, null);
      text(ctx, won ? `${sc.alive().length} OF ${R.N} SAW THE THAW` : `${sc.alive().length} LEFT AFTER NIGHT ${sc.night}`, 180, py + 29, 2, '#ffffff', null);
      tip.forEach((s2, k) => text(ctx, s2, 180, py + 56 + k * 19, 2, GOLD, null));
      if (C.endBand) sc.v.forEach((p, i) => {
        if (sc.endT < 0.15 + i * 0.08) return;
        const x = W0 + (i % 6) * CELL + CELL / 2, y0 = top2 + Math.floor(i / 6) * CELLH, g = gone2[p.id];
        text(ctx, p.name, x, y0 + 37, 1, won ? (p.alive ? '#363c4a' : '#767a90') : (p.alive ? PALE : '#56697e'), won ? null : '#18223a');
        if (!p.alive && g) { text(ctx, g.why, x, y0 + 24, 1, '#ff6470', '#18223a'); if (g.n) text(ctx, `NIGHT ${g.n}`, x, y0 + 3, 1, '#a8bedc', '#18223a'); }
      });
      if (sc.endT > 1.2) { panel(ctx, 56, H - 46, 248, 37); text(ctx, touch ? 'TAP TO PLAY AGAIN' : 'CLICK TO PLAY AGAIN', 180, H - 38, 2, Math.sin(t * 4) > -0.3 ? '#ffffff' : DIMC, null); }
    }
  }

  // teach: the move the hand would show (for the test tools); read only
  window.HSPixel = { frame, cache: () => cache, teach: (sc) => { const m = teachMove(sc); return m ? { s: m.s.id, h: m.h.id, tip: m.tip } : null; } };
})();
