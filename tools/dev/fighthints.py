# Fist Fight: the words on screen during a fight, for a newcomer (fresh page each fight, so every hint line is still new).
# Which hint lines and callouts show, for how long, which are cut short, and what they cover: each other, the men's heads,
# the hits count. Test mode with the hint lines switched on (window.__ffHints), picture drawn every frame.
# usage: python3 tools/dev/fighthints.py <policy,policy> <runs>
#   LEVEL=3 in front runs fight 3 (the test players start in fight 1 otherwise).
import os, sys, collections
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2]); errors = []
JS = """(pol) => { const S = window.__studio, A = S.api; window.__ffHints = true; S.api.reset(S.seed); S.step(1);
  const draw = () => { const sc = S.game.scene.scenes[0], m = S.mode; S.mode = 'play'; sc.draw(); S.mode = m; };
  const out = []; let f = 0; S.setInput({}); S.step(1);
  while (A.status().state === 'playing' && f < 9000) { S.setInput(S.api.policies[pol](null, f)); S.step(1); f++; draw();
    const sc = S.game.scene.scenes[0], rs = window.FFPixel.memory(), Z = rs.Z || 2;
    out.push([sc.t, sc.msg ? sc.msg.text : '', sc.count >= 2 && sc.t - sc.countT < 0.7 ? sc.count : 0, rs.calls.map((c) => [c.text, rs.clock - c.at, c.who]),
      rs.me ? rs.me.top : null, rs.him ? rs.him.top : null, rs.me ? rs.me.head : null, rs.him ? rs.him.head : null, sc.note && sc.t - sc.note.t < 0.5 ? sc.t - sc.note.t : -1]); }
  return out; }"""
shown = collections.defaultdict(list); cut = collections.Counter(); calls = collections.Counter(); over = collections.Counter(); frames = 0
def rect_text(cx, y, s, k): w = len(s) * 6 * k; return (cx - w / 2, y, cx + w / 2, y + 7 * k)
def hit(a, b): return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]
def circ(c, r): return (c[0] - r, c[1] - r, c[0] + r, c[1] + r)
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for pol in pols:
        for k in range(1, runs + 1):
            page = open_game(b, base, 'fist-fight', 'bot', (k * 7919 + 104729) % 1000003, errors, 'level=' + os.environ.get('LEVEL', '1'))
            page.evaluate("() => { window.__ffHints = true; }"); tr = page.evaluate(JS, pol); page.close(); frames += len(tr)
            cur, since = '', 0
            for i, (t, msg, cnt, cl, mt, ht, mh, hh, miss) in enumerate(tr):
                if msg != cur:
                    if cur: shown[cur].append(t - since); (cut.update([cur]) if t - since < 1 / 3 else None)
                    cur, since = msg, t
                band = None
                if msg:
                    ls = msg.split('|'); w = max(len(l) for l in ls) * 12 + 14; band = (180 - w / 2, 130, 180 + w / 2, 130 + len(ls) * 18 + 8)
                hits = (8, 58, 8 + len(f'{cnt} HITS') * 24, 86) if cnt else None      # under your bar, top left (version 11; lower since version 14)
                crs = []
                for text, age, who in cl:
                    if msg: continue      # (since version 14 callouts step aside while a hint line is up)
                    calls[text] += 1; top = ht if who else mt
                    if not top: continue
                    kk = 4 if age < 0.08 and len(text) <= 8 else 3; half = len(text) * 3 * kk; cx = min(max(top[0], half + 4), 360 - half - 4)
                    crs.append((text, rect_text(cx, top[1] - 50 - kk * 4 - age * 16, text, kk)))
                heads = [circ(h, 26) for h in (mh, hh) if h]
                if miss >= 0 and mt and ht: crs.append(('MISS', rect_text(min(max((mt[0] + ht[0]) / 2, 30), 330), min(mt[1], ht[1]) - 18 - miss / 0.5 * 8, 'MISS', 2)))
                if band:
                    if any(hit(band, h) for h in heads): over['hint line over a head (' + msg.replace('|', ' / ') + ')'] += 1
                    for text, r in crs:
                        if hit(band, r): over['hint line and ' + text] += 1
                    if hits and hit(band, hits): over['hint line and the hits count'] += 1
                for text, r in crs:
                    if hits and hit(r, hits): over[text + ' and the hits count'] += 1
                    if any(hit(r, h) for h in heads): over[text + ' over a head'] += 1
                    if r[1] < 54: over[text + ' under the bars at the top'] += 1      # (the guard bars and YOU / HIM reach y 54 since version 14)
                for a in range(len(crs)):
                    for c in range(a + 1, len(crs)):
                        if hit(crs[a][1], crs[c][1]): over[crs[a][0] + ' and ' + crs[c][0]] += 1
            if cur: shown[cur].append(tr[-1][0] - since)
        print(f'{pol:10s} {runs} fights')
    b.close()
print('page errors', sorted(set(errors))[:4], '| frames', frames)
print('\nhint lines: how often, seconds on screen (shortest, median), cut short under 1/3 s')
for m, v in sorted(shown.items(), key=lambda x: -len(x[1])):
    v.sort(); print(f'  {m!r:58s} {len(v):3d}x  {v[0]:.2f} / {v[len(v) // 2]:.2f} s  cut short {cut[m]}')
print('\ncallouts (frames on screen):', dict(calls))
print('\nwords covering something (frames):'); [print(f'  {k}: {v}') for k, v in over.most_common()]
