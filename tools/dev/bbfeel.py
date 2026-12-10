# How a Black Box run plays, per test player (rules only, no checks): python3 bbfeel.py <policy,policy> <runs> [KEY=value ...]
#   BB_GAME=black-box. KEY=value overrides the rules' numbers (C in game.js), e.g. WALK=60 SMOKE=24. OFF = another family of seeds.
# Per player: wins, run length, how the time is spent (walking, waiting in light, standing in the dark), the waits (stops of 0.5 s or more),
# close calls (it awake within 2 rows of you while you stand or walk in a dark row, and you live), times it was seen to have moved,
# how near the smoke came, calls used, and what killed.
import sys, os, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2])
GAME = os.environ.get('BB_GAME', 'black-box')
cfg = {}
for kv in sys.argv[3:]:
    k, v = kv.split('='); cfg[k] = float(v)
RUN = """(pol) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api; let f = 0; const RS = S.game.canvas.width / 360;
  const Y0 = 76, ROWH = 30, ROWS = 16, rowOf = (y) => Math.max(0, Math.min(ROWS - 1, Math.floor((y - Y0) / ROWH)));
  const basic = { idle: () => ({ down: false }), hold: () => ({ down: true, x: 180 * RS, y: 400 * RS }) };
  const o = { walk: 0, waitLit: 0, waitDark: 0, waits: 0, close: 0, reveals: 0, smokeMin: 999, door: 0, dash: 0 }; let dashing = false; let st = 0, inClose = false, prevSeen = sc.it.seenRow, prevMoves = 0;
  while (A.status().state === 'playing' && f < 60 * 120) {
    S.setInput((basic[pol] || A.policies[pol])(A.observe(), f)); S.step(1); f++;
    const P = sc.p, it = sc.it, my = rowOf(P.y), ir = rowOf(it.y), dt = 1 / 60, litMe = sc.lit(my);
    if (Math.abs(P.th) > 0.05) { o.walk += dt; if (st >= 0.5) o.waits += 1; st = 0; } else { st += dt; if (litMe) o.waitLit += dt; else o.waitDark += dt; }
    const c = !litMe && !sc.lit(ir) && it.wake <= 0 && !it.frozen && Math.abs(ir - my) <= 2;
    if (c && !inClose) o.close += 1; inClose = c;
    if (it.seenRow !== prevSeen && it.moves > prevMoves) o.reveals += 1; prevSeen = it.seenRow; prevMoves = it.moves;
    o.smokeMin = Math.min(o.smokeMin, sc.smokeY - P.y);
    if (P.y < Y0 + 14 && !it.frozen && it.y > P.y && it.y - P.y < 75) o.door = 1;      // it loose and coming, within 2.5 rows, while you are at the door
    const d = my === ir && it.frozen && sc.lit(ir); if (d && !dashing) o.dash += 1; dashing = d;      // you walk through its row while it sits there lit
  }
  if (st >= 0.5) o.waits += 1;
  const r = {}; for (const k in o) r[k] = +o[k].toFixed(2);
  return Object.assign(r, { state: A.status().state, why: sc.why, t: +sc.t.toFixed(1), moves: sc.it.moves, called: sc.called, row: rowOf(sc.p.y) });
}"""
med = lambda v: sorted(v)[len(v) // 2] if v else 0
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); ctx = b.new_context(viewport={'width': 360, 'height': 640})
    if cfg: ctx.add_init_script(f'window.__bbCfg = {json.dumps(cfg)};')
    print('numbers:', cfg or 'as in the game')
    for pol in pols:
        res = []
        for seed in [(k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003 for k in range(1, runs + 1)]:
            page = ctx.new_page(); page.goto(f'{base}/games/{GAME}/index.html?mode=bot&seed={seed}')
            page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
            page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
            res.append(page.evaluate(RUN, pol)); page.close()
        won = [r for r in res if r['state'] == 'won']; why = {}
        for r in res:
            if r['state'] != 'won': k = (r['why'] or r['state']).split(' IN ROW')[0].replace('THE ', '').replace(' TOOK YOU', ''); why[k] = why.get(k, 0) + 1
        T = [r['t'] for r in res]; tw = [r['t'] for r in won]
        sh = lambda k: sum(r[k] for r in res) / max(1e-9, sum(r['t'] for r in res))
        print(f"{pol:9s} won {len(won):2d}/{runs}  win time {min(tw) if tw else '-'}-{med(tw) if tw else '-'}-{max(tw) if tw else '-'}s  run {med(T)}s | walking {sh('walk'):.0%} waiting lit {sh('waitLit'):.0%} dark {sh('waitDark'):.0%} | waits {sum(r['waits'] for r in res)/runs:.1f}"
              f"  close calls {sum(r['close'] for r in res)/runs:.1f}  seen moved {sum(r['reveals'] for r in res)/runs:.1f}  smoke within 60 in {sum(1 for r in res if r['smokeMin'] < 60)}/{runs}  calls {sum(r['called'] for r in res)/runs:.1f}  past it in its light {sum(r['dash'] for r in res)/runs:.1f}  it at the door {sum(r['door'] for r in res)}/{runs} | lost {why}")
    b.close()
