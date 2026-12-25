// Undertow (grey toy): the rules under node, played by test players. No browser.
// Usage:  node tools/dev/ut.js [players] [runs] [ships, e.g. 1,2,3]        OFF=1000 in front for other seeds, GAME=folder for a copy
//   players: idle, wild (a scribbling thumb), person60, person40, person25 (react that many hundredths of a second late), intended
// It prints, per ship and player: ships pulled under, the mean score, seconds of a won hunt, sailors eaten, cuts, arm lost to cuts,
// harpoons dodged at the last moment, the longest the thumb was up, and how the lost hunts ended. The rules are checked on every frame.
const path = require('path');
const U = require(path.join(__dirname, '..', '..', 'games', process.env.GAME || 'toy-undertow', 'game.js'));
const names = (process.argv[2] || 'idle,wild,novice,person60,person40,person25,intended').split(',');
const runs = parseInt(process.argv[3] || '20', 10), ships = (process.argv[4] || '1,2,3').split(',').map(Number), off = parseInt(process.env.OFF || '0', 10);
const K = U.K, fin = Number.isFinite;

function check(sim, bad) {
  const a = sim.arm, say = (s) => { if (bad.length < 6 && !bad.includes(s)) bad.push(s); };
  if (!fin(a.x) || !fin(a.y) || !fin(a.len) || !fin(a.tx) || !fin(a.ty)) say('a number of the arm is not finite');
  if (a.trail.length && sim.used() > a.len + 1.5) say(`more arm out (${sim.used().toFixed(1)}) than there is (${a.len.toFixed(1)})`);
  if (a.x < 5.9 || a.x > 354.1 || a.y < 23.9 || a.y > 632.1) say(`the tip left the field (${a.x.toFixed(0)}, ${a.y.toFixed(0)})`);
  if (a.trail.length && a.y > K.SEA + 0.01) say('arm laid above water while the tip is under');
  if (!a.trail.length && a.y < K.SEA) say('the tip is above water without an arm laid');
  if (a.held.length > K.HOLD) say('holds more than it can');
  if (!a.trail.length && a.held.length) say('holds a sailor under water');
  if (a.wrap && !a.trail.length) say('coils without an arm');
  if (sim.port < 0 || sim.port > 1.0001) say('port out of range');
  for (const c of sim.crew) if (!fin(c.x) || !fin(c.y)) say('a crew position is not finite');
  for (const c of sim.crew) if ((c.state === 'walk' || c.state === 'post') && c.kind === 'sailor' && (c.x < sim.lv.dl || c.x > sim.lv.dr)) say('a sailor walks off the deck');
}

for (const ship of ships) {
  const lv = U.LEVELS[ship - 1], probe = new U.Sim(ship - 1, U.mulberry(1));
  console.log(`== ship ${ship}: ${lv.name}   arm ${lv.len}, needs ${probe.need.toFixed(0)} for ${lv.coils} coils, ${lv.crew} sailors + ${lv.guards.length} harpooner(s), ${lv.port} s to port`);
  console.log('player     under  score   secs  eaten  cuts  lost  close  thumb-up  ends');
  for (const name of names) {
    let wins = 0, score = 0, secs = 0, eaten = 0, cuts = 0, lostArm = 0, close = 0, up = 0; const bad = [], ends = {};
    for (let r = 0; r < runs; r++) {
      const seed = off + r * 7919 + ship * 131 + 1, sim = new U.Sim(ship - 1, U.mulberry(seed));
      const bot = name === 'idle' ? () => ({ down: false, x: 0, y: 0 }) : name === 'wild' ? U.makeWild(sim, U.mulberry(seed + 5)) : U.makeBot(sim, U.BOTS[name], U.mulberry(seed + 5));
      let f = 0, idle = 0;
      while (!sim.over && f < 60 * 240) { const i = bot(); sim.input(i.down, i.x, i.y); sim.step(1 / 60); check(sim, bad); f++; idle = i.down ? 0 : idle + 1; if (idle > up) up = idle; }
      if (sim.won) { wins++; secs += sim.t; }
      const end = sim.won ? 'under' : sim.over ? `port(arm ${Math.round(sim.arm.len - 338)}/${Math.round(sim.need - 338)})` : 'never ended';
      ends[sim.won ? 'under' : sim.over ? 'port' : 'never ended'] = (ends[sim.won ? 'under' : sim.over ? 'port' : 'never ended'] || 0) + 1;
      if (process.env.SHOW && !sim.won) console.log(`   run ${r}: ${end}, ${sim.eaten} eaten, ${sim.cuts} cuts, t ${sim.t.toFixed(0)}`);
      score += sim.score(); eaten += sim.eaten; cuts += sim.cuts; lostArm += sim.lost; close += sim.close;
    }
    const m = (v, d) => (v / runs).toFixed(d === undefined ? 1 : d);
    console.log(`${name.padEnd(10)} ${String(wins).padStart(2)}/${String(runs).padEnd(3)} ${m(score, 0).padStart(5)}  ${(wins ? (secs / wins).toFixed(0) : '-').padStart(4)}  ${m(eaten).padStart(5)}  ${m(cuts).padStart(4)}  ${m(lostArm, 0).padStart(4)}  ${m(close).padStart(5)}  ${(up / 60).toFixed(1).padStart(7)}s  ${JSON.stringify(ends)}${bad.length ? '   BAD: ' + bad.join('; ') : ''}`);
  }
}
