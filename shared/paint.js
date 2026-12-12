// Pixel Studio paint kit (13 Dec 2026): the HD pixel engine of games/night-ferry/pixel.js, made reusable for the arcade games.
// Every pixel stores a ramp and a shade (0 = outline dark ... 5 = highlight); light moves the shade up the ramp, so colours stay clean.
// Ramps are made from one base colour (shade 3): shadows lean cool, lights lean warm. No dithering, no blend modes, no enlarged pixels.
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;

  // ---------- ramps ----------
  const RAMPS = [];            // RAMPS[i] = Uint8ClampedArray(18): six rgb shades, dark -> light
  const RI = {};
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    return [h, s, l];
  }
  function hsl2rgb(h, s, l) {
    h = ((h % 1) + 1) % 1; if (s === 0) return [l * 255, l * 255, l * 255];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = (t) => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }
  function towards(h, target, amt) { let d = target - h; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; return h + d * amt; }
  function mkRamp(hex) {
    const [r, g, b] = hex2rgb(hex); const [h, s, l] = rgb2hsl(r, g, b); const out = new Uint8ClampedArray(18);
    const Ls = [l * 0.3, l * 0.52, l * 0.76, l, l + (1 - l) * 0.3, l + (1 - l) * 0.58];
    const hs = [0.16, 0.11, 0.05, 0, -0.04, -0.07];          // + = towards blue-violet (cool shadow), - = towards warm yellow
    for (let i = 0; i < 6; i++) {
      const hh = hs[i] >= 0 ? towards(h, 0.7, hs[i]) : towards(h, 0.13, -hs[i]);
      const ss = clamp(s * (i < 3 ? 1.05 + (2 - i) * 0.04 : 1 - (i - 3) * 0.12), 0, 1);
      const c = hsl2rgb(hh, ss, clamp(Ls[i], 0, 1)); out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2];
    }
    return out;
  }
  function ramp(hex) { if (typeof hex === 'number') return hex; let i = RI[hex]; if (i === undefined) { i = RI[hex] = RAMPS.length; RAMPS.push(mkRamp(hex)); } return i; }
  const OUT = ramp('#1a1426');                                // the outline and text-shadow ramp

  // 4-tone ball shading, light from the upper right (as the reference engine)
  function lit3(nx, ny) { const l = nx * 0.5 - ny * 0.75 + 0.15 * (1 - nx * nx - ny * ny); return l > 0.55 ? 4 : l > 0.05 ? 3 : l > -0.45 ? 2 : 1; }

  // ---------- pixel buffer ----------
  function Buf(W, H) {
    const N = W * H;
    const b = { W, H, R: new Int16Array(N).fill(-1), S: new Int8Array(N), EM: new Uint8Array(N), ID: new Uint8Array(N), L: new Float32Array(N), box: {} };
    b.reset = () => { b.R.fill(-1); b.S.fill(0); b.EM.fill(0); b.ID.fill(0); b.L.fill(0); b.box = {}; };
    b.copy = (o) => { b.R.set(o.R); b.S.set(o.S); b.EM.set(o.EM); b.ID.fill(0); b.L.set(o.L); b.box = {}; };
    b.put = (x, y, rp, sh, id, em) => {
      x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = y * W + x; b.R[i] = rp; b.S[i] = sh < 0 ? 0 : sh > 5 ? 5 : sh; b.EM[i] = em || 0; b.ID[i] = id || 0;
      if (id) { const bx = b.box[id] || (b.box[id] = [x, y, x, y]); if (x < bx[0]) bx[0] = x; if (y < bx[1]) bx[1] = y; if (x > bx[2]) bx[2] = x; if (y > bx[3]) bx[3] = y; }
    };
    b.get = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : b.R[(y | 0) * W + (x | 0)]);
    // shade a pixel up or down without changing its colour (shadows, light pools)
    b.shade = (x, y, d) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (b.R[i] >= 0 && b.EM[i] !== 2) b.S[i] = clamp(b.S[i] + d, 0, 5); };
    b.rect = (x, y, w, h, hex, sh, id, em) => {
      const rp = ramp(hex), x0 = Math.round(x), y0 = Math.round(y), x1 = Math.round(x + w), y1 = Math.round(y + h);
      for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) b.put(px, py, rp, typeof sh === 'function' ? sh(px - x0, py - y0, x1 - x0, y1 - y0) : sh === undefined ? 3 : sh, id, em);
    };
    // filled ellipse; sh: number, undefined (ball shading) or fn(px, py, nx, ny)
    b.ell = (cx, cy, rx, ry, hex, sh, id, em) => {
      const rp = ramp(hex); rx = Math.max(0.5, rx); ry = Math.max(0.5, ry);
      for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) {
        const nx = (px + 0.5 - cx) / rx, ny = (py + 0.5 - cy) / ry; if (nx * nx + ny * ny > 1) continue;
        b.put(px, py, rp, sh === undefined ? lit3(nx, ny) : typeof sh === 'function' ? sh(px, py, nx, ny) : sh, id, em);
      }
    };
    b.disc = (cx, cy, r, hex, sh, id, em) => b.ell(cx, cy, r, r, hex, sh, id, em);
    b.poly = (pts, hex, sh, id, em) => {
      const rp = ramp(hex); const ys = pts.map((p) => p[1]);
      for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
        const Y = py + 0.5, hits = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > Y) !== (yj > Y)) hits.push(((xj - xi) * (Y - yi)) / (yj - yi) + xi); }
        hits.sort((a, c) => a - c);
        for (let k = 0; k + 1 < hits.length; k += 2) for (let px = Math.ceil(hits[k] - 0.5); px <= Math.floor(hits[k + 1] - 0.5); px++) b.put(px, py, rp, typeof sh === 'function' ? sh(px, py) : sh === undefined ? 3 : sh, id, em);
      }
    };
    b.line = (x0, y0, x1, y1, hex, sh, t, id, em) => {
      const rp = ramp(hex), n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))), w = t || 1, o = Math.floor((w - 1) / 2);
      for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let a = 0; a < w; a++) for (let c = 0; c < w; c++) b.put(x - o + a, y - o + c, rp, sh === undefined ? 3 : sh, id, em); }
    };
    // a rounded limb from (x0,y0) radius r0 to (x1,y1) radius r1, shaded as a tube lit from the upper right
    b.tube = (x0, y0, x1, y1, r0, r1, hex, id, em) => {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 1.5));
      for (let i = 0; i <= n; i++) { const k = i / n; b.ell(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r0 + (r1 - r0) * k, r0 + (r1 - r0) * k, hex, undefined, id, em); }
    };
    // a dark selective outline round everything drawn with this id, and a lit rim inside its upper-right edge
    b.outline = (id, rim) => {
      const bx = b.box[id]; if (!bx) return;
      const ins = (xx, yy) => xx >= 0 && yy >= 0 && xx < W && yy < H && b.ID[yy * W + xx] === id;
      const edge = [], rims = [];
      for (let y = bx[1]; y <= bx[3]; y++) for (let x = bx[0]; x <= bx[2]; x++) {
        if (!ins(x, y)) continue;
        if (!ins(x - 1, y) || !ins(x + 1, y) || !ins(x, y - 1) || !ins(x, y + 1)) edge.push(y * W + x);
        else if (rim !== false && (!ins(x + 2, y - 1) || !ins(x + 1, y - 2))) rims.push(y * W + x);
      }
      edge.forEach((i) => { b.R[i] = OUT; b.S[i] = 1; b.EM[i] = 2; });
      rims.forEach((i) => { if (b.EM[i] === 0) b.S[i] = Math.min(5, b.S[i] + 1); });
    };
    b.light = (x, y, r, s) => {
      const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.ceil(y + r));
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const d = Math.hypot(px - x, py - y); if (d < r) b.L[py * W + px] += s * (d < r * 0.45 ? 1 : d < r * 0.75 ? 0.6 : 0.3); }   // light in three clean rings
    };
    // a soft shadow under something: shades the ground down one step inside an ellipse
    b.shadow = (cx, cy, rx, ry, d) => { for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) { const nx = (px + 0.5 - cx) / rx, ny = (py + 0.5 - cy) / ry; if (nx * nx + ny * ny <= 1) b.shade(px, py, -(d || 1)); } };
    return b;
  }

  // ---------- resolve: ramp + shade + light -> colour ----------
  function resolve(b, img, ambient) {
    const d = img.data, R = b.R, S = b.S, EM = b.EM, L = b.L, N = b.W * b.H, amb = ambient || 0;
    for (let i = 0, j = 0; i < N; i++, j += 4) {
      const r = R[i];
      if (r < 0) { d[j] = 16; d[j + 1] = 12; d[j + 2] = 28; d[j + 3] = 255; continue; }
      let s = S[i]; const em = EM[i];
      if (em === 0) { s += amb; const l = L[i]; if (l > 0) s += l > 1.2 ? 2 : l > 0.5 ? 1 : 0; }
      s = s < 0 ? 0 : s > 5 ? 5 : s;
      const c = RAMPS[r], k = s * 3; d[j] = c[k]; d[j + 1] = c[k + 1]; d[j + 2] = c[k + 2]; d[j + 3] = 255;
    }
  }

  // ---------- text: a 5 x 7 pixel font for small words, canvas letters snapped to the grid for big ones ----------
  const F5 = {
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [28, 18, 17, 17, 17, 18, 28], E: [31, 16, 16, 30, 16, 16, 31],
    F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
    K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
    P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
    0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2],
    5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
    '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], ':': [0, 12, 12, 0, 12, 12, 0],
    '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '/': [0, 1, 2, 4, 8, 16, 0], "'": [12, 4, 8, 0, 0, 0, 0], '%': [24, 25, 2, 4, 8, 19, 3],
    '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], '=': [0, 0, 31, 0, 31, 0, 0], '*': [0, 4, 21, 14, 21, 4, 0], '<': [2, 4, 8, 16, 8, 4, 2],
    '>': [8, 4, 2, 1, 2, 4, 8], '#': [10, 10, 31, 10, 31, 10, 10], ' ': [0, 0, 0, 0, 0, 0, 0],
  };
  function textW(str) { return String(str).length * 6 - 1; }
  // small text: 5 x 7 letters with a dark shadow; align 'l' | 'c' | 'r'
  function text(b, str, x, y, hex, align, sh) {
    str = String(str).toUpperCase(); const rp = ramp(hex || '#fff4e0'), w = textW(str);
    let x0 = Math.round(align === 'c' ? x - w / 2 : align === 'r' ? x - w : x); const y0 = Math.round(y);
    for (const ch of str) {
      const g = F5[ch] || F5[' '];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r] & (16 >> c)) { b.put(x0 + c + 1, y0 + r + 1, OUT, 1, 0, 2); }
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r] & (16 >> c)) b.put(x0 + c, y0 + r, rp, sh === undefined ? 4 : sh, 0, 1);
      x0 += 6;
    }
  }
  // big text: letters drawn by the browser at their real size, snapped to whole pixels, shaded top to bottom and outlined
  const bigCache = {};
  function bigMask(str, size) {
    const key = size + '|' + str; if (bigCache[key]) return bigCache[key];
    const c = document.createElement('canvas'), x = c.getContext('2d'); const font = `900 ${size}px "Arial Black", "Arial Bold", Impact, sans-serif`;
    x.font = font; const w = Math.ceil(x.measureText(str).width) + 4, h = Math.ceil(size * 1.25);
    c.width = w; c.height = h; x.font = font; x.textBaseline = 'top'; x.fillStyle = '#fff'; x.fillText(str, 2, Math.round(size * 0.08));
    const d = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h);
    let top = h, bot = 0; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 110) { m[i] = 1; const yy = (i / w) | 0; if (yy < top) top = yy; if (yy > bot) bot = yy; }
    return (bigCache[key] = { w, h, m, top, bot });
  }
  function big(b, str, x, y, size, hex, align) {
    if (typeof document === 'undefined') return;
    str = String(str); const k = bigMask(str, size), rp = ramp(hex || '#ffd84a');
    const x0 = Math.round(align === 'l' ? x : align === 'r' ? x - k.w : x - k.w / 2), y0 = Math.round(y - k.top), span = Math.max(1, k.bot - k.top);
    for (let yy = 0; yy < k.h; yy++) for (let xx = 0; xx < k.w; xx++) {
      if (!k.m[yy * k.w + xx]) continue;
      const nb = (a, c) => a >= 0 && c >= 0 && a < k.w && c < k.h && k.m[c * k.w + a];
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2], [1, 2]]) if (!nb(xx + dx, yy + dy)) b.put(x0 + xx + dx, y0 + yy + dy, OUT, 1, 0, 2);
    }
    for (let yy = 0; yy < k.h; yy++) for (let xx = 0; xx < k.w; xx++) if (k.m[yy * k.w + xx]) { const f = (yy - k.top) / span; b.put(x0 + xx, y0 + yy, rp, f < 0.3 ? 5 : f < 0.62 ? 4 : 3, 0, 1); }
    return { w: k.w, h: k.bot - k.top + 1 };
  }

  // ---------- figures ----------
  const EXPR = { calm: 0, happy: 1, shock: 2, angry: 3, sad: 4, hurt: 5, wink: 6 };
  // a face on a head centred at (cx, cy) with radius r; look -1..1 sideways
  function face(b, cx, cy, r, expr, look, blink, id) {
    const e = EXPR[expr] || 0, ex = Math.max(2, Math.round(r * 0.42)), ey = Math.round(cy - r * 0.08), lk = Math.round((look || 0) * Math.max(1, r * 0.15));
    const white = ramp('#f6f2ea'), dark = ramp('#241a2e');
    for (const s of [-1, 1]) {
      const x = Math.round(cx + s * ex * 0.85 + lk * 0.6);
      if (blink || e === 5 || (e === 6 && s === 1)) { b.put(x - 1, ey, dark, 1, id); b.put(x, ey, dark, 1, id); b.put(x + 1, ey, dark, 1, id); }
      else {
        const big = e === 2 ? 1 : 0;
        b.rect(x - 1 - big, ey - 1 - big, 3 + big * 2, 3 + big, white, 4, id); b.put(x + lk, ey, dark, 1, id); if (r >= 7) b.put(x + lk, ey - 1, dark, 1, id);
      }
      if (e === 3) b.line(x - 2 * s, ey - 4, x + 1 * s, ey - 2, dark, 1, 1, id);
      if (e === 4 || e === 2) b.line(x - 2 * s, ey - 3 - (e === 2 ? 1 : 0), x + 1 * s, ey - 4 - (e === 2 ? 1 : 0), dark, 1, 1, id);
    }
    const my = Math.round(cy + r * 0.45), mx = Math.round(cx + lk * 0.5), mouth = ramp('#7a2a36');
    if (e === 1 || e === 6) { b.line(mx - 3, my - 1, mx - 1, my + 1, mouth, 2, 1, id); b.line(mx - 1, my + 1, mx + 1, my + 1, mouth, 2, 1, id); b.line(mx + 1, my + 1, mx + 3, my - 1, mouth, 2, 1, id); }
    else if (e === 2) { b.ell(mx, my + 1, 2, 2.5, mouth, 1, id); }
    else if (e === 3 || e === 5) { b.line(mx - 2, my + 1, mx + 2, my + 1, mouth, 2, 1, id); }
    else if (e === 4) { b.line(mx - 2, my + 1, mx, my, mouth, 2, 1, id); b.line(mx, my, mx + 2, my + 1, mouth, 2, 1, id); }
    else { b.line(mx - 1, my, mx + 1, my, mouth, 2, 1, id); }
  }
  // a person standing on (x, y). o: h, skin, hair, hairStyle, top, bot, shoe, hat, expr, dir, walk (phase or null), arms {l: [shoulder, elbow], r: [...]}, lean, look, blink, id, carry
  function person(b, x, y, o) {
    o = o || {}; const h = o.h || 52, k = h / 52, dir = o.dir || 1, id = o.id || 0;
    const skin = o.skin || '#e8b48a', hair = o.hair || '#4a2c1e', top = o.top || '#3a7ac8', bot = o.bot || '#3a3a5a', shoe = o.shoe || '#2a2030';
    const ph = o.walk === undefined || o.walk === null ? null : o.walk, sw = ph === null ? 0 : Math.sin(ph), lean = (o.lean || 0) * dir;
    const hipY = y - 20 * k, shY = y - 37 * k, hx = x + lean * 4 * k, sx = x + lean * 9 * k, headY = y - 45 * k, headX = x + lean * 12 * k;
    const legs = [[-1, sw], [1, -sw]];
    const armsDef = o.arms || { l: [0.25 + sw * 0.5, 0.35], r: [0.25 - sw * 0.5, 0.35] };
    const arm = (side, front) => {
      const a = armsDef[side === -1 ? 'l' : 'r']; const ang = a[0], el = a[1];
      const ax = sx + side * 6 * k * (front ? 1 : 0.6) * dir, ay = shY + 1;
      const ex = ax + Math.sin(ang) * 9 * k * dir, ey = ay + Math.cos(ang) * 9 * k;
      const wx = ex + Math.sin(ang + el) * 9 * k * dir, wy = ey + Math.cos(ang + el) * 9 * k;
      b.tube(ax, ay, ex, ey, 2.6 * k, 2.3 * k, top, id); b.tube(ex, ey, wx, wy, 2.2 * k, 2.0 * k, skin, id); b.disc(wx, wy, 2.3 * k, skin, undefined, id);
      return [wx, wy];
    };
    const leg = (s, ph2, front) => {
      const kx = hx + s * 3 * k + Math.sin(ph2) * 6 * k * dir, ky = hipY + 10 * k;
      const fx = hx + s * 3 * k + Math.sin(ph2) * 9 * k * dir, fy = y - 2 - Math.max(0, -Math.cos(ph2 + 1.2)) * (ph === null ? 0 : 3 * k);
      b.tube(hx + s * 3 * k, hipY, kx, ky, 3.2 * k, 2.8 * k, bot, id); b.tube(kx, ky, fx, fy, 2.8 * k, 2.4 * k, bot, id);
      b.ell(fx + 2 * k * dir, fy + 0.5, 3.5 * k, 2 * k, shoe, undefined, id);
    };
    const backFirst = dir > 0 ? -1 : 1;
    leg(backFirst, legs[backFirst === -1 ? 0 : 1][1] * 0.6, false); const backHand = arm(backFirst, false);
    b.ell(sx, (shY + hipY) / 2 + 1 * k, 7.5 * k, 10.5 * k, top, undefined, id);      // body
    b.ell(hx, hipY + 1 * k, 6.5 * k, 4 * k, bot, undefined, id);
    leg(-backFirst, legs[backFirst === -1 ? 1 : 0][1] * 0.6, true);
    const r = 7 * k; b.disc(headX, headY, r, skin, undefined, id);
    const hs = o.hairStyle || 'short';
    if (hs !== 'bald') {
      b.ell(headX, headY - r * 0.45, r * 1.02, r * 0.62, hair, undefined, id);
      if (hs === 'long') { b.ell(headX - dir * r * 0.7, headY + r * 0.4, r * 0.45, r * 0.95, hair, undefined, id); }
      if (hs === 'bun') b.disc(headX - dir * r * 0.2, headY - r * 1.05, r * 0.42, hair, undefined, id);
      if (hs === 'cap') { b.ell(headX, headY - r * 0.55, r * 1.05, r * 0.55, o.capc || '#c83a3a', undefined, id); b.rect(headX + (dir > 0 ? 0 : -r * 1.6), headY - r * 0.35, r * 1.6, 2 * k, o.capc || '#c83a3a', 2, id); }
    }
    if (o.hat) o.hat(b, headX, headY, r, id);
    face(b, headX + dir * r * 0.15, headY + r * 0.1, r * 0.9, o.expr || 'calm', o.look !== undefined ? o.look : dir * 0.6, o.blink, id);
    const frontHand = arm(-backFirst, true);
    if (id) b.outline(id);
    return { head: [headX, headY], hand: frontHand, backHand, r };
  }
  // four-legged animals, side view. kind: dog | sheep | cow | pig | fox | cat | goat | horse | llama | deer | wolf (or give your own colours)
  const QUAD = {
    dog: { body: '#c8843a', belly: '#f0d6a8', len: 18, leg: 9, ear: 'flop', tail: 'wag', snout: 5 },
    sheep: { body: '#f2ede0', head: '#3a3036', len: 18, leg: 8, ear: 'flop', tail: 'stub', snout: 3, wool: true },
    cow: { body: '#f4f0e6', patch: '#2e2a30', len: 24, leg: 11, ear: 'horn', tail: 'thin', snout: 5 },
    pig: { body: '#f2a6a8', len: 18, leg: 6, ear: 'point', tail: 'curl', snout: 3 },
    fox: { body: '#e0682a', belly: '#f6efe2', len: 18, leg: 8, ear: 'point', tail: 'fluff', snout: 6 },
    cat: { body: '#8a8a96', belly: '#e8e4dc', len: 15, leg: 7, ear: 'point', tail: 'thin', snout: 2 },
    goat: { body: '#ddd2bc', len: 17, leg: 9, ear: 'horn', tail: 'stub', snout: 4 },
    horse: { body: '#8a5232', mane: '#2e1e18', len: 26, leg: 15, ear: 'point', tail: 'fluff', snout: 7 },
    llama: { body: '#efe2c4', len: 18, leg: 13, ear: 'point', tail: 'stub', snout: 4, neck: 12, wool: true },
    deer: { body: '#b0703a', belly: '#f0e0c0', len: 20, leg: 13, ear: 'point', tail: 'stub', snout: 5 },
    wolf: { body: '#7a7a86', belly: '#d8d6d0', len: 20, leg: 10, ear: 'point', tail: 'fluff', snout: 6 },
  };
  function quad(b, x, y, o) {
    o = Object.assign({}, QUAD[o.kind] || {}, o); const s = o.scale || 1, dir = o.dir || 1, id = o.id || 0;
    const len = o.len * s, lg = o.leg * s, body = o.body, head = o.head || body, ph = o.walk || 0, mv = o.walk === undefined ? 0 : 1;
    const by = y - lg - len * 0.32, hr = len * 0.27;
    const legAt = (dx, phs, back) => { const sw = Math.sin(ph + phs) * 3.2 * s * mv; const hx = x + dx * dir; b.tube(hx, by + len * 0.12, hx + sw * dir, y - 1, 2.3 * s, 1.8 * s, back ? shadeHex(body) : body, id); b.ell(hx + sw * dir + dir, y - 0.5, 2.2 * s, 1.3 * s, '#2a2030', undefined, id); };
    legAt(-len * 0.38, Math.PI, true); legAt(len * 0.32, 0, true);
    // tail
    const tx = x - dir * len * 0.52, ty = by - len * 0.12, wag = Math.sin((o.t || 0) * 12) * (o.tail === 'wag' ? 3 : 1) * s;
    if (o.tail === 'fluff') b.tube(tx, ty, tx - dir * 9 * s, ty + 4 * s + wag, 2.5 * s, 4 * s, body, id);
    else if (o.tail === 'curl') { b.disc(tx - dir * 2 * s, ty - 1 * s, 2 * s, body, undefined, id); }
    else if (o.tail === 'stub') b.disc(tx, ty, 2.4 * s, body, undefined, id);
    else b.tube(tx, ty, tx - dir * 7 * s, ty - 5 * s + wag, 1.5 * s, 1.2 * s, body, id);
    if (o.wool) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.disc(x + Math.cos(a) * len * 0.36, by + Math.sin(a) * len * 0.2, len * 0.22, body, undefined, id); } b.ell(x, by, len * 0.46, len * 0.3, body, undefined, id); }
    else { b.ell(x, by, len * 0.52, len * 0.3, body, undefined, id); if (o.belly) b.ell(x + dir * len * 0.05, by + len * 0.16, len * 0.36, len * 0.13, o.belly, undefined, id); if (o.patch) { b.ell(x - dir * len * 0.15, by - len * 0.08, len * 0.18, len * 0.14, o.patch, undefined, id); b.ell(x + dir * len * 0.22, by + len * 0.05, len * 0.12, len * 0.1, o.patch, undefined, id); } }
    legAt(-len * 0.3, 0, false); legAt(len * 0.4, Math.PI, false);
    // neck and head
    const nk = (o.neck || 4) * s, hx = x + dir * len * 0.5, hy = by - len * 0.18 - nk;
    if (o.neck) b.tube(x + dir * len * 0.4, by - len * 0.1, hx, hy + hr * 0.4, 3 * s, 2.6 * s, body, id);
    if (o.mane) b.tube(x + dir * len * 0.3, by - len * 0.28, hx - dir * 2 * s, hy - hr * 0.4, 2 * s, 2 * s, o.mane, id);
    b.disc(hx, hy, hr, head, undefined, id);
    b.ell(hx + dir * (hr + o.snout * s * 0.4), hy + hr * 0.3, o.snout * s * 0.75 + 1, hr * 0.55, o.snoutc || head, undefined, id);
    b.put(Math.round(hx + dir * (hr + o.snout * s * 0.9)), Math.round(hy + hr * 0.15), ramp('#241a2e'), 1, id);
    if (o.ear === 'point') b.poly([[hx - dir * hr * 0.6, hy - hr * 0.5], [hx - dir * hr * 0.1, hy - hr * 0.7], [hx - dir * hr * 0.45, hy - hr * 1.6]], o.ec || head, 2, id);
    else if (o.ear === 'flop') b.ell(hx - dir * hr * 0.55, hy + hr * 0.1, hr * 0.38, hr * 0.7, o.ec || shadeHex(head), undefined, id);
    else if (o.ear === 'horn') { b.line(hx - dir * hr * 0.2, hy - hr * 0.8, hx - dir * hr * 0.9, hy - hr * 1.5, '#e8dcc0', 3, 2, id); }
    const ex = Math.round(hx + dir * hr * 0.35), ey = Math.round(hy - hr * 0.2);
    if (o.blink) b.line(ex - 1, ey, ex + 1, ey, '#241a2e', 1, 1, id); else { b.put(ex, ey, ramp('#241a2e'), 1, id); b.put(ex, ey - 1, ramp('#241a2e'), 1, id); b.put(ex + dir, ey - 1, ramp('#f6f2ea'), 5, id); }
    if (id) b.outline(id);
    return { head: [hx, hy], mouth: [hx + dir * (hr + o.snout * s), hy + hr * 0.4] };
  }
  function shadeHex(hex) { const [r, g, b] = hex2rgb(hex); const f = 0.8; return '#' + [r * f, g * f, b * f].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); }
  // birds, side view: body colour, wing colour, beak; flap is a phase (wings up and down) or undefined (folded)
  function bird(b, x, y, o) {
    o = o || {}; const s = o.scale || 1, dir = o.dir || 1, id = o.id || 0, body = o.body || '#f0f0f0', wing = o.wing || '#9aa4b4', head = o.head || body;
    b.ell(x, y, 7 * s, 4.6 * s, body, undefined, id);
    b.poly([[x - dir * 6 * s, y - 1 * s], [x - dir * 12 * s, y - 3 * s], [x - dir * 11 * s, y + 2 * s]], o.tail || wing, 2, id);
    b.disc(x + dir * 6 * s, y - 4 * s, 3.4 * s, head, undefined, id);
    b.poly([[x + dir * 8.5 * s, y - 4.5 * s], [x + dir * 13 * s, y - 3.4 * s], [x + dir * 8.5 * s, y - 2.6 * s]], o.beak || '#f0a828', 3, id);
    b.put(Math.round(x + dir * 7 * s), Math.round(y - 5 * s), ramp('#241a2e'), 1, id);
    if (o.flap === undefined) b.ell(x - dir * 1 * s, y - 0.5 * s, 5 * s, 2.8 * s, wing, undefined, id);
    else { const up = Math.sin(o.flap) * 7 * s; b.poly([[x - dir * 3 * s, y - 1 * s], [x + dir * 3 * s, y - 1 * s], [x - dir * 2 * s, y - 2 * s - up]], wing, 3, id); }
    if (o.legs) { b.line(x, y + 4 * s, x, y + 7 * s, o.beak || '#f0a828', 2, 1, id); }
    if (id) b.outline(id);
  }
  function fish(b, x, y, o) {
    o = o || {}; const s = o.scale || 1, dir = o.dir || 1, id = o.id || 0, c = o.body || '#e8883a';
    const wig = Math.sin((o.t || 0) * 14) * 2 * s;
    b.poly([[x - dir * 6 * s, y], [x - dir * 12 * s, y - 5 * s + wig], [x - dir * 12 * s, y + 5 * s + wig]], o.fin || c, 2, id);
    b.ell(x, y, 8 * s, 4.5 * s, c, undefined, id);
    if (o.belly) b.ell(x + dir * s, y + 2 * s, 5.5 * s, 1.8 * s, o.belly, 4, id);
    b.put(Math.round(x + dir * 5 * s), Math.round(y - 1 * s), ramp('#241a2e'), 1, id);
    if (id) b.outline(id);
  }

  // ---------- scenery ----------
  function fbm(x, s) { const h = (v) => { const q = Math.sin(v * 127.1 + s * 311.7) * 43758.5453; return q - Math.floor(q); }; const n = (v) => { const i = Math.floor(v), f = v - i, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; }; return n(x) * 0.6 + n(x * 2.3 + 7) * 0.28 + n(x * 5.1 + 13) * 0.12; }
  // clean horizontal bands from top to bottom (no dithering): hexes listed top first
  function sky(b, y0, y1, hexes) { const n = hexes.length; for (let i = 0; i < n; i++) b.rect(0, Math.round(y0 + (y1 - y0) * i / n), b.W, Math.ceil((y1 - y0) / n) + 1, hexes[i], 3); }
  function ridge(b, yBase, amp, seed, hex, sh, freq) { const rp = ramp(hex); for (let x = 0; x < b.W; x++) { const top = Math.round(yBase - fbm(x * (freq || 0.012), seed) * amp); for (let y = top; y < b.H; y++) b.put(x, y, rp, y === top ? (sh === undefined ? 3 : sh) + 1 : sh === undefined ? 3 : sh); } }
  function cloud(b, cx, cy, w, hex) { const n = Math.max(3, Math.round(w / 9)); for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5; b.ell(cx + t * w, cy - (1 - Math.abs(t) * 2) * w * 0.16, w * 0.22, w * 0.15, hex || '#ffffff', (px, py, nx, ny) => (ny < -0.2 ? 5 : ny < 0.45 ? 4 : 3)); } b.rect(cx - w * 0.55, cy, w * 1.1, w * 0.06 + 1, hex || '#ffffff', 3); }
  function tree(b, x, y, h, o) {
    o = o || {}; const trunk = o.trunk || '#6a4430', leaf = o.leaf || '#4a9a4a', id = o.id || 0;
    if (o.kind === 'pine') { b.rect(x - 2, y - h * 0.25, 4, h * 0.25, trunk, 2, id); for (let i = 0; i < 3; i++) { const yy = y - h * 0.2 - i * h * 0.24, ww = h * (0.34 - i * 0.08); b.poly([[x - ww, yy], [x + ww, yy], [x, yy - h * 0.36]], leaf, (px) => (px > x ? 4 : 2), id); } }
    else { b.tube(x, y, x, y - h * 0.5, 3.2, 2.4, trunk, id); const r = h * 0.3; b.disc(x - r * 0.6, y - h * 0.55, r * 0.75, leaf, undefined, id); b.disc(x + r * 0.6, y - h * 0.57, r * 0.72, leaf, undefined, id); b.disc(x, y - h * 0.75, r * 0.85, leaf, undefined, id); }
    if (id) b.outline(id, false);
  }
  function bush(b, x, y, w, hex) { b.ell(x - w * 0.25, y - w * 0.18, w * 0.32, w * 0.26, hex || '#4a8a40'); b.ell(x + w * 0.22, y - w * 0.2, w * 0.3, w * 0.24, hex || '#4a8a40'); b.ell(x, y - w * 0.3, w * 0.3, w * 0.28, hex || '#4a8a40'); }
  function house(b, x, y, w, h, o) {
    o = o || {}; const wall = o.wall || '#d8b88a', roof = o.roof || '#a8443a', win = o.win || '#ffd86a', id = o.id || 0;
    b.rect(x, y - h, w, h, wall, (px, py, W) => (px > W - 4 ? 2 : 3), id);
    b.poly([[x - 4, y - h], [x + w + 4, y - h], [x + w / 2, y - h - h * 0.55]], roof, (px) => (px > x + w / 2 ? 2 : 3), id);
    const ww = Math.max(5, Math.round(w * 0.16));
    b.rect(x + w * 0.15, y - h * 0.72, ww, ww, win, 4, id, o.lit ? 1 : 0); b.rect(x + w * 0.85 - ww, y - h * 0.72, ww, ww, win, 4, id, o.lit ? 1 : 0);
    b.rect(x + w / 2 - ww * 0.6, y - h * 0.42, ww * 1.2, h * 0.42, o.door || '#6a3a2a', 2, id);
    if (id) b.outline(id, false);
  }
  function fence(b, x0, x1, y, hex) { const c = hex || '#c8a070'; b.rect(x0, y - 9, x1 - x0, 2, c, 3); b.rect(x0, y - 5, x1 - x0, 2, c, 2); for (let x = x0; x <= x1; x += 10) b.rect(x, y - 12, 3, 12, c, (px) => (px === 2 ? 2 : 4)); }
  // water band with moving highlights; draw each frame (or once for still water)
  function water(b, y0, y1, hex, t, seed) { const rp = ramp(hex); for (let y = Math.round(y0); y < y1; y++) for (let x = 0; x < b.W; x++) b.put(x, y, rp, y < y0 + 3 ? 4 : 3); for (let i = 0; i < Math.round((y1 - y0) * b.W / 900); i++) { const yy = y0 + 4 + ((i * 37.3 + (seed || 0)) % Math.max(1, y1 - y0 - 6)), xx = ((i * 91.7 + (t || 0) * (8 + (i % 5) * 3)) % (b.W + 20)) - 10, w = 4 + (i % 4) * 2; for (let k = 0; k < w; k++) b.put(xx + k, yy, rp, 5); } }
  function ground(b, y0, y1, hex, seed, tufts) { b.rect(0, y0, b.W, y1 - y0, hex, (px, py) => (py < 2 ? 4 : 3)); const n = tufts === undefined ? 18 : tufts; for (let i = 0; i < n; i++) { const x = (fbm(i * 3.7, seed || 1) * 1.7 % 1) * b.W, y = y0 + 6 + (fbm(i * 1.3 + 50, seed || 1) * 1.9 % 1) * Math.max(1, y1 - y0 - 10); b.line(x, y, x - 2, y - 4, hex, 4, 1); b.line(x + 1, y, x + 3, y - 3, hex, 2, 1); } }
  function lamp(b, x, y, h, on) { b.rect(x - 1, y - h, 3, h, '#3a3448', 2); b.rect(x - 4, y - h - 6, 9, 6, '#3a3448', 3); b.rect(x - 3, y - h - 5, 7, 4, '#ffe08a', on ? 5 : 2, 0, on ? 1 : 0); if (on) b.light(x, y - h, h * 1.1, 1); }
  function panel(b, x, y, w, h, hex) { const c = hex || '#2a2244'; b.rect(x + 2, y, w - 4, h, c, 2); b.rect(x, y + 2, w, h - 4, c, 2); b.rect(x + 2, y + 1, w - 4, 2, c, 3); b.rect(x + 2, y + 2, 1, h - 4, OUT, 1); }
  function heart(b, x, y, full) { const c = full ? '#e8384a' : '#4a3a58'; b.disc(x - 2, y, 2.6, c); b.disc(x + 2, y, 2.6, c); b.poly([[x - 4.6, y + 0.8], [x + 4.6, y + 0.8], [x, y + 6]], c, 3); if (full) b.put(x - 3, y - 1, ramp(c), 5); }
  function bar(b, x, y, w, h, f, hex, back) { b.rect(x - 1, y - 1, w + 2, h + 2, OUT, 1, 0, 2); b.rect(x, y, w, h, back || '#3a3050', 2); b.rect(x, y, Math.round(w * clamp(f, 0, 1)), h, hex || '#6ad86a', (px, py) => (py === 0 ? 5 : 3)); }

  window.Paint = { ramp, RAMPS, OUT, lit3, Buf, resolve, text, textW, big, face, person, quad, QUAD, bird, fish, sky, ridge, cloud, tree, bush, house, fence, water, ground, lamp, panel, heart, bar, fbm, shadeHex, clamp, TAU };
})();
