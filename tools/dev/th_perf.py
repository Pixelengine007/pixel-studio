"""Top Heavy, chapter one: what a frame costs while a night is being played, at normal speed and on a processor slowed four times
(the studio's stand-in for a slow phone).

A test player plays; after 300 frames, 600 whole frames are timed (one game step with its draw). Reported: the median, the 90th and
99th percentile and the worst frame, the share of the rules and of the picture, and the picture by part (the page's ?prof=1 switch
fills window.THProf: the view copied, the far layer, his head, the room's moving things, loose things, the thief, marks, his hand,
words and strip, the colour pass, the canvas). Also how long the room takes to draw once.

Why played frames: the first version of this tool drew one still frame forty times. That came out a third too low (12 ms where play
costs 17 to 20): the same frame again and again keeps everything warm and never moves the view.

Usage: python3 tools/dev/th_perf.py [game [player [seed]]]      (default: top-heavy person 2; the numbers swing by a quarter from
run to run on this machine, so compare two builds by running them alternately, twice each)
"""
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo

game = sys.argv[1] if len(sys.argv) > 1 else 'top-heavy'
player = sys.argv[2] if len(sys.argv) > 2 else 'person'
seed = int(sys.argv[3]) if len(sys.argv) > 3 else 2
JS = """([player, seed]) => { const S = window.__studio; S.api.reset(seed); S.step(1); for (let k = 0; k < 300; k++) { S.setInput(S.api.policies[player]()); S.step(1); }
  const sc = S.api.scene(), sim = S.api.sim(), T = { draw: 0, sim: 0 }, d0 = sc.draw.bind(sc), s0 = sim.step.bind(sim), out = [];
  sc.draw = () => { const a = performance.now(); d0(); T.draw += performance.now() - a; };
  sim.step = (dt, c) => { const a = performance.now(); s0(dt, c); T.sim += performance.now() - a; };
  if (window.THProf) for (const k in window.THProf) delete window.THProf[k];
  const N = 600; for (let k = 0; k < N; k++) { S.setInput(S.api.policies[player]()); const a = performance.now(); S.step(1); out.push(performance.now() - a); }
  out.sort((a, b) => a - b);
  return { median: out[N >> 1], p90: out[Math.floor(N * 0.9)], p99: out[Math.floor(N * 0.99)], worst: out[N - 1], rules: T.sim / N, picture: T.draw / N,
    parts: window.THProf ? Object.entries(window.THProf).map(([k, v]) => k + ' ' + (v / N).toFixed(2)).join('  ') : '', built: window.THPixel && window.THPixel.built }; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for rate in (1, 4):
        page = b.new_page(viewport={'width': 390, 'height': 844}); cdp = page.context.new_cdp_session(page)
        cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
        page.goto(f'{base}/games/{game}/index.html?mode=clip&seed={seed}&prof=1'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=60000)
        page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }")
        r = page.evaluate(JS, [player, seed])
        print(f"{game} cpu x{rate}: a whole frame median {r['median']:.1f} ms, 90th {r['p90']:.1f}, 99th {r['p99']:.1f}, worst {r['worst']:.1f} | the rules {r['rules']:.2f}, the picture {r['picture']:.1f}"
              + (f" | the room drawn once in {r['built']:.0f} ms" if r['built'] else ''))
        if r['parts']: print('   the picture by part:', r['parts'])
        page.close()
    b.close()
