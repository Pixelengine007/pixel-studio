// First Sight (grey toy): the rules run under node, without a browser.
// Usage:  node tools/dev/fs.js [what] [level] [runs]
//   what: all (default) | trace | spots | jitter | random
//   trace  : the intended script's run, event by event
//   spots  : one bread thrown at the start to every point of a 24 px grid and nothing else: how many points pass the yard
//   jitter : the script played by a person: every tap 0..LATE s late (default 0.8) and up to 12 px off; pass rate over runs
//   random : a thumb that taps random places and gates every 0.3..1.6 s; pass rate over runs
//   wild   : a thumb that taps four times a second, half of it on the gates, with the rules checked on every frame
// Mechanical evidence only. It does not show that the toy is fun.
const path = require('path');
const { K, F, LEVELS, Sim, distRect } = require(path.join(__dirname, '..', '..', 'games', 'toy-first-sight', 'game.js'));
const DT = 1 / 60;
const what = process.argv[2] || 'all', only = process.argv[3] ? parseInt(process.argv[3], 10) - 1 : -1, RUNS = parseInt(process.argv[4] || '200', 10);
const LATE = parseFloat(process.env.LATE || '0.8');
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// play one yard: taps = [{ t, x, y } | { t, g }], sorted by t. Returns the result and a log.
function play(L, taps, log) {
  const sim = new Sim(L), list = taps.slice().sort((a, b) => a.t - b.t);
  let i = 0, guard = 0;
  while (!sim.over && guard++ < 60 * 200) {
    while (i < list.length && sim.t >= list[i].t) { const s = list[i++], g = s.g !== undefined ? sim.gates[s.g] : null; const r = sim.tap(g ? g.cx : s.x, g ? g.cy : s.y); if (log) log.push(`${sim.t.toFixed(2)}  tap ${g ? 'gate ' + s.g : `bread ${Math.round(s.x)},${Math.round(s.y)}`} -> ${r}`); }
    sim.step(DT);
    if (log) sim.ev.forEach((e) => { if (e.k === 'hatch' || e.k === 'good' || e.k === 'bad' || e.k === 'home' || e.k === 'deny') log.push(`${sim.t.toFixed(2)}  ${e.k}${e.who ? ' -> ' + e.who : ''}${e.x !== undefined ? ` at ${Math.round(e.x)},${Math.round(e.y)}` : ''}`); });
    sim.ev.length = 0;
  }
  return sim.result || { pass: false, good: 0, n: L.eggs.length, timeout: true };
}

function check(L, li) {
  const sim = new Sim(L), bad = [];
  if (!sim.free(sim.mom.x, sim.mom.y, 13)) bad.push('the mother starts inside something');
  sim.ducks.filter((d) => !d.extra).forEach((d, i) => { if (!sim.free(d.nx, d.ny, 6)) bad.push(`nest ${i} is inside something`); sim.ducks.forEach((o, j) => { if (!o.extra && j > i && Math.hypot(o.nx - d.nx, o.ny - d.ny) <= K.VIEW && !sim.cut(d.nx, d.ny, o.nx, o.ny)) bad.push(`nests ${i} and ${j} see each other`); }); });
  sim.walkers.forEach((w, i) => { for (let s = 0; s <= w.way.len; s += 4) { const q = wayPoint(w.way, s); if (q.x < F.x0 + 9 || q.x > F.x1 - 9 || q.y < F.y0 + 9 || q.y > F.y1 - 9) { bad.push(`walker ${i} leaves the yard at ${Math.round(q.x)},${Math.round(q.y)}`); break; } if (sim.walls.some((r) => distRect(q.x, q.y, r) < 9)) { bad.push(`walker ${i} brushes a wall at ${Math.round(q.x)},${Math.round(q.y)}`); break; } } });
  if (Math.max(...L.eggs.map((e) => e.t)) + 5 > L.time) bad.push('sunset comes too soon after the last egg');
  return bad;
}
function wayPoint(w, s) { for (const g of w.seg) if (s <= g.s0 + g.d) { const u = g.d ? (s - g.s0) / g.d : 0; return { x: g.a[0] + (g.b[0] - g.a[0]) * u, y: g.a[1] + (g.b[1] - g.a[1]) * u }; } const g = w.seg[w.seg.length - 1]; return { x: g.b[0], y: g.b[1] }; }

const show = (r) => `${r.pass ? 'PASS' : 'fail'} (${r.good}/${r.n}${r.cat ? ', cat ' + r.cat : ''}${r.mow ? ', mower ' + r.mow : ''}${r.alone ? ', nobody ' + r.alone : ''})`;

// every frame: nobody inside a hedge or a shut gate, nobody off the yard, no broken numbers, nobody chosen without being seen
function wild(L, li) {
  const r = rng(555 + li), faults = {}; let frames = 0;
  const fault = (k) => { faults[k] = (faults[k] || 0) + 1; };
  for (let k = 0; k < RUNS; k++) {
    const sim = new Sim(L); let next = 0, guard = 0;
    while (!sim.over && guard++ < 60 * 120) {
      if (sim.t >= next) { next = sim.t + 0.1 + r() * 0.3; if (sim.gates.length && r() < 0.5) { const g = sim.gates[Math.floor(r() * sim.gates.length)]; sim.tap(g.cx, g.cy); } else sim.tap(F.x0 + r() * (F.x1 - F.x0), F.y0 + r() * (F.y1 - F.y0)); }
      const before = sim.ducks.map((d) => d.state);
      sim.step(DT); frames++;
      const shut = sim.gates.filter((g) => !g.open), solid = sim.walls.concat(sim.phase === 'play' ? shut : []);
      const m = sim.mom;
      if (!isFinite(m.x + m.y)) fault('mother NaN');
      if (solid.some((w) => distRect(m.x, m.y, w) < 9)) fault('mother in a wall');
      if (m.x < F.x0 + 10 || m.x > F.x1 - 10 || m.y < F.y0 + 10 || m.y > F.y1 - 10) fault('mother off the yard');
      sim.walkers.forEach((w) => { if (!isFinite(w.x + w.y)) fault('walker NaN'); if (sim.phase === 'play' && shut.some((g) => distRect(w.x, w.y, g) < 6)) fault(w.kind + ' in a shut gate'); });
      sim.ducks.forEach((d, i) => {
        if (!isFinite(d.x + d.y)) fault('duckling NaN');
        if (d.state !== 'egg' && d.state !== 'look' && solid.some((w) => distRect(d.x, d.y, w) < 2.5)) fault('duckling in a wall (' + d.state + ')');
        if (before[i] === 'look' && d.state === 'join' && !d.head) fault('chose nobody');
      });
      sim.ev.length = 0;
    }
    if (!sim.over) fault('never ended');
  }
  console.log(`  wild thumb, rules checked on ${frames} frames of ${RUNS} runs: ${Object.keys(faults).length ? JSON.stringify(faults) : 'no fault'}`);
}

LEVELS.forEach((L, li) => {
  if (only >= 0 && li !== only) return;
  console.log(`\n=== YARD ${li + 1}: ${L.name}  (need ${L.need} of ${L.eggs.length}, sunset ${L.time}s) ===`);
  const bad = check(L, li); bad.forEach((b) => console.log('  CHECK: ' + b));
  if (what === 'all' || what === 'trace') {
    const log = []; const r = play(L, L.script, log);
    if (what === 'trace') log.forEach((l) => console.log('   ' + l));
    console.log(`  script     ${show(r)}`);
    console.log(`  idle       ${show(play(L, []))}`);
    console.log(`  corner tap ${show(play(L, [{ t: 0, x: 45, y: 80 }]))}`);
    if (L.script.some((s) => s.g !== undefined)) console.log(`  no gates   ${show(play(L, L.script.filter((s) => s.g === undefined)))}`);
    console.log(`  no bread   ${show(play(L, L.script.filter((s) => s.g !== undefined)))}`);
  }
  if (what === 'all' || what === 'spots') {
    let n = 0, pass = 0; const wins = [];
    for (let y = F.y0 + 14; y < F.y1; y += 24) for (let x = F.x0 + 14; x < F.x1; x += 24) { n++; const r = play(L, [{ t: 0.1, x, y }]); if (r.pass) { pass++; wins.push(`${x},${y}`); } }
    console.log(`  one bread, nothing else: ${pass} of ${n} places pass${pass ? '  [' + wins.slice(0, 12).join(' ') + (wins.length > 12 ? ' ...' : '') + ']' : ''}`);
  }
  if (what === 'all' || what === 'jitter') {
    const r = rng(1000 + li); let pass = 0, perfect = 0;
    for (let k = 0; k < RUNS; k++) { const taps = L.script.map((s) => (s.g !== undefined ? { t: s.t + r() * LATE, g: s.g } : { t: s.t + r() * LATE, x: s.x + (r() * 24 - 12), y: s.y + (r() * 24 - 12) })); const res = play(L, taps); if (res.pass) pass++; if (res.perfect) perfect++; }
    console.log(`  script, each tap 0..${LATE}s late and 12 px off: ${pass} of ${RUNS} pass`);
  }
  if (what === 'all' || what === 'wild') wild(L, li);
  if (what === 'all' || what === 'random') {
    const r = rng(77 + li); let pass = 0;
    for (let k = 0; k < RUNS; k++) {
      const taps = []; let t = r() * 1.5;
      while (t < L.time) { if (L.gates.length && r() < 0.25) taps.push({ t, g: Math.floor(r() * L.gates.length) }); else taps.push({ t, x: F.x0 + 14 + r() * (F.x1 - F.x0 - 28), y: F.y0 + 14 + r() * (F.y1 - F.y0 - 28) }); t += 0.3 + r() * 1.3; }
      if (play(L, taps).pass) pass++;
    }
    console.log(`  random thumb: ${pass} of ${RUNS} pass`);
  }
});
