# Undertow (grey toy): pictures of a hunt, drawn by the real page in clip mode (fixed steps).
# Usage:  python3 tools/dev/ut_shot.py [ships, e.g. 1,2,3] [player: intended|person40|novice|wild|idle] [seconds, e.g. 0,1,2,4] [seed]
#   a second may also be a moment: lock (a red line), cut, coil (on the mast), held (a sailor in the arm), sink (going under), end (the card),
#   ready (long enough to coil, arm under water), harp (a harpoon in the air), fall (someone dropped by a cut)
# Writes /home/claude/shots/ut/S<ship>_<player>_<moment>.png (720 x 1280) and one sheet per ship, S<ship>_<player>_sheet.png.
# UT_GAME=undertow-deep in front draws the real game instead (360 x 640, to /home/claude/shots/ud/).
import sys, os, base64, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
from PIL import Image

GAME = os.environ.get('UT_GAME', 'toy-undertow')
ships = [int(x) for x in (sys.argv[1] if len(sys.argv) > 1 else '1,2,3').split(',')]
policy = sys.argv[2] if len(sys.argv) > 2 else 'intended'
moments = (sys.argv[3] if len(sys.argv) > 3 else '0,held,lock,coil,end').split(',')
seed = int(sys.argv[4]) if len(sys.argv) > 4 else 3
out = '/home/claude/shots/' + ('ut' if GAME == 'toy-undertow' else 'ud')
os.makedirs(out, exist_ok=True)
errors = []
# step until the moment comes (or 150 s of play), then draw one more frame and hand back the picture
STEP = """([policy, moment, hints]) => { const S = window.__studio, sim = () => S.api.sim(); window.__ffHints = hints;
  const pol = policy === 'idle' ? (() => ({ down: false })) : S.api.policies[policy];
  const secs = parseFloat(moment), a = () => sim().arm;
  const there = () => !isNaN(secs) ? sim().t >= secs : moment === 'lock' ? sim().guards.some((g) => g.state === 'lock' && g.t < g.lockT * 0.5) : moment === 'cut' ? a().stun > 0.2
    : moment === 'coil' ? !!a().wrap && Math.abs(a().wrap.th) > 7 : moment === 'ready' ? a().len >= sim().need && !a().wrap && !a().trail.length : moment === 'harp' ? sim().harps.length > 0 : moment === 'fall' ? sim().crew.some((c) => c.state === 'fall' || c.state === 'swim') : moment === 'held' ? a().held.length > 0 && a().y < 262 : moment === 'end' || moment === 'sink' ? S.api.status().state !== 'playing' : false;
  let n = 0; while (!there() && n < 9000) { S.setInput(pol(S.api.observe(), 0)); S.step(1); n++; }
  if (moment === 'end') for (let i = 0; i < 200; i++) { S.setInput({ down: false }); S.step(1); }
  if (moment === 'sink') for (let i = 0; i < 55; i++) { S.setInput({ down: false }); S.step(1); }
  return [S.capture(), there(), sim().t, S.api.status().state]; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for ship in ships:
        page = b.new_page(viewport={'width': 360, 'height': 640})
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{base}/games/{GAME}/index.html?mode=clip&seed={seed}&level={ship}')
        page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
        page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
        shots = []
        for m in moments:
            png, ok, t, state = page.evaluate(STEP, [policy, m, True])
            im = Image.open(io.BytesIO(base64.b64decode(png.split(',')[1]))).convert('RGB')
            im.save(f'{out}/S{ship}_{policy}_{m}.png')
            shots.append(im.resize((360, 640)))
            print(f'ship {ship} {policy} {m}: {"reached" if ok else "NOT reached"} at {t:.1f} s ({state})')
        sheet = Image.new('RGB', (364 * len(shots) - 4, 640), (255, 255, 255))
        for i, im in enumerate(shots): sheet.paste(im, (i * 364, 0))
        sheet.save(f'{out}/S{ship}_{policy}_sheet.png')
        page.close()
    b.close()
print('page errors:', errors)
