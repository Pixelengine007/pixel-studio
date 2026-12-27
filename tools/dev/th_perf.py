"""Top Heavy, chapter one: the time one frame of the picture takes at five moments of a night, split by part (the room and its light
copied, the far layer, his head, the things, the thief, his hand, words, the colour pass), and how long the room takes to draw once.
At normal speed and on a processor slowed four times (the studio's stand-in for a slow phone).
Usage: python3 tools/dev/th_perf.py [W H]      (default 390 844). The page's ?prof=1 switch fills window.THProf.
"""
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
MOMENTS = [('start', 'intended', 's.t > 0.1'), ('table by his face', 'intended', "s.p.on === 'table' && s.p.x > 205"), ('high shelf', 'intended', "s.p.on === 'high'"), ('left shelves', 'intended', "s.p.y < 400 && s.p.x < 90 && s.p.on"), ('awake, hand', 'greedy', "s.hand && s.hand.st === 'wind'")]
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for rate in (1, 4):
        page = b.new_page(viewport={'width': W, 'height': H}); cdp = page.context.new_cdp_session(page)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
        page.goto(f'{base}/games/top-heavy/index.html?mode=clip&seed=3&prof=1')
        page.wait_for_function('window.__studio && window.__studio.ready', timeout=60000)
        page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } window.__studio.step(1); }")
        print(f'cpu x{rate}: the room built in {page.evaluate("window.THPixel.built"):.0f} ms')
        for name, player, cond in MOMENTS:
            page.evaluate("() => window.__studio.api.reset(3)")
            ok = page.evaluate("""([player, cond]) => { const S = window.__studio, f = new Function('s', 'sc', 'return ' + cond); for (let k = 0; k < 60 * 150; k++) { const s = S.api.sim(); if (f(s, S.api.scene())) return true; S.setInput(S.api.policies[player]()); S.step(1); } return false; }""", [player, cond])
            ms = page.evaluate("""() => { const sc = window.__studio.api.scene(), ctx = sc.game.context; const out = []; for (const k in window.THProf) delete window.THProf[k];
              for (let i = 0; i < 40; i++) { const t0 = performance.now(); window.THPixel.frame(sc, ctx); out.push(performance.now() - t0); sc.clock += 1 / 60; }
              out.sort((a, b) => a - b); return [out[20], out[36], Object.entries(window.THProf).map(([k, v]) => k + ' ' + (v / 40).toFixed(2)).join('  ')]; }""")
            print(f'  {name:18s} {"" if ok else "(not reached) "}median {ms[0]:.1f} ms, 90th {ms[1]:.1f} ms   | {ms[2]}')
        page.close()
    b.close()
