// Top Heavy: proves that chapter one (games/top-heavy) plays by exactly the grey toy's rules (games/toy-top-heavy).
// Usage: node tools/dev/th_same.js [runs]   Every test player, every seed: both Sims get the same inputs every frame; the state of the
// thief, the stack, every loose thing, the meter and the hand must be the same to the last bit on every frame, and so must the events.
const path = require('path');
const A = require(path.join(__dirname, '..', '..', 'games', 'toy-top-heavy', 'game.js'));
const B = require(path.join(__dirname, '..', '..', 'games', 'top-heavy', 'game.js'));
const runs = parseInt(process.argv[2] || '30', 10);
const players = ['idle', 'wild', 'novice', 'greedy', 'thumb', 'banker', 'person', 'intended'];
const snap = (s) => JSON.stringify([s.t, s.p, s.st.items, s.st.th, s.st.om, s.loose, s.rope, s.z, s.awake, s.hand, s.over, s.haul, s.ev]);
let frames = 0, diff = 0, first = null, hunts = 0;
for (const name of players) for (let r = 0; r < runs; r++) {
  const seed = r * 7919 + 17 + 31337;
  const sa = new A.Sim(A.mulberry(seed)), sb = new B.Sim(B.mulberry(seed));
  const bot = name === 'idle' ? () => ({ move: 0, jump: false, drop: false }) : name === 'wild' ? A.makeWild(sa, A.mulberry(seed + 5)) : A.makeBot(sa, A.BOTS[name], A.mulberry(seed + 5));
  let f = 0; hunts++;
  while (!(sa.over && sa.endT > 1) && f < 60 * 200) {
    const i = bot(); sa.input(i.move, i.jump, i.drop); sb.input(i.move, i.jump, i.drop); sa.step(1 / 60); sb.step(1 / 60); f++; frames++;
    if (snap(sa) !== snap(sb)) { diff++; if (!first) first = `${name} seed ${seed} frame ${f}`; break; }
    sa.ev.length = 0; sb.ev.length = 0;
  }
}
console.log(`${hunts} nights, ${frames} frames compared, ${diff} differ${first ? ' (first: ' + first + ')' : ''}`);
process.exit(diff ? 1 : 0);
