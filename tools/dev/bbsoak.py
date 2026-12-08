# Black Box chapter one: time. (1) how long the page takes to show its start screen and to finish drawing the five worlds,
# (2) what PLAY AGAIN costs (slowest frame around the restart), each with the processor at full speed and slowed 6x;
# (3) many runs in a row with real touches (a held drag to walk, then the run is ended, then a real tap on PLAY AGAIN):
# page errors, frame cost, memory after garbage collection, the cached rows, and touch listeners after each run.
# usage: bbsoak.py [runs]   (uses the bundle in dist/black-box-site)
import sys, time, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 20
d = '/home/claude/pixel-studio/dist/black-box-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
SC = "window.__studio.game.scene.scenes[0]"
HOOK = """() => { const P = window.BBPixel, f0 = P.frame; window.__ft = []; P.frame = function (sc, ctx) { const t = performance.now(); f0(sc, ctx); window.__ft.push(performance.now() - t); }; }"""
CACHE = """() => { const c = window.BBPixel.cache(); let rows = 0, bytes = 0; for (const k in c.rowCache) { rows += c.rowCache[k].size; } bytes = rows * 360 * 4; let w = 0; for (const k in c.worlds) { const b = c.worlds[k].wb; w += b.R.length * 3; } return [rows, Math.round(bytes / 1e5) / 10, Math.round(w / 1e5) / 10, Object.keys(c.patches).length]; }"""
errors = []
def walk(page, cdp, ms):
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 195, 'y': 600}]})
    for k in range(1, 7): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 195, 'y': 600 - 6 * k}]})
    page.wait_for_timeout(ms); cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{httpd.server_address[1]}/index.html'
    with sync_playwright() as p:
        b = launch(p)
        for rate in (1, 6):
            page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
            page.on('pageerror', lambda e: errors.append(str(e)[:120]))
            cdp = page.context.new_cdp_session(page); cdp.send('Emulation.setCPUThrottlingRate', {'rate': rate})
            t0 = time.time(); page.goto(url); page.wait_for_function('window.__studio && window.__studio.ready && window.BBPixel && window.BBPixel.cache && window.BBPixel.cache()', timeout=60000)
            load = time.time() - t0
            page.wait_for_function('window.BBPixel.cache().built >= 5', timeout=60000); built = time.time() - t0
            page.evaluate(HOOK); page.touchscreen.tap(195, 700); page.wait_for_timeout(400); walk(page, cdp, 900)
            page.evaluate(f"() => {{ const sc = {SC}; sc.finish(false, 'TEST'); }}"); page.wait_for_timeout(2600)
            page.evaluate("() => { window.__ft.length = 0; }")
            page.touchscreen.tap(195, 700); page.wait_for_timeout(900)
            ft = page.evaluate("() => window.__ft.slice()")
            print(f"cpu x{rate}: page to start screen {load:.2f} s, five worlds drawn {built:.2f} s | play again: slowest frame {max(ft):.0f} ms (a normal frame {sorted(ft)[len(ft) // 2]:.1f} ms)")
            page.close()
        page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(str(e)[:120]))
        cdp = page.context.new_cdp_session(page)
        page.goto(url); page.wait_for_function('window.__studio && window.__studio.ready && window.BBPixel && window.BBPixel.cache() && window.BBPixel.cache().built >= 5', timeout=60000)
        page.evaluate(HOOK); page.touchscreen.tap(195, 700); page.wait_for_timeout(400)
        rows = []
        for r in range(RUNS):
            page.evaluate("() => { window.__ft.length = 0; }")
            walk(page, cdp, 1200 + 300 * (r % 4))
            ft = page.evaluate("() => window.__ft.slice()")
            st = page.evaluate(f"() => {SC}.state")
            if st == 'playing': page.evaluate(f"() => {{ const sc = {SC}; sc.finish({'true' if r % 2 else 'false'}, 'TEST'); }}")
            page.wait_for_timeout(2600); page.touchscreen.tap(195, 700); page.wait_for_timeout(500)
            cdp.send('HeapProfiler.collectGarbage')
            heap = cdp.send('Runtime.getHeapUsage')['usedSize'] / 1e6
            info = page.evaluate(f"() => {{ const g = window.__studio.game, sc = {SC}; return [sc.input.listenerCount('pointerdown'), sc.state]; }}")
            c = page.evaluate(CACHE)
            rows.append((r + 1, round(heap, 1), info, round(sorted(ft)[len(ft) // 2], 2) if ft else 0, c))
        for r in rows: print(f"run {r[0]:2d}: heap {r[1]:5.1f} MB | cached rows {r[4][0]} ({r[4][1]} MB), worlds {r[4][2]} MB, sign patches {r[4][3]} | listeners {r[2][0]} | after play again {r[2][1]} | median frame {r[3]} ms")
        b.close()
    httpd.shutdown()
print('page errors:', errors[:3])
