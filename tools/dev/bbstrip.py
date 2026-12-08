# Black Box chapter one: film strips of the moving moments, to judge motion as motion (stills hide jerks and pauses).
# A whole run is drawn frame by frame in clip mode (the game's own clock, so every frame is the frame a player would see),
# every 2nd frame is kept with what happened in it, and strips are cut around each moment:
#   zoomin (your first step), walk, dark (a sign goes out near you), creep (its eyes in the dark beside you),
#   reveal (it caught by a light), end (the run's end and the zoom out).
# usage: bbstrip.py <policy|stall> <seed> [crop: full|you]   -> /home/claude/shots/bb/strip_<policy>_<seed>_<moment>.png
import sys, io, base64, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
from PIL import Image
pol, seed = sys.argv[1], int(sys.argv[2])
crop = sys.argv[3] if len(sys.argv) > 3 else 'full'
RUN = """([pol, tail]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api, ctx = S.game.context, P = window.BBPixel, cv = S.game.canvas;
  const Y0 = 76, ROWH = 30, rowOf = (y) => Math.max(0, Math.min(15, Math.floor((y - Y0) / ROWH)));
  const f = pol === 'smoke' ? A.policies.fair : pol === 'stall' ? ((o, k) => k < 150 ? A.policies.fair(o, k) : { down: false }) : A.policies[pol], out = []; let i = 0, endN = 0, prev = null;      // stall: plays fairly 2.5 s, then freezes (to see the smoke take you)
  while (i < 60 * 80) {
    const playing = sc.state === 'playing';
    if (!playing && ++endN > tail) break;
    if (pol === 'smoke' && i === 150) { sc.smokeY = Math.min(sc.smokeY, sc.p.y + 40); sc.lights[sc.myRow()].call = 99; }      // smoke: staged, the smoke brought close behind you, then you stand still
    S.setInput(playing ? (pol === 'smoke' && i >= 150 ? { down: false } : f(A.observe(), i)) : { down: false }); S.step(1); i++; P.frame(sc, ctx);
    const ir = rowOf(sc.it.y), my = rowOf(sc.p.y), c = P.cache();
    const e = { i, t: +sc.t.toFixed(2), state: sc.state, why: sc.why || '', K: c.view.K, py: Math.round(sc.p.y), it: ir, my, lit: sc.lit(ir), frozen: sc.it.frozen,
      dark: prev && prev.myLit && !sc.lit(my), eyes: playing && !sc.lit(ir) && !sc.it.frozen && Math.abs(sc.it.y - sc.p.y) < 46, endT: +(sc.endT || 0).toFixed(2), myLit: sc.lit(my),
      reveal: prev && !prev.frozen && sc.it.frozen && sc.it.moves > 0, first: !!sc.firstMove, sy: Math.round(sc.p.y * c.view.K - c.view.by0), by0: c.view.by0 };
    if (i % 2 === 0) e.png = cv.toDataURL('image/png');
    out.push(e); prev = e;
  }
  return out;
}"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); page = b.new_page(viewport={'width': 360, 'height': 640})
    page.on('pageerror', lambda e: errors.append(str(e)[:120]))
    page.goto(f'{base}/games/black-box/index.html?mode=clip&seed={seed}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
    page.evaluate('() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }')
    ev = page.evaluate(RUN, [pol, 240])
    b.close()
img = lambda e: Image.open(io.BytesIO(base64.b64decode(e['png'].split(',')[1]))).convert('RGB')
def strip(frames, name, box=None, cols=8):
    fr = [img(e) for e in frames if 'png' in e]
    if box: fr = [f.crop(box) for f in fr]
    if not fr: print(name, 'no frames'); return
    w, h = fr[0].size; rows = (len(fr) + cols - 1) // cols
    out = Image.new('RGB', (cols * (w + 3), rows * (h + 3)), (30, 30, 36))
    for k, f in enumerate(fr): out.paste(f, ((k % cols) * (w + 3), (k // cols) * (h + 3)))
    path = f'/home/claude/shots/bb/strip_{pol}_{seed}_{name}.png'; out.save(path)
    print(f"{name:7s} frames {frames[0]['i']}-{frames[-1]['i']} (t {frames[0]['t']}-{frames[-1]['t']} s) K {frames[0]['K']}->{frames[-1]['K']} -> {path} {out.size}")
def around(k, before, after, every=2):
    return [e for e in ev[max(0, k - before):k + after] if e['i'] % every == 0]
idx = lambda cond: next((k for k, e in enumerate(ev) if cond(e)), None)
summ = ev[-1]; print(f"{pol} seed {seed}: {summ['state']} {summ['why']} after {sum(1 for e in ev if e['state'] == 'playing')} frames")
k = idx(lambda e: e['first'])
if k is not None: strip(around(k, 4, 44, 4), 'zoomin')
k2 = idx(lambda e: e['first'] and e['K'] == 2.5)
if k2 is not None: strip(around(k2 + 20, 0, 64, 4), 'walk', (0, 200, 360, 640))
k = idx(lambda e: e['dark'] and e['K'] == 2.5)
if k is not None: strip(around(k, 8, 40, 4), 'dark')
k = idx(lambda e: e['eyes'] and e['K'] == 2.5)
if k is not None: strip(around(k, 4, 60, 4), 'creep')
k = idx(lambda e: e['reveal'] and e['K'] == 2.5)
if k is not None: strip(around(k, 8, 32, 2), 'reveal')
k = idx(lambda e: e['state'] != 'playing')
if k is not None: strip(around(k, 6, 240, 8), 'end')
json.dump([{x: e[x] for x in e if x != 'png'} for e in ev], open(f'/home/claude/shots/bb/strip_{pol}_{seed}.json', 'w'))
print('errors', errors)
