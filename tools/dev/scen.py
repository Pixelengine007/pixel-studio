import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
errors = []
G = "const sc = window.__studio.game.scene.scenes[0], P = sc.p;"
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page.on('pageerror', lambda e: errors.append(str(e))); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(f'{base}/games/night-train/index.html?seed=5'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(700)
    ev = lambda js: page.evaluate("() => { " + G + js + " }")
    st = lambda: ev("return [sc.state, Math.round(P.x), Math.round(P.y), !!sc.seated, sc.hidden, sc.dark, Math.round(sc.nerve), +sc.left.toFixed(1)];")
    def drag(dx, dy, ms):
        page.mouse.move(195, 650); page.mouse.down(); page.mouse.move(195 + dx, 650 + dy, steps=4); page.wait_for_timeout(ms); page.mouse.up(); page.wait_for_timeout(120)
    page.mouse.move(195, 650); page.mouse.down(); page.wait_for_timeout(80); page.mouse.up(); page.wait_for_timeout(700)
    print('start', st())
    ev("P.y = 560; sc.left = 30;")                       # in the aisle level with a bench end
    drag(-16, 0, 1200); a = st(); print('1 push left at a bench end ->', a, 'entered a bay' if a[1] < 164 else 'STUCK IN AISLE')
    drag(0, -16, 1400); a = st(); print('2 push up inside the bay ->', a, 'back in aisle' if 164 <= a[1] <= 196 else 'still in bay')
    drag(60, 0, 500); a1 = st(); drag(-60, 0, 500); a2 = st(); print('3 run right then left ->', a1[1], a2[1])
    # sit beside a real passenger, be seen elsewhere, let the tunnel come
    info = ev("const s = sc.seats.find((s) => !s.who && s.i > 1 && s.i < 6 && sc.seats.some((m) => m !== s && m.i === s.i && m.side === s.side && m.who && !m.who.wrong)); P.x = 180; P.y = s.y + 70 > 580 ? s.y - 70 : s.y + 70; sc.left = 0.4; window.__seat = s; return [s.x, s.y];")
    page.wait_for_timeout(700); print('4 tunnel started', st())
    ev("const s = window.__seat; P.x = s.x; P.y = s.y; P.still = 0;")
    page.wait_for_timeout(900); a = st(); print('5 on the seat beside a real one ->', a, 'HIDDEN' if a[4] else 'not hidden')
    n0 = a[6]; page.wait_for_timeout(5000); a = st(); print('6 five seconds later ->', a, 'nerve', n0, '->', a[6], '| grabs', ev("return sc.grabs;"))
    page.screenshot(path='/home/claude/shots/nt/scen_hidden.png')
    fps = page.evaluate("() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); })"); print('fps in the tunnel', round(fps, 1))
    ev("sc.left = 0.1;"); page.wait_for_timeout(1500); print('7 light again', st(), 'seated drawn:', ev("return window.NTPixel.cache().sitK;"))
    drag(0, 16, 300); print('8 stood up', st(), ev("return +window.NTPixel.cache().sitK.toFixed(2);"))
    print('errors', errors[:4]); b.close()
