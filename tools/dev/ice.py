# Test players on the thin-ice toy: python3 ice.py <policy,policy> <runs>   (env OFF = another family of seeds)
# Every frame is checked: you are never inside a hole or off the lake, and no number goes bad.
import sys, os
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); game = sys.argv[3] if len(sys.argv) > 3 else 'toy-ice'
RUN = """(pol) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api, bad = []; let f = 0, wa = 0, wm = 0;
  const wild = (o, f) => { if (f % 24 === 0) { wa = (Math.sin(f * 12.9898 + S.seed) * 43758.5453) % 6.283; wm = (Math.abs(Math.sin(f * 78.233 + S.seed) * 43758.5453) % 1) < 0.2 ? 0 : (Math.abs(Math.sin(f * 39.3) * 9999) % 1) < 0.5 ? 1 : 0.45; } return { mx: Math.cos(wa) * wm, my: Math.sin(wa) * wm - 0.2 * wm, stamp: f % 97 === 0 }; };
  const basic = { idle: () => ({ down: false }), hold: () => ({ down: true }), spam: (o, f) => ({ down: f % 2 === 0 }), wild };
  while (A.status().state === 'playing' && f < 60 * 200) {
    S.setInput((basic[pol] || A.policies[pol])(A.observe(), f)); S.step(1); f++;
    const P = sc.p, it = sc.it;
    if (!isFinite(P.x + P.y + P.vx + P.vy + it.x + it.y + sc.warm + sc.cam)) bad.push('NaN');
    if (P.x < 25.9 || P.x > 334.1 || P.y < 39.9 || P.y > 1786.1) bad.push('off the lake ' + P.x.toFixed(1) + ',' + P.y.toFixed(1));
    if (sc.state === 'playing' && sc.holes.some((h) => Math.hypot(h.x - P.x, h.y - P.y) < h.r + 4)) bad.push('in a hole');
    if (sc.holes.some((h) => !h.own && sc.onLand(h.x, h.y))) bad.push('hole on land');
    if (it.x < 20 || it.x > 340 || it.y < 76 || it.y > 1740) bad.push('it off the ice');
    if (bad.length > 5) break;
  }
  return { state: A.status().state, why: sc.why, t: +sc.t.toFixed(1), y: Math.round(sc.p.y), strikes: sc.strikes, near: sc.near, stamps: sc.stamps, bad: bad.slice(0, 3) };
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        res = []
        for seed in [(k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003 for k in range(1, runs + 1)]:
            page = open_game(b, base, game, 'bot', seed, errors); res.append(page.evaluate(RUN, pol)); page.close()
        won = [r for r in res if r['state'] == 'won']; ts = sorted(r['t'] for r in won); why = {}
        for r in res:
            if r['state'] != 'won': k = r['why'] or r['state']; why[k] = why.get(k, 0) + 1
        st = sorted(r['strikes'] for r in res)
        print(f"{pol:10s} won {len(won):3d}/{runs}  win time {ts[0] if ts else '-'}-{ts[len(ts)//2] if ts else '-'}-{ts[-1] if ts else '-'}s  strikes {st[0]}-{st[len(st)//2]}-{st[-1]}  lost: {why}  bad: {[r['bad'] for r in res if r['bad']][:2]}")
    b.close()
print('errors', sorted(set(errors))[:5])
