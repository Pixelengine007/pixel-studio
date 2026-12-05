import sys, functools, http.server, socketserver, threading
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch
d = '/home/claude/pixel-studio/dist/hearsay-site'
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
errors = []
with socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=d)) as httpd:
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = launch(p)
        page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=2)
        page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
        page.goto(f'http://127.0.0.1:{httpd.server_address[1]}/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(500)
        page.screenshot(path='/home/claude/shots/hs/c1_phone_start.png')
        page.touchscreen.tap(195, 600); page.wait_for_timeout(300)
        st = page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; return {v: sc.v.map(p => [p.name, p.x, p.y, p.house]), houses: sc.houses.map(h => [h.id, h.x, h.y, h.occ.length, h.row])}; })()")
        sx = 390/360
        top = next(h for h in st['houses'] if h[4] == 0 and h[3] > 0); bottom = st['houses'][9]
        v = next(v for v in st['v'] if v[3] == top[0])
        page.touchscreen.tap(v[1]*sx, v[2]*sx); page.wait_for_timeout(200)
        page.touchscreen.tap(bottom[1]*sx, bottom[2]*sx); page.wait_for_timeout(1500)
        page.screenshot(path='/home/claude/shots/hs/c1_phone_play.png')
        print(page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; return [sc.OY, sc.H, sc.v.filter(p=>p.state==='walk').map(p=>[p.name, Math.round(p.x), Math.round(p.y), p.path.length])]; })()"))
        page.evaluate("() => { const S=window.__studio, sc=S.game.scene.scenes[0]; const f=S.api.policies.intended; let i=0; while(!(sc.phase==='night' && sc.left<4.4) && i<20000){ S.setInput(f(S.api.observe(),i)); S.step(1); i++; } S.setInput({down:false}); }")
        page.wait_for_timeout(300); page.screenshot(path='/home/claude/shots/hs/c1_phone_night.png')
        b.close()
    httpd.shutdown()
print('errors', errors)
