# Times the same fight drawn by several versions of pixel.js, alternating them so machine load hits all alike.
# usage: python3 tools/dev/fighttime.py a.js b.js [c.js ...]  (the same fight, 1500 frames, policy intended, 3 rounds; prints the median)
# The game's own pixel.js is put back afterwards. Use it to compare speed changes; fightab.py proves the picture is the same.
import sys, shutil, statistics
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
paths = sys.argv[1:]; target = '/home/claude/pixel-studio/games/fist-fight/pixel.js'; keep = open(target).read()
JS = """(N) => { const S = window.__studio; S.api.reset(S.seed); S.setInput({}); S.step(1); const A = S.api; let f = 0, ms = 0; const t = [];
  while (f < N) { S.setInput(A.status().state === 'playing' ? A.policies.intended(null, f) : {}); S.step(1); f++; const sc = S.game.scene.scenes[0], m = S.mode; S.mode = 'play'; const t0 = performance.now(); sc.draw(); const d = performance.now() - t0; S.mode = m; if (f > 30) t.push(d); }
  t.sort((a, b) => a - b); return [t.reduce((a, b) => a + b, 0) / t.length, t[Math.floor(t.length * 0.95)]]; }"""
res = {p: [] for p in paths}
try:
    for rnd in range(3):
        for path in paths:
            shutil.copy(path, target); errors = []
            with serve_repo() as base, sync_playwright() as p:
                b = launch(p); page = open_game(b, base, 'fist-fight', 'bot', 104729, errors); res[path].append(page.evaluate('(N) => (' + JS + ')(N)', 1500)); b.close()
            if errors: print('errors', path, errors[:3])
finally:
    open(target, 'w').write(keep)
for p in paths:
    print('%-50s mean %.2f ms (runs %s), p95 %.2f' % (p.split('/')[-1], statistics.median(r[0] for r in res[p]), ' '.join('%.2f' % r[0] for r in res[p]), statistics.median(r[1] for r in res[p])))
