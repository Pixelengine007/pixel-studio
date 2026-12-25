// Pixel Studio stage (13 Dec 2026): the machinery every arcade game shares, and none of the look. Each game brings its own world, people,
// palette, mood and screens; the stage brings the canvas, the camera (the start picture, an eased zoom into a close-up that follows the
// play, close-ups at moments that matter, the way back out at the end), five levels with stars and a save, lives, input, sound, the
// teaching hand, and the hooks the studio's bot and clip tools use. Drawn with shared/hd.js (the studio's pixel engine).
// Stage.run({ slug, title, world:{W,H}, scales, night, levels, lives, paint, setup, level, update, draw, far, camera, establish,
//             titleArt, endArt, hud, stars, observe, intended, hint, idle })
// Added 13 Dec 2026 for the Invented Worlds series (all optional, so the arcade games are unchanged):
//   demo: true            the start screen plays the game itself with the intended policy, the hand showing each tap (taught without words);
//                         demoLen (seconds before the demo starts over, default 14), demoDone(G, w) (true to start over sooner), demoLevel
//   badges: false         no shared row of level badges: the game draws its own picker in titlePanel and says where a tap lands with
//   levelAt(G, x, y)      the level a tap on the start screen picks (0: none), in place of the badges
//                         demoHand: false (the game draws the demo's thumb itself, with Stage.hand, e.g. for a drag that has to be followed all the way)
//   G.demo                true while the demo plays (the game may skip sounds or effects then)
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD, W = 360, H = 640, DT = 1 / 60, DTMS = 1000 / 60, ZT = 0.9;
  const sq = (f0, f1, at, dur, vol, type) => ({ type: type || 'square', f0, f1, at, dur, vol });      // every sound has energy above 400 Hz, so a phone speaker plays it
  const SFX = { tap: [sq(880, 760, 0, 0.05, 0.06)], pop: [sq(520, 1240, 0, 0.08, 0.09, 'triangle'), sq(1240, 900, 0.05, 0.05, 0.05)], good: [sq(784, 784, 0, 0.07, 0.08), sq(1175, 1175, 0.07, 0.11, 0.08)],
    great: [sq(659, 659, 0, 0.06, 0.08), sq(988, 988, 0.06, 0.06, 0.08), sq(1319, 1319, 0.12, 0.14, 0.08)], splat: [{ type: 'noise', at: 0, dur: 0.16, vol: 0.28, bp: 900, q: 0.8 }, sq(300, 120, 0, 0.14, 0.12, 'sawtooth')],
    whoosh: [{ type: 'noise', at: 0, dur: 0.18, vol: 0.14, bp: 1800, q: 1.2 }], thud: [{ type: 'noise', at: 0, dur: 0.08, vol: 0.25, bp: 500, q: 1 }, sq(220, 90, 0, 0.12, 0.14, 'triangle')],
    crash: [{ type: 'noise', at: 0, dur: 0.35, vol: 0.3, bp: 1400, q: 0.5 }, sq(420, 80, 0, 0.3, 0.12, 'sawtooth')], splash: [{ type: 'noise', at: 0, dur: 0.3, vol: 0.22, bp: 2400, q: 0.7 }, { type: 'noise', at: 0.05, dur: 0.2, vol: 0.12, bp: 900, q: 1 }],
    boing: [sq(300, 900, 0, 0.12, 0.1, 'triangle'), sq(900, 500, 0.12, 0.1, 0.06, 'triangle')], fail: [sq(440, 330, 0, 0.12, 0.1), sq(330, 196, 0.12, 0.22, 0.1)],
    clear: [523, 659, 784, 1047, 1319].map((f, i) => sq(f, f, i * 0.07, 0.12, 0.08)), lose: [sq(523, 494, 0, 0.18, 0.1), sq(415, 392, 0.2, 0.2, 0.1), sq(330, 196, 0.42, 0.5, 0.1)],
    cheer: [{ type: 'noise', at: 0, dur: 0.6, vol: 0.1, bp: 3000, q: 0.6, att: 0.1 }, sq(1047, 1568, 0, 0.3, 0.04)], tick: [sq(1760, 1760, 0, 0.02, 0.05)], alarm: [sq(988, 988, 0, 0.08, 0.07), sq(740, 740, 0.1, 0.08, 0.07)],
    star: [sq(1319, 1568, 0, 0.09, 0.07, 'triangle'), sq(1976, 1976, 0.08, 0.12, 0.05, 'triangle')] };
  Object.keys(SFX).forEach((k) => S.defineSfx(k, SFX[k]));

  // the teaching hand, drawn in the picture at screen position (x, y)
  function hand(b, x, y, press) { const id = 250, sk = '#f4d2b0';
    b.ell(x + 4, y + 13, 7, 8, sk, undefined, id); HD.tube(b, x, y + 1 + press, x + 1, y + 10, 2.6, 2.8, sk, 2, id); HD.tube(b, x + 6, y + 7, x + 6, y + 12, 2.2, 2.2, sk, 2, id); HD.tube(b, x + 9, y + 9, x + 9, y + 13, 2, 2, sk, 2, id); b.outline(id); b.rect(x - 2, y + 20, 13, 6, '#3a7ac8', 3, id); }
  function ringS(b, x, y, r, ramp) { for (let a = 0; a < 48; a++) { const t = a / 48 * HD.TAU; b.put(x + Math.cos(t) * r, y + Math.sin(t) * r, ramp || 'white', 5, 0, 1); } }
  function drawHint(b, hint, t) { if (!hint) return; const k = (t % 1.6) / 1.6;
    if (hint.type === 'tap') { const p = k < 0.3 ? 0 : k < 0.45 ? 3 : 0; if (k > 0.3 && k < 0.7) ringS(b, hint.x, hint.y, 4 + (k - 0.3) * 30); hand(b, hint.x, hint.y + 2 - p, p); }
    else if (hint.type === 'hold') { const p = k < 0.15 ? 0 : 3; if (k > 0.15) ringS(b, hint.x, hint.y, 3 + Math.min(1, (k - 0.15) / 0.7) * 10, 'gold'); hand(b, hint.x, hint.y + 2 - p, p); }
    else { const e = k < 0.15 ? 0 : k > 0.75 ? 1 : (k - 0.15) / 0.6, ee = e * e * (3 - 2 * e), x = hint.x + (hint.x2 - hint.x) * ee, y = hint.y + (hint.y2 - hint.y) * ee; if (k > 0.15 && k < 0.8) b.line(hint.x, hint.y, x, y, 'white', 4, 2, 0, 1); hand(b, x, y, k > 0.12 && k < 0.8 ? 3 : 0); } }
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

  function run(def) {
    const QL = Math.max(1, +(new URLSearchParams(location.search).get('level') || 1));      // tools may start at a level (?level=3)
    const NL = def.levels ? def.levels.length : 5, LIVES = def.lives || 3, SC = (def.scales || [1]).slice().sort((a, b) => a - b), WW = def.world ? def.world.W : W, WH = def.world ? def.world.H : H;
    const root = document.getElementById('game') || document.body; root.innerHTML = '';
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); root.appendChild(cv);
    const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d'), img = octx.createImageData(W, H), o32 = new Uint32Array(img.data.buffer);
    const NB = HD.Buf(W, H), FB = def.far ? HD.Buf(W, H) : null;
    let K = 3;      // device pixels per game pixel
    function layout() { const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * s), cssH = Math.floor(H * s);
      K = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W))); cv.width = W * K; cv.height = H * K; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated';
      const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none'; }
    layout(); window.addEventListener('resize', layout);

    // ---------- the save: per level the best stars and score; the furthest level open ----------
    const KEY = 'pxs-' + def.slug; let save = { lv: [], open: 1 };
    try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Array.isArray(v.lv)) save = v; } catch (e) { /* storage blocked */ }
    const store = () => { if (S.fixed) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage blocked */ } };

    // ---------- the game's context ----------
    const G = { W, H, WW, WH, HD, S, def, levels: NL, level: 1, score: 0, lives: LIVES, t: 0, rt: 0, time: 0, mode: S.fixed ? 'play' : 'title', modeT: 0, won: false, goal: 1, got: 0, limit: 0, hurtLv: 0,
      parts: [], floats: [], callT: 0, callTxt: '', callRamp: 'gold', nextId: 1, save, startLv: 1, lastStars: 0, hintShown: false, shakeT: 0, shakeA: 0, punch: null,
      mood: { night: def.night ? 1 : 0, hour: null, dim: 0, vig: !!def.vig, danger: false, flash: 0, bg: 0xff141018 } };
    G.in = { down: false, pressed: false, released: false, x: W / 2, y: H / 2, sx: 0, sy: 0, held: 0, dx: 0, dy: 0, swipe: null, tap: false, wx: 0, wy: 0 };
    G.rand = S.rng(S.seed); G.rnd = (a, b) => a + (b - a) * G.rand(); G.pick = (arr) => arr[Math.floor(G.rand() * arr.length) % arr.length];
    G.sfx = (n, p) => S.sfx(n, p); G.id = () => { G.nextId = G.nextId % 200 + 1; return G.nextId; };
    G.shake = (a, t) => { G.shakeA = Math.max(G.shakeA, a || 3); G.shakeT = Math.max(G.shakeT, t || 0.25); };
    G.burst = (x, y, n, ramps, sp, grav, size) => { for (let i = 0; i < (n || 10); i++) { const a = G.rand() * HD.TAU, v = (sp || 80) * (0.3 + G.rand() * 0.7); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (sp || 80) * 0.3, r: ramps ? ramps[i % ramps.length] : 'white', life: 0.5 + G.rand() * 0.5, s: (size || 1.5) * (0.6 + G.rand() * 0.8), g: grav === undefined ? 260 : grav }); } };
    G.float = (txt, x, y, ramp) => G.floats.push({ txt: String(txt), x, y, t: 0, r: ramp || 'gold' });
    G.callout = (txt, ramp) => { G.callTxt = txt; G.callRamp = ramp || 'gold'; G.callT = 1.2; };
    G.add = (pts, x, y) => { G.score += pts; if (x !== undefined) G.float('+' + pts, x, y); };
    G.gain = (k) => { if (G.mode !== 'play') return; G.got = Math.min(G.goal, G.got + (k === undefined ? 1 : k)); if (G.got >= G.goal) levelClear(); };
    G.hurt = (msg, x, y) => { if (G.mode !== 'play') return; G.lives -= 1; G.hurtLv += 1; G.shake(5, 0.35); G.sfx('fail'); if (msg) G.callout(msg, 'red'); if (x !== undefined) G.burst(x, y, 12, ['red', 'cream'], 90); if (G.lives <= 0) end(false); };
    G.win = () => end(true); G.lose = () => end(false);
    G.closeUp = (x, y, k, dur) => { G.punch = { x, y, k, until: G.t + 0.4 + (dur || 1.2) }; startMove(0.4); };      // a moment that matters: the view eases in on it and back
    G.toWorld = (sx, sy) => [G.cam.x + (sx - W / 2) / G.cam.k, G.cam.y + (sy - H / 2) / G.cam.k];
    G.toScreen = (wx, wy) => [W / 2 + (wx - G.cam.x) * G.cam.k, H / 2 + (wy - G.cam.y) * G.cam.k];
    G.repaint = () => { ver += 1; queue = SC.slice(); };      // the still world changed (a new level's place): drawn again at every scale

    // ---------- the still world, drawn once per scale; the view is a window on it ----------
    let ver = 0, queue = [];
    const caches = {};
    function build(s) { const b = HD.Buf(Math.ceil(WW * s), Math.ceil(WH * s), true); if (def.paint) def.paint(G, G.w, b, HD.kit(b, 0, 0, s), s); b.ver = ver; caches[s] = b; return b; }
    const ready = (s) => caches[s] && caches[s].ver === ver;
    function pick(k) { let best = null; for (const s of SC) if (ready(s) && s <= k * 1.0001) best = s; if (best === null) for (const s of SC) if (ready(s)) { best = s; break; } if (best === null) { build(SC[0]); best = SC[0]; } return best; }
    const snap = (k) => SC.reduce((a, s) => (Math.abs(s - k) < Math.abs(a - k) ? s : a), SC[0]);

    // ---------- the camera ----------
    G.cam = { x: WW / 2, y: WH / 2, k: SC[0] }; let move = null;
    const clampCam = (c) => { const hw = W / 2 / c.k, hh = H / 2 / c.k; return { x: WW <= hw * 2 ? WW / 2 : Math.max(hw, Math.min(WW - hw, c.x)), y: WH <= hh * 2 ? WH / 2 : Math.max(hh, Math.min(WH - hh, c.y)), k: c.k }; };
    function target() { if (G.mode === 'title' || G.mode === 'end') return clampCam(def.establish ? def.establish(G, G.w) : { x: WW / 2, y: WH / 2, k: SC[0] });
      if (G.punch && G.t < G.punch.until) return clampCam({ x: G.punch.x, y: G.punch.y, k: snap(G.punch.k) });
      const c = def.camera ? def.camera(G, G.w) : { x: WW / 2, y: WH / 2, k: SC[SC.length - 1] }; return clampCam({ x: c.x, y: c.y, k: snap(c.k) }); }
    function startMove(dur) { move = { from: { x: G.cam.x, y: G.cam.y, k: G.cam.k }, t0: G.t, dur: dur || ZT }; }
    function camStep() {
      if (G.punch && G.t >= G.punch.until) { G.punch = null; startMove(0.4); }
      const tg = target();
      if (move) { const u = ease((G.t - move.t0) / move.dur), f = move.from; G.cam = { x: f.x + (tg.x - f.x) * u, y: f.y + (tg.y - f.y) * u, k: Math.exp(Math.log(f.k) + (Math.log(tg.k) - Math.log(f.k)) * u) }; if (u >= 1) move = null; }
      else { const a = 1 - Math.exp(-DT * 7), ak = 1 - Math.exp(-DT * 5); G.cam = { x: G.cam.x + (tg.x - G.cam.x) * a, y: G.cam.y + (tg.y - G.cam.y) * a, k: Math.abs(tg.k - G.cam.k) < 0.004 ? tg.k : Math.exp(Math.log(G.cam.k) + (Math.log(tg.k) - Math.log(G.cam.k)) * ak) }; }      // the zoom eases too, so the view can frame a throw near or far
      G.cam = clampCam(G.cam);
    }

    // ---------- levels, the run, the end ----------
    function startLevel(n) { G.level = n; G.got = 0; G.rt = 0; G.goal = 1; G.limit = 30; G.hurtLv = 0; G.punch = null; if (def.level) def.level(G, G.w, n); }
    function reset(seed, lv) { if (seed !== undefined) S.seed = seed; else if (def.freshRuns && !S.fixed) S.seed = ((S.seed * 1664525 + 1013904223) ^ Date.now()) >>> 0;      // freshRuns: a real player gets a new run every time; tests and clips keep their seed
      G.rand = S.rng(S.seed); G.score = 0; G.lives = LIVES; G.t = 0; G.time = 0; G.won = false; G.parts = []; G.floats = []; G.callT = 0; G.w = def.setup ? def.setup(G) : {}; G.startLv = lv || 1; startLevel(G.startLv); }
    function levelClear() {
      const par = def.levels && def.levels[G.level - 1] ? def.levels[G.level - 1].par : 0, st = def.stars ? def.stars(G, G.w) : 1 + (par && G.rt <= par ? 1 : 0) + (G.hurtLv === 0 ? 1 : 0);
      G.lastStars = st; G.add(Math.max(0, Math.ceil((G.limit - G.rt) * 2))); const L = save.lv[G.level - 1] || { stars: 0, score: 0 };
      save.lv[G.level - 1] = { stars: Math.max(L.stars, st), score: Math.max(L.score, G.score) }; save.open = Math.max(save.open, Math.min(NL, G.level + 1)); store();      // a retry never erases a better result
      G.sfx('clear'); G.mode = 'clear'; G.modeT = 0;
      if (G.level >= NL) { end(true); }
    }
    function end(won) { if (G.mode === 'end') return; G.won = won; G.mode = 'end'; G.modeT = 0; G.sfx(won ? 'cheer' : 'lose'); startMove(); }

    // ---------- input ----------
    if (!S.fixed) {
      const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } S.unlockAudio(); });
      cv.addEventListener('pointermove', (e) => pos(e));
      const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      window.addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'Space' || e.code === 'Enter') { S.input.down = true; S.input._tap = true; } if (e.code === 'ArrowLeft') S.input.left = true; if (e.code === 'ArrowRight') S.input.right = true; S.unlockAudio(); });
      window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') S.input.down = false; if (e.code === 'ArrowLeft') S.input.left = false; if (e.code === 'ArrowRight') S.input.right = false; });
    }
    function readInput() { S.input.update(); const I = G.in, s = S.input; I.down = !!s.down; I.pressed = !!s.pressed; I.released = !!s.released; I.left = !!s.left; I.right = !!s.right; I.x = s.x; I.y = s.y; I.swipe = null; I.tap = false; if (I.pressed && !I.down) I.released = true;      // a press that began and ended between two frames is a whole tap
      if (I.pressed) { I.sx = I.x; I.sy = I.y; I.held = 0; } if (I.down) { I.held += DT; I.dx = I.x - I.sx; I.dy = I.y - I.sy; }
      if (I.released) { const len = Math.hypot(I.x - I.sx, I.y - I.sy); I.swipe = { dx: I.x - I.sx, dy: I.y - I.sy, len, dt: Math.max(DT, I.held) }; I.tap = I.held < 0.35 && len < 14; }
      if (I.pressed && I.released) I.tap = true; const w = G.toWorld(I.x, I.y); I.wx = w[0]; I.wy = w[1]; }
    // the level badges on the start screen: where they sit, and which one a tap is on
    const badge = (i) => [W / 2 + (i - (NL - 1) / 2) * 52, H - 64];
    function badgeAt(x, y) { for (let i = 0; i < NL; i++) { const [bx, by] = badge(i); if (Math.abs(x - bx) < 24 && Math.abs(y - by) < 26) return i + 1; } return 0; }

    // ---------- the demo on the start screen: the intended policy plays a level; its taps are shown by the hand ----------
    const demo = { on: false, t: 0, f: 0, prev: false, sx: 0, sy: 0, held: 0, tap: null };
    function demoReset() { G.w = def.setup ? def.setup(G) : {}; startLevel(def.demoLevel || 1); demo.on = true; demo.t = 0; demo.f = 0; demo.prev = false; demo.tap = null; }
    function demoStep() {
      if (!demo.on) demoReset(); G.demo = true;
      const o = Object.assign({ level: G.level, got: G.got, goal: G.goal, lives: G.lives, rt: G.rt, limit: G.limit, cam: G.cam, mode: 'play', demo: true }, def.observe ? def.observe(G, G.w) : {});
      const p = def.intended ? def.intended(o, demo.f++) || {} : {}, real = G.in;
      const I = { down: !!p.down, pressed: false, released: false, x: p.x === undefined ? W / 2 : p.x, y: p.y === undefined ? H / 2 : p.y, sx: demo.sx, sy: demo.sy, held: demo.held, dx: 0, dy: 0, swipe: null, tap: false, wx: 0, wy: 0, left: !!p.left, right: !!p.right };
      I.pressed = I.down && !demo.prev; I.released = !I.down && demo.prev; demo.prev = I.down;
      if (I.pressed) { I.sx = demo.sx = I.x; I.sy = demo.sy = I.y; I.held = demo.held = 0; demo.tap = { x: I.x, y: I.y, t: G.t }; }
      if (I.down) { demo.held += DT; I.held = demo.held; I.dx = I.x - I.sx; I.dy = I.y - I.sy; }
      if (I.released) { const len = Math.hypot(I.x - I.sx, I.y - I.sy); I.swipe = { dx: I.x - I.sx, dy: I.y - I.sy, len, dt: Math.max(DT, I.held) }; I.tap = I.held < 0.35 && len < 14; }
      const wv = G.toWorld(I.x, I.y); I.wx = wv[0]; I.wy = wv[1];
      G.in = I; G.rt += DT; def.update(G, G.w, DT); G.in = real; demo.t += DT;
      if (demo.t > (def.demoLen || 14) || (def.demoDone && def.demoDone(G, G.w))) demoReset();
    }

    // ---------- one fixed step ----------
    function tick() {
      readInput(); G.t += DT; G.modeT += DT; const I = G.in;
      if (G.shakeT > 0) G.shakeT -= DT; if (G.callT > 0) G.callT -= DT;
      G.parts.forEach((p) => { p.vy += p.g * DT; p.x += p.vx * DT; p.y += p.vy * DT; p.life -= DT; }); G.parts = G.parts.filter((p) => p.life > 0);
      G.floats.forEach((f) => { f.t += DT; f.y -= 24 * DT; }); G.floats = G.floats.filter((f) => f.t < 1);
      if (queue.length && !move) build(queue.shift());      // the other scales are drawn one a frame while nothing moves
      camStep();
      if (G.mode === 'title') { if (def.idle) def.idle(G, G.w, DT);
        if (I.tap && I.y < 24 && I.x < 64) { location.href = '../../index.html'; return; }
        if (I.released && G.modeT > 0.3) { const b = def.levelAt ? def.levelAt(G, I.x, I.y) : def.badges === false ? 0 : badgeAt(I.x, I.y), first = (() => { for (let i = 1; i <= NL; i++) if (!save.lv[i - 1] || !save.lv[i - 1].stars) return Math.min(i, save.open); return 1; })(), lv = b && b <= save.open ? b : (b ? 0 : first);
          if (lv) { G.demo = false; demo.on = false; reset(undefined, lv); G.mode = 'play'; G.modeT = 0; G.sfx('tap'); startMove(); return; } }
        if (def.demo) demoStep(); return; }
      if (G.mode === 'clear') { if (def.idle) def.idle(G, G.w, DT); if (G.modeT > 2.2 || (!S.fixed && G.modeT > 0.8 && I.tap)) { startLevel(G.level + 1); G.mode = 'play'; G.modeT = 0; startMove(); } return; }
      if (G.mode === 'end') { if (def.idle) def.idle(G, G.w, DT); if (!S.fixed && G.modeT > 1.4 && I.released) {
        if (def.quickRetry && !G.won) { const lv = G.level; G.demo = false; demo.on = false; reset(undefined, lv); G.mode = 'play'; G.modeT = 0; G.sfx('tap'); startMove(); }      // after the last life, one tap starts the same level again
        else { G.mode = 'title'; G.modeT = 0; demo.on = false; G.w = def.setup ? def.setup(G) : {}; startLevel(1); startMove(); G.sfx('tap'); } } return; }
      if (move) return;      // nothing is played while the view moves
      if (I.pressed) G.hintShown = true; G.rt += DT; G.time += DT;
      def.update(G, G.w, DT);
      if (G.mode === 'play' && G.limit > 0 && G.rt >= G.limit) { G.hurt(def.timeMsg || 'TIME!'); if (G.mode === 'play') { const h = G.hurtLv; startLevel(G.level); G.hurtLv = h; } }
    }

    // ---------- drawing ----------
    const BIG = {};
    const ui = {      // the interface, drawn on the canvas at the game's own pixel size, so it is never cropped or enlarged by the zoom
      text: (str, x, y, col, align, k, outline) => HD.text(ctx, str, x * K, y * K, (k || 1) * K, col || '#fff4e0', outline === undefined ? '#06040c' : outline, align === 'l' ? 'left' : align === 'r' ? 'right' : 'center'),
      box: (x, y, w, h, col, edge) => { ctx.fillStyle = col || 'rgba(8, 6, 16, 0.86)'; ctx.fillRect(x * K, y * K, w * K, h * K); if (edge) { ctx.fillStyle = edge; ctx.fillRect((x + 4) * K, y * K, (w - 8) * K, K); ctx.fillRect((x + 4) * K, (y + h - 1) * K, (w - 8) * K, K); } },
      px: (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * K, Math.round(y) * K, w * K, h * K); },
      star: (x, y, on, big) => { const r = big ? 2 : 1, rows = ['00100', '00100', '11111', '01110', '01010']; rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') { ui.px(x + (i - 2) * r - r, y + j * r - r, r + 2 * r, r + 2 * r, '#06040c'); } })); rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') ui.px(x + (i - 2) * r, y + j * r, r, r, on ? (j < 2 ? '#fff4a8' : '#ffd23a') : '#3a3450'); })); },
      big: (str, x, y, size, c1, c2, align) => { const key = str + '|' + size + '|' + c1 + '|' + c2; let cvs = BIG[key];
        if (!cvs) { const m = HD.bigMask(String(str), size), w = m.w + 4, h = m.bot - m.top + 6; cvs = document.createElement('canvas'); cvs.width = w; cvs.height = h; const x2 = cvs.getContext('2d'), on = (a, c) => a >= 0 && c >= 0 && a < m.w && c < m.h && m.m[c * m.w + a];
          x2.fillStyle = '#06040c'; for (let yy = 0; yy < m.h; yy++) for (let xx = 0; xx < m.w; xx++) if (on(xx, yy)) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [0, 2], [1, 2], [-1, 2]]) if (!on(xx + dx, yy + dy)) x2.fillRect(xx + dx + 2, yy - m.top + dy + 2, 1, 1);
          const span = Math.max(1, m.bot - m.top); for (let yy = 0; yy < m.h; yy++) for (let xx = 0; xx < m.w; xx++) if (on(xx, yy)) { const f = (yy - m.top) / span; x2.fillStyle = f < 0.5 ? c1 : c2; x2.fillRect(xx + 2, yy - m.top + 2, 1, 1); }
          BIG[key] = cvs; }
        const x0 = Math.round(align === 'l' ? x : align === 'r' ? x - cvs.width : x - cvs.width / 2); ctx.imageSmoothingEnabled = false; ctx.drawImage(cvs, x0 * K, Math.round(y) * K, cvs.width * K, cvs.height * K); },
      image: (cvs, x, y) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(cvs, Math.round(x) * K, Math.round(y) * K, cvs.width * K, cvs.height * K); },      // a picture the game rendered itself (a ride photo, an inset), at the game's pixel size
      heart: (x, y, on) => { const rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') ui.px(x + i, y + j, 1, 1, on ? (j < 2 && i > 0 && i < 3 ? '#ff9284' : '#ec5550') : '#3a3450'); })); },
    };
    G.ui = ui; const UC = Object.assign({ edge: '#e29a1c', text: '#ffd23a', panel: 'rgba(10, 8, 20, 0.82)', dim: '#5a5470' }, def.uiColors || {});
    function render() {
      const cam = G.cam, s = pick(cam.k), c = caches[s], z = cam.k / s, ox = Math.round(W / 2 - cam.x * s), oy = Math.round(H / 2 - cam.y * s);
      HD.copyWin(NB, c, -ox, -oy); const g = HD.kit(NB, ox, oy, s); g.s = s;
      if (FB) { HD.clear(FB); def.far(G, G.w, FB, cam, s); }
      if (def.draw) def.draw(G, G.w, g, NB);
      G.parts.forEach((p) => g.rect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s, p.r, p.life > 0.3 ? 5 : 3, 0, 1));
      G.floats.forEach((f) => HD.btext(NB, f.txt, g.X(f.x), g.Y(f.y), f.r, 5, 'c'));
      if (def.art && (G.mode === 'title' || G.mode === 'end')) def.art(G, G.w, g, NB);      // the game's own title or end picture, part of the world picture
      if (G.mode === 'play' && !G.hintShown && G.level === 1 && !S.fixed && !move) drawHint(NB, def.hint, G.t);
      if (G.mode === 'title' && def.demo && def.demoHand !== false && demo.tap && G.t - demo.tap.t < 0.75) { const k = (G.t - demo.tap.t) / 0.75, pr = k < 0.22 ? 3 : 0; if (k > 0.12) ringS(NB, demo.tap.x, demo.tap.y, 5 + (k - 0.12) * 26); hand(NB, demo.tap.x - 1, demo.tap.y + 4 - pr, pr); }
      HD.resolve(NB, FB, o32, G.mood);
      octx.putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = false; let dx = 0, dy = 0; if (G.shakeT > 0) { dx = Math.round((G.rand() - 0.5) * 2 * G.shakeA) * K; dy = Math.round((G.rand() - 0.5) * 2 * G.shakeA) * K; }
      const sw = W / z, sh = H / z; ctx.fillStyle = '#0c0a14'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(off, (W - sw) / 2, (H - sh) / 2, sw, sh, dx, dy, W * K, H * K);
      // the interface
      if (G.mode === 'title') {
        ui.box(4, 4, 56, 16, 'rgba(8, 6, 16, 0.7)'); ui.text('< MENU', 32, 9, '#cfe8ff');
        if (def.badges !== false) for (let i = 0; i < NL; i++) { const [bx, by] = badge(i), open = i + 1 <= save.open, L = save.lv[i] || { stars: 0 }; ui.box(bx - 22, by - 22, 44, 44, open ? UC.panel : 'rgba(10, 8, 20, 0.5)', open ? UC.edge : '#3a3450');
          ui.big(String(i + 1), bx, by - 19, 16, open ? UC.text : UC.dim, open ? UC.edge : UC.dim); for (let q = 0; q < 3; q++) ui.star(bx - 12 + q * 12, by + 6, q < L.stars); }
        if (def.titlePanel) def.titlePanel(G, G.w, ui); else if (def.levels) { const nm = def.levels[Math.min(save.open, NL) - 1].name; if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', W / 2, H - 112, '#ffffff'); ui.text(nm, W / 2, H - 100, '#e8dcc4'); }
      } else {
        if (def.hud) def.hud(G, G.w, ui); else {
          ui.box(0, 0, W, 20, 'rgba(8, 6, 16, 0.72)'); ui.text(String(G.score), 8, 7, '#ffd23a', 'l'); for (let i = 0; i < LIVES; i++) ui.heart(W - 14 - i * 11, 7, i < G.lives);
          const lw = 140; ui.px(W / 2 - lw / 2, 7, lw, 6, '#1a1428'); ui.px(W / 2 - lw / 2, 7, Math.round(lw * G.got / Math.max(1, G.goal)), 6, '#7cf08a'); if (G.limit > 0) { const f = Math.max(0, 1 - G.rt / G.limit); ui.px(W / 2 - lw / 2, 14, Math.round(lw * f), 2, f < 0.25 ? '#ff6a5a' : '#8ac8ff'); } }
        if (G.mode === 'clear' && G.level < NL && def.clearPanel) def.clearPanel(G, G.w, ui);
        else if (G.mode === 'clear' && G.level < NL) { ui.box(60, 250, 240, 92, null, '#e29a1c'); ui.text(def.levels ? def.levels[G.level - 1].name : 'LEVEL ' + G.level, W / 2, 262, '#ffd23a', 'c'); ui.big('CLEAR!', W / 2, 276, 20, '#bff7c0', '#5cd070');
          for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(W / 2 - 30 + q * 30, 310, q < G.lastStars, true); }
        if (G.mode === 'end' && G.modeT > 1.0 && !def.endPanel) { ui.box(40, H - 190, 280, 110, null, '#e29a1c'); ui.big(G.won ? 'WELL DONE' : 'THE END', W / 2, H - 180, 20, G.won ? '#bff7c0' : '#ffc0b4', G.won ? '#5cd070' : '#ec5550'); ui.text('SCORE ' + G.score, W / 2, H - 150, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', W / 2, H - 110, '#ffffff'); }
        if (G.mode === 'end' && def.endPanel) def.endPanel(G, G.w, ui);
      }
      if (def.overlay) def.overlay(G, G.w, ui);
      if (G.callT > 0 && G.mode !== 'title') { const k = 1.2 - G.callT, dy0 = k < 0.12 ? (0.12 - k) * 100 : 0; const cc = G.callRamp === 'red' ? ['#ffc0b4', '#ec5550'] : G.callRamp === 'green' ? ['#d8ffd0', '#5cd070'] : ['#fff4a8', '#ffb31a']; ui.big(G.callTxt, W / 2, 190 - dy0, 26, cc[0], cc[1]); }
    }

    S.registerApi({
      observe: () => Object.assign({ level: G.level, got: G.got, goal: G.goal, lives: G.lives, rt: G.rt, limit: G.limit, cam: G.cam, mode: G.mode }, def.observe ? def.observe(G, G.w) : {}),
      status: () => ({ state: G.mode === 'end' ? (G.won ? 'won' : 'lost') : 'playing', score: G.score, time: G.time }),
      reset: (seed) => { reset(seed, Math.min(QL, NL)); G.mode = 'play'; G.modeT = 0; move = null; G.cam = clampCam(def.camera ? def.camera(G, G.w) : G.cam); G.cam.k = snap(G.cam.k); },
      policies: Object.assign({ intended: (o, f) => (def.intended ? def.intended(o, f) : { down: false }) }, def.policies || {}),      // def.policies: more test players (people with reaction delays)
    });
    reset(undefined, S.fixed ? Math.min(QL, NL) : 1); build(SC[0]); queue = SC.slice(1);
    if (S.fixed) { while (queue.length) build(queue.shift()); G.mode = 'play'; G.cam = clampCam(def.camera ? def.camera(G, G.w) : G.cam); G.cam.k = snap(G.cam.k); }
    else G.cam = clampCam(def.establish ? def.establish(G, G.w) : G.cam);
    if (S.fixed) { S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } }; S.ready = true; render(); }
    else { let acc = 0, last = performance.now(); const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= DTMS && n < 6) { S.frameIndex += 1; tick(); acc -= DTMS; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); };
      S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } }; S.ready = true; requestAnimationFrame(frame); }
    return G;
  }
  window.Stage = { run, W, H, hand, drawHint };
})();
