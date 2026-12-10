# Finds faults in the motion over whole fights, with the real rules and the picture drawn every frame:
#   pops (a joint that jumps further in one frame than any real move would), feet that slide while they stand on the floor,
#   and jumps of the view. Needs the test hook in pixel.js (window.__ffTrack).
# usage: python3 tools/dev/fightpop.py <policy,policy> <runs> [show]   (show: how many of the worst cases to print, default 8)
#   LEVEL=3 in front runs fight 3 (the test players start in fight 1 otherwise).
import sys, os, math, collections
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); SHOW = int(sys.argv[3]) if len(sys.argv) > 3 else 8; errors = []
JS = """(pol) => { const S = window.__studio; S.api.reset(S.seed); S.setInput({ down: false }); S.step(1); const A = S.api; window.__ffTrack = [];
  const r = S.rng(S.seed * 7919 + 13), basic = { idle: () => ({ down: false }), spam: (o, f) => ({ down: f % 2 === 0 }), random: () => ({ down: r() < 0.08, left: r() < 0.3 }) };
  const draw = () => { const sc = S.game.scene.scenes[0], m = S.mode; S.mode = 'play'; sc.draw(); S.mode = m; };
  let f = 0; while (A.status().state === 'playing' && f < 9000) { S.setInput((basic[pol] || A.policies[pol])(null, f)); S.step(1); f++; draw(); }
  for (let k = 0; k < 120; k++) { S.setInput({ down: false }); S.step(1); f++; draw(); }
  const J = ['head', 'fistN', 'fistF', 'aN', 'aF', 'hip'];
  return window.__ffTrack.filter((q) => !q.replay).map((q) => [q.T, q.Z, q.x0, q.Y, q.kick, q.clock].concat(      // play frames only (fightframe.py looks at the replay)
...[q.P, q.E].map((m) => [m.st, m.t, m.pos, m.X, m.q, m.walk, m.vel, m.step, m.r.rot].concat(...J.map((j) => m.r[j])) ))); }"""
J = ['head', 'fistN', 'fistF', 'aN', 'aF', 'hip']; LIM = {'head': 7, 'hip': 7, 'aN': 7, 'aF': 7, 'fistN': 26, 'fistF': 26}
pops, slides, cams = [], [], []; slide_total = collections.Counter(); frames = 0
def man(row, k):
    b = 6 + k * 21; st, t, pos, X, q, walk, vel, step, rot = row[b:b + 9]; js = {J[i]: row[b + 9 + i * 2: b + 11 + i * 2] for i in range(6)}
    return dict(st=st, t=t, pos=pos, X=X, q=q, walk=walk, vel=vel, step=step, rot=rot, js=js)
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        for k in range(1, runs + 1):
            seed = (k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003
            page = open_game(b, base, 'fist-fight', 'bot', seed, errors, 'level=' + os.environ.get('LEVEL', '1')); tr = page.evaluate(JS, pol); page.close(); frames += len(tr)
            for i in range(1, len(tr)):
                a, c = tr[i - 1], tr[i]; Za, Zc = a[1], c[1]
                if c[0] == a[0]: continue      # the rules did not move (a hit's freeze): only the shake moves
                if c[5] - a[5] > 0.025: continue      # frames in between were not noted (the impact frames): no pair
                zb = (c[1] - c[4]) - (a[1] - a[4])
                if abs(zb) > 0.05 or abs(c[2] - a[2]) > 14: cams.append((max(abs(zb) * 200, abs(c[2] - a[2])), pol, k, i, 'zoom %+.3f floor-middle %+.1f px' % (zb, c[2] - a[2]), man(c, 0)['st'], man(c, 1)['st']))
                for n, who in ((0, 'you'), (1, 'him')):
                    ma, mc = man(a, n), man(c, n)
                    for j in J:
                        la = ((ma['js'][j][0] - ma['X']) / Za, (ma['js'][j][1] - a[3]) / Za); lc = ((mc['js'][j][0] - mc['X']) / Zc, (mc['js'][j][1] - c[3]) / Zc)
                        d = math.hypot(lc[0] - la[0], lc[1] - la[1])
                        if d > LIM[j]: pops.append((d / LIM[j], pol, k, i, who, j, round(d, 1), ma['st'] + ' %.2f' % ma['t'], mc['st'] + ' %.2f' % mc['t']))
                    for j in ('aN', 'aF'):      # a foot that stands on the floor in both frames should not move along it
                        ha, hc = (a[3] - ma['js'][j][1]) / Za, (c[3] - mc['js'][j][1]) / Zc
                        if ha < 7.6 and hc < 7.6 and abs(ma['rot']) < 0.1 and abs(mc['rot']) < 0.1:
                            wa, wc = ma['pos'] + (ma['js'][j][0] - ma['X']) / Za, mc['pos'] + (mc['js'][j][0] - mc['X']) / Zc      # X carries the shake too
                            d = abs(wc - wa); slide_total[(who, mc['st'])] += d
                            if d > 0.6: slides.append((d, pol, k, i, who, j, round(d, 2), mc['st'] + ' %.2f' % mc['t'], 'step %.2f walk %.0f vel %.0f' % (mc['step'], mc['walk'], mc['vel'])))
        print(f'{pol:10s} {runs} fights')
    b.close()
print('page errors', sorted(set(errors))[:5]); print('frames', frames)
print(f'\npops (a joint further in one frame than {LIM}): {len(pops)}')
grp = collections.Counter(); worst = {}
for x in pops:
    fa, fc = x[7].split()[0], x[8].split()[0]; key = (x[4], x[5], fa + ('>' + fc if fa != fc else ' (same state)')); grp[key] += 1; worst[key] = max(worst.get(key, 0), x[6])
print('  by man, joint and change of state (count, worst units):'); [print('    ', k, v, worst[k]) for k, v in grp.most_common(24)]
for x in sorted(pops, reverse=True)[:SHOW]: print('  ', x[1:])
print(f'\nfeet sliding on the floor (more than 0.6 units in a frame): {len(slides)}')
for x in sorted(slides, reverse=True)[:SHOW]: print('  ', x[1:])
print('  sliding in total, units, by state:', ', '.join(f'{w} {s} {v:.0f}' for (w, s), v in slide_total.most_common(10)))
print('\nview jumps (zoom more than 0.05 or the middle of the floor more than 14 px in a frame, the kick of a hit left out):', len(cams))
cg = collections.Counter((x[5], x[6]) for x in cams); print('  by state (you, him):', cg.most_common(8))
for x in sorted(cams, reverse=True)[:SHOW]: print('  ', x[1:])
if os.environ.get('CAMSTATE'): [print('   ', x[1:]) for x in cams if (x[5], x[6]) == tuple(os.environ['CAMSTATE'].split(','))][:12]
