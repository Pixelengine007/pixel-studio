"""Top Heavy: frames of the real page in clip mode from the moment a condition first holds.
Usage: [GAME=top-heavy] python3 tools/dev/th_when.py player seed "js condition on s (the sim) and sc (the scene)" out.png x0 y0 x1 y1 zoom [n_frames every [W H]]
  e.g. python3 tools/dev/th_when.py intended 1 "s.p.on === 'table' && s.p.x > 205" /home/claude/shots/th/face.png 0 0 360 640 1
One frame is saved as it is (ready for tools/dev/look.py); several are joined into a strip with black lines between them: do not
measure a strip, the black lines count as near-black. PUSH=n walks right for n frames first; HACK="js" changes the night by hand.
"""
import base64, io, os, sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from PIL import Image
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
player, seed, cond, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
crop = [int(v) for v in sys.argv[5:9]]; zoom = int(sys.argv[9]); n = int(sys.argv[10]) if len(sys.argv) > 10 else 1; every = int(sys.argv[11]) if len(sys.argv) > 11 else 6
W, H = (int(sys.argv[12]), int(sys.argv[13])) if len(sys.argv) > 13 else (360, 640)
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': W, 'height': H}); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)))
    page.goto(f'{base}/games/' + os.environ.get('GAME', 'top-heavy') + '/index.html?mode=clip&seed={seed}')
    page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
    page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }")
    t = page.evaluate("""([player, cond]) => { const S = window.__studio, f = new Function('s', 'sc', 'return ' + cond); let k = 0; for (; k < 60 * 200; k++) { const s = S.api.sim(); if (f(s, S.api.scene())) break; S.setInput(player === 'idle' ? { down: false } : S.api.policies[player]()); S.step(1); } return [S.api.sim().t, k]; }""", [player, cond])
    import os
    if os.environ.get('PUSH'):      # then walk right for PUSH frames at a gentle pace
        page.evaluate("(n) => { const S = window.__studio; for (let k = 0; k < n; k++) { S.setInput({ down: false, move: 0.35, jump: false, drop: false }); S.step(1); } }", int(os.environ['PUSH']))
        print(page.evaluate("(() => { const s = window.__studio.api.sim(); return [s.p.x, s.p.on, s.st.items.map((i) => i.id).join(','), s.bonks, s.fell]; })()"))
    if os.environ.get('HACK'):      # a picture test only: change the night by hand, then draw two frames
        page.evaluate("(js) => { const S = window.__studio, s = S.api.sim(), sc = S.api.scene(); new Function('s', 'sc', js)(s, sc); S.setInput({ down: false, move: 0, jump: false, drop: false }); S.step(2); }", os.environ['HACK'])
    ims = []
    for i in range(n):
        img = Image.open(io.BytesIO(base64.b64decode(page.evaluate("window.__studio.capture()").split(',')[1]))).convert('RGB').crop(crop)
        ims.append(img.resize((img.width * zoom, img.height * zoom), Image.NEAREST))
        page.evaluate("([player, e]) => { const S = window.__studio; for (let k = 0; k < e; k++) { S.setInput(player === 'idle' ? { down: false } : S.api.policies[player]()); S.step(1); } }", [player, every])
    b.close()
if n == 1: ims[0].save(out); print('saved', out, 'at t', round(t[0], 2), 'errors', errs[:2]); sys.exit(0)
cols = min(8, n); rows = (n + cols - 1) // cols; fw, fh = ims[0].size
s = Image.new('RGB', (cols * (fw + 4), rows * (fh + 4)), (0, 0, 0))
for i, im in enumerate(ims): s.paste(im, ((i % cols) * (fw + 4), (i // cols) * (fh + 4)))
s.save(out); print('saved', out, 'at t', round(t[0], 2), 'errors', errs[:2])
