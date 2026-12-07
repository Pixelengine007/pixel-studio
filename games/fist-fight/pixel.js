// Fist Fight — HD pixel art renderer (360 pixels wide, real pixels, no dithering).
// The pixel engine and font are shared with games/night-ferry/pixel.js and games/thin-ice/pixel.js.
// The hall, the crowd and the ring are built once. The two fighters are jointed figures: every frame their pose is worked out
// from the state of the fight (game.js) and drawn pixel by pixel in clean shade steps, lit by the one lamp above the ring.
// This file only reads the fight; it changes nothing in it (except remembering where a spark belongs).
(function () {
  'use strict';
  const RAMP = {
    hall: ['#06050a', '#0b0a13', '#12101d', '#1a1729', '#242037', '#302a48'],
    warm: ['#15100f', '#221913', '#33261a', '#4a3822', '#66502e', '#8a6e40'],      // air and wall where the lamp reaches
    night: ['#060a1c', '#0a1230', '#101c44', '#182a5a', '#243c72', '#38588e'],     // the windows
    crowd: ['#07060d', '#0e0c17', '#171423', '#221e32', '#302a45', '#453d5c'],
    face: ['#150c0c', '#2a1814', '#44281e', '#623c2c', '#84563e', '#a87456'],      // faces in the dark
    canvas: ['#24212c', '#423d4a', '#68636c', '#928e90', '#bcb7ae', '#e4decb'],    // the ring floor
    wine: ['#14040a', '#280812', '#44101c', '#641826', '#882232', '#ac3842'],
    post: ['#0c0c14', '#1a1b28', '#2c2e40', '#44475c', '#646880', '#8c90a6'],
    cream: ['#2e2228', '#5a464a', '#94807a', '#c8b4a0', '#eadcc4', '#fff8ea'],
    white: ['#262632', '#545468', '#9494a8', '#c6c6d6', '#e6e6f0', '#ffffff'],
    red: ['#1e0610', '#480c1c', '#86142a', '#c42636', '#ec5550', '#ff9284'],
    teal: ['#03161a', '#082c32', '#10484e', '#1a686c', '#2a8e8c', '#56bab0'],
    gold: ['#3a1806', '#6e360a', '#aa6010', '#e29a1c', '#ffd23a', '#fff4a8'],
    fire: ['#6a1400', '#ac3200', '#e86200', '#ffa018', '#ffd84a', '#fff8c8'],
    skin: ['#2a1612', '#4e2a20', '#7a4632', '#a8684a', '#cc8c66', '#e8b48e'],
    skinB: ['#2c1414', '#542a26', '#84483c', '#b26c58', '#d6957c', '#f0c2a6'],
    hair: ['#090608', '#150c0c', '#231412', '#33201a', '#473024', '#5e4432'],
    ginger: ['#2a0e06', '#4e1c0a', '#7a3010', '#a84a18', '#d06a26', '#ec9448'],
    boot: ['#09080c', '#141218', '#211d25', '#312a33', '#453c46', '#5d525c'],
    ink: ['#04030a', '#0c0a16', '#181426', '#262038', '#3a3250', '#564c6e'],
    sweat: ['#16324a', '#2a5a7a', '#4a8cae', '#7cbcd8', '#b4e0f2', '#eafaff'],
  };
  const NAMES = Object.keys(RAMP), RI = {};
  NAMES.forEach((k, i) => { RI[k] = i; });
  const COL32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); COL32[i * 6 + s] = (255 << 24) | (b << 16) | (g << 8) | r; }));
  const SPR = ['sp1', 'sp2', 'sp3', 'sp4', 'sp5'];
  function hash(x, s) { const v = Math.sin(x * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
  function noise1(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u; }
  function fbm(x, s) { return noise1(x, s) * 0.6 + noise1(x * 2.3, s + 7) * 0.28 + noise1(x * 5.1, s + 13) * 0.12; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const FALL = new Float32Array(257); for (let i = 0; i < 257; i++) FALL[i] = Math.pow(Math.max(0, 1 - i / 256), 1.3);     // how light falls off from a lamp
  // ---------- pixel buffer ----------
  function Buf(W, H) {
    const N = W * H;
    const b = { W, H, R: new Int8Array(N).fill(-1), S: new Int8Array(N), EM: new Uint8Array(N), ID: new Uint8Array(N), L: null, box: {} };      // light is worked out per frame here, so no light plane
    b.put = (x, y, ramp, sh, id = 0, em = 0) => {
      x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H || (b.clip && y >= b.clip)) return;
      const i = y * W + x; b.R[i] = typeof ramp === 'number' ? ramp : RI[ramp]; b.S[i] = clamp(sh, 0, 5); b.EM[i] = em; b.ID[i] = id;
      if (id) { const bx = b.box[id] || (b.box[id] = [x, y, x, y]); if (x < bx[0]) bx[0] = x; if (y < bx[1]) bx[1] = y; if (x > bx[2]) bx[2] = x; if (y > bx[3]) bx[3] = y; }
    };
    b.rect = (x, y, w, h, ramp, sh, id, em) => { for (let py = Math.round(y); py < Math.round(y + h); py++) for (let px = Math.round(x); px < Math.round(x + w); px++) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id, em); };
    // ellipse; sh(px, py, nx, ny) gets the normalised position inside the shape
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
    // edges: a dark selective outline, and a moonlit rim one pixel inside the upper-right edge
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
      rimPx.forEach((i) => { if (b.EM[i] === 0) b.S[i] = Math.min(5, b.S[i] + 1); });
    };
    b.light = (x, y, r, s) => {
      const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.ceil(y + r));
      const r2 = r * r; for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const d2 = (px - x) * (px - x) + (py - y) * (py - y); if (d2 < r2) b.L[py * W + px] += s * FALL[(Math.sqrt(d2 / r2) * 256) | 0]; }
    };
    return b;
  }
  // 4-tone ball shading, light from the upper right (the moon)
  function lit3(nx, ny) { const l = nx * 0.5 - ny * 0.75 + 0.15 * (1 - nx * nx - ny * ny); return l > 0.55 ? 4 : l > 0.05 ? 3 : l > -0.45 ? 2 : 1; }
  function blit(dst, tile, off, y0) {
    const W = dst.W, tw = tile.W;
    for (let y = 0; y < tile.H; y++) {
      const dy = y + y0; if (dy < 0 || dy >= dst.H) continue;
      for (let x = 0; x < W; x++) { const sx = ((x + off) % tw + tw) % tw, si = y * tw + sx; if (tile.R[si] < 0) continue; const di = dy * W + x; dst.R[di] = tile.R[si]; dst.S[di] = tile.S[si]; dst.EM[di] = tile.EM[si]; dst.ID[di] = 0; }
    }
  }

  // ---------- the 5x7 font, with an outline and a drop shadow ----------
  const F5 = { '+': '00000001000010011111001000010000000', A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111', '3': '11111000100010000010000011000101110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000011000101110', '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110', '9': '01110100011000101111000010001001100', '!': '00100001000010000100001000000000100', '.': '00000000000000000000000000110001100', ',': '00000000000000000000011000010001000', "'": '00100001000100000000000000000000000', '-': '00000000000000011111000000000000000', '/': '00001000010001000100010001000010000', ':': '00000011000110000000011000110000000', '?': '01110100010000100010001000000000100', ' ': '00000000000000000000000000000000000' };
  function text(ctx, str, x, y, k, col, outline = '#04030a', align = 'center') {
    str = String(str).toUpperCase(); const w = str.length * 6 * k - k; if (align === 'center') x -= w / 2; if (align === 'right') x -= w; x = Math.round(x); y = Math.round(y);
    const cells = [];
    [...str].forEach((ch, n) => { const g = F5[ch] || F5[' ']; for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r * 5 + q] === '1') cells.push([x + (n * 6 + q) * k, y + r * k]); });
    if (outline) { ctx.fillStyle = outline; cells.forEach(([cx, cy]) => ctx.fillRect(cx - 1, cy - 1, k + 2, k + 2)); cells.forEach(([cx, cy]) => ctx.fillRect(cx + 1, cy + 1, k + 1, k + 1)); }
    ctx.fillStyle = col; cells.forEach(([cx, cy]) => ctx.fillRect(cx, cy, k, k));
  }
  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = '#04030a'; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = '#141a33'; ctx.fillRect(x + 2, y + 1, w - 4, h - 2); ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
    ctx.fillStyle = '#26305a'; ctx.fillRect(x + 2, y + 2, w - 4, 1);
  }

  // ---------- Fist Fight: a ring under one lamp ----------
  const TAU = Math.PI * 2, W = 360, FLOOR = 462, DIST = 84, Z = 1.2;      // Z: the men are drawn this much larger than the rules measure them
  const P_START = 0.10, E_SWING = 0.12;      // the same two numbers as in game.js: when a punch lands
  const sat = (u) => clamp(u, 0, 1), ease = (u) => { u = sat(u); return u * u * (3 - 2 * u); }, out = (u) => { u = sat(u); return 1 - (1 - u) * (1 - u); }, inn = (u) => { u = sat(u); return u * u; };

  // the frame being drawn: one 32-bit word per pixel
  let F32 = null, FH = 640;
  function px(x, y, ri, s) { if (x < 0 || y < 0 || x >= W || y >= FH) return; F32[y * W + x] = COL32[ri * 6 + (s < 0 ? 0 : s > 5 ? 5 : s)]; }
  function ln(x0, y0, x1, y1, ri, s, th) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))), h = (th || 1) >> 1;
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let a = 0; a < (th || 1); a++) for (let c = 0; c < (th || 1); c++) px(x + a - h, y + c - h, ri, s); }
  }
  // a tapered limb. Pass 0 draws its dark edge one pixel wider, pass 1 the lit form: light, middle and shadow in clean steps.
  function cap(pass, x0, y0, r0, x1, y1, r1, ri, base, lx, ly, hi) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, g = pass ? 0 : 1, m = Math.max(r0, r1) + 1.5;
    for (let y = Math.floor(Math.min(y0, y1) - m); y <= Math.ceil(Math.max(y0, y1) + m); y++) for (let x = Math.floor(Math.min(x0, x1) - m); x <= Math.ceil(Math.max(x0, x1) + m); x++) {
      const q = clamp(((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / l2, 0, 1), ex = x + 0.5 - x0 - dx * q, ey = y + 0.5 - y0 - dy * q, r = r0 + (r1 - r0) * q + g;
      if (ex * ex + ey * ey > r * r) continue;
      if (!pass) { px(x, y, ri, 0); continue; }
      const v = (ex * lx + ey * ly) / r;
      px(x, y, ri, base + (hi && v > 0.8 ? 2 : v > 0.36 ? 1 : v < -0.42 ? -1 : 0));
    }
  }
  function oval(pass, cx, cy, rx, ry, ang, ri, base, lx, ly, hi) {
    const c = Math.cos(ang), s = Math.sin(ang), g = pass ? 0 : 1, m = Math.max(rx, ry) + 1.5; rx += g; ry += g;
    for (let y = Math.floor(cy - m); y <= Math.ceil(cy + m); y++) for (let x = Math.floor(cx - m); x <= Math.ceil(cx + m); x++) {
      const ex = x + 0.5 - cx, ey = y + 0.5 - cy, u = (ex * c + ey * s) / rx, w = (-ex * s + ey * c) / ry;
      if (u * u + w * w > 1) continue;
      if (!pass) { px(x, y, ri, 0); continue; }
      const v = (u * c - w * s) * lx + (u * s + w * c) * ly;
      px(x, y, ri, base + (hi && v > 0.78 ? 2 : v > 0.34 ? 1 : v < -0.42 ? -1 : 0));
    }
  }
  function grp(list) { for (let pass = 0; pass < 2; pass++) for (let i = 0; i < list.length; i++) { const a = list[i]; a[0](pass, a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11]); } }

  // ---------- poses ----------
  // Measured in the fighter's own space: x forward (toward the other man), y up from the floor, in pixels.
  // hx/hy hip, lean of the trunk, tw which shoulder leads (+1 the near one), head nod, ff/nf far and near fist,
  // fa/na far and near foot, fl/nl how far a foot is off the floor, rot the whole body tipping over backward.
  const G = { hx: 0, hy: 64, lean: 0.16, tw: 0, head: 0.08, ff: [28, 110], nf: [15, 100], fa: 18, na: -17, fl: 0, nl: 0, rot: 0, eye: 0, mouth: 0, fe: -1, ne: -1 };
  const P = (o) => Object.assign({}, G, o);
  function mix(a, b, u) { const r = {}; for (const k in a) { const x = a[k], y = b[k]; r[k] = Array.isArray(x) ? [x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u] : x + (y - x) * u; } return r; }
  const POSE = {
    guard: G,
    block: P({ hx: -2, hy: 61, lean: 0.05, head: 0.3, ff: [24, 123], nf: [18, 116] }),
    blockHit: P({ hx: -6, hy: 60, lean: -0.06, head: 0.34, ff: [21, 124], nf: [14, 117], eye: 1 }),
    jabCock: P({ hx: -2, lean: 0.07, tw: 0.5, ff: [13, 107], nf: [16, 101] }),
    jab: P({ hx: 5, hy: 63, lean: 0.26, tw: -0.6, ff: [66, 114], nf: [16, 102], na: -14, nl: 1 }),
    crossCock: P({ hx: -3, lean: 0.03, tw: -0.7, nf: [-3, 102], ff: [27, 108] }),
    cross: P({ hx: 9, hy: 62, lean: 0.36, tw: 1, nf: [68, 113], ff: [31, 99], na: -13, nl: 3 }),
    hookCock: P({ hx: -2, hy: 60, lean: 0.08, tw: -0.8, nf: [-2, 94], ff: [25, 107] }),
    hook: P({ hx: 11, hy: 61, lean: 0.3, tw: 1, nf: [62, 117], ff: [28, 98], na: -11, nl: 4, head: 0.16 }),
    hookThru: P({ hx: 12, hy: 60, lean: 0.4, tw: 1, nf: [44, 126], ff: [28, 95], na: -10, nl: 4, head: 0.2 }),
    wind: P({ hx: -9, hy: 57, lean: -0.26, tw: -1, nf: [-31, 97], ff: [26, 99], head: 0.26, fa: 14, na: -20 }),
    swing: P({ hx: 12, hy: 60, lean: 0.46, tw: 1, nf: [66, 111], ff: [30, 92], fa: 24, na: -10, nl: 4, head: 0.2, mouth: 1 }),
    swingThru: P({ hx: 13, hy: 56, lean: 0.58, tw: 1, nf: [48, 76], ff: [30, 88], fa: 24, na: -8, nl: 3, head: 0.1 }),
    recoil: P({ hx: -9, hy: 66, lean: -0.24, head: -0.26, ff: [30, 137], nf: [-9, 97], fa: 10, fl: 6, na: -18, eye: 1, mouth: 1 }),
    hit: P({ hx: -7, hy: 63, lean: -0.2, head: -0.55, ff: [17, 97], nf: [7, 94], fa: 14, na: -17, eye: 1, mouth: 1 }),
    stunA: P({ hx: -4, hy: 60, lean: 0.0, head: 0.42, ff: [15, 83], nf: [3, 80], eye: 1 }),
    stunB: P({ hx: 1, hy: 60, lean: 0.2, head: 0.38, ff: [21, 81], nf: [9, 79], eye: 1 }),
    reel: P({ hx: -14, hy: 62, lean: -0.34, head: -0.5, ff: [22, 130], nf: [-22, 108], fa: 6, fl: 10, na: -22, eye: 1, mouth: 1 }),
    floored: P({ hx: -16, hy: 55, lean: -0.42, head: -0.6, ff: [20, 122], nf: [-26, 96], fa: 8, fl: 13, na: -24, eye: 1, mouth: 1 }),
    win: P({ hx: 0, hy: 70, lean: 0.0, head: -0.22, ff: [21, 152], nf: [-5, 150], fa: 12, na: -12, mouth: 1 }),
    down: P({ hx: 0, hy: 69, lean: -0.06, head: -0.3, ff: [22, 92], nf: [10, 78], fa: 6, na: -4, eye: 1, mouth: 1 }),
  };
  // the pose of a fighter this instant. rs is what the picture remembers about him (how far his guard is up).
  function poseOf(f, sc, rs) {
    const t = f.t, T = sc.t, d = f.dur || 1, his = f === sc.e, tell = his ? sc.k.tell : P_START;
    const bob = Math.sin(T * 5.2 + (his ? 1.7 : 0)), sway = Math.sin(T * 2.3 + (his ? 0.9 : 0));
    const g = P({ hx: sway * 1.3, hy: G.hy + bob * 1.1, ff: [G.ff[0] + sway * 0.8, G.ff[1] - bob * 0.9], nf: [G.nf[0] + sway * 0.4, G.nf[1] - bob * 0.7] });
    const ext = (kind) => POSE[kind === 'jab' ? 'jab' : kind === 'cross' ? 'cross' : 'hook'];
    let p;
    switch (f.st) {
      case 'punch': {
        const E = ext(f.kind);
        if (!his) {
          if (f.kind === 'hook') p = t < 0.045 ? mix(g, POSE.hookCock, out(t / 0.045)) : t < tell ? mix(POSE.hookCock, E, inn((t - 0.045) / (tell - 0.045))) : t < tell + 0.09 ? mix(E, POSE.hookThru, out((t - tell) / 0.09)) : mix(POSE.hookThru, g, ease((t - tell - 0.09) / (d - tell - 0.09)));
          else p = t < tell ? mix(g, E, out(t / tell)) : t < tell + 0.04 ? E : mix(E, g, ease((t - tell - 0.04) / (d - tell - 0.04)));
        } else {
          const C = POSE[f.kind === 'jab' ? 'jabCock' : 'crossCock'], a = tell * 0.62;
          p = t < a ? mix(g, C, out(t / a)) : t < tell ? mix(C, E, inn((t - a) / (tell - a))) : t < tell + 0.04 ? E : mix(E, g, ease((t - tell - 0.04) / (d - tell - 0.04)));
        }
        break;
      }
      case 'recoil': {
        const u = t / d, w = Math.sin(t * 17) * 0.05;
        p = u < 0.12 ? mix(POSE.jab, POSE.recoil, out(u / 0.12)) : u < 0.72 ? P(Object.assign({}, POSE.recoil, { lean: POSE.recoil.lean + w, hx: POSE.recoil.hx - Math.abs(w) * 20 })) : mix(POSE.recoil, g, ease((u - 0.72) / 0.28));
        break;
      }
      case 'hit': p = mix(POSE.hit, g, ease((t / d - 0.3) / 0.7)); break;
      case 'stun': { const s = mix(POSE.stunA, POSE.stunB, 0.5 + 0.5 * Math.sin(t * 5.5)); p = t / d > 0.86 ? mix(s, g, ease((t / d - 0.86) / 0.14)) : s; break; }
      case 'reel': p = mix(POSE.reel, g, ease((t / d - 0.5) / 0.5)); break;
      case 'floored': p = t / d < 0.2 ? mix(POSE.hit, POSE.floored, out(t / d / 0.2)) : mix(POSE.floored, g, ease((t / d - 0.55) / 0.45)); break;
      case 'windup': { p = mix(g, POSE.wind, out(t / 0.24)); const q = sat(t / d); p.hx += Math.sin(t * 46) * 0.7 * q; p.lean -= 0.06 * q; p.nf = [p.nf[0] - 3 * q, p.nf[1] + Math.sin(t * 46) * 0.8]; break; }
      case 'swing': { const u = (t - E_SWING) / (d - E_SWING); p = t < E_SWING ? mix(POSE.wind, POSE.swing, inn(t / E_SWING)) : u < 0.3 ? mix(POSE.swing, POSE.swingThru, out(u / 0.3)) : mix(POSE.swingThru, g, ease((u - 0.3) / 0.7)); break; }
      case 'ko': { p = mix(POSE.hit, POSE.down, out(t / 0.25)); p.rot = (Math.PI / 2) * inn(t / 0.5); const b = t - 0.5; p.bounce = b > 0 ? 5 * Math.abs(Math.sin(b * 10)) * Math.exp(-b * 5) : 0; break; }
      case 'win': { const u = ease((t - 0.35) / 0.45); p = mix(g, POSE.win, u); p.hy += Math.abs(Math.sin(Math.max(0, t - 0.8) * 5.5)) * 3 * u; break; }
      default: {
        p = rs.block > 0.01 ? mix(g, POSE.block, ease(rs.block)) : g;
        break;
      }
    }
    // a punch on the guard jolts it
    const j = sat(1 - (T - f.guardT) / 0.2);
    if (j > 0 && (f.st === 'guard')) p = mix(p, POSE.blockHit, j * (2 - j));
    // a fresh hit snaps the head back, whatever else he is doing
    const h = sat(1 - (T - f.hurt) / 0.14);
    if (h > 0 && f.st !== 'ko') { p.head -= 0.3 * h; p.hx -= 3 * h; p.eye = 1; }
    return p;
  }

  // ---------- the two men ----------
  const LOOK = [
    { skin: 'skin', trunks: 'red', stripe: 'white', hair: 'hair', k: 1, hk: 1, belly: 0, bald: false, band: 'red' },
    { skin: 'skinB', trunks: 'teal', stripe: 'gold', hair: 'ginger', k: 1.13, hk: 1.07, belly: 1, bald: true, band: null },
  ];
  function ik(sx, sy, tx, ty, l1, l2, sign) {
    let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 0.001; const dm = l1 + l2 - 0.4;
    if (d > dm) { tx = sx + dx / d * dm; ty = sy + dy / d * dm; dx = tx - sx; dy = ty - sy; d = dm; }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [sx + dx / d * a - dy / d * h * sign, sy + dy / d * a + dx / d * h * sign, tx, ty];
  }
  // draws one fighter. o: X, Y (the floor under him), f (+1 faces right, -1 faces left), pose, look, T
  function fighter(o) {
    const p = o.pose, f = o.f, lk = o.look, kk = lk.k, k = lk.k * Z, T = o.T;
    const cr = Math.cos(p.rot), sr = Math.sin(p.rot), lift = 11 * k * Math.abs(sr) + (p.bounce || 0);
    const S = (x, y) => [o.X + f * (x * cr - y * sr) * Z, o.Y - (x * sr + y * cr) * Z - lift];
    const ll = Math.hypot(0.42, 0.9), lx = f * 0.42 / ll, ly = -0.9 / ll;
    const sk = RI[lk.skin], tr = RI[lk.trunks], wh = RI.white, bt = RI.boot;
    const dir = [Math.sin(p.lean), Math.cos(p.lean)], fw = [Math.cos(p.lean), -Math.sin(p.lean)];
    const hip = [p.hx, p.hy], at = (a, d1, d2) => [a[0] + dir[0] * d1 + fw[0] * d2, a[1] + dir[1] * d1 + fw[1] * d2];
    const chest = at(hip, 31, 0), neck = at(hip, 46, 0), ha = p.lean + p.head, hu = [Math.sin(ha), Math.cos(ha)], hf = [Math.cos(ha), -Math.sin(ha)];
    const headC = [neck[0] + hu[0] * 13, neck[1] + hu[1] * 13];
    const sN = at(neck, -7, -3 + p.tw * 6), sF = at(neck, -7, 3.5 - p.tw * 5);
    const hipN = [hip[0] - 2.5, hip[1] - 1], hipF = [hip[0] + 3, hip[1] - 1];
    const ankN = [p.na, 6 + p.nl], ankF = [p.fa, 6 + p.fl];
    const kN = ik(hipN[0], hipN[1], ankN[0], ankN[1], 34, 34, 1), kF = ik(hipF[0], hipF[1], ankF[0], ankF[1], 34, 34, 1);
    const eN = ik(sN[0], sN[1], p.nf[0], p.nf[1], 24, 22, p.ne), eF = ik(sF[0], sF[1], p.ff[0], p.ff[1], 24, 22, p.fe);
    const ang = (a, b) => { const A = S(a[0], a[1]), B = S(b[0], b[1]); return Math.atan2(B[1] - A[1], B[0] - A[0]); };

    const arm = (sh, e, far) => {
      const b = far ? 2 : 3, wb = far ? 3 : 4, s = S(sh[0], sh[1]), el = S(e[0], e[1]), fi = S(e[2], e[3]);
      const ux = fi[0] - el[0], uy = fi[1] - el[1], ul = Math.hypot(ux, uy) || 1, a = Math.atan2(uy, ux);
      const wr = [fi[0] - ux / ul * 6 * Z, fi[1] - uy / ul * 6 * Z], mid = [el[0] + ux * 0.6, el[1] + uy * 0.6];
      grp([
        [oval, s[0], s[1], (far ? 6.2 : 7.3) * k, (far ? 6.2 : 7.3) * k, 0, sk, b, lx, ly, !far],
        [cap, s[0], s[1], 6.5 * k, el[0], el[1], 5.5 * k, sk, b, lx, ly, !far],
        [cap, el[0], el[1], 5.7 * k, wr[0], wr[1], 4.7 * k, sk, b, lx, ly, false],
        [cap, mid[0], mid[1], 5.1 * k, wr[0], wr[1], 5.1 * k, wh, wb, lx, ly, false],
        [oval, fi[0] + ux / ul * 1.8, fi[1] + uy / ul * 1.8, 7.5 * k, 6.9 * k, a, wh, wb, lx, ly, !far],
      ]);
      // the wraps: two turns across the knuckles and a thumb
      const nx = -uy / ul, ny = ux / ul;
      for (let q = -1; q <= 1; q += 2) ln(fi[0] + ux / ul * (1.8 + q * 3.1) + nx * 5.4 * kk, fi[1] + uy / ul * (1.8 + q * 3.1) + ny * 5.4 * kk, fi[0] + ux / ul * (1.8 + q * 3.1) - nx * 5.4 * kk, fi[1] + uy / ul * (1.8 + q * 3.1) - ny * 5.4 * kk, wh, wb - 1, 1);
      const dn = ny > 0 ? 1 : -1;      // the thumb sits on the lower side
      oval(1, fi[0] + ux / ul * 0.5 + nx * dn * 5.2 * kk, fi[1] + uy / ul * 0.5 + ny * dn * 5.2 * kk, 4, 2.5, a, sk, b, lx, ly, false);
      return fi;
    };
    const leg = (hp0, kn, far) => {
      const b = far ? 2 : 3, tb = far ? 2 : 3, h = S(hp0[0], hp0[1]), kk = S(kn[0], kn[1]), an = S(kn[2], kn[3]);
      const liftA = kn[3] - 6, toe = S(kn[2] + 11.5, Math.max(3.2, 3.2 + liftA * 0.35));
      const th = [h[0] + (kk[0] - h[0]) * 0.52, h[1] + (kk[1] - h[1]) * 0.52], bs = [kk[0] + (an[0] - kk[0]) * 0.6, kk[1] + (an[1] - kk[1]) * 0.6];
      const cf = S(kn[0] + (kn[2] - kn[0]) * 0.34 - 2.2, kn[1] + (kn[3] - kn[1]) * 0.34), sa = Math.atan2(an[1] - kk[1], an[0] - kk[0]);
      grp([
        [cap, h[0], h[1], 9.2 * k, kk[0], kk[1], 7 * k, sk, b, lx, ly, false],
        [cap, kk[0], kk[1], 6.8 * k, an[0], an[1], 4.8 * k, sk, b, lx, ly, false],
        [oval, cf[0], cf[1], 9.5 * Z, 5.9 * k, sa, sk, b, lx, ly, false],
        [cap, h[0], h[1], 10.1 * k, th[0], th[1], 9 * k, tr, tb, lx, ly, false],
        [cap, bs[0], bs[1], 5.9 * k, an[0], an[1], 5.4 * k, bt, far ? 2 : 3, lx, ly, false],
        [cap, an[0], an[1] + 1, 4.7 * Z, toe[0], toe[1], 3.7 * Z, bt, far ? 2 : 3, lx, ly, false],
      ]);
      // the stripe down the side of the trunks, laces, and the sole
      if (!far) ln(h[0] + (kk[0] - h[0]) * 0.06, h[1] + (kk[1] - h[1]) * 0.06, th[0], th[1], RI[lk.stripe], 4, 2);
      for (let q = 0; q < 3; q++) { const u = 0.2 + q * 0.3, lx0 = bs[0] + (an[0] - bs[0]) * u, ly0 = bs[1] + (an[1] - bs[1]) * u; px(Math.round(lx0 + f * 4.2), Math.round(ly0), wh, far ? 2 : 3); }
      ln(an[0] - f * 4, an[1] + 1 + 4.7 * Z, toe[0] + f * 2, toe[1] + 3.7 * Z, bt, 0, 1);
    };

    // far side first, near side last
    const fistF = arm(sF, eF, true);
    leg(hipF, kF, true);
    {
      const H = S(hip[0], hip[1]), Cc = S(chest[0], chest[1]), N = S(neck[0], neck[1]), Sh = S(...at(neck, -7, 0)), Pc = S(...at(chest, -2, 5)), Nk = S(...at(neck, -3, 0)), Hd = S(headC[0] - hu[0] * 5, headC[1] - hu[1] * 5), a = ang(hip, neck);
      const list = [
        [cap, H[0], H[1], 10.4 * k, Cc[0], Cc[1], 13.3 * k, sk, 3, lx, ly, false],
        [oval, Sh[0], Sh[1], 7.6 * k, 11.2 * k, a, sk, 3, lx, ly, true],
        [oval, Pc[0], Pc[1], 8.6 * k, 7.6 * k, a, sk, 3, lx, ly, false],
        [cap, Nk[0], Nk[1], 5.4 * k, Hd[0], Hd[1], 5 * k, sk, 3, lx, ly, false],
      ];
      if (lk.belly) { const B = S(...at(hip, 13, 4)); list.splice(1, 0, [oval, B[0], B[1], 10.5 * Z, 10.5 * Z, a, sk, 3, lx, ly, false]); }
      const Tk = S(...at(hip, 1, 0)); list.push([oval, Tk[0], Tk[1], 9.6 * k, 11.6 * k, a, tr, 3, lx, ly, false]);
      grp(list);
      // waistband, the line under the chest, two lines on the belly
      const w0 = S(...at(hip, 9.5, -10.4 * kk)), w1 = S(...at(hip, 9.5, 10.6 * kk + (lk.belly ? 3 : 0)));
      ln(w0[0], w0[1], w1[0], w1[1], wh, 3, 3); ln(w0[0], w0[1] - 1, w1[0], w1[1] - 1, wh, 4, 2);
      const c0 = S(...at(chest, -9, 2)), c1 = S(...at(chest, -8, 12 * kk)); ln(c0[0], c0[1], c1[0], c1[1], sk, 2, 1);
      if (!lk.belly) { for (let q = 0; q < 2; q++) { const a0 = S(...at(hip, 15 + q * 6, 7)), a1 = S(...at(hip, 15 + q * 6, 10.5)); ln(a0[0], a0[1], a1[0], a1[1], sk, 2, 1); } }
    }
    // head
    const hl = lk.hk, hk = lk.hk * Z, hp = (a, b) => S(headC[0] + hf[0] * a * hl + hu[0] * b * hl, headC[1] + hf[1] * a * hl + hu[1] * b * hl);
    const hang = ang(headC, [headC[0] + hf[0], headC[1] + hf[1]]);
    {
      const sc0 = hp(-1, 1), jw = hp(3.2, -6), list = [[oval, sc0[0], sc0[1], 9.6 * hk, 10.6 * hk, hang, sk, 3, lx, ly, lk.bald], [oval, jw[0], jw[1], 6.6 * hk, 5.6 * hk, hang, sk, 3, lx, ly, false]];
      if (!lk.bald) { const h0 = hp(-3.4, 6.4), h1 = hp(2.6, 10); list.push([oval, h0[0], h0[1], 8.8 * hk, 6 * hk, hang, RI[lk.hair], 2, lx, ly, false], [oval, h1[0], h1[1], 5.4 * hk, 2.6 * hk, hang, RI[lk.hair], 2, lx, ly, false]); }
      grp(list);
      const dot = (a, b, ri, s) => { const q = hp(a, b); px(Math.floor(q[0]), Math.floor(q[1]), ri, s); };
      const bar = (a0, b0, a1, b1, ri, s, th) => { const q = hp(a0, b0), r = hp(a1, b1); ln(q[0] - 0.5, q[1] - 0.5, r[0] - 0.5, r[1] - 0.5, ri, s, th); };
      // nose, ear
      { const n = hp(10.3, -1.4); oval(0, n[0], n[1], 1.5 * Z, 1.9 * Z, hang, sk, 3, lx, ly, false); oval(1, n[0], n[1], 1.5 * Z, 1.9 * Z, hang, sk, 4, lx, ly, false); const s0 = hp(8, -0.8); oval(1, s0[0], s0[1], 2.4 * Z, 2.6 * Z, hang, sk, 3, lx, ly, false); }
      { const e = hp(-2.6, -0.8); oval(1, e[0], e[1], 2 * Z, 3 * Z, hang, sk, 2, lx, ly, false); bar(-2.6, 0.4, -2.4, -1.6, sk, 1, 1); }
      // headband with a knot and two tails, or a bare brow
      if (lk.band) {
        bar(-10.2, 4.4, 8.6, 5.4, RI[lk.band], 3, 3); bar(-10.2, 5.4, 8.6, 6.4, RI[lk.band], 4, 1);
        const kx = hp(-10.6, 4.4), w = Math.sin(T * 9) * 2, w2 = Math.cos(T * 7) * 2;
        ln(kx[0], kx[1], kx[0] - f * (9 + w), kx[1] + 4 + w2, RI[lk.band], 3, 2); ln(kx[0], kx[1] + 1, kx[0] - f * (6 - w), kx[1] + 10 - w2, RI[lk.band], 2, 2);
      } else { bar(-9.6, -3.6, -6.6, -7.6, sk, 2, 1); }
      // eye and brow
      const bw = lk.bald ? RI.ginger : RI.hair;
      if (p.eye > 0.5) bar(4.6, 0.8, 7.8, 0.4, RI.ink, 1, 1);
      else { dot(5.2, 1.2, wh, 4); dot(6.2, 1.2, wh, 5); dot(7.1, 1.2, RI.ink, 0); dot(4.2, 1.2, sk, 2); }
      bar(3.6, 3.6, 8.4, 2.4, bw, lk.bald ? 2 : 1, lk.bald ? 2 : 1);
      // mouth
      if (p.mouth > 0.5) { const m = hp(7.2, -6.4); oval(1, m[0], m[1], 2.4 * Z, 1.9 * Z, hang, RI.red, 0, lx, ly, false); dot(8, -5.4, wh, 5); dot(7, -5.4, wh, 5); }
      else bar(6, -6, 8.6, -5.8, sk, 1, 1);
      if (lk.bald) { const m0 = hp(8, -3.8); oval(1, m0[0], m0[1], 3.4 * Z, 1.5 * Z, hang, RI.ginger, 3, lx, ly, false); const j0 = hp(1.5, -9.4), j1 = hp(6.6, -10.4); ln(j0[0], j0[1], j1[0], j1[1], sk, 2, 1); }
      else bar(-6.6, 0.5, -5.6, -3, RI[lk.hair], 2, 2);
    }
    leg(hipN, kN, false);
    const fistN = arm(sN, eN, false);
    return { head: S(headC[0], headC[1]), face: hp(9, -1), top: hp(0, 12), fistN, fistF };
  }

  // ---------- the hall, built once ----------
  function to32(b, dark) {
    const o = new Uint32Array(b.W * b.H);
    for (let i = 0; i < o.length; i++) if (b.R[i] >= 0) o[i] = COL32[b.R[i] * 6 + clamp(b.S[i] - (dark && b.ID[i] === 9 ? 1 : 0), 0, 5)];
    return o;
  }
  function person(seed, r, cell, sh, faces, big) {
    // one spectator, sitting still and with both fists in the air
    const w = Math.ceil(cell + 6), h = Math.ceil(r * 2 + 30), made = [];
    for (let up = 0; up < 2; up++) {
      const b = Buf(w, h), cx = w / 2 + (hash(seed, 1) - 0.5) * 3, base = h, hy = base - 11 - r - hash(seed, 2) * 3, hat = hash(seed, 3), wide = cell * (0.42 + hash(seed, 4) * 0.1);
      const tone = (px0, py, nx, ny) => (ny < -0.55 ? sh + 1 : sh);
      b.ell(cx, base - 2, wide, 11, 'crowd', tone, 1);
      b.ell(cx, hy, r * 0.86, r, 'crowd', tone, 1);
      if (faces) b.ell(cx, hy + r * 0.12, r * 0.6, r * 0.7, 'face', (px0, py, nx, ny) => (ny < -0.2 ? faces + 1 : faces), 1);
      if (hat < 0.3) { b.rect(cx - r * 1.25, hy - r * 0.55, r * 2.5, 2, 'crowd', sh + 1, 1); b.rect(cx - r * 0.8, hy - r * 1.25, r * 1.6, r * 0.75, 'crowd', sh, 1); b.rect(cx - r * 0.8, hy - r * 1.25, r * 1.6, 1, 'crowd', sh + 1, 1); }
      else if (hat < 0.5) b.ell(cx, hy - r * 0.45, r * 0.95, r * 0.6, 'crowd', (px0, py, nx, ny) => (ny < -0.3 ? sh + 1 : sh), 1);
      if (up) for (let s = -1; s <= 1; s += 2) { const ax = cx + s * wide * 0.8, ay = base - 9, tx = cx + s * (wide * 0.95 + 2), ty = hy - r * (big ? 1.5 : 1.9); b.line(ax, ay, tx, ty, 'crowd', sh, big ? 5 : 3, 1); b.ell(tx, ty - 1, big ? 4.5 : 2.6, big ? 4.5 : 2.6, faces ? 'face' : 'crowd', faces ? faces + 1 : sh + 1, 1); }
      made.push({ w, h, d: to32(b) });
    }
    return made;
  }
  function build(VH, ctx) {
    const oy = Math.round((VH - 640) * 0.5), wall = Buf(W, VH), ring = Buf(W, VH), front = Buf(W, VH);
    // the back wall: dark, two tall night windows, and the lamp's cone as two clean steps of warm air
    wall.rect(0, 0, W, VH, 'hall', (x, y) => (y < oy + 232 ? 0 : 1));
    for (let s = 0; s < 2; s++) {
      const cx = s ? 276 : 84, x0 = cx - 24, y0 = oy + 84, y1 = oy + 212;
      wall.rect(x0 - 3, y0 - 2, 54, y1 - y0 + 6, 'hall', 2); wall.ell(cx + 0.5, y0, 27, 26, 'hall', 2);
      wall.rect(x0, y0, 48, y1 - y0, 'night', (x, y) => (y > oy + 170 ? 3 : y > oy + 120 ? 2 : 1)); wall.ell(cx + 0.5, y0, 24, 23, 'night', 1);
      wall.rect(cx - 1, y0 - 23, 2, y1 - y0 + 23, 'hall', 1); wall.rect(x0, oy + 126, 48, 2, 'hall', 1); wall.rect(x0, oy + 170, 48, 2, 'hall', 1);
      wall.rect(x0 - 5, y1 + 2, 58, 3, 'hall', 3);
    }
    wall.rect(0, oy + 232, W, 2, 'hall', 2);
    const coneX = (y, half0, half1) => { const u = (y - (oy + 140)) / 300; return half0 + (half1 - half0) * u; };
    for (let y = oy + 140; y < oy + 440; y++) for (let x = 0; x < W; x++) {
      const d = Math.abs(x + 0.5 - 180), i = y * W + x; if (wall.R[i] !== RI.hall) continue;
      if (d < coneX(y, 9, 92)) { wall.R[i] = RI.warm; wall.S[i] = 1; } else if (d < coneX(y, 17, 158)) { wall.R[i] = RI.warm; wall.S[i] = 0; }
    }
    // rafters, the cable and the lamp
    wall.rect(0, oy + 40, W, 7, 'hall', 2); wall.rect(0, oy + 40, W, 1, 'hall', 3); wall.rect(0, oy + 47, W, 2, 'hall', 0);
    for (let s = 0; s < 4; s++) wall.rect(40 + s * 93, 0, 6, oy + 40, 'hall', 2);
    wall.rect(179, 0, 2, oy + 118, 'ink', 3);
    wall.ell(180, oy + 140, 36, 22, 'warm', 2); wall.ell(180, oy + 140, 24, 14, 'warm', 3); wall.ell(180, oy + 140, 14, 8, 'warm', 4);
    wall.poly([[167, oy + 119], [193, oy + 119], [207, oy + 138], [153, oy + 138]], 'post', (x) => (x < 168 ? 1 : x < 190 ? 2 : 3));
    wall.rect(165, oy + 117, 30, 2, 'post', 3); wall.rect(153, oy + 138, 54, 2, 'fire', 3, 0, 1); wall.ell(180, oy + 141, 7, 4, 'fire', 5, 0, 1); wall.rect(176, oy + 139, 8, 1, 'fire', 5, 0, 1);

    // the ring, the balcony front and the floor of the hall
    ring.rect(0, oy + 282, W, 16, 'hall', 2); ring.rect(0, oy + 282, W, 1, 'hall', 3); ring.rect(0, oy + 296, W, 2, 'hall', 0);
    for (let x = 6; x < W; x += 16) ring.rect(x, oy + 285, 2, 9, 'hall', 1);
    const fy0 = oy + 436, fy1 = oy + 481;
    ring.rect(0, oy + 520, W, VH - (oy + 520), 'hall', (x, y) => (y < oy + 540 ? 1 : 0));
    // ropes behind the fighters: red, white, teal
    const ropes = [['red', oy + 336], ['white', oy + 366], ['teal', oy + 396]];
    ropes.forEach(([rp, y]) => {
      for (let x = 32; x < 329; x++) { const sag = Math.round(2.4 * (1 - Math.pow((x - 180) / 148, 2))); ring.put(x, y + sag, rp, 4); ring.put(x, y + sag + 1, rp, 3); ring.put(x, y + sag + 2, rp, 1); }
      for (let s = -1; s <= 1; s += 2) { const xb = 180 + s * 150, xf = 180 + s * 176; for (let q = 0; q <= 26; q++) { const x = Math.round(xb + (xf - xb) * q / 26), yy = Math.round(y + 16 * q / 26); ring.put(x, yy, rp, 4); ring.put(x, yy + 1, rp, 3); ring.put(x, yy + 2, rp, 1); } }
    });
    for (let s = -1; s <= 1; s += 2) {      // back posts with their corner pads
      const x = 180 + s * 150, pad = s < 0 ? 'red' : 'teal';
      ring.rect(x - 3, oy + 316, 7, 124, 'post', (px0) => (px0 < x - 1 ? 2 : px0 < x + 2 ? 3 : 4)); ring.rect(x - 4, oy + 313, 9, 4, 'post', 4);
      ring.rect(x - 6, oy + 328, 13, 78, pad, (px0, py) => (py < oy + 330 ? 4 : px0 < x - 3 ? 1 : px0 > x + 3 ? 3 : 2));
      [oy + 352, oy + 380].forEach((yy) => ring.rect(x - 6, yy, 13, 1, pad, 1));
    }
    // the floor: lit canvas, three clean steps of light
    ring.poly([[26, fy0], [334, fy0], [362, fy1], [-2, fy1]], 'canvas', (x, y) => { const ex = (x - 180) / 158, ey = (y - (oy + 460)) / 25, d = ex * ex + ey * ey; return d < 0.3 ? 5 : d < 1 ? 4 : 3; }, 9);
    for (let x = 0; x < W; x++) { const i = (fy0) * W + x; if (ring.R[i] === RI.canvas) { ring.S[i] = 2; ring.ID[i] = 0; } }
    ring.rect(0, fy1, W, 3, 'cream', (x, y) => (y === fy1 ? 4 : 3)); ring.rect(0, fy1 + 3, W, 1, 'ink', 0);
    ring.rect(0, fy1 + 4, W, 40, 'wine', (x, y) => { const fold = (x + 7) % 18; return y < fy1 + 8 ? 1 : fold < 2 ? 1 : fold < 9 ? 3 : 2; });
    ring.rect(0, fy1 + 40, W, 2, 'gold', 2); ring.rect(0, fy1 + 42, W, 2, 'ink', 0);
    for (let x = 30; x < W; x += 60) { const cy = fy1 + 23; for (let q = -4; q <= 4; q++) ring.rect(x - (4 - Math.abs(q)), cy + q, (4 - Math.abs(q)) * 2 + 1, 1, 'gold', q < 0 ? 3 : 2); }
    // front posts stand before everything
    for (let s = -1; s <= 1; s += 2) {
      const x = 180 + s * 176, pad = s < 0 ? 'red' : 'teal';
      front.rect(x - 4, oy + 330, 9, 156, 'post', (px0) => (px0 < x - 2 ? 2 : px0 < x + 2 ? 3 : 4)); front.rect(x - 5, oy + 326, 11, 5, 'post', 4);
      front.rect(x - 8, oy + 344, 17, 96, pad, (px0, py) => (py < oy + 346 ? 4 : px0 < x - 4 ? 1 : px0 > x + 4 ? 3 : 2));
      [oy + 374, oy + 408].forEach((yy) => front.rect(x - 8, yy, 17, 1, pad, 1));
    }
    // the crowd: rows of single people, each with a still and a cheering drawing
    const rows = [[362, 5, 18, 1, 0], [379, 5.5, 19, 1, 0], [397, 6, 20, 1, 1], [417, 6.5, 22, 2, 1], [439, 7, 24, 2, 2]].map(([base, r, cell, sh, faces], n) => {
      const list = []; for (let x = -cell * (n % 2 ? 0.5 : 0); x < W + cell; x += cell) list.push({ x: Math.round(x), sp: person(n * 100 + list.length, r, cell, sh, faces, false), ph: hash(n * 37 + list.length, 5) * TAU, keen: hash(n * 53 + list.length, 6) });
      return { base: oy + base, list };
    });
    const balcony = { base: oy + 286, list: [] }; for (let x = 4; x < W; x += 21) balcony.list.push({ x, sp: person(900 + x, 5, 17, 1, 0, false), ph: hash(x, 8) * TAU, keen: hash(x, 9) });
    const fg = { base: VH + 12, list: [] }; for (let x = -18; x < W + 20; x += 47) fg.list.push({ x, sp: person(700 + x, 15, 44, 1, 0, true), ph: hash(x, 11) * TAU, keen: hash(x, 12) });
    const img = ctx.createImageData(W, VH);
    return { VH, oy, wall32: to32(wall), ring32: to32(ring), dark32: to32(ring, true), front32: to32(front), rows, balcony, fg, img, f32: new Uint32Array(img.data.buffer), rs: null };
  }
  function over(src) { for (let i = 0; i < src.length; i++) { const c = src[i]; if (c) F32[i] = c; } }
  function stamp(sp, x, y) {
    const d = sp.d, w = sp.w;
    for (let r = 0; r < sp.h; r++) { const yy = y + r; if (yy < 0 || yy >= FH) continue; for (let q = 0; q < w; q++) { const c = d[r * w + q]; if (!c) continue; const xx = x + q; if (xx >= 0 && xx < W) F32[yy * W + xx] = c; } }
  }
  function people(row, T, cheer, amp, still) {
    for (let i = 0; i < row.list.length; i++) {
      const q = row.list[i], up = cheer > 0.25 + q.keen * 0.6, hop = up ? Math.round(Math.abs(Math.sin(T * 9 + q.ph)) * amp) : Math.sin(T * 1.3 + q.ph) > 0.86 ? 1 : 0, sp = q.sp[up && !still ? 1 : 0];
      stamp(sp, q.x - (sp.w >> 1), row.base - sp.h - hop);
    }
  }

  // ---------- sparks and sweat ----------
  function burst(q, T) {
    const [x, y] = q.pos, a = q.a, u = a / q.life, s = q.seed, big = q.big, d = q.side;
    if (q.type === 'hit' || q.type === 'ko') {
      const n = big ? 10 : 7, R0 = (big ? 9 : 6) + u * (big ? 40 : 24), len = (big ? 15 : 9) * (1 - u);
      if (a < 0.07) { const r = big ? 10 : 7; for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) px(Math.round(x + xx), Math.round(y + yy), RI.white, xx * xx + yy * yy < r * r * 0.4 ? 5 : 4); }
      for (let i = 0; i < n; i++) {
        const an = (i + hash(i, s) * 0.7) / n * TAU, c = Math.cos(an), sn = Math.sin(an), r1 = R0 * (0.7 + hash(i, s + 3) * 0.5);
        ln(x + c * r1, y + sn * r1, x + c * (r1 + len), y + sn * (r1 + len), u < 0.35 ? RI.white : RI.gold, u < 0.35 ? 5 : u < 0.7 ? 4 : 3, big && u < 0.5 ? 2 : 1);
      }
      // sweat flies off the head, away from the fist
      for (let i = 0; i < (big ? 9 : 5); i++) {
        const vx = d * (50 + hash(i, s + 9) * 110), vy = -(30 + hash(i, s + 11) * 120), sx = x + d * 6 + vx * a, sy = y - 4 + vy * a + 420 * a * a;
        px(Math.round(sx), Math.round(sy), RI.sweat, 5); px(Math.round(sx - d), Math.round(sy - 1), RI.sweat, 3);
      }
    } else if (q.type === 'guard') {
      const R0 = 4 + u * 12;
      for (let i = 0; i < 5; i++) { const an = -1.9 + i * 0.95 + hash(i, s) * 0.3 + (d > 0 ? 0 : Math.PI), c = Math.cos(an) * -d, sn = Math.sin(an); ln(x + c * R0, y + sn * R0, x + c * (R0 + 5 * (1 - u)), y + sn * (R0 + 5 * (1 - u)), RI.cream, u < 0.5 ? 5 : 3, 1); }
      if (a < 0.05) for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (Math.abs(xx) + Math.abs(yy) <= 3) px(Math.round(x + xx), Math.round(y + yy), RI.cream, 5);
    } else if (q.type === 'crack') {
      const R0 = 6 + u * 34;
      if (a < 0.08) for (let yy = -9; yy <= 9; yy++) for (let xx = -9; xx <= 9; xx++) if (Math.abs(xx) + Math.abs(yy) <= 9) px(Math.round(x + xx), Math.round(y + yy), RI.gold, 5);
      for (let i = 0; i < 9; i++) { const an = (i + hash(i, s) * 0.6) / 9 * TAU, c = Math.cos(an), sn = Math.sin(an), r1 = R0 * (0.7 + hash(i, s + 2) * 0.5), kx = -sn * 3, ky = c * 3; ln(x + c * r1, y + sn * r1, x + c * (r1 + 5) + kx, y + sn * (r1 + 5) + ky, RI.gold, u < 0.4 ? 5 : 4, 2); ln(x + c * (r1 + 5) + kx, y + sn * (r1 + 5) + ky, x + c * (r1 + 11 * (1 - u)), y + sn * (r1 + 11 * (1 - u)), RI.fire, u < 0.4 ? 4 : 3, 1); }
    }
  }
  function star(x, y, ri, s) { x = Math.round(x); y = Math.round(y); px(x, y, ri, s); px(x - 1, y, ri, s - 1); px(x + 1, y, ri, s - 1); px(x, y - 1, ri, s - 1); px(x, y + 1, ri, s - 1); }
  function flashbulb(x, y, r) { for (let q = -r; q <= r; q++) { px(x + q, y, RI.white, 5); px(x, y + q, RI.white, 5); } for (let q = -1; q <= 1; q++) for (let w = -1; w <= 1; w++) px(x + q, y + w, RI.white, 5); }
  function shadow(C, x, y, rx, ry) {
    const d = C.dark32, r32 = C.ring32;
    for (let yy = Math.round(y - ry); yy <= Math.round(y + ry); yy++) for (let xx = Math.round(x - rx); xx <= Math.round(x + rx); xx++) {
      if (xx < 0 || xx >= W || yy < 0 || yy >= FH) continue; const ex = (xx + 0.5 - x) / rx, ey = (yy + 0.5 - y) / ry; if (ex * ex + ey * ey > 1) continue;
      const i = yy * W + xx; if (d[i] !== r32[i]) F32[i] = d[i];
    }
  }

  // ---------- one frame ----------
  let C = null;
  function frame(sc, ctx) {
    const VH = sc.H; if (!C || C.VH !== VH) C = build(VH, ctx);
    if (!C.rs || C.rs.sc !== sc) C.rs = { sc, mid: sc.mid, pb: 0, eb: 0, T: sc.t, trail: [null, null], seenFx: 0 };
    const rs = C.rs, T = sc.t, oy = C.oy, P0 = sc.p, E0 = sc.e, dT = clamp(T - rs.T, 0, 0.05); rs.T = T;
    F32 = C.f32; FH = VH;
    rs.mid += (sc.mid - rs.mid) * Math.min(1, dT * 7);
    rs.pb += ((P0.st === 'guard' && P0.block ? 1 : 0) - rs.pb) * Math.min(1, dT * 22);

    F32.set(C.wall32);
    const cheer = sc.state === 'won' ? 1 : sc.state === 'lost' ? Math.max(sc.cheer, 0.45) : sc.cheer;
    people(C.balcony, T, cheer, 2, true);
    over(C.ring32.subarray(0, (oy + 300) * W));      // the balcony front hides their legs
    for (let i = 0; i < C.rows.length; i++) people(C.rows[i], T, cheer, 3);
    { const r32 = C.ring32, from = (oy + 300) * W; for (let i = from; i < r32.length; i++) { const c = r32[i]; if (c) F32[i] = c; } }
    // flashbulbs when a big one lands
    sc.fx.forEach((q) => { if (q.big && q.a < 0.11) for (let i = 0; i < 4; i++) { const fx = Math.round(20 + hash(i, q.seed) * 320), fy = Math.round(oy + 300 + hash(i, q.seed + 5) * 120); if (hash(i, q.seed + Math.floor(q.a * 30)) > 0.4) flashbulb(fx, fy, 3); } });

    // where the two stand
    const Y = oy + FLOOR, cx = 180 + rs.mid * 0.7;
    let px0 = cx - DIST * Z / 2 - P0.x * Z, ex0 = cx + DIST * Z / 2 + E0.x * Z;
    const fall = (f, x, lo, hi) => (f.st === 'ko' ? x + (clamp(x, lo, hi) - x) * inn(f.t / 0.5) : x);      // a man going down stays inside the picture
    { const d = fall(P0, px0, 180, 400) - px0 + fall(E0, ex0, -40, 180) - ex0; px0 += d; ex0 += d; }
    const pp = poseOf(P0, sc, { block: rs.pb }), ep = poseOf(E0, sc, { block: 0 });
    const lying = (f, p) => Math.abs(Math.sin(p.rot));
    shadow(C, px0 - lying(P0, pp) * 74, Y + 5, 32 + lying(P0, pp) * 56, 6); shadow(C, ex0 + lying(E0, ep) * 74, Y + 5, 36 + lying(E0, ep) * 56, 6);
    const me = { X: px0, Y, f: 1, pose: pp, look: LOOK[0], T }, him = { X: ex0, Y, f: -1, pose: ep, look: LOOK[1], T };
    // the one who is hitting stands in front
    const himFirst = P0.st === 'punch' || P0.st === 'win' || E0.st === 'ko' || E0.st === 'hit' || E0.st === 'stun' || E0.st === 'reel' || E0.st === 'recoil';
    let mr, hr;
    if (himFirst) { hr = fighter(him); mr = fighter(me); } else { mr = fighter(me); hr = fighter(him); }
    rs.me = mr; rs.him = hr;
    [[P0, mr, 0], [E0, hr, 1]].forEach(([f, r, n]) => {
      const hand = f.st === 'punch' && f.kind === 'jab' ? r.fistF : r.fistN, was = rs.trail[n], fast = (f.st === 'punch' || f.st === 'swing') && dT > 0;
      if (fast && was && was.far === (hand === r.fistF)) {
        const dx = hand[0] - was.x, dy = hand[1] - was.y, d = Math.hypot(dx, dy);
        if (d > 7 && d < 90) { const ux = dx / d, uy = dy / d, back = 9 * Z; ln(was.x - ux * 2, was.y - uy * 2, hand[0] - ux * back, hand[1] - uy * back, RI.white, 3, 5); ln(was.x + ux * d * 0.35, was.y + uy * d * 0.35, hand[0] - ux * back, hand[1] - uy * back, RI.white, 5, 3); }
      }
      rs.trail[n] = fast || f.st === 'windup' || f.st === 'guard' ? { x: hand[0], y: hand[1], far: hand === r.fistF } : null;
    });

    // stars round the head of a man who is open
    [[P0, mr], [E0, hr]].forEach(([f, r]) => {
      if (f.st === 'stun' || (f === E0 && f.st === 'recoil' && f.t > 0.08)) for (let i = 0; i < 3; i++) { const an = T * 7 + i * TAU / 3; star(r.top[0] + Math.cos(an) * 13, r.top[1] - 7 + Math.sin(an) * 4, RI.gold, Math.sin(an) > 0 ? 5 : 4); }
    });
    // sparks
    sc.fx.forEach((q) => {
      if (!q.pos) { const v = q.side < 0 ? mr : hr, w = q.side < 0 ? hr : mr; q.pos = q.type === 'guard' ? [(v.fistF[0] + w.face[0]) / 2 + q.side * -6, v.fistF[1] + 2] : q.type === 'crack' ? [v.fistF[0], v.fistF[1]] : [v.face[0], v.face[1]]; }
      burst(q, T);
    });

    over(C.front32);
    people(C.fg, T, cheer * 0.9, 4);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    let sx = 0, sy = 0; if (sc.shake > 0.5) { sx = Math.round(Math.sin(T * 173) * sc.shake * 0.5); sy = Math.round(Math.cos(T * 131) * sc.shake * 0.35); ctx.fillStyle = '#06050a'; ctx.fillRect(0, 0, W, VH); }
    ctx.putImageData(C.img, sx, sy);
    ui(sc, ctx, C);
  }

  // ---------- bars, buttons and words ----------
  function bar(ctx, x, y, w, f, right) {
    panel(ctx, x, y, w, 15);
    const iw = w - 6, hp = Math.round(iw * f.hp / 100), lag = Math.round(iw * f.lag / 100), low = f.hp <= 30;
    ctx.fillStyle = '#0a0812'; ctx.fillRect(x + 3, y + 3, iw, 9);
    const put = (n, col) => { if (n > 0) ctx.fillRect(right ? x + 3 + iw - n : x + 3, y + 3, n, 9); };
    ctx.fillStyle = '#fff8ea'; put(lag);
    ctx.fillStyle = low ? '#c42636' : '#e29a1c'; put(hp);
    ctx.fillStyle = low ? '#ec5550' : '#ffd23a'; if (hp > 0) ctx.fillRect(right ? x + 3 + iw - hp : x + 3, y + 3, hp, 3);
    ctx.fillStyle = low ? '#86142a' : '#aa6010'; if (hp > 0) ctx.fillRect(right ? x + 3 + iw - hp : x + 3, y + 10, hp, 2);
  }
  function button(ctx, x, y, w, h, on, label, kind) {
    ctx.globalAlpha = on ? 0.95 : 0.6;
    ctx.fillStyle = '#04030a'; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4);
    ctx.fillStyle = on ? (kind ? '#86142a' : '#10484e') : '#181426'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = on ? (kind ? '#ec5550' : '#2a8e8c') : '#3a3250'; ctx.fillRect(x + 3, y + 2, w - 6, 1);
    ctx.globalAlpha = on ? 1 : 0.85;
    const cx = x + w / 2, cy = y + 20, col = on ? '#ffffff' : '#c6c6d6';
    ctx.fillStyle = col;
    if (kind) { ctx.fillRect(cx - 9, cy - 6, 15, 12); ctx.fillRect(cx - 11, cy - 4, 2, 9); ctx.fillRect(cx + 6, cy - 3, 4, 8); ctx.fillStyle = '#04030a'; for (let q = 0; q < 3; q++) ctx.fillRect(cx - 5 + q * 4, cy - 6, 1, 6); ctx.fillRect(cx - 9, cy + 1, 15, 1); }
    else { ctx.fillRect(cx - 9, cy - 8, 18, 10); ctx.fillRect(cx - 8, cy + 2, 16, 3); ctx.fillRect(cx - 6, cy + 5, 12, 2); ctx.fillRect(cx - 3, cy + 7, 6, 2); ctx.fillStyle = '#04030a'; ctx.fillRect(cx - 1, cy - 6, 2, 11); ctx.fillRect(cx - 6, cy - 3, 12, 2); }
    text(ctx, label, cx, y + h - 17, 2, col);
    ctx.globalAlpha = 1;
  }
  function ui(sc, ctx, C) {
    const VH = C.VH, T = sc.t, rs = C.rs, P0 = sc.p, E0 = sc.e;
    bar(ctx, 8, 10, 150, P0, false); bar(ctx, 202, 10, 150, E0, true);
    panel(ctx, 163, 6, 34, 23); text(ctx, sc.level, 180, 11, 2, '#ffd23a');
    text(ctx, 'YOU', 10, 29, 2, '#e6e6f0', '#04030a', 'left'); text(ctx, 'HIM', 350, 29, 2, '#e6e6f0', '#04030a', 'right');
    const by = VH - 74;
    button(ctx, 8, by, 104, 64, sc.touchBlock, 'GUARD', 0); button(ctx, 248, by, 104, 64, T - sc.touchPunch < 0.12, 'PUNCH', 1);
    if (sc.state === 'playing' && sc.wait <= 0) {
      // the big punch is on its way
      if (E0.st === 'windup' && rs.him) { const on = Math.floor(T * 12) % 2; text(ctx, '!', rs.him.top[0], rs.him.top[1] - 44, 5, on ? '#ffd23a' : '#ec5550'); }
      if (sc.count >= 2 && T - sc.countT < 0.7) text(ctx, sc.count + ' HITS', 180, C.oy + 250, 3, '#ffd23a');
      if (sc.msg) sc.msg.text.split('|').forEach((l, i) => text(ctx, l, 180, C.oy + 196 + i * 18, 2, '#fff8ea'));
    }
    if (sc.state === 'playing' && sc.wait > 0) text(ctx, sc.wait > 0.45 ? 'FIGHT ' + sc.level : 'GO!', 180, C.oy + 210, 4, '#ffd23a');
    if (sc.state === 'ready') {
      ctx.globalAlpha = 0.62; ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, W, VH); ctx.globalAlpha = 1;
      const y = C.oy + 96;
      text(ctx, 'FIST FIGHT', 180, y, 5, '#ffd23a');
      panel(ctx, 30, y + 62, 300, 150);
      text(ctx, 'HOLD LEFT: GUARD UP', 180, y + 76, 2, '#56bab0'); text(ctx, 'TAP RIGHT: PUNCH', 180, y + 96, 2, '#ec5550');
      text(ctx, 'HIS GUARD IS UP TOO.', 180, y + 126, 2, '#e6e6f0'); text(ctx, 'HIT HIM WHEN HE STAGGERS', 180, y + 144, 2, '#e6e6f0');
      text(ctx, 'OR WINDS UP A BIG ONE.', 180, y + 162, 2, '#e6e6f0'); text(ctx, 'A, D OR ARROW KEYS WORK TOO', 180, y + 188, 2, '#9494a8');
      if (Math.floor(T * 2.2) % 2 === 0) text(ctx, 'TAP TO FIGHT', 180, y + 240, 3, '#fff8ea');
    }
    if (sc.state === 'won' || sc.state === 'lost') {
      const a = sc.endT, won = sc.state === 'won';
      if (a > 0.5) text(ctx, won ? 'KNOCKOUT!' : 'YOU ARE OUT', 180, C.oy + 150, won ? 5 : 4, won ? '#ffd23a' : '#ec5550');
      if (a > 1.3) {
        const lines = won ? ['HEALTH LEFT: ' + Math.round(P0.hp), 'THE NEXT MAN IS QUICKER.'] : sc.why.split('|'), y = C.oy + 206;
        panel(ctx, 24, y - 10, 312, 30 + lines.length * 18);
        lines.forEach((l, i) => text(ctx, l, 180, y + i * 18, 2, '#e6e6f0'));
        if (a > 1.7 && Math.floor(T * 2.2 + a) % 2 === 0) text(ctx, won ? 'TAP FOR FIGHT ' + (sc.level + 1) : 'TAP TO TRY AGAIN', 180, y + lines.length * 18 + 2, 2, '#ffd23a');
      }
    }
  }

  // ---------- for checking the drawings: every pose of both men on one sheet ----------
  function sheet(ctx, page, who) {
    who = who || 0;
    const VH = ctx.canvas.height, img = ctx.createImageData(W, VH); F32 = new Uint32Array(img.data.buffer); FH = VH; F32.fill(COL32[RI.canvas * 6 + 3]);
    const names = Object.keys(POSE), per = 6, list = names.slice(page * per, page * per + per);
    list.forEach((n, i) => {
      const y = 190 + Math.floor(i / 2) * 208, x = 90 + (i % 2) * 180, p = Object.assign({}, POSE[n]);
      if (n === 'down') p.rot = Math.PI / 2;
      fighter({ X: n === 'down' ? x + 70 : x - 14, Y: y, f: 1, pose: p, look: LOOK[who], T: 1 });
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(img, 0, 0);
    list.forEach((n, i) => text(ctx, n, 90 + (i % 2) * 180, 198 + Math.floor(i / 2) * 208, 2, '#04030a', null));
  }

  window.FFPixel = { frame, sheet, poses: () => Object.keys(POSE).length };
})();
