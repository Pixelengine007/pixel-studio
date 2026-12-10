# Hearsay chapter one: the start screen that plays the first day by itself (version 19), filmed as a strip of frames.
# usage: hs_demo.py [tag] [seed] [every-seconds] [nowords] [W H]
#   -> /home/claude/shots/hs/<tag>_demo.png (sheet, frames side by side at half size) and <tag>_demo<i>.png (full size)
# nowords: the words are left out (every word on screen is drawn with drawImage, the picture with putImageData), to judge
# whether the picture alone tells what to do.
import sys, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from PIL import Image
tag = sys.argv[1] if len(sys.argv) > 1 else 'v'
seed = int(sys.argv[2]) if len(sys.argv) > 2 else 8
every = float(sys.argv[3]) if len(sys.argv) > 3 else 0.5
nowords = len(sys.argv) > 4 and sys.argv[4] == 'nowords'
W, H = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (360, 640)
OUT = '/home/claude/shots/hs/'; errors = []; shots = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = open_game(b, base, 'hearsay', 'clip', seed, errors, ''); page.set_viewport_size({'width': W, 'height': H})
    page.evaluate("() => { const S = window.__studio; S.setInput({ down: false }); S.step(2); }")
    if nowords: page.evaluate("() => { CanvasRenderingContext2D.prototype.drawImage = function () {}; }")
    # back to the start screen: the scene as it was created, before any tap
    page.evaluate("() => { const S = window.__studio, sc = S.game.scene.scenes[0]; sc.state = 'ready'; S.step(1); }")
    n = int(7.2 / every) + 1
    for i in range(n):
        u = page.evaluate("() => { const S = window.__studio, sc = S.game.scene.scenes[0]; return sc.t; }")
        shots.append((u, Image.open(io.BytesIO(page.screenshot())).convert('RGB')))
        page.evaluate(f"() => window.__studio.step({max(1, round(every * 60))})")
    t0 = shots[0][0]
    cols = 8; rows = (len(shots) + cols - 1) // cols; tw, th = W // 2, H // 2
    sheet = Image.new('RGB', (cols * (tw + 4), rows * (th + 4)), (30, 30, 36))
    for i, (u, s) in enumerate(shots):
        s.save(OUT + f'{tag}_demo{i}.png')
        sheet.paste(s.resize((tw, th), Image.LANCZOS), ((i % cols) * (tw + 4), (i // cols) * (th + 4)))
    sheet.save(OUT + f'{tag}_demo.png'); b.close()
print('frames', len(shots), 't', [round(u - t0, 2) for u, _ in shots], 'errors', errors[:3])
