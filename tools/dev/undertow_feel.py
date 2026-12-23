"""Undertow, measured with its own test players: how many throws, cuts, root cuts, plucks and ships each of them gets on each tide.
Usage: python3 tools/dev/undertow_feel.py [levels, default 1,2,3,4,5] [seeds, default 1,2,3] [players, default person60,person40,person25,intended] [v: a row per seed]
Every run starts a tide with three lives and plays until it is cleared or the lives are gone (a tide that is lost comes again)."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
levels = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '1,2,3,4,5').split(',')]
seeds = [int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '1,2,3').split(',')]
players = (sys.argv[3] if len(sys.argv) > 3 else 'person60,person40,person25,intended').split(',')
RUN = """([pol, lv, maxF, seed]) => { const S = window.__studio; S.api.reset(seed); const P = S.api.policies[pol]; let f = 0, o = S.api.observe(), st = S.api.status(); const L0 = o.lives, s0 = st.score; let cleared = false, down = 0, maxLen = 0, lenSum = 0;
  while (f < maxF) { o = S.api.observe(); st = S.api.status(); if (o.mode === 'clear' || st.state === 'won') { cleared = true; break; } if (st.state !== 'playing' || o.level !== lv) break; const a = P(o, f) || { down: false }; if (a.down) down++; maxLen = Math.max(maxLen, o.len); lenSum += o.len; S.setInput(a); S.step(1); f++; }
  st = S.api.status(); const o2 = S.api.observe(); return { cleared, secs: f / 60, lost: L0 - o2.lives, score: st.score - s0, down: down / Math.max(1, f), cuts: o.cuts, thr: o.st.thr, lostLen: o.st.lost, plucks: o.st.plucks, roots: o.st.roots, jabs: o.st.jabs, maxLen, len: o.len, sunk: o.sunk, away: o.away, avgLen: lenSum / Math.max(1, f) }; }"""
errors = []
NAMES = {'person60': 'slow', 'person40': 'average', 'person25': 'quick', 'intended': 'perfect'}
with serve_repo() as base, sync_playwright() as p:
    br = launch(p)
    print('lvl player   clear  secs  lives  score  throws cuts roots lostLen plucks  endLen maxLen  out% jabs sunk away')
    for lv in levels:
        pg = open_game(br, base, 'undertow', 'bot', 1, errors, f'level={lv}')
        for pl in players:
            rs = [pg.evaluate(RUN, [pl, lv, 240 * 60, sd]) for sd in seeds]
            m = lambda k: sum(r[k] for r in rs) / len(rs)
            if len(sys.argv) > 4: print('     ', [(sd, r['cleared'], round(r['secs']), r['lost'], r['score'], r['sunk'], r['away'], r['cuts']) for sd, r in zip(seeds, rs)])
            print(f"{lv:>3} {NAMES[pl]:<8} {sum(r['cleared'] for r in rs)}/{len(rs)}  {m('secs'):5.1f}  {m('lost'):4.1f}  {m('score'):6.0f}  {m('thr'):5.1f} {m('cuts'):4.1f} {m('roots'):4.1f}  {m('lostLen'):6.0f}  {m('plucks'):5.1f}  {m('len'):6.0f} {m('maxLen'):6.0f}  {m('down') * 100:4.0f} {m('jabs'):4.1f} {m('sunk'):4.1f} {m('away'):4.1f}", flush=True)
        pg.close()
    br.close()
print('errors', errors[:3])
