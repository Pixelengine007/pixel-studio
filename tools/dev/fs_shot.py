# First Sight (grey toy): pictures of staged moments, drawn by the real page in clip mode (fixed steps).
# Usage:  python3 tools/dev/fs_shot.py [levels, e.g. 1,2,3] [policy: intended|idle|nogate|nobread] [seconds, e.g. 0,4,8,12]
# Writes /home/claude/shots/fs/L<level>_<policy>_<second>.png (720 x 1280) and one sheet per level, L<level>_<policy>_sheet.png.
import sys, os, base64, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
from PIL import Image

GAME = os.environ.get('FS_GAME', 'toy-first-sight')
levels = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '1,2,3,4').split(',')]
policy = sys.argv[2] if len(sys.argv) > 2 else 'intended'
times = [float(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '0,3,6,9,12,16').split(',')]
out = '/home/claude/shots/fs'
os.makedirs(out, exist_ok=True)
errors = []
STEP = """([policy, frames]) => { const S = window.__studio; const pol = policy === 'idle' ? (() => ({ down: false })) : S.api.policies[policy];
  if (!window.__pol || window.__polName !== policy) { window.__pol = pol; window.__polName = policy; }
  for (let i = 0; i < frames; i++) { S.setInput(window.__pol(S.api.observe(), 0)); S.step(1); }
  return [S.api.status(), S.api.observe().count]; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for lv in levels:
        page = b.new_page(viewport={'width': 360, 'height': 640})
        page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{base}/games/{GAME}/index.html?mode=clip&seed=1&level={lv}')
        page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
        page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }")
        shots, done = [], 0.0
        for t in times:
            frames = max(0, round((t - done) * 60)); done = t
            st = page.evaluate(STEP, [policy, frames])
            png = base64.b64decode(page.evaluate('window.__studio.capture()').split(',')[1])
            name = f'{out}/L{lv}_{policy}_{t:g}.png'
            open(name, 'wb').write(png); shots.append(Image.open(io.BytesIO(png)).convert('RGB'))
            print(f'yard {lv} {policy} t={t:g}', st)
        w, h = shots[0].size
        sheet = Image.new('RGB', (w // 2 * len(shots), h // 2), (0, 0, 0))
        for i, im in enumerate(shots): sheet.paste(im.resize((w // 2, h // 2), Image.LANCZOS), (i * (w // 2), 0))
        sheet.save(f'{out}/L{lv}_{policy}_sheet.png')
        page.close()
    b.close()
print('errors', errors[:6])
