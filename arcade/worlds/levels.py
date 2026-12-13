"""Per-level difficulty of an Invented Worlds game: each level played on its own (fresh lives), by each test player.
Usage: python3 arcade/worlds/levels.py <slug> <players> [--runs 8] [--levels 1,2,3,4,5] [--seconds 120]
Prints per level and player: cleared/runs, median time to clear, lives lost on average."""
import sys, os, statistics
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'tools'))
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
a = sys.argv[1:]; slug, players = a[0], a[1].split(',')
runs = int(a[a.index('--runs') + 1]) if '--runs' in a else 8
levels = [int(v) for v in a[a.index('--levels') + 1].split(',')] if '--levels' in a else [1, 2, 3, 4, 5]
secs = float(a[a.index('--seconds') + 1]) if '--seconds' in a else 120
JS = """([pol, lv, maxF]) => { const S = window.__studio, P = S.api.policies[pol]; let f = 0, o = S.api.observe(); const L0 = o.lives;
  while (f < maxF) { o = S.api.observe(); if (o.level > lv || S.api.status().state !== 'playing') break; S.setInput(P(o, f)); S.step(1); f++; }
  o = S.api.observe(); const st = S.api.status().state; return { ok: o.level > lv || st === 'won', t: f / 60, lost: L0 - o.lives }; }"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    br = launch(p)
    for lv in levels:
        line = []
        for pl in players:
            res = []
            for seed in range(1, runs + 1):
                pg = open_game(br, base, slug, 'bot', seed, errors, f'level={lv}')
                res.append(pg.evaluate(JS, [pl, lv, int(secs * 60)])); pg.close()
            ok = [r for r in res if r['ok']]
            line.append(f"{pl} {len(ok)}/{runs} {statistics.median([r['t'] for r in ok]):.0f}s L-{statistics.mean([r['lost'] for r in res]):.1f}" if ok else f"{pl} 0/{runs} L-{statistics.mean([r['lost'] for r in res]):.1f}")
        print(f"level {lv}: " + " | ".join(line), flush=True)
    br.close()
print('errors', sorted(set(errors))[:4] if errors else 'none')
