"""Floor Thirteen (the game): staged pictures of moments the play-mode checks do not reach, for looking at enlarged.
Usage: python3 tools/dev/fh_shots.py [W H]   -> /home/claude/shots/fh/stage_*.png (and *_x3.png crops)
"""
import sys, os
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
from PIL import Image

W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)
OUT = '/home/claude/shots/fh'; os.makedirs(OUT, exist_ok=True)
errors = []
SC = "window.__studio.game.scene.scenes[0]"
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = b.new_page(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True)
    page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
    page.goto(f'{base}/games/floor-thirteen/index.html'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000); page.wait_for_timeout(500)
    box = page.evaluate("(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; })()")
    cx, cy = box[0] + box[2] / 2, box[1] + box[3] * 0.75
    page.touchscreen.tap(cx, cy); page.wait_for_function("window.__studio.game.scene.scenes[0].waiting().length > 0", timeout=15000); page.wait_for_timeout(300)
    def shot(name, js, wait=400):
        page.evaluate(f"(() => {{ const s = {SC}; {js} }})()"); page.wait_for_timeout(wait); page.screenshot(path=f'{OUT}/stage_{name}.png')
    # a guest boards at floor 5: the gate open, the figure half way into the cage
    shot('board', "s.car.y = 580 - 5 * 40; s.car.v = 0; const g = s.waiting()[0]; g.floor = 5; s.openGate(5);", 350)
    # it rings at floor 7 while you stand at floor 6: pale eyes in a dark corridor
    shot('eyes', "s.served = 1; s.it.active = true; s.it.ringing = true; s.it.floor = 7; s.it.rings = 1; s.it.moveT = 30; s.car.y = 580 - 6 * 40; s.car.v = 0;", 300)
    # a guest delivered at floor 3 walks off down the corridor
    shot('leave', "s.car.y = 580 - 3 * 40; s.car.v = 0; if (s.rider) { s.rider.dest = 3; s.openGate(3); }", 900)
    # near dawn: the sky over the roof turns, the gauge is red
    shot('dawn', "s.t = 150; s.dawnLeft = 20;", 300)
    shot('lost', "s.finish(false, 'IT STEPPED IN WITH YOU');", 1500)
    page.evaluate(f"(() => {{ const s = {SC}; s.scene.restart(); }})()"); page.wait_for_timeout(600)
    shot('won', "s.served = 6; s.finish(true);", 1500)
    b.close()
print('errors', errors[:3] or 'none')
k = 390 / 360
def crop(name, x0, y0, x1, y1, z=3):
    im = Image.open(f'{OUT}/stage_{name}.png'); oy = round((H * 360 / W - 640) / 2)
    im.crop((round(x0 * k), round((y0 + oy) * k), round(x1 * k), round((y1 + oy) * k))).resize((round((x1 - x0) * k * z), round((y1 - y0) * k * z)), Image.NEAREST).save(f'{OUT}/stage_{name}_x3.png')
crop('board', 100, 340, 320, 400); crop('eyes', 10, 300, 240, 360); crop('leave', 10, 440, 240, 500); crop('dawn', 0, -70, 360, 80, 2)
