"""Floor Thirteen: whole nights drawn frame by frame (clip mode draws every frame) with the intended player and with a wild thumb,
to catch errors in the drawing code in every state, zoom included. Prints the end of each night and any page error.
Usage: python3 tools/dev/fh_night.py [runs]   -> also /home/claude/shots/fh/night_*.png at a few moments of the first run
"""
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo

runs = int(sys.argv[1]) if len(sys.argv) > 1 else 3
STEP = r"""
([policy, frames, shots]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], g = S.game, r = S.rng(S.seed * 31 + 5);
  let act = null;
  const wild = () => { if (!act || act.left <= 0) { const k = r(); act = k < 0.3 ? { kind: 'idle', left: 6 + Math.floor(r() * 60) } : k < 0.5 ? { kind: 'tap', left: 1 + Math.floor(r() * 6) } : { kind: 'drag', left: 10 + Math.floor(r() * 150), y: 400, vy: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 6) }; } act.left -= 1; if (act.kind === 'idle') return { down: false, x: 180, y: 400 }; if (act.kind === 'tap') return { down: true, x: 180, y: 400 }; act.y += act.vy; return { down: true, x: 180, y: act.y }; };
  const pol = (o, f) => (policy === 'wild' ? wild : S.api.policies[policy])(o, f);      // looked up each frame: a restart registers new test players
  const out = { frames: 0, state: '', shots: [] };
  for (let f = 0; f < frames; f++) {
    const st = S.api.status(); if (st.state !== 'playing') { if (out.endAt && f - out.endAt > 100) break; if (!out.endAt) out.endAt = f; S.setInput({ down: f === out.endAt + 90, x: 180, y: 400 }); }      // one restart tap 1.5 s after the end, then ten more frames of the new night
    else S.setInput(pol(S.api.observe(), f));
    S.step(1); g.events.emit('postrender'); out.frames = f + 1; if (out.endAt && st.state === 'playing' && f > out.endAt + 90 && !out.restarted) out.restarted = f;
    if (shots && shots.includes(f)) out.shots.push(f);
  }
  const C = window.FTPixel.cache(); out.state = S.api.status().state; out.level = C.level; out.cam = [Math.round(C.cam.x), Math.round(C.cam.y)]; out.served = sc.served; out.walked = sc.walked; out.why = sc.why || '';
  return out;
}
"""
errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for (W, H) in [(390, 844), (360, 640)]:
        for pol in ['intended', 'wild']:
            for seed in range(1, runs + 1):
                page = b.new_page(viewport={'width': W, 'height': H}); page.on('pageerror', lambda e: errors.append(f'page error: {e}'))
                page.goto(f'{base}/games/floor-thirteen/index.html?mode=clip&seed={seed}'); page.wait_for_function('window.__studio && window.__studio.ready', timeout=20000)
                page.evaluate("() => { const S = window.__studio; for (let i = 0; i < 10 && !S.api; i++) S.step(1); }")
                res = page.evaluate(STEP, [pol, 200 * 60, None])
                print(W, H, pol, seed, res)
                page.close()
    b.close()
print('page errors', errors[:5] or 'none')
