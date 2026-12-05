import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = b.new_page(viewport={'width': 1280, 'height': 800})
    page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.on('console', lambda m: errors.append(f'console {m.type}: {m.text}') if m.type == 'error' else None)
    page.goto(f'{base}/games/night-train/index.html'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(800)
    box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()"); print('canvas', box)
    cx, cy = box[0] + box[2] * 0.5, box[1] + box[3] * 0.75
    page.mouse.click(cx, cy); page.wait_for_timeout(300)
    st = lambda: page.evaluate("(() => { const sc = window.__studio.game.scene.scenes[0]; return [sc.state, +sc.t.toFixed(1), Math.round(sc.p.x), Math.round(sc.p.y), sc.p.run, window.__studio.seed]; })()")
    print(st())
    page.mouse.move(cx, cy); page.mouse.down(); page.mouse.move(cx, cy - 12 * box[3] / 640, steps=3); page.wait_for_timeout(1500); print('tiptoe up', st())
    page.mouse.move(cx - 38 * box[3] / 640, cy - 4, steps=3); page.wait_for_timeout(700); page.screenshot(path='/home/claude/shots/nt/live_run.png'); print('run left', st())
    page.mouse.up(); page.wait_for_timeout(300)
    # frame pacing over three seconds of real play
    fps = page.evaluate("() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(n / 3); }; requestAnimationFrame(f); })"); print('fps', round(fps, 1))
    # let it run into the first tunnel untouched, then to the end
    page.wait_for_timeout(11000); page.screenshot(path='/home/claude/shots/nt/live_dark.png'); print('later', st())
    page.wait_for_timeout(16000); print('end', st()); page.screenshot(path='/home/claude/shots/nt/live_end.png')
    page.mouse.click(cx, cy); page.wait_for_timeout(500); print('again', st())
    print('errors', errors[:4]); b.close()
