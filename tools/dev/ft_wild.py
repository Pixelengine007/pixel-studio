"""Floor Thirteen toy: many runs of test players and of wild random input, with the rules checked on every frame.
Usage: python3 tools/dev/ft_wild.py [policies] [runs] [offset] [game]     e.g.  ft_wild.py intended,naive,rough,wild 60 0 floor-thirteen
Policies: intended (reads the lamps), naive (answers the nearest bell), rough (full lever, brakes by the numbers), wild (random taps and drags).
Checks: car inside the shaft, speed within the limit, no bad numbers, at most two waiting and never two on one floor,
the other caller never on a floor a guest waits at or rides to, served/walked within their limits, the rider is a boarded guest.
"""
import sys, collections
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo

policies = (sys.argv[1] if len(sys.argv) > 1 else 'intended,naive,rough,wild').split(',')
runs = int(sys.argv[2]) if len(sys.argv) > 2 else 20
off = int(sys.argv[3]) if len(sys.argv) > 3 else 0
GAME = sys.argv[4] if len(sys.argv) > 4 else 'toy-thirteen'
MAXF = 200 * 60

EPISODE = r"""
([policy, maxFrames]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], RES = 2;
  const r = S.rng(S.seed * 7919 + 13);
  const fy = (f) => 580 - f * 40;
  // wild: a thumb that does random things: waits, taps, drags up or down at random speeds and lengths, sometimes past the lever's end, sometimes reversing
  let act = null;
  const wild = () => {
    if (!act || act.left <= 0) {
      const k = r();
      if (k < 0.3) act = { kind: 'idle', left: 6 + Math.floor(r() * 80) };
      else if (k < 0.5) act = { kind: 'tap', left: 1 + Math.floor(r() * 8) };
      else act = { kind: 'drag', left: 10 + Math.floor(r() * 180), y: 400, vy: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 6), flip: r() < 0.3 ? 20 + Math.floor(r() * 100) : -1 };
      if (act.kind !== 'idle') act.gap = 1 + Math.floor(r() * 10);
    }
    act.left -= 1;
    if (act.kind === 'idle') return { down: false, x: 180 * RES, y: 400 * RES };
    if (act.kind === 'tap') return { down: true, x: 180 * RES, y: 400 * RES };
    if (act.flip >= 0 && act.left === act.flip) act.vy = -act.vy;
    act.y += act.vy;
    return { down: true, x: 180 * RES, y: act.y * RES };
  };
  const pol = policy === 'wild' ? wild : S.api.policies[policy];
  const bad = [];
  const check = (f) => {
    const C = sc.car, w = sc.waiting(), it = sc.it;
    const note = (m) => { if (bad.length < 6) bad.push(`f${f} ${m}`); };
    if (!Number.isFinite(C.y) || !Number.isFinite(C.v)) note('bad number in the car');
    if (C.y < fy(12) - 0.01 || C.y > fy(0) + 0.01) note('car outside the shaft ' + C.y.toFixed(1));
    if (Math.abs(C.v) > 150.01) note('too fast ' + C.v.toFixed(1));
    if (w.length > 2) note('three waiting');
    if (new Set(w.map((g) => g.floor)).size !== w.length) note('two guests on one floor');
    if (it.ringing && (it.floor < 1 || it.floor > 12)) note('it on floor ' + it.floor);
    if (it.ringing && w.some((g) => g.floor === it.floor)) note('it on a guest floor ' + it.floor);
    if (it.ringing && sc.rider && sc.rider.dest === it.floor) note('it on the rider destination ' + it.floor);
    if (sc.served > 6 || sc.walked > 2) note('counts over the limit');
    if (sc.rider && (sc.rider.state !== 'ride' || !sc.guests.includes(sc.rider))) note('rider is not a boarded guest');
    sc.guests.forEach((g) => { if (!['wait', 'ride', 'done', 'gone'].includes(g.state)) note('guest state ' + g.state); if (g.dest === g.floor) note('guest destination is its own floor'); });
  };
  let f = 0, status = S.api.status();
  while (status.state === 'playing' && f < maxFrames) {
    S.setInput(pol(S.api.observe(), f));
    S.step(1); f += 1; check(f);
    status = S.api.status();
  }
  return { frames: f, state: f >= maxFrames && status.state === 'playing' ? 'timeout' : status.state, time: +status.time.toFixed(1), served: sc.served, walked: sc.walked, why: sc.why || '', bad, opens: sc.log.length };
}
"""

errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in policies:
        res = []
        for seed in range(1 + off, runs + 1 + off):
            page = open_game(b, base, GAME, 'bot', seed, errors)
            res.append(page.evaluate(EPISODE, [pol, MAXF])); page.close()
        wins = sum(x['state'] == 'won' for x in res)
        bad = [x for x in res if x['bad']]
        ends = collections.Counter((x['state'], x['why']) for x in res)
        times = sorted(x['time'] for x in res)
        print(f"{pol}: {wins}/{len(res)} won; time {times[0]}..{times[-1]} (median {times[len(times)//2]}); served avg {sum(x['served'] for x in res)/len(res):.1f}; rule violations in {len(bad)} runs")
        for k, n in ends.most_common(): print(f"   {n:>3}  {k[0]} {k[1]}")
        for x in bad[:3]: print('   BAD', x['bad'])
    b.close()
print('page errors', errors[:4] or 'none')
