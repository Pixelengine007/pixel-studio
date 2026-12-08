# Same picture? Draws the same fight with two versions of pixel.js and compares every 4th frame pixel for pixel (for speed changes). usage: python3 fightab.py old.js new.js [policy] [frames]
import sys, shutil, hashlib
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
old, new = sys.argv[1], sys.argv[2]; pol = sys.argv[3] if len(sys.argv) > 3 else 'intended'; N = int(sys.argv[4]) if len(sys.argv) > 4 else 1600
target = '/home/claude/pixel-studio/games/fist-fight/pixel.js'; keep = open(target).read()
JS = """([pol, N]) => { const S = window.__studio; S.api.reset(S.seed); S.setInput({}); S.step(1); const A = S.api; const out = []; let f = 0;
  const g = S.game.canvas.getContext('2d');
  while (f < N) { S.setInput(A.status().state === 'playing' ? A.policies[pol](null, f) : {}); S.step(1); f++; const sc = S.game.scene.scenes[0], m = S.mode; S.mode = 'play'; sc.draw(); S.mode = m;
    if (f % 4 === 0) { const d = g.getImageData(0, 0, S.game.canvas.width, S.game.canvas.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (Math.imul(h, 31) + d[i] * 65536 + d[i + 1] * 256 + d[i + 2]) | 0; out.push(h); } }
  return out; }"""
res = []
try:
    for path in (old, new):
        shutil.copy(path, target); errors = []
        with serve_repo() as base, sync_playwright() as p:
            b = launch(p); page = open_game(b, base, 'fist-fight', 'bot', 104729, errors); res.append(page.evaluate(JS, [pol, N])); b.close()
        if errors: print('errors', errors[:3])
finally:
    open(target, 'w').write(keep)
same = sum(1 for a, b in zip(*res) if a == b)
print(f'{same} of {len(res[0])} compared frames identical'); diff = [i * 4 for i, (a, b) in enumerate(zip(*res)) if a != b]; print('first differing frames', diff[:10])
