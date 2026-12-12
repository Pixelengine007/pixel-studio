# Test players on the Black Box toy: python3 bb.py <policy,policy> <runs> [key=value ...]
#   env OFF = another family of seeds. key=value pairs override the toy's numbers (see C in game.js), e.g. HOLD=0 VIT=120.
# Every frame is checked against the rules: it never moves while its row is lit, it never crosses a lit row, you are never
# caught in light, nothing leaves the cabin, no number goes bad.
import sys, os, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2])
GAME = os.environ.get('BB_GAME', 'toy-blackbox')      # BB_GAME=black-box for chapter one
cfg = {}
for kv in sys.argv[3:]:
    k, v = kv.split('='); cfg[k] = float(v)
RUN = """(pol) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api, bad = []; let f = 0, wa = 0; const RS = S.game.canvas.width / 360;
  const Y0 = 76, ROWH = 30, ROWS = 16, rowOf = (y) => Math.max(0, Math.min(ROWS - 1, Math.floor((y - Y0) / ROWH)));
  const wild = (o, f) => { if (f % 30 === 0) wa = (Math.abs(Math.sin(f * 12.9898 + S.seed) * 43758.5453) % 1); return wa < 0.2 ? { down: false } : { down: true, x: 180 * RS, y: (400 + (wa < 0.65 ? -45 : 45) * (f % 30 === 0 ? 0 : 1)) * RS }; };
  let ra = 0, rb = 0; const roam = (o, f) => { if (f % 28 === 0) { ra = Math.abs(Math.sin(f * 78.233 + S.seed) * 43758.5453) % 1; rb = Math.abs(Math.sin(f * 12.9898 + S.seed * 3) * 43758.5453) % 1; } if (ra < 0.12) return { down: f % 28 < 2, x: (90 + rb * 180) * RS, y: (120 + rb * 400) * RS }; if (ra < 0.2) return { down: false }; const a = Math.floor(rb * 8) / 8 * Math.PI * 2 + (ra < 0.6 ? Math.PI : 0) * (rb < 0.3 ? 1 : 0); return f % 28 === 0 ? { down: true, x: 180 * RS, y: 400 * RS } : { down: true, x: (180 + Math.sin(a) * 48) * RS, y: (400 - Math.cos(a) * 48) * RS }; };      // the stick any way (sideways too), now and then a tap
  const basic = { idle: () => ({ down: false }), roam, hold: () => ({ down: true, x: 180 * RS, y: 400 * RS }), spam: (o, f) => ({ down: f % 2 === 0, x: 180 * RS, y: 400 * RS }), wild };
  let prevOpen = 0, prevItX = sc.it.x, prevItY = sc.it.y, prevLit = sc.lit(rowOf(sc.it.y)), maxWait = 0, waitT = 0, passT = -1, inDark = 0;
  while (A.status().state === 'playing' && f < 60 * 120) {
    S.setInput((basic[pol] || A.policies[pol])(A.observe(), f)); S.step(1); f++;
    const P = sc.p, it = sc.it, ir = rowOf(it.y), lit = sc.lit(ir);
    if (!isFinite(P.x + P.y + it.x + it.y + sc.smokeY + sc.open)) bad.push('NaN');
    { const inAisle = P.x >= 169 - 0.01 && P.x <= 191 + 0.01, oy = P.y - (Y0 + rowOf(P.y) * ROWH); if (!inAisle && !(P.x >= 76 - 0.01 && P.x <= 284 + 0.01 && oy >= 0.5 - 0.01 && oy <= 4 + 0.01)) bad.push('you inside the seats ' + P.x.toFixed(1) + ',' + P.y.toFixed(1)); }
    if (prevLit && lit && Math.abs(it.x - prevItX) > 0.01 && !it.frozen) bad.push('it moved sideways in the light');
    if (P.y < Y0 + 5.9 || P.y > Y0 + ROWS * ROWH - 5.9) bad.push('you out of the cabin ' + P.y.toFixed(1));
    if (it.y < Y0 + 3.9 || it.y > Y0 + ROWS * ROWH - 3.9) bad.push('it out of the cabin');
    if (prevLit && lit && Math.abs(it.y - prevItY) > 0.01) bad.push('it moved in the light');
    if (Math.abs(ir - rowOf(prevItY)) > 1) bad.push('it jumped a row');
    if (ir !== rowOf(prevItY) && lit && !it.frozen) bad.push('it crossed a lit row without sitting');
    if (sc.state === 'lost' && sc.why.startsWith('IT') && (sc.lit(rowOf(P.y)) || lit)) bad.push('caught in light');
    if (sc.state === 'lost' && sc.why.startsWith('IT') && it.wake > 0) bad.push('caught while it was still getting up');
    if (sc.smokeY < P.y - 4 && sc.state === 'playing') bad.push('alive inside the smoke');
    if (sc.open > prevOpen + 1e-9 && !(P.y < Y0 + 14 && Math.abs(P.x - 180) < 16)) bad.push('door opening from afar');
    if (sc.state === 'lost' && sc.why.startsWith('IT') && Math.hypot(it.x - P.x, it.y - P.y) >= 15) bad.push('caught from afar');      // it may drain away from the door (the ring shrinks as you leave), never grow
    if (sc.calls < 0 || sc.calls > 3 || sc.calls + sc.called !== 3) bad.push('calls miscounted');
    for (let q = 0; q < ROWS; q++) if (sc.lights[q].call > 0 && !sc.lit(q)) bad.push('a called row is dark');
    if (Math.abs(P.th) < 0.05) { waitT += 1 / 60; maxWait = Math.max(maxWait, waitT); } else waitT = 0;
    if (!sc.lit(rowOf(P.y))) inDark += 1 / 60;
    if (passT < 0 && sc.passed) passT = sc.t;
    prevItX = it.x; prevItY = it.y; prevLit = lit; prevOpen = sc.open;
    if (bad.length > 5) break;
  }
  return { state: A.status().state, why: sc.why, t: +sc.t.toFixed(1), row: rowOf(sc.p.y), moves: sc.it.moves, pass: +passT.toFixed(1), wait: +maxWait.toFixed(1), dark: +inDark.toFixed(1), called: sc.called, bad: bad.slice(0, 3) };
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    ctx = b.new_context(viewport={'width': 360, 'height': 640})
    if cfg: ctx.add_init_script(f'window.__bbCfg = {json.dumps(cfg)};')
    for pol in pols:
        res = []
        for seed in [(k * 7919 + 104729 + int(os.environ.get('OFF', '0'))) % 1000003 for k in range(1, runs + 1)]:
            page = ctx.new_page()
            page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
            page.on('console', lambda m: errors.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
            page.goto(f'{base}/games/{GAME}/index.html?mode=bot&seed={seed}')
            page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
            page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
            res.append(page.evaluate(RUN, pol)); page.close()
        won = [r for r in res if r['state'] == 'won']; ts = sorted(r['t'] for r in won); why = {}
        for r in res:
            if r['state'] != 'won': k = (r['why'] or r['state']).split(' IN ROW')[0]; why[k] = why.get(k, 0) + 1
        pt = sorted(r['pass'] for r in res if r['pass'] >= 0)
        calls = sum(r['called'] for r in res) / len(res)
        print(f"{pol:10s} won {len(won):3d}/{runs}  calls {calls:.1f}  time {ts[0] if ts else '-'}-{ts[len(ts)//2] if ts else '-'}-{ts[-1] if ts else '-'}s  passed it in {len(pt)} runs at {pt[len(pt)//2] if pt else '-'}s  longest wait {max(r['wait'] for r in res)}s  lost: {why}  bad: {[r['bad'] for r in res if r['bad']][:2]}")
    b.close()
print('errors', sorted(set(errors))[:5])
