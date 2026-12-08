# Fist Fight: frame times on a phone-sized screen with the processor slowed down (Chrome's CPU throttling), from a bundle.
# usage: fightspeed.py [bundle-dir] [rates, e.g. 1,4,6] [seconds]  -> per rate: draw ms (mean/p95), frame gap (mean/p95), share of frames over 20 ms and 34 ms
# Nobody touches the screen: you stand with your guard down and he fights you, so hits, his big punch and (often) a knockout are in it.
import sys, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/pixel-studio/dist/fist-fight-site'
rates = [float(r) for r in (sys.argv[2] if len(sys.argv) > 2 else '1,4,6').split(',')]; secs = float(sys.argv[3]) if len(sys.argv) > 3 else 8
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
            page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=60000); page.wait_for_timeout(800)
            page.touchscreen.tap(195, 400); page.wait_for_timeout(300)
            page.evaluate("""() => { const P = window.FFPixel, f = P.frame; window.__draw = []; P.frame = function (sc, ctx) { const t0 = performance.now(); f(sc, ctx); window.__draw.push(performance.now() - t0); };
              window.__gaps = []; let last = performance.now(); const tick = (now) => { window.__gaps.push(now - last); last = now; if (window.__gaps.length < 100000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }""")
            page.wait_for_timeout(int(secs * 1000))
            r = page.evaluate("""() => { const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))] || 0; }; const g = window.__gaps.slice(5), d = window.__draw.slice(5);
              return { frames: g.length, drawMean: d.reduce((a, b) => a + b, 0) / Math.max(1, d.length), drawP95: q(d, 0.95), gapMean: g.reduce((a, b) => a + b, 0) / Math.max(1, g.length), gapP95: q(g, 0.95), over20: g.filter(x => x > 20).length / Math.max(1, g.length), over34: g.filter(x => x > 34).length / Math.max(1, g.length), st: window.__studio.game.scene.scenes[0].state }; }""")
            print(f"cpu x{rate:g}: {r['frames']} frames in {secs:g}s | draw {r['drawMean']:.1f} ms (p95 {r['drawP95']:.1f}) | frame gap {r['gapMean']:.1f} ms (p95 {r['gapP95']:.1f}) | over 20 ms {r['over20']:.0%}, over 34 ms {r['over34']:.0%} | ended {r['st']}")
            page.close()
        b.close()
    httpd.shutdown()
print('errors', errors[:3])
