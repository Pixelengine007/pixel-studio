# Picture of the figure look page: python3 lookshot.py [prefix] [seconds]
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
from PIL import Image
prefix = sys.argv[1] if len(sys.argv) > 1 else 'look'
secs = float(sys.argv[2]) if len(sys.argv) > 2 else 0.6
out = Path('/home/claude/shots/nt'); out.mkdir(parents=True, exist_ok=True); errors = []
with serve_repo() as base, sync_playwright() as p:
    br = launch(p); page = br.new_page(viewport={'width': 360, 'height': 820})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(f'{base}/games/look-figure/index.html'); page.wait_for_timeout(int(secs * 1000))
    page.screenshot(path=str(out / f'{prefix}.png')); br.close()
im = Image.open(out / f'{prefix}.png')
im.crop((0, 0, 360, 236)).resize((1080, 708), Image.NEAREST).save(out / f'{prefix}_stand_x3.png')
im.crop((0, 236, 360, 580)).resize((1080, 1032), Image.NEAREST).save(out / f'{prefix}_seat_x3.png')
print('errors', errors)
