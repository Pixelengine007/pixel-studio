"""Floor Thirteen: how smooth the zooms look on a slow phone, on the real page in real time.
The processor is slowed (default 4x, about a mid-range phone); the night is started with a tap TAP seconds after the page
loads (a player who taps at once meets drawings that are still being made); then a guest is staged at the gate the lift
stands at (the close look eases in) and the lift drives off (it eases out).
For each zoom it prints: how long it took, the frames shown, the gaps between frames (a long gap is a stutter), how far
the scale jumps from one frame to the next (a smooth zoom changes a little every frame) and how many frames in the middle
of a zoom kept the same scale (a held step reads as a jerk).
Usage: python3 tools/dev/fh_smooth.py [root] [taps, e.g. 1.5,6] [slowdown]"""
import sys, functools, threading, http.server, statistics
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch

root = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/pixel-studio'
taps = [float(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '1.5,6').split(',')]
rate = float(sys.argv[3]) if len(sys.argv) > 3 else 4


def serve(r):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r); h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_address[1]}'


HOOK = """(() => { let hooked = false; const T = window.__fs = []; const iv = setInterval(() => { if (window.FTPixel && !hooked) { hooked = true; clearInterval(iv);
  const f0 = window.FTPixel.frame; window.FTPixel.frame = function (sc, ctx) { const C0 = window.FTPixel.cache(); const n0 = C0 ? (C0.slices || 0) + (C0.built || 0) : 0;
    const t0 = performance.now(); f0(sc, ctx); const t1 = performance.now(); const C = window.FTPixel.cache();
    const n1 = (C.slices || 0) + (C.built || 0);
    T.push([t0, t1 - t0, sc.state, C.view ? C.view.K : 1, n1 !== n0 ? 1 : 0, sc.t]); }; } }, 1); })();"""


def window(T, i0, K1):
    """the frames from i0 until the scale first reaches K1"""
    i1 = next((i for i in range(i0, len(T)) if abs(T[i][3] - K1) < 1e-6), len(T) - 1)
    # where the zoom starts: the first frame whose scale differs from the scale at i0
    k0 = T[i0][3]; s = next((i for i in range(i0, i1 + 1) if abs(T[i][3] - k0) > 1e-6), i1)
    return max(i0, s - 1), i1


def report(name, T, a, b):
    seg = T[a:b + 1]
    if len(seg) < 2: print(f'{name}: no zoom seen'); return
    gaps = [seg[i + 1][0] - seg[i][0] for i in range(len(seg) - 1)]
    ks = [r[3] for r in seg]
    jumps = [max(ks[i + 1], ks[i]) / min(ks[i + 1], ks[i]) for i in range(len(ks) - 1)]
    held = sum(1 for i in range(1, len(ks) - 1) if abs(ks[i] - ks[i - 1]) < 1e-9)
    stalled = sum(1 for i in range(1, len(seg) - 1) if abs(ks[i] - ks[i - 1]) < 1e-9 and abs(seg[i][5] - seg[i - 1][5]) < 1e-9)
    print(f'{name}: {(seg[-1][0] - seg[0][0]) / 1000:.2f} s, {len(seg)} frames, {len(set(round(k, 4) for k in ks))} scales '
          f'| gap between frames median {statistics.median(gaps):.0f} ms, slowest {sorted(round(g) for g in gaps)[-3:]} '
          f'| frames that built a drawing {sum(r[4] for r in seg)} '
          f'| biggest scale jump x{max(jumps):.3f}, frames held mid-zoom {held} (game clock stood still in {stalled})')


with sync_playwright() as p:
    for tap in taps:
        b = launch(p); page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
        page.add_init_script(HOOK)
        page.context.new_cdp_session(page).send('Emulation.setCPUThrottlingRate', {'rate': rate})
        page.goto(f'{serve(root)}/games/floor-thirteen/index.html'); page.wait_for_function('window.__fs && window.__fs.length > 0', timeout=60000)
        page.wait_for_timeout(int(tap * 1000)); n_tap = page.evaluate('window.__fs.length')
        page.touchscreen.tap(195, 500); page.wait_for_timeout(500)
        page.wait_for_function('(() => { const C = window.FTPixel.cache(); return C.zoom === null && C.level === 8; })()', timeout=90000, polling=100)
        page.wait_for_function('(() => { const C = window.FTPixel.cache(); return C.worlds.P && C.worlds.P1 && C.worlds.P2; })()', timeout=90000, polling=200)
        SC = 'window.__studio.game.scene.scenes[0]'
        page.evaluate(f"(() => {{ const s = {SC}, fy = window.FTRules.fy; s.spawnT = 999; s.it.active = false; s.it.moveT = 999; s.guests.forEach((q) => {{ q.state = 'gone'; }}); s.walked = 0; s.guests.push({{ id: 7, look: 5, name: 'Q', floor: 3, dest: 6, state: 'wait', wait: 3, patience: 999, x: 118 }}); s.car.y = fy(3); s.car.v = 0; s.car.th = 0; }})()")
        n_in = page.evaluate('window.__fs.length'); page.wait_for_timeout(2500)
        page.evaluate(f"(() => {{ const s = {SC}; s.car.v = -110; }})()")
        n_out = page.evaluate('window.__fs.length'); page.wait_for_timeout(1500)
        T = page.evaluate('window.__fs'); b.close()
        kTop = 4.6; print(f'-- tap {tap} s after the page loaded, processor slowed {rate:g}x; errors: {errs or "none"}')
        print(f'start screen before the tap: {n_tap} frames, frames that built a drawing {sum(r[4] for r in T[:n_tap])}, slowest gaps {sorted(round(T[i + 1][0] - T[i][0]) for i in range(n_tap - 1))[-3:]}')
        a, z = window(T, n_tap, kTop); report('start zoom (1x to the close-up)', T, a, z)
        kIn = max(r[3] for r in T[n_in:n_out]); a, z = window(T, n_in, kIn); report(f'close look in (to {kIn:g}x)', T, a, z)
        a, z = window(T, n_out, kTop); report('close look out', T, a, z)
