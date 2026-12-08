# Hearsay: time. (1) how long the page takes to show its start screen, (2) what drawing a fresh village costs (at the start
# and on every PLAY AGAIN), each with the processor at full speed and slowed 6x; (3) many weeks in a row with real taps on
# PLAY AGAIN: page errors, frame cost, memory and touch listeners after each week, to see whether anything builds up.
# usage: hs_soak.py [weeks]   (uses the bundle in dist/hearsay-site)
import sys, time, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
WEEKS = int(sys.argv[1]) if len(sys.argv) > 1 else 12
d = '/home/claude/pixel-studio/dist/hearsay-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
SC = "window.__studio.game.scene.scenes[0]"
# time every village build: wrap HSPixel.frame and note frames that took long (the build happens inside the first frame of a game)
HOOK = """() => { const P = window.HSPixel, f0 = P.frame; window.__ft = []; P.frame = function (sc, ctx) { const t = performance.now(); f0(sc, ctx); window.__ft.push(performance.now() - t); }; }"""
errors = []
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{httpd.server_address[1]}/index.html'
    with sync_playwright() as p:
        b = launch(p)
        for rate in (1, 6):
            page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
            page.on('pageerror', lambda e: errors.append(str(e)[:120]))
            cdp = page.context.new_cdp_session(page); cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
            t0 = time.time(); page.goto(url); page.wait_for_function('window.__studio && window.__studio.ready && window.HSPixel && window.HSPixel.cache && window.HSPixel.cache()', timeout=60000)
            load = time.time() - t0
            page.evaluate(HOOK); page.wait_for_timeout(300)
            page.touchscreen.tap(195, 700); page.wait_for_timeout(800)
            # a fresh village, as PLAY AGAIN makes it: finish the week, tap, time the slowest frame around the restart
            page.evaluate(f"() => {{ const sc = {SC}; sc.night = 3; sc.finish(false); }}"); page.wait_for_timeout(1700)
            page.evaluate("() => { window.__ft.length = 0; }")
            page.touchscreen.tap(195, 700); page.wait_for_timeout(900)
            ft = page.evaluate("() => window.__ft.slice()")
            print(f"cpu x{rate}: page to start screen {load:.2f} s | play again: slowest frame {max(ft):.0f} ms (a normal frame {sorted(ft)[len(ft) // 2]:.1f} ms)")
            page.close()
        # many weeks in a row, real taps on PLAY AGAIN; each week is ended quickly (won or lost in turn) so the restart path runs often
        page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(str(e)[:120]))
        cdp = page.context.new_cdp_session(page)
        page.goto(url); page.wait_for_function('window.__studio && window.__studio.ready', timeout=60000); page.wait_for_timeout(300)
        page.evaluate(HOOK); page.touchscreen.tap(195, 700); page.wait_for_timeout(500)
        rows = []
        for w in range(WEEKS):
            # play a little: a few real taps on villagers and houses, then end the week
            for k in range(3):
                page.evaluate("() => { window.__ft.length = 0; }")
                st = page.evaluate(f"() => {{ const sc = {SC}, p = sc.alive().find((q) => q.state === 'home'), h = sc.houses.find((q) => q.occ.length === 0); const box = document.querySelector('canvas').getBoundingClientRect(), k = box.width / 360; return p && h ? [box.x + p.x * k, box.y + (p.y - 5) * k, box.x + h.x * k, box.y + h.y * k] : null; }}")
                if st: page.touchscreen.tap(st[0], st[1]); page.wait_for_timeout(150); page.touchscreen.tap(st[2], st[3]); page.wait_for_timeout(250)
            page.wait_for_timeout(400)
            ft = page.evaluate("() => window.__ft.slice()")
            page.evaluate(f"() => {{ const sc = {SC}; sc.night = {7 if w % 2 else 3}; sc.finish({'true' if w % 2 else 'false'}); }}"); page.wait_for_timeout(1500)
            page.touchscreen.tap(195, 700); page.wait_for_timeout(700)
            cdp.send('HeapProfiler.collectGarbage')
            heap = cdp.send('Runtime.getHeapUsage')['usedSize'] / 1e6
            lis = page.evaluate("() => { const g = window.__studio.game; const sc = g.scene.scenes[0]; return [sc.input.listenerCount('pointerdown'), g.input.listenerCount ? g.input.listenerCount('pointerdown') : -1, sc.state]; }")
            med = sorted(ft)[len(ft) // 2] if ft else 0
            rows.append((w + 1, round(heap, 1), lis, round(med, 2)))
        for r in rows: print(f"week {r[0]:2d}: heap {r[1]:5.1f} MB | touch listeners on the scene {r[2][0]} | state after play again {r[2][2]} | median frame {r[3]} ms")
        b.close()
    httpd.shutdown()
print('page errors:', errors[:3])
