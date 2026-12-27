"""Top Heavy: a frame every four seconds of the intended player's night (17 frames), to measure a look across a whole night and not
on one flattering picture. Usage: python3 tools/dev/th_sample.py game prefix    -> prefix_00.png .. prefix_16.png (360 x 640)
Then run tools/dev/look.py on each; it writes a _look.png sheet beside every picture: do not measure those.
"""
import base64, io, sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from PIL import Image
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
game, pre = sys.argv[1], sys.argv[2]
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': 360, 'height': 640})
    page.goto(f'{base}/games/{game}/index.html?mode=clip&seed=1'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
    page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }")
    for k in range(17):
        page.evaluate("() => { const S = window.__studio; for (let f = 0; f < 240; f++) { S.setInput(S.api.policies.intended()); S.step(1); } }")
        Image.open(io.BytesIO(base64.b64decode(page.evaluate("window.__studio.capture()").split(',')[1]))).convert('RGB').save(f'{pre}_{k:02d}.png')
    b.close()
