"""A sheet of frames of one Invented Worlds game, for the review before publishing.

Usage: python3 arcade/worlds/shots.py <slug> "<spec>;<spec>;..."   ->  /tmp/shots-<slug>.png (360 x 640 a frame)
  title            the real page after 9 s (the start screen with its demo)
  L<n>@<frames>    level n, the intended player for that many frames
  L<n>?<js>+<k>    level n, the intended player until the JS condition on the observation `o` holds, then k frames without input
  L<n>x            level n, no input for 75 s (the end of a lost game)
Example: python3 arcade/worlds/shots.py sock-monster "title;L1@300;L1?o.mode==='clear'+50;L1x"
"""
import base64, io, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / 'tools'))
from PIL import Image  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from browser import launch, open_game, serve_repo  # noqa: E402
slug, specs = sys.argv[1], sys.argv[2].split(';')
STEP = """([n, on]) => { const S = window.__studio, P = on ? S.api.policies.intended : (() => ({ down: false })); for (let f = 0; f < n; f++) { S.setInput(P(S.api.observe(), window.__f = (window.__f || 0) + 1)); S.step(1); } const o = S.api.observe(); return [o.mode, o.got, o.lives, S.api.status().score]; }"""
UNTIL = """([cond, max]) => { const S = window.__studio, P = S.api.policies.intended, C = new Function('o', 'return ' + cond); let f = 0; for (; f < max; f++) { const o = S.api.observe(); if (C(o)) break; S.setInput(P(o, window.__f = (window.__f || 0) + 1)); S.step(1); } return f; }"""
errs, ims = [], []
with serve_repo() as base, sync_playwright() as p:
    br = launch(p)
    for sp in specs:
        if sp == 'title':
            pg = br.new_page(viewport={'width': 360, 'height': 640}); pg.on('pageerror', lambda e: errs.append(str(e))); pg.goto(f'{base}/games/{slug}/index.html'); time.sleep(9)
            pg.screenshot(path='/tmp/shot-title.png'); ims.append(Image.open('/tmp/shot-title.png').convert('RGB').resize((360, 640))); pg.close(); continue
        lv = int(sp[1]); rest = sp[2:]; pg = open_game(br, base, slug, 'clip', 2, errs, f'level={lv}' if lv > 1 else '')
        if rest.startswith('@'): print(sp, pg.evaluate(STEP, [int(rest[1:]), True]))
        elif rest.startswith('?'): cond, _, extra = rest[1:].rpartition('+'); print(sp, pg.evaluate(UNTIL, [cond, 6000]), pg.evaluate(STEP, [int(extra), False]))
        else: print(sp, pg.evaluate(STEP, [60 * 75, False]))
        d = pg.evaluate('window.__studio.capture()'); im = Image.open(io.BytesIO(base64.b64decode(d.split(',', 1)[1]))).convert('RGB'); ims.append(im if im.size == (360, 640) else im.resize((360, 640), Image.NEAREST)); pg.close()
    br.close()
sheet = Image.new('RGB', (360 * len(ims), 640), (20, 20, 20))
for i, im in enumerate(ims): sheet.paste(im, (i * 360, 0))
sheet.save(f'/tmp/shots-{slug}.png'); print(sheet.size, 'errors', errs[:3])
