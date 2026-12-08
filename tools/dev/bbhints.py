# Black Box chapter one: which teaching line a player actually sees, for how long, and when it first shows.
# Whole runs drawn frame by frame in clip mode (touch wording), the line on screen read each frame.
# usage: bbhints.py <policy> <runs>   (env OFF = another seed family)
import sys, os, collections
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
pol, runs = sys.argv[1], int(sys.argv[2]); OFF = int(os.environ.get('OFF', '0'))
RUN = """(pol) => { const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api, P = window.BBPixel; sc.touch = true;
  const f = A.policies[pol], seen = {}; let i = 0, called = -1, cur = '', run = 0, flashes = 0;
  while (sc.state === 'playing' && i < 60 * 60) { S.setInput(f(A.observe(), i)); S.step(1); i++; P.frame(sc, S.game.context);
    const h = P.cache().hint || ''; if (h !== cur) { if (cur && run < 20) flashes++; cur = h; run = 0; } run++; if (h) { const k = h.replace(/ROW \\d+/g, 'ROW n'); seen[k] = seen[k] || [sc.t, 0]; seen[k][1] += 1 / 60; }
    if (called < 0 && sc.called > 0) called = sc.t; }
  return { state: sc.state, t: sc.t, seen, called, flashes }; }"""
tot = collections.defaultdict(lambda: [0, 0.0, []]); res = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); ctx = b.new_context(viewport={'width': 360, 'height': 640})
    for k in range(1, runs + 1):
        seed = (k * 7919 + 104729 + OFF) % 1000003
        page = ctx.new_page(); page.goto(f'{base}/games/{os.environ.get("BB_GAME", "black-box")}/index.html?mode=clip&seed={seed}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
        page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
        r = page.evaluate(RUN, pol); res.append(r); page.close()
        for h, (t0, d) in r['seen'].items(): tot[h][0] += 1; tot[h][1] += d; tot[h][2].append(t0)
    b.close()
if os.environ.get("SEEDS"): print([(k + 1, r["state"][0], round(r["t"], 2)) for k, r in enumerate(res)])
print(f"lines on screen under 1/3 s: {sum(r['flashes'] for r in res)} in {runs} runs")
print(f"{pol}: {runs} runs, won {sum(r['state'] == 'won' for r in res)}, run length median {sorted(r['t'] for r in res)[runs // 2]:.1f} s, first call at median {sorted(r['called'] for r in res if r['called'] >= 0)[len([1 for r in res if r['called'] >= 0]) // 2] if any(r['called'] >= 0 for r in res) else '-'} s in {sum(r['called'] >= 0 for r in res)} runs")
for h, (n, d, ts) in sorted(tot.items(), key=lambda x: -x[1][0]):
    print(f"  in {n:3d} runs  {d / max(1, n):4.1f} s a run  first at {sorted(ts)[len(ts) // 2]:4.1f} s  | {h}")
