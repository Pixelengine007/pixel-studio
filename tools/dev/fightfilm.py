# Film strips of set moments of the fist fight, played by the real rules (bot mode, 60 steps a second) and drawn every frame:
#   python3 fightfilm.py <moment,moment> [every-nth-frame] [frames]   -> /home/claude/shots/fight/film/<moment>_NN.png and <moment>.png (a sheet)
# Moments: ko (your punch knocks him out), lost (his cross knocks you out), swing (his big punch breaks your guard),
# floored (his big punch lands, no guard), combo (jab, cross, hook into an open man), hit (his cross lands), idle, walk,
# yourbig (you hold and let go: your big punch breaks his guard), counter (you hit his big punch first), hisdown (his guard down, you punch),
# tired (your guard gives out), match (a real fight: the intended test player against his mind),
# string (version 15: jab, cross, hook into his raised guard: each stops there and tires it).
#   LEVEL=3 in front runs fight 3 (the test players start in fight 1 otherwise).
import os, sys, base64
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
from PIL import Image
moments = sys.argv[1].split(','); every = int(sys.argv[2]) if len(sys.argv) > 2 else 2; frames = int(sys.argv[3]) if len(sys.argv) > 3 else 24
# Version 14: his mind is switched off in set moments (window.__ffStill holds his guard up or down) so only the moment plays.
SETUP = {
  'ko': "window.__ffStill = { block: false }; E.hp = 1; sc.set(E, 'stun', 0.9); E.t = 0.1; P.pos = E.pos - 84;",
  'lost': "window.__ffStill = { block: true }; P.hp = 1; sc.set(E, 'punch', 0.26, 'cross'); E.saw = true; E.t = 0.0; P.pos = E.pos - 84;",
  'swing': "window.__ffStill = { block: true }; sc.set(E, 'windup', 1.2); E.t = 0.25; E.used = true; E.rel = true; P.pos = E.pos - 84;",
  'floored': "window.__ffStill = { block: true }; sc.set(E, 'windup', 1.2); E.t = 0.25; E.used = true; E.rel = true; P.pos = E.pos - 84;",
  'combo': "window.__ffStill = { block: false }; E.hp = 90; sc.set(E, 'stun', 0.9); E.t = 0.05; P.pos = E.pos - 84;",
  'hit': "window.__ffStill = { block: true }; sc.set(E, 'punch', 0.26, 'cross'); E.saw = true; E.t = 0.0; P.pos = E.pos - 84;",
  'idle': "window.__ffStill = { block: true };",
  'walk': "window.__ffStill = { block: true }; P.pos = -90; E.pos = 40;",
  'yourbig': "window.__ffStill = { block: true }; P.pos = E.pos - 84;",
  'counter': "window.__ffStill = { block: false }; sc.set(E, 'windup', 1.2); E.t = 0.0; E.used = true; P.pos = E.pos - 84;",
  'hisdown': "window.__ffStill = { block: false }; E.downFor = 0.5; P.pos = E.pos - 84;",
  'tired': "window.__ffStill = { block: true }; P.g = 0.06; P.pos = E.pos - 84;",
  'match': "window.__ffStill = null;",
  'string': "window.__ffStill = { block: true }; P.pos = E.pos - 84;",
}
INPUT = {      # f: frames since the setup (a tap: the right thumb down for 5 frames, then up)
  'ko': "f >= 1 && f < 6 ? { hold: true } : { block: true }",
  'lost': "{}",
  'swing': "{ block: true }",
  'floored': "{}",
  'combo': "(f >= 1 && f < 6) || (f >= 16 && f < 20) || (f >= 30 && f < 34) ? { hold: true } : {}",
  'string': "(f >= 1 && f < 6) || (f >= 16 && f < 20) || (f >= 30 && f < 34) ? { hold: true, block: true } : { block: true }",
  'hit': "{}",
  'idle': "{ block: true }",
  'walk': "f < 60 ? { mx: 1, block: true } : { mx: -1, block: true }",
  'yourbig': "f < 40 ? { hold: true } : { block: true }",
  'counter': "f >= 12 && f < 17 ? { hold: true } : (f > 17 && f < 22) || (f >= 30 && f < 34) ? { hold: true } : {}",
  'hisdown': "f >= 4 && f < 9 ? { hold: true } : { block: true }",
  'tired': "{ block: true }",
  'match': "S.api.policies.intended(null, f)",
}
JS = """([setup, input, every, frames]) => { const S = window.__studio; S.api.reset(S.seed); S.setInput({}); S.step(1);
  const sc = S.game.scene.scenes[0], P = sc.p, E = sc.e; sc.wait = 0; sc.msg = null; for (let i = 0; i < 3; i++) { S.step(1); } sc.msg = null;
  eval(setup); const shots = [];
  for (let f = 0; f < every * frames; f++) { S.setInput(eval('(' + input + ')')); S.step(1); const m = S.mode; S.mode = 'play'; sc.draw(); S.mode = m; if (f % every === 0) shots.push(S.game.canvas.toDataURL('image/png')); }
  return shots; }"""
out = Path('/home/claude/shots/fight/film'); out.mkdir(parents=True, exist_ok=True); errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for mo in moments:
        page = open_game(b, base, 'fist-fight', 'bot', 104729, errors, 'level=' + os.environ.get('LEVEL', '1'))
        shots = page.evaluate(JS, [SETUP[mo], INPUT[mo], every, frames]); page.close()
        ims = []
        for i, d in enumerate(shots):
            fn = out / f'{mo}_{i:02d}.png'; fn.write_bytes(base64.b64decode(d.split(',')[1])); ims.append(Image.open(fn).convert('RGB'))
        # a sheet: the middle of each frame, 4 across
        box = (20, 210, 340, 500); cw, ch = box[2] - box[0], box[3] - box[1]; cols = 4; rows = (len(ims) + cols - 1) // cols
        s = Image.new('RGB', (cols * cw + (cols - 1) * 3, rows * ch + (rows - 1) * 3), (255, 0, 255))
        for i, im in enumerate(ims): s.paste(im.crop(box), ((i % cols) * (cw + 3), (i // cols) * (ch + 3)))
        s.save(out / f'{mo}.png'); print(mo, len(ims), 'frames ->', out / f'{mo}.png')
    b.close()
print('errors', errors[:4])
