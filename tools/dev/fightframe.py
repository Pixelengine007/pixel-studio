# Fist Fight: is anything of the men drawn off the screen or under the interface? Whole fights with the real rules, every frame
# drawn, 300 frames after the end so the replay is in; each man's head, fists and feet from the test hook (window.__ffTrack).
# usage: python3 tools/dev/fightframe.py <policy,policy> <runs>     (the page is 360 x 640: bars on top to y 46, since version 14 the guard bars and the YOU and HIM labels to y 54; buttons from y 566)
#   LEVEL=3 in front runs fight 3 (the test players start in fight 1 otherwise).
import os, sys, collections
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); errors = []
JS = """(pol) => { const S = window.__studio, A = S.api; window.__ffTrack = []; S.setInput({}); S.step(1);
  const draw = () => { const sc = S.game.scene.scenes[0], m = S.mode; S.mode = 'play'; sc.draw(); S.mode = m; };
  let f = 0; while (A.status().state === 'playing' && f < 9000) { S.setInput(A.policies[pol](null, f)); S.step(1); f++; draw(); }
  for (let k = 0; k < 300; k++) { S.setInput({}); S.step(1); draw(); }
  return window.__ffTrack.map((q) => q.replay ? ['replay ' + Math.round(q.u - q.ko) + ' w ' + q.w.toFixed(2), q.Z, q.me, q.him] : [q.P.st + '/' + q.E.st, q.Z, q.P.r, q.E.r]); }"""
J = {'head': 13, 'fistN': 6, 'fistF': 6, 'aN': 4, 'aF': 4}
out = collections.Counter(); worst = {}; frames = collections.Counter()
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        for k in range(1, runs + 1):
            page = open_game(b, base, 'fist-fight', 'bot', (k * 7919 + 104729) % 1000003, errors, 'level=' + os.environ.get('LEVEL', '1')); tr = page.evaluate(JS, pol); page.close()
            for st, Z, me, him in tr:
                kind = 'replay' if st.startswith('replay') else 'play'; frames[kind] += 1
                for who, r in (('you', me), ('him', him)):
                    if not r: continue
                    for j, rad in J.items():
                        x, y = r[j]; m = rad * Z
                        side = 'left edge' if x - m < 0 else 'right edge' if x + m > 360 else None
                        top = 'the bars at the top' if (y - m < 54 and j == 'head') else None
                        for where in (side, top):
                            if where:
                                key = (kind, who, j, where); out[key] += 1
                                over = max(0 - (x - m), (x + m) - 360) if where.endswith('edge') else 54 - (y - m)
                                if over > worst.get(key, (0, ''))[0]: worst[key] = (round(over, 1), st)
        print(f'{pol:10s} {runs} fights')
    b.close()
print('page errors', sorted(set(errors))[:4], '| frames', dict(frames))
print('\nparts of a man drawn past the screen (frames; furthest past, px; states):')
for key, v in out.most_common(30): print('  ', key, v, worst[key])
