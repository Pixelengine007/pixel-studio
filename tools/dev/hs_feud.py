# Hearsay chapter one: who can and who can't share a house, as the picture shows it. Plays the intended player to the start of a
# day, then shoots the day as it stands (nobody chosen) and with each of the first lonely villagers chosen.
# usage: hs_feud.py [tag] [seed] [day,day,...] -> /home/claude/shots/hs/<tag>_feud.png (sheet) and <tag>_f<day>_<k>.png
import sys, io
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from PIL import Image
tag = sys.argv[1] if len(sys.argv) > 1 else 'fd'; seed = int(sys.argv[2]) if len(sys.argv) > 2 else 8
days = [int(d) for d in (sys.argv[3] if len(sys.argv) > 3 else '1,3,5').split(',')]
OUT = '/home/claude/shots/hs/'; errors = []; shots = []; notes = []
SC = "window.__studio.game.scene.scenes[0]"
TO_DAY = """(n) => { const S = window.__studio, sc = S.game.scene.scenes[0], f = S.api.policies.intended; let i = 0;
  // play the intended player until the morning before day n, then skip the morning without a move on day n
  while (i < 60000 && S.api.status().state === 'playing' && !(sc.phase === 'day' && sc.night === n - 1)) { S.setInput(f(S.api.observe(), i)); S.step(1); i++; }
  S.setInput({ down: false }); S.step(40); sc.intro = false; return [sc.phase, sc.night, S.api.status().state, Object.keys(sc.feuds).length]; }"""
TAP = """([x, y]) => { const S = window.__studio; S.setInput({ down: true, x, y }); S.step(1); S.setInput({ down: false }); S.step(1); }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for d in days:
        page = open_game(b, base, 'hearsay', 'clip', seed, errors, ''); page.set_viewport_size({'width': 360, 'height': 640})
        st = page.evaluate(TO_DAY, d) if d > 1 else page.evaluate(f"() => {{ const S = window.__studio; S.setInput({{ down: false }}); S.step(40); {SC}.intro = false; return [{SC}.phase, {SC}.night, 'playing', Object.keys({SC}.feuds).length]; }}")
        lone = page.evaluate(f"() => {SC}.v.filter(p => p.alive && (p.state === 'out' || (p.state === 'home' && {SC}.houses[p.house].occ.length < 2))).map(p => [p.id, p.x, p.y])")
        notes.append((d, st, 'lonely', [l[0] for l in lone]))
        page.evaluate("() => window.__studio.step(2)"); shots.append((f'{tag}_f{d}_0.png', Image.open(io.BytesIO(page.screenshot())).convert('RGB')))
        for k, (pid, x, y) in enumerate(lone[:2]):
            page.evaluate(TAP, [x, y]); page.evaluate("() => window.__studio.step(16)")
            shots.append((f'{tag}_f{d}_{k + 1}.png', Image.open(io.BytesIO(page.screenshot())).convert('RGB')))
            page.evaluate(TAP, [180, 20])      # let go (a tap on the strip at the top)
        page.close()
    o = Image.new('RGB', (len(shots) * 243, 432), (30, 30, 36))
    for i, (n, s) in enumerate(shots): s.save(OUT + n); o.paste(s.resize((240, 427), Image.LANCZOS), (i * 243, 0))
    o.save(OUT + f'{tag}_feud.png'); b.close()
for n in notes: print(n)
print('errors', errors[:3])
