"""Frames of an Invented Worlds game as the intended player plays it (clip mode), for look rounds.
Usage: python3 arcade/worlds/frames.py <slug> <s1,s2,...> [--seed N] [--level L] [--out DIR]
Writes DIR/<slug>_<sec>.png at the game's 360 x 640 pixels and DIR/<slug>_sheet.png (all frames side by side), prints page errors.
--level starts at that level (the save is set so it is open)."""
import base64, io, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'tools'))
from PIL import Image
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo

args = sys.argv[1:]
slug, secs = args[0], [float(v) for v in args[1].split(',')]
seed = int(args[args.index('--seed') + 1]) if '--seed' in args else 3
level = int(args[args.index('--level') + 1]) if '--level' in args else 1
out = args[args.index('--out') + 1] if '--out' in args else '/tmp/frames'
os.makedirs(out, exist_ok=True)
errors, ims = [], []
with serve_repo() as base, sync_playwright() as p:
    br = launch(p)
    page = open_game(br, base, slug, 'clip', seed, errors, f'level={level}' if level > 1 else '')
    f0 = 0
    for s in secs:
        n = int(s * 60)
        page.evaluate("""([a, b]) => { const S = window.__studio; for (let f = a; f < b; f++) { S.setInput(S.api.policies.intended(S.api.observe(), f)); S.step(1); } }""", [f0, n])
        f0 = n
        data = page.evaluate("window.__studio.capture()")
        im = Image.open(io.BytesIO(base64.b64decode(data.split(',', 1)[1]))).convert('RGB')
        im = im.resize((360, 640), Image.NEAREST) if im.size != (360, 640) else im
        im.save(f'{out}/{slug}_{s:g}.png'); ims.append(im)
    br.close()
sheet = Image.new('RGB', (len(ims) * 368 - 8, 640), (20, 20, 24))
for i, im in enumerate(ims): sheet.paste(im, (i * 368, 0))
sheet.save(f'{out}/{slug}_sheet.png')
print('frames', len(ims), 'errors', errors[:3] if errors else 'none')
