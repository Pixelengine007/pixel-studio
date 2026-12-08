# Black Box chapter one: frame times on a phone-sized screen with the processor slowed down (Chrome's CPU throttling), from the bundle.
# usage: [BB_SEED=clock] [BB_GAME=folder] bbspeed.py [rates, e.g. 1,4,6] [seconds]  -> per rate: time to draw the five worlds, draw ms in the close-up (mean/p95),
# frame interval (mean/p95), share of frames over 20 ms and 34 ms. A stand-in for a cheap phone, not a phone.
import sys, os, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
rates = [float(r) for r in (sys.argv[1] if len(sys.argv) > 1 else '1,4,6').split(',')]; secs = float(sys.argv[2]) if len(sys.argv) > 2 else 6
d = f"/home/claude/pixel-studio/dist/{os.environ.get('BB_GAME', 'black-box')}-site"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
errors = []
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        for rate in rates:
            page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=3)
            page.on('pageerror', lambda e: errors.append(str(e)))
            cdp = page.context.new_cdp_session(page); cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
            # time every frame from the very first, so the drawing of the five worlds on the start screen shows
            page.add_init_script("""(() => { window.__gaps = []; let last = 0; const tick = (now) => { if (last) window.__gaps.push(now - last); last = now; requestAnimationFrame(tick); }; requestAnimationFrame(tick); })();""")
            # the same cabin every time (the game picks a cabin from the clock): a run that is caught spends its time on the end screen and draws slower
            page.add_init_script("(() => { const c = %d; Date.now = () => c; })()" % int(os.environ.get('BB_SEED', '1700000000123')))
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=60000)
            page.wait_for_function('window.BBPixel && window.BBPixel.cache() && window.BBPixel.cache().built >= 5', timeout=60000)
            start = page.evaluate("() => { const g = window.__gaps; return { worst: Math.max(...g), sum: g.reduce((a, b) => a + b, 0), n: g.length }; }")
            page.touchscreen.tap(195, 700); page.wait_for_timeout(400)
            # walk up with a held drag (the view zooms in), and time the drawing itself while the run plays
            page.evaluate("""() => { const P = window.BBPixel, f = P.frame; window.__draw = []; P.frame = function (sc, ctx) { const t0 = performance.now(); f(sc, ctx); if (P.cache().view.K > 2) window.__draw.push(performance.now() - t0); }; window.__gaps.length = 0; }""")
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 195, 'y': 600}]})
            for k in range(1, 6): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 195, 'y': 600 - 6 * k}]})
            page.wait_for_timeout(int(secs * 1000))
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            r = page.evaluate("""() => { const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))] || 0; }; const g = window.__gaps.slice(5), d = window.__draw.slice(5);
              return { frames: g.length, drawMean: d.reduce((a, b) => a + b, 0) / Math.max(1, d.length), drawP95: q(d, 0.95), gapMean: g.reduce((a, b) => a + b, 0) / Math.max(1, g.length), gapP95: q(g, 0.95), over20: g.filter(x => x > 20).length / Math.max(1, g.length), over34: g.filter(x => x > 34).length / Math.max(1, g.length), state: window.__studio.game.scene.scenes[0].state }; }""")
            print(f"cpu x{rate:g}: start screen {start['n']} frames, worst {start['worst']:.0f} ms | play {r['frames']} frames in {secs:g}s | draw {r['drawMean']:.1f} ms (p95 {r['drawP95']:.1f}) | frame gap {r['gapMean']:.1f} ms (p95 {r['gapP95']:.1f}) | over 20 ms {r['over20']:.0%}, over 34 ms {r['over34']:.0%} | {r['state']}")
            page.close()
        b.close()
    httpd.shutdown()
print('errors', errors[:3])
