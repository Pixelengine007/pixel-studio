# Fist Fight: many fights in a row on one page (PLAY AGAIN restarts the same scene), with the picture drawn every frame.
# After each fight: page errors, average and slowest frame, memory in use, the picture's lists (dust, drops, tape), touch listeners.
# usage: python3 tools/dev/fightsoak.py [fights] [policy]
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
N = int(sys.argv[1]) if len(sys.argv) > 1 else 12; POL = sys.argv[2] if len(sys.argv) > 2 else 'intended'; errors = []
JS = """([k, pol]) => { const S = window.__studio; if (k) { S.api.reset(S.seed + k); S.step(1); } const A = S.api;      // the restart happens on the next step and registers the tools afresh
  const draw = () => { const sc = S.game.scene.scenes[0], m = S.mode, t0 = performance.now(); S.mode = 'play'; sc.draw(); S.mode = m; return performance.now() - t0; };
  let f = 0, ms = 0, worst = 0; S.setInput({}); S.step(1);
  while (A.status().state === 'playing' && f < 9000) { S.setInput(A.policies[pol](null, f)); S.step(1); f++; const d = draw(); ms += d; if (f > 3) worst = Math.max(worst, d); }
  for (let i = 0; i < 360; i++) { S.setInput({}); S.step(1); draw(); }
  const sc = S.game.scene.scenes[0], m = window.FFPixel.memory();
  return { state: A.status().state, frames: f, ms: ms / Math.max(1, f), worst, heap: performance.memory ? performance.memory.usedJSHeapSize / 1e6 : -1,
    dust: m.dust.length, drops: m.drops.length, tape: m.tape.length, listeners: sc.input.listenerCount('pointerdown') + sc.game.events.listenerCount('postrender') }; }"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = open_game(b, base, 'fist-fight', 'bot', 104729, errors)
    for k in range(N):
        r = page.evaluate(JS, [k, POL])
        print(f"fight {k + 1:2d}: {r['state']:5s} {r['frames']:5d} frames | {r['ms']:.2f} ms a frame, slowest {r['worst']:.1f} | memory {r['heap']:.1f} MB | dust {r['dust']}, drops {r['drops']}, tape {r['tape']} | listeners {r['listeners']}")
    b.close()
print('page errors', sorted(set(errors))[:4])
