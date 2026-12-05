import sys, os, json, collections
GAME = os.environ.get('HS_GAME', 'toy-hearsay')
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols = sys.argv[1].split(','); runs = int(sys.argv[2]); q = sys.argv[3] if len(sys.argv) > 3 else ''
errors=[]
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        res = collections.Counter(); wins = 0
        for seed in range(1, runs+1):
            page = open_game(b, base, GAME, 'bot', seed, errors, q)
            r = page.evaluate("""(pol) => { const S=window.__studio; const f=S.api.policies[pol]; let i=0; while(S.api.status().state==='playing' && i<60*240){ S.setInput(f(S.api.observe(),i)); S.step(1); i++; } const o=S.api.observe(); return [S.api.status().state, o.alive, o.night]; }""", pol)
            res[(r[0], r[1])] += 1; wins += r[0]=='won'
            page.close()
        print(pol, 'wins', wins, '/', runs, sorted(res.items()))
    b.close()
print(errors[:3])
