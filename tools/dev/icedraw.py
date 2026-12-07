# Error hunt in the drawing code of the thin-ice toy. The test players normally run without drawing, so a mistake in a rarely used
# branch of draw() would only show on a real phone. Here every frame of whole runs is drawn, and the end screen for two seconds after.
# python3 icedraw.py <policy,policy> <runs>
import sys, collections
sys.path.insert(0, '/home/claude/pixel-studio/tools')
import os
GAME = os.environ.get('ICE_GAME', 'toy-ice')      # ICE_GAME=thin-ice tests the real game: its rules and fields are the toy's
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); errors = []; seen = collections.Counter(); EVERY = int(os.environ.get('DRAW_EVERY', '1')); times = []
JS = """([pol, every]) => { const S = window.__studio, sc0 = S.game.scene.scenes[0], A = S.api; let f = 0, err = null, drawn = 0, ms = 0, worst = 0; const tags = {};
  const wild = (o, f) => { const a = Math.sin(f * 0.031 + S.seed) * 6.283, m = (Math.floor(f / 40) % 5 === 0) ? 0 : (Math.floor(f / 40) % 3 === 0 ? 1 : 0.45); return { mx: Math.cos(a) * m, my: Math.sin(a) * m - 0.25 * m, stamp: f % 131 === 0 }; };
  const draw = () => { if (f % every) return; const sc = S.game.scene.scenes[0], m = S.mode, t0 = performance.now(); S.mode = 'play'; try { sc.draw(); drawn++; const d = performance.now() - t0; ms += d; if (d > worst && drawn > 2) worst = d; } catch (e) { err = err || (String(e) + ' @' + sc.state + ' it ' + sc.it.state); } S.mode = m;
    tags[sc.state + '/' + sc.it.state] = 1; if (sc.msg) tags['msg ' + sc.msg.str] = 1; if (sc.pops.length) tags.pop = 1; if (sc.p.crack > 0) tags.crack = 1; if (sc.holes.some((h) => h.own)) tags.ownhole = 1; if (sc.tip) tags['tip ' + sc.tip] = 1; };
  while (A.status().state === 'playing' && f < 6000) { S.setInput((pol === 'wild' ? wild : pol === 'idle' ? (() => ({ mx: 0, my: 0, stamp: false })) : A.policies[pol])(null, f)); S.step(1); f++; draw(); }
  for (let k = 0; k < 120; k++) { S.setInput({ down: false }); S.step(1); f++; draw(); }
  return { err, drawn, ms: ms / Math.max(1, drawn), worst, state: A.status().state, tags: Object.keys(tags), ctx: !!S.game.context }; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        n = 0
        for k in range(1, runs + 1):
            page = open_game(b, base, GAME, 'bot', (k * 7919 + 104729) % 1000003, errors); r = page.evaluate(JS, [pol, EVERY]); page.close(); times.append((r['ms'], r['worst']))
            n += r['drawn']
            for t in r['tags']: seen[t] += 1
            if r['err'] or not r['ctx']: print('  ERROR', pol, k, r['err'], 'context', r['ctx'])
        print(f'{pol:10s} {runs} runs, {n} frames drawn')
    b.close()
print('page errors', sorted(set(errors))[:5])
print('milliseconds per drawn frame: average %.1f, worst single frame after the first two %.1f' % (sum(t[0] for t in times) / len(times), max(t[1] for t in times)))
print('branches reached:'); [print('  ', v, k) for k, v in sorted(seen.items())]
