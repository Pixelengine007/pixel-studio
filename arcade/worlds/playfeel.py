"""How a game plays, measured with its own test players: how busy the thumb is, how long it waits, what a level costs and pays.
Usage: python3 arcade/worlds/playfeel.py <slug> [levels, default 1,3,5] [seeds, default 1,2,3]
It prints a table and saves every run to /tmp/pf-<slug>.json.
A move is a press, a release or a change of direction of more than 12 px. The longest wait is the longest stretch without one.
The order test: on every level the mean scores must rise in this order: nothing, random, slow, average, perfect
(a tie within 2% of the perfect score counts as level). A fourth argument names the players to run, for a quick look."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo

slug = sys.argv[1]
levels = [int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '1,3,5').split(',')]
seeds = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '1,2,3').split(',')]
players = sys.argv[4].split(',') if len(sys.argv) > 4 else ['nothing', 'random', 'person60', 'person40', 'intended']
NAMES = {'nothing': 'nothing', 'random': 'random', 'person60': 'slow', 'person40': 'average', 'intended': 'perfect'}
RUN = """([pol, lv, maxF, seed]) => {
  const S = window.__studio; let z = (seed * 2654435761) >>> 0; const r = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; };
  const P = pol === 'nothing' ? (() => ({ down: false })) : pol === 'random' ? (() => (r() < 0.08 ? { down: true, x: 20 + r() * 320, y: 100 + r() * 500 } : { down: false })) : S.api.policies[pol]; if (!P) return { missing: true };
  let f = 0, o = S.api.observe(), st = S.api.status(); const L0 = o.lives, s0 = st.score;
  let lives = L0, presses = 0, down = 0, prev = false, last = 0, longest = 0, first = -1, px = 0, py = 0, changes = 0, cleared = false, rt = 0;
  const losses = [];
  while (f < maxF) {
    o = S.api.observe(); st = S.api.status();
    if (o.mode === 'clear' || st.state === 'won') { cleared = true; break; }
    if (st.state !== 'playing' || o.level !== lv) break;
    if (o.lives < lives) { losses.push(f); lives = o.lives; }
    rt = o.rt;
    const a = P(o, f) || { down: false }, d = !!a.down, ax = a.x === undefined ? px : a.x, ay = a.y === undefined ? py : a.y;
    const change = d !== prev || (d && (Math.abs(ax - px) > 12 || Math.abs(ay - py) > 12));
    if (d && !prev) { presses++; if (first < 0) first = f; }
    if (change) { changes++; longest = Math.max(longest, f - last); last = f; px = ax; py = ay; }
    if (d) down++; prev = d;
    S.setInput(a); S.step(1); f++;
  }
  longest = Math.max(longest, f - last); st = S.api.status(); o = S.api.observe();
  return { cleared, frames: f, rt, presses, changes, down: down / Math.max(1, f), longest, first, lost: L0 - o.lives, losses, score: st.score - s0, state: st.state };
}"""
errors, rows = [], []
with serve_repo() as base, sync_playwright() as p:
    br = launch(p)
    for lv in levels:
        for pl in players:
            for seed in seeds:
                pg = open_game(br, base, slug, 'bot', seed, errors, f'level={lv}')
                r = pg.evaluate(RUN, [pl, lv, (45 if pl in ('nothing', 'random') else 110) * 60, seed]); pg.close()
                r.update(level=lv, player=pl, seed=seed); rows.append(r)
    br.close()
json.dump(rows, open(f'/tmp/pf-{slug}.json', 'w'))
def avg(xs): return sum(xs) / max(1, len(xs))
print(f'== {slug}   errors {errors[:2]}')
print('lvl player    clear  secs  lost  score  presses/min  changes/min  thumb down  longest wait  first input')
for lv in levels:
    for pl in players:
        rs = [r for r in rows if r['level'] == lv and r['player'] == pl and not r.get('missing')]
        if not rs: continue
        secs = avg([r['frames'] for r in rs]) / 60
        print(f"{lv:>3} {NAMES[pl]:<9} {sum(r['cleared'] for r in rs)}/{len(rs)}  {secs:5.1f} {avg([r['lost'] for r in rs]):5.1f} {avg([r['score'] for r in rs]):6.0f} {avg([r['presses'] / max(1, r['frames']) * 3600 for r in rs]):11.0f} {avg([r['changes'] / max(1, r['frames']) * 3600 for r in rs]):12.0f} {avg([r['down'] for r in rs]) * 100:10.0f}% {avg([r['longest'] for r in rs]) / 60:11.1f}s {avg([max(0, r['first']) for r in rs]) / 60:11.1f}s")
print('order test (mean score: nothing, random, slow, average, perfect):')
for lv in levels:
    m = [avg([r['score'] for r in rows if r['level'] == lv and r['player'] == pl and not r.get('missing')]) for pl in players]
    tol = 0.02 * max(m[-1], 1)      # a tie within 2% of the perfect score counts as level, not as out of order
    ok = all(b >= a - tol for a, b in zip(m, m[1:]))
    print(f"  level {lv}: " + ' < '.join(f'{x:.0f}' for x in m) + ('   IN ORDER' if ok else '   OUT OF ORDER') + (f"   perfect/average = {m[-1] / max(1, m[-2]):.2f}" if len(m) > 1 else ''))
