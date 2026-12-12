# Black Box: whole runs drawn frame by frame, the picture checked against the rules on every frame.
#   python3 bbdraw.py <policy,policy> <runs> [W H]     (BB_GAME=black-box by default here; OFF = another seed family)
# Checks: no exception while drawing; you are on the picture while the run lasts; it is on the picture exactly when its row is lit
# (or at the end); its eyes show in the dark only when it is loose and close; a lit row is warmer than a dark one at the aisle;
# the frame time. Saves the frame where a check first fails to /home/claude/shots/bb/fail_*.png.
import sys, os, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
pols, runs = sys.argv[1].split(','), int(sys.argv[2])
W, H = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (360, 640)
GAME = os.environ.get('BB_GAME', 'black-box'); OFF = int(os.environ.get('OFF', '0'))
RUN = """(pol) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api, ctx = S.game.context, P = window.BBPixel, bad = [], ts = [];
  const Y0 = 76, ROWH = 30, ROWS = 16, rowOf = (y) => Math.max(0, Math.min(ROWS - 1, Math.floor((y - Y0) / ROWH)));
  let f = 0, wa = 0, restarts = 0, endF = 0; const RS = S.game.canvas.width / 360; window.__bbWas = []; window.__bbSince = [];
  const wild = (o, f) => { if (f % 20 === 0) wa = (Math.abs(Math.sin(f * 12.9898 + S.seed) * 43758.5453) % 1); return wa < 0.25 ? { down: false } : wa < 0.35 ? { down: f % 20 < 2, x: 120 * RS, y: (100 + wa * 900) * RS } : { down: true, x: 180 * RS, y: (400 + (wa < 0.7 ? -45 : 45) * (f % 20 === 0 ? 0 : 1)) * RS }; };
  let ra = 0, rb = 0; const roam = (o, f) => { if (f % 28 === 0) { ra = Math.abs(Math.sin(f * 78.233 + S.seed) * 43758.5453) % 1; rb = Math.abs(Math.sin(f * 12.9898 + S.seed * 3) * 43758.5453) % 1; } if (ra < 0.12) return { down: f % 28 < 2, x: (90 + rb * 180) * RS, y: (120 + rb * 400) * RS }; if (ra < 0.2) return { down: false }; const a = Math.floor(rb * 8) / 8 * Math.PI * 2; return f % 28 === 0 ? { down: true, x: 180 * RS, y: 400 * RS } : { down: true, x: (180 + Math.sin(a) * 48) * RS, y: (400 - Math.cos(a) * 48) * RS }; };
  const pick = pol === 'wild' ? wild : pol === 'roam' ? roam : A.policies[pol];
  const lum = (c) => { const r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255; return [r, g, b]; };
  while (f < 60 * 70 && bad.length < 6) {
    const st = A.status().state;
    if (st !== 'playing') { endF++; if (endF === 30 || endF === 90) { try { P.frame(sc, ctx); } catch (e) { bad.push('end draw: ' + e.message); } } if (endF > 100) { if (restarts >= 1) break; restarts++; endF = 0; sc.scene.restart(); S.step(2); continue; } S.setInput({ down: false }); S.step(1); f++; continue; }
    S.setInput(pick(A.observe(), f)); S.step(1); f++;
    const t0 = performance.now(); try { P.frame(sc, ctx); } catch (e) { bad.push('draw: ' + e.message + ' @' + f); break; } ts.push(performance.now() - t0);
    const c = P.cache(), fb = c.fb, Wd = fb.W, v = c.view, K = v.K, ir = rowOf(sc.it.y);
    const SX = (x) => Math.round(x * K - v.bx0), SY = (y) => Math.round(y * K - v.by0);      // world to screen, through the picture's camera
    const py = SY(sc.p.y), ax = SX(sc.p.x);      // you, wherever you stand across the cabin
    let youN = 0, itN = 0; for (let y = Math.max(0, Math.round(py - 12 * K)); y < Math.min(fb.H, Math.round(py + 12 * K)); y++) if (c.dirty[y]) for (let x = Math.max(0, Math.round(ax - 16 * K)); x < Math.min(Wd, Math.round(ax + 16 * K)); x++) if (fb.ID[y * Wd + x] === 2) youN++;
    const ry0 = SY(Y0 + ir * ROWH), ry1 = SY(Y0 + ir * ROWH + ROWH);
    for (let y = Math.max(0, ry0); y < Math.min(fb.H, ry1); y++) { if (!c.dirty[y]) continue; for (let x = Math.max(0, SX(66)); x < Math.min(Wd, SX(294)); x++) if (fb.ID[y * Wd + x] === 3) itN++; }      // only rows drawn this frame: the others keep their colour from before and their ids are stale
    const itOnScreen = ry0 >= 50 && ry1 <= fb.H;
    if (youN < 20 * K * K && sc.state === 'playing') bad.push('you not drawn @' + f + ' (' + youN + ' px, K ' + K + ')');
    const lit = sc.lit(ir);
    if (lit && itOnScreen && itN < 40 * K * K) bad.push('it sits in a lit row but is not drawn @' + f);
    if (!lit && itN > 0 && sc.state === 'playing') bad.push(`it drawn in a dark row @${f} (row ${ir + 1}, lit ${lit}, frozen ${sc.it.frozen})`);
    // a lit row is warm at the aisle carpet, a dark row cold (sample the carpet in the middle of the row, away from figures and from the light spilling over its edges, 6 units each side),
    // once the light has kept its state 0.3 s (it fades on in about 0.2 s, and glows about 0.15 s after it goes out)
    for (let r = 0; r < ROWS; r++) { const l = sc.lit(r); if (window.__bbWas[r] !== l) { window.__bbWas[r] = l; window.__bbSince[r] = sc.t; } }
    if (sc.state === 'playing') for (const r of [rowOf(sc.p.y) - 1, rowOf(sc.p.y) - 2]) { if (r < 0 || sc.t - window.__bbSince[r] < 0.3) continue; const y = SY(Y0 + r * ROWH + 15), i = y * Wd + SX(168); if (y < 52 || y >= fb.H || fb.ID[i] || Y0 + r * ROWH + 26 >= sc.smokeY - 8) continue; const [R, G, B] = lum(c.out32[i]); const L = sc.lit(r) && !(sc.flicker(r) && Math.floor(sc.t * 14) % 2 === 0); if (L && !(R > B + 10)) bad.push(`lit row ${r + 1} not warm @${f} (${R},${G},${B})`); if (!L && !(B >= R)) bad.push(`dark row ${r + 1} not cold @${f} (${R},${G},${B})`); }
    // a tap aimed at any row through the camera calls that row
    if (f % 30 === 0) for (let r = 0; r < ROWS; r++) { const q = P.rowPoint(r); if (q && P.rowAt(q[0], q[1]) !== r) bad.push(`a tap aimed at row ${r + 1} calls row ${P.rowAt(q[0], q[1]) + 1} @${f}`); }
    if (bad.length) { window.__failFrame = f; break; }
  }
  ts.sort((a, b) => a - b);
  return { state: A.status().state, restarts, frames: f, zoomed: !!(P.cache() && P.cache().zoomed), med: ts.length ? +ts[ts.length >> 1].toFixed(2) : 0, p95: ts.length ? +ts[Math.floor(ts.length * 0.95)].toFixed(2) : 0, max: ts.length ? +ts[ts.length - 1].toFixed(2) : 0, bad };
}"""
errors = []
os.makedirs('/home/claude/shots/bb', exist_ok=True)
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); ctx = b.new_context(viewport={'width': W, 'height': H})
    for pol in pols:
        res = []
        for k in range(1, runs + 1):
            seed = (k * 7919 + 104729 + OFF) % 1000003
            page = ctx.new_page(); page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
            page.goto(f'{base}/games/{GAME}/index.html?mode=clip&seed={seed}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
            page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
            r = page.evaluate(RUN, pol); r['seed'] = seed; res.append(r)
            if r['bad']: page.screenshot(path=f'/home/claude/shots/bb/fail_{pol}_{seed}.png')
            page.close()
        badruns = [r for r in res if r['bad']]
        print(f"{pol:9s} {runs} runs  frames {sum(r['frames'] for r in res)}  ms median {max(r['med'] for r in res)} p95 {max(r['p95'] for r in res)} worst {max(r['max'] for r in res)}  failing runs {len(badruns)}  {[(r['seed'], r['bad'][:2]) for r in badruns[:3]]}")
    b.close()
print('page errors', sorted(set(errors))[:4])
