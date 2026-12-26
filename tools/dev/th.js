// Top Heavy (grey toy): the rules under node, played by test players. No browser.
// Usage:  node tools/dev/th.js [players] [runs] [trace]      OFF=1000 in front for other seeds
//   players: idle, wild, novice, greedy, banker, person, intended
//   trace: print one line per second of the first run of each player (where it is, what it carries, the lean, the meter)
// It prints per player: wins (a haul of 40 or more carried out), escapes, caught, the mean haul of an escape, seconds,
// things taken, things that fell, vases smashed, lamp hits, face bonks, how it ended. The rules are checked on every frame.
const path = require('path');
const T = require(path.join(__dirname, '..', '..', 'games', process.env.GAME || 'toy-top-heavy', 'game.js'));
const names = (process.argv[2] || 'idle,wild,novice,greedy,banker,person,intended').split(',');
const runs = parseInt(process.argv[3] || '20', 10), trace = process.argv[4] === 'trace', off = parseInt(process.env.OFF || '0', 10);
const fin = Number.isFinite;

function check(sim, bad) {
  const p = sim.p, say = (s) => { if (bad.length < 6 && !bad.includes(s)) bad.push(s); };
  if (!fin(p.x) || !fin(p.y) || !fin(p.vx) || !fin(p.vy)) say('a number of the thief is not finite');
  if (!fin(sim.st.th) || !fin(sim.st.om)) say('the stack lean is not finite');
  if (p.x < 5.9 || p.x > 354.1) say(`the thief left the room (${p.x.toFixed(1)})`);
  if (p.y > 605 || p.y < 30) say(`the thief is out of the room vertically (${p.y.toFixed(1)})`);
  if (p.on && p.on !== 'rope') { const ty = sim.top(p.on, p.x); if (ty === null || Math.abs(ty - p.y) > 0.5) say(`standing on ${p.on} but not on it`); }
  if (p.x + T.K.PW / 2 > T.giantLeft(p.y - 10) + 0.5) say('the thief is inside the giant');
  const ids = new Set(); for (const it of sim.st.items) { if (ids.has(it.id)) say('an item is in the stack twice'); ids.add(it.id); }
  for (const L of sim.loose) {
    if (!fin(L.x) || !fin(L.y)) say('a loose item position is not finite');
    if (sim.inStack(L.id) && L.rest) say(`${L.id} is in the stack and lying about`);
    if (L.rest && !L.broken && !sim.inStack(L.id)) { const l = T.LEDGE[L.on]; if (!l || Math.abs(l.y - L.y) > 0.5 || L.x < l.x0 - 0.5 || L.x > l.x1 + 0.5) say(`${L.id} rests off its ledge`); }
    if (!L.rest && !L.broken && !sim.inStack(L.id) && L.y > 700) say(`${L.id} fell out of the room`);
  }
  if (sim.z < 0) say('the meter went below zero');
}

for (const name of names) {
  let wins = 0, esc = 0, caught = 0, haul = 0, secs = 0, took = 0, fell = 0, smash = 0, lamp = 0, bonk = 0, timeouts = 0, maxSt = 0; const bad = [], ends = {}, woke = {};
  for (let r = 0; r < runs; r++) {
    const seed = off + r * 7919 + 17, sim = new T.Sim(T.mulberry(seed));
    const bot = name === 'idle' ? () => ({ move: 0, jump: false, drop: false }) : name === 'wild' ? T.makeWild(sim, T.mulberry(seed + 5)) : T.makeBot(sim, T.BOTS[name], T.mulberry(seed + 5));
    let f = 0, nextT = 0;
    while (!sim.over && f < 60 * 240) {
      const i = bot(); sim.input(i.move, i.jump, i.drop); sim.step(1 / 60); check(sim, bad); f++;
      if (trace && r === 0 && sim.t >= nextT) { nextT += 1; const p = sim.p; console.log(`${name} t=${sim.t.toFixed(0).padStart(3)} on=${String(p.on).padEnd(6)} x=${p.x.toFixed(0).padStart(3)} carry=[${sim.st.items.map((i) => i.id).join(',')}] lean=${sim.st.th.toFixed(2)} meter=${sim.meter().toFixed(0)}${sim.awake ? ' AWAKE' : ''}`); }
    }
    if (!sim.over) timeouts++;
    if (sim.won) wins++;
    if (sim.escaped) { esc++; haul += sim.haul; secs += sim.t; }
    if (sim.caught) caught++;
    if (sim.wokeBy) woke[sim.wokeBy] = (woke[sim.wokeBy] || 0) + 1;
    took += sim.took; fell += sim.fell; smash += sim.smashed; lamp += sim.beamHits; bonk += sim.bonks; maxSt = Math.max(maxSt, sim.maxStack);
    const e = sim.escaped ? `out(${sim.haul})` : sim.caught ? 'caught' : 'never ended'; ends[e] = (ends[e] || 0) + 1;
  }
  const pct = (a) => `${Math.round(a * 100 / runs)}%`.padStart(4);
  console.log(`${name.padEnd(9)} win ${pct(wins)}  out ${pct(esc)}  caught ${pct(caught)}  haul ${(esc ? haul / esc : 0).toFixed(0).padStart(3)}  secs ${(esc ? secs / esc : 0).toFixed(0).padStart(3)}  took ${(took / runs).toFixed(1)}  fell ${(fell / runs).toFixed(1)}  smash ${(smash / runs).toFixed(2)}  lamp ${(lamp / runs).toFixed(2)}  bonk ${(bonk / runs).toFixed(2)}  max ${maxSt}  woke by ${JSON.stringify(woke)}`);
  console.log(`          ends ${JSON.stringify(ends)}${timeouts ? '  TIMEOUTS ' + timeouts : ''}${bad.length ? '\n          RULE ERRORS: ' + bad.join(' | ') : ''}`);
}
