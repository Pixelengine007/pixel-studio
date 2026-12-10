# Hearsay chapter one: frame times on a phone-sized screen with the processor slowed down (Chrome's CPU throttling), from the bundle.
# HS_NIGHT=1 in front measures a night (dusk is forced at once) instead of a day; HS_DUSK=1 measures the evening (the last fifth of a
# day, where the fog rolls down since version 18; give it about 3 seconds).
# usage: hs_speed.py [rates, e.g. 1,4,6] [seconds]  -> per rate: draw ms (mean/p95), frame interval (mean/p95), share of frames over 20 ms and 34 ms
import sys, os, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
rates = [float(r) for r in (sys.argv[1] if len(sys.argv) > 1 else '1,4,6').split(',')]; secs = float(sys.argv[2]) if len(sys.argv) > 2 else 6
d = f"/home/claude/pixel-studio/dist/{os.environ.get('HS_GAME', 'hearsay')}-site"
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
            page.touchscreen.tap(195, 700); page.wait_for_timeout(500)
            if os.environ.get('HS_DUSK'): page.evaluate("() => { const sc = window.__studio.game.scene.scenes[0]; sc.left = window.HSRules.DAY_LEN(sc.night + 1) * 0.2 - 0.05; }")
            if os.environ.get('HS_NIGHT'): page.evaluate("() => { const sc = window.__studio.game.scene.scenes[0]; const f = window.__studio.api.policies.intended; sc.left = 0.02; }"); page.wait_for_timeout(200)
            # time the drawing itself, and the gaps between frames, while the game plays on its own (people pick and walk via a scripted tap now and then)
            page.evaluate("""() => { const P = window.HSPixel, f = P.frame; window.__draw = []; P.frame = function (sc, ctx) { const t0 = performance.now(); f(sc, ctx); window.__draw.push(performance.now() - t0); };
              window.__gaps = []; let last = performance.now(); const tick = (now) => { window.__gaps.push(now - last); last = now; if (window.__gaps.length < 100000) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
              const sc = window.__studio.game.scene.scenes[0]; window.__poke = setInterval(() => { if (sc.phase !== 'day') return; const p = sc.alive().find(v => v.state !== 'walk'); const h = sc.houses.find(h => h.occ.length < 2 && h.id !== p.house); if (p && h) { sc.tap(p.x, p.y); sc.tap(h.x, h.y); } }, 1500); }""")
            page.wait_for_timeout(int(secs * 1000))
            r = page.evaluate("""() => { const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))] || 0; }; const g = window.__gaps.slice(5), d = window.__draw.slice(5);
              return { frames: g.length, drawMean: d.reduce((a, b) => a + b, 0) / Math.max(1, d.length), drawP95: q(d, 0.95), gapMean: g.reduce((a, b) => a + b, 0) / Math.max(1, g.length), gapP95: q(g, 0.95), over20: g.filter(x => x > 20).length / Math.max(1, g.length), over34: g.filter(x => x > 34).length / Math.max(1, g.length), phase: window.__studio.game.scene.scenes[0].phase }; }""")
            print(f"cpu x{rate:g}: {r['frames']} frames in {secs:g}s | draw {r['drawMean']:.1f} ms (p95 {r['drawP95']:.1f}) | frame gap {r['gapMean']:.1f} ms (p95 {r['gapP95']:.1f}) | over 20 ms {r['over20']:.0%}, over 34 ms {r['over34']:.0%} | ended in {r['phase']}")
            page.close()
        b.close()
    httpd.shutdown()
print('errors', errors[:3])
