"""Frames of an arcade game as a person sees it (not the bot's fixed mode): the start screen, then play after a tap, then more taps.
Usage: python3 arcade/shots.py <slug> [out_dir] [--taps x,y;x,y...] [--at s1,s2,...]
Writes <out>/<slug>_title.png and <slug>_<t>.png (390 x 844 phone size, the canvas only), and prints page errors.
"""
import sys, os, time
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools'))
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo

slug = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith('--') else '/tmp/shots'
taps = []
ats = [1.5, 4.0]
args = sys.argv[2:]
for i, a in enumerate(args):
    if a == '--taps': taps = [tuple(float(v) for v in p.split(',')) for p in args[i + 1].split(';')]
    if a == '--at': ats = [float(v) for v in args[i + 1].split(',')]
os.makedirs(out, exist_ok=True)
errors = []
with sync_playwright() as pw, serve_repo() as base:
    br = launch(pw)
    pg = br.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(f'{base}/games/{slug}/index.html')
    pg.wait_for_function('window.Studio && window.Studio.ready', timeout=20000)
    time.sleep(1.2)
    cv = pg.query_selector('canvas')
    cv.screenshot(path=f'{out}/{slug}_title.png')
    box = cv.bounding_box()
    def tap(x, y):
        px, py = box['x'] + x / 360 * box['width'], box['y'] + y / 640 * box['height']
        pg.mouse.move(px, py); pg.mouse.down(); time.sleep(0.05); pg.mouse.up()
    tap(180, 420)
    t0 = time.time(); k = 0
    for at in ats:
        while time.time() - t0 < at:
            if k < len(taps) and time.time() - t0 > 1.2 + k * 0.7:
                tap(*taps[k]); k += 1
            time.sleep(0.02)
        cv.screenshot(path=f'{out}/{slug}_{at:g}.png')
    br.close()
print('errors', errors if errors else 'none')
