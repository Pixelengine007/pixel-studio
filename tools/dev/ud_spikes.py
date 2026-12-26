# Undertow (the real game): which frames take much longer than the others, and what happened in them (a new word cut, an event).
# On a processor slowed four times. Usage:  python3 tools/dev/ud_spikes.py [ship] [player] [seconds]
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
ship = sys.argv[1] if len(sys.argv) > 1 else '2'; pol = sys.argv[2] if len(sys.argv) > 2 else 'person60'; secs = float(sys.argv[3]) if len(sys.argv) > 3 else 40
JS = """([pol, n]) => { const S = window.__studio, P = S.api.policies[pol], sc = () => S.game.scene.scenes[0], T = window.UDPixel.test, out = []; let lastMark = 0, words = T.words();
  for (let i = 0; i < n; i++) { S.setInput(S.api.status().state === 'playing' ? P(S.api.observe(), i) : { down: false }); const t0 = performance.now(); S.step(1); const d = performance.now() - t0;
    const m = sc().marks.filter((q) => q.n > lastMark).map((q) => q.k); if (sc().marks.length) lastMark = sc().marks[sc().marks.length - 1].n; const w = T.words();
    const sm = S.api.sim(), a = sm.arm; out.push([d, m.join(','), w - words, sc().state + ' out ' + a.trail.length + ' held ' + a.held.length + (a.wrap ? ' coils ' + a.wrap.coils : '') + ' locks ' + sm.guards.filter((g) => g.state === 'lock').length + ' harps ' + sm.harps.length + ' pops ' + sc().pops.length + (a.len >= sm.need ? ' ready' : '')]); words = w; }
  return out; }"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': 360, 'height': 640}); page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'{base}/games/undertow-deep/index.html?mode=clip&seed=5&level={ship}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
    page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
    cdp = page.context.new_cdp_session(page); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    rows = page.evaluate(JS, [pol, int(secs * 60)]); b.close()
ds = sorted(r[0] for r in rows); med = ds[len(ds) // 2]
print(f'{len(rows)} frames, slowed 4x: median {med:.1f} ms, 95% {ds[int(len(ds) * 0.95)]:.1f}, 99% {ds[int(len(ds) * 0.99)]:.1f}, worst {ds[-1]:.1f}; over 33 ms: {sum(1 for d in ds if d > 33)}, over 50 ms: {sum(1 for d in ds if d > 50)}')
spikes = [(i, r) for i, r in enumerate(rows) if r[0] > max(33, med * 1.8)]
print(f'{len(spikes)} slow frames; with a new word cut: {sum(1 for _, r in spikes if r[2])}; with an event and no new word: {sum(1 for _, r in spikes if r[1] and not r[2])}; with neither: {sum(1 for _, r in spikes if not r[1] and not r[2])}')
for i, r in spikes[:24]: print(f'  frame {i} ({i / 60:.1f} s): {r[0]:.0f} ms  events [{r[1]}]  new words {r[2]}  {r[3]}')
print('page errors:', errors)
