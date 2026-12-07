# Test players on the fist fight: python3 fight.py <policy,policy> <runs> [level]   (env OFF = another family of seeds)
# Every run starts again under our own stepping. Every frame is checked for bad numbers and impossible states.
import sys, os
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); level = sys.argv[3] if len(sys.argv) > 3 else '1'
RUN = """(pol) => {
  const S = window.__studio; S.api.reset(S.seed); S.setInput({ down: false }); S.step(1);
  const sc = S.game.scene.scenes[0], A = S.api, bad = []; let f = 0;
  const r = S.rng(S.seed * 7919 + 13);
  const basic = { idle: () => ({ down: false }), hold: () => ({ down: true }), spam: (o, f) => ({ down: f % 2 === 0 }), random: () => ({ down: r() < 0.08, left: r() < 0.3, right: r() < 0.3 }),
    mashguard: (o, f) => ({ left: true, punch: f % 12 === 0 }), slowmash: (o, f) => ({ punch: f % 40 === 0, left: true }),
    wild: (o, f) => { const m = Math.floor(f / (80 + S.seed % 70)) % 4; return { left: m === 0 ? true : m === 1 ? false : m === 2 ? Math.floor(f / (9 + S.seed % 17)) % 2 === 0 : r() < 0.5, punch: r() < [0.008, 0.004, 0.03, 0.2][m] }; } };
  const ST = ['guard', 'punch', 'recoil', 'hit', 'stun', 'reel', 'windup', 'swing', 'floored', 'ko', 'win'];
  let was = null;
  while (A.status().state === 'playing' && f < 60 * 240) {
    const inp = (basic[pol] || A.policies[pol])(A.observe(), f); S.setInput(inp); S.step(1); f++;
    const P = sc.p, E = sc.e;
    if (was) {
      if (P.hp > was.php || E.hp > was.ehp) bad.push('health went up');
      if (E.hp < was.ehp && (was.est === 'guard' || was.est === 'punch' || was.est === 'reel' || was.est === 'swing')) bad.push('he was hurt while ' + was.est);
      if (P.hp < was.php && was.pst === 'guard' && was.block && was.est === 'punch' && (inp.left || inp.block) && !inp.punch && !inp.down) bad.push('a quick punch went through your guard');
      if (P.hp < was.php && E.st !== 'punch' && E.st !== 'swing' && E.st !== 'recoil' && E.st !== 'win' && E.st !== 'guard') bad.push('you were hurt while he was ' + E.st);
    }
    was = { php: P.hp, ehp: E.hp, pst: P.st, est: E.st, block: P.block };
    if (!isFinite(P.x + P.vx + E.x + E.vx + P.hp + E.hp + sc.t + sc.mid + P.t + E.t)) bad.push('NaN');
    if (ST.indexOf(P.st) < 0 || ST.indexOf(E.st) < 0) bad.push('state ' + P.st + '/' + E.st);
    if (Math.abs(P.x) > 80 || Math.abs(E.x) > 80) bad.push('pushed far ' + P.x.toFixed(0) + ' ' + E.x.toFixed(0));
    if (sc.fx.length > 30) bad.push('fx grow');
    if (P.block && P.st !== 'guard') bad.push('guard up while ' + P.st);
    if (bad.length > 5) break;
  }
  return { state: A.status().state, t: +sc.t.toFixed(1), hp: sc.p.hp, ehp: sc.e.hp, blocks: sc.blocks, bounced: sc.bounced, cuts: sc.cuts, broken: sc.broken, bad: bad.slice(0, 3) };
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        res = []
        for seed in [(k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003 for k in range(1, runs + 1)]:
            page = open_game(b, base, 'fist-fight', 'bot', seed, errors, 'level=' + level); res.append(page.evaluate(RUN, pol)); page.close()
        won = [r for r in res if r['state'] == 'won']; ts = sorted(r['t'] for r in res); hp = sorted(r['hp'] for r in won) or [0]
        med = lambda k: sorted(r[k] for r in res)[len(res) // 2]
        print(f"{pol:10s} won {len(won):3d}/{runs}  time {ts[0]}-{ts[len(ts)//2]}-{ts[-1]}s  health left in wins {hp[0]}-{hp[len(hp)//2]}-{hp[-1]}  his health left (median) {med('ehp')}  blocks {med('blocks')} bounced {med('bounced')} cut off {med('cuts')} guard broken {med('broken')}  other: {set(r['state'] for r in res) - {'won'}}  bad: {[r['bad'] for r in res if r['bad']][:2]}")
    b.close()
print('errors', sorted(set(errors))[:5])
