# Usage: python3 tools/dev/fh_tell.py LOOK ODDS [out-prefix]      e.g.  fh_tell.py 3 none,shadow,still,stare,float,hands /home/claude/shots/tell
# Since 10 Dec 2026 the other caller must look exactly like a guest but for one oddity: run this after any change to the picture. 'none' must give 0 frames.
# Is anything but its oddity different? Two copies of pixel.js draw, every frame, the very same moment of one game: copy A with a real guest standing at floor 5,
# copy B with the other caller there, dressed as that guest (same look, same id so the same breath and blink phases). Their pixels are compared frame by frame
# while the lift comes up from floor 1, stops at 3, at 4, and stands level at 5. With odd 'none' nothing may differ.
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
src = open('/home/claude/pixel-studio/games/floor-thirteen/pixel.js').read()
A = src.replace('window.FTPixel = ', 'window.FTPixelA = '); B = src.replace('window.FTPixel = ', 'window.FTPixelB = ')
LOOK = int(sys.argv[1]); ODDS = sys.argv[2].split(','); OUT = sys.argv[3] if len(sys.argv) > 3 else None
errs = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for odd in ODDS:
        page = open_game(b, base, 'floor-thirteen', 'clip', 5, errs)
        page.add_script_tag(content=A); page.add_script_tag(content=B)
        st = lambda k: page.evaluate(f"() => {{ for (let i = 0; i < {k}; i++) window.__studio.step(1); }}")
        ev = lambda js: page.evaluate("() => { const s = window.__studio.game.scene.scenes[0], fy = window.FTRules.fy; " + js + " }")
        st(80); ev("s.spawnT = 999; s.guests.forEach((q) => { q.state = 'gone'; }); s.walked = 0;"); st(240); ev("s.walked = 0; s.served = 1; s.it.active = true; s.it.ringing = false; s.it.moveT = 1e9; s.car.y = fy(1); s.car.v = 0;"); st(10)
        page.evaluate("""([LOOK, ODD]) => { const P = window.FTPixel, PA = window.FTPixelA, PB = window.FTPixelB, mk = () => document.createElement('canvas'); const c1 = mk(), c2 = mk(); let x1 = null, x2 = null, T0;
          const Q = { id: 8, look: LOOK, name: 'Z', floor: 5, dest: 2, state: 'wait', wait: 0, patience: 999, x: 118 };
          window.__cmp = { n: 0, bad: 0, frames: [], last: null };
          P.frame = function (sc, ctx) { if (!x1) { for (const c of [c1, c2]) { c.width = ctx.canvas.width; c.height = ctx.canvas.height; } x1 = c1.getContext('2d'); x2 = c2.getContext('2d'); }
            if (T0 === undefined) T0 = sc.t; Q.wait = sc.t - T0; const board = sc.board.slice(); board[5] = true;
            const scA = Object.create(sc); scA.guests = sc.guests.concat([Q]); scA.waiting = function () { return this.guests.filter((g) => g.state === 'wait'); }; scA.board = board; scA.it = Object.assign({}, sc.it, { ringing: false });
            const scB = Object.create(sc); scB.board = board; scB.it = Object.assign({}, sc.it, { active: true, ringing: true, floor: 5, rings: 2, look: LOOK, odd: ODD });
            PA.frame(scA, x1); PB.frame(scB, x2); const a = PA.cache().out32, b = PB.cache().out32; let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
            const c = window.__cmp; c.n++; if (d) c.bad++; c.frames.push(d); if (d) c.last = [Array.from(a), Array.from(b)]; }; }""", [LOOK, odd])
        for y, k in [(2, 60), (3, 70), (4, 70), (5, 150)]:
            ev(f"s.car.y = fy({y}) + 30; s.car.v = 0;"); st(8); ev(f"s.car.y = fy({y}); s.car.v = 0;"); st(k)
        r = page.evaluate("() => { const c = window.__cmp; return [c.n, c.bad, Math.max(...c.frames), c.frames.filter((d) => d > 0).length]; }")
        print(odd, 'frames', r[0], 'differing', r[1], 'max px', r[2])
        if OUT and r[1]:
            import numpy as np
            from PIL import Image
            a, bb = page.evaluate("() => window.__cmp.last")
            ia = np.array(a, dtype=np.uint32).reshape(640, 360); ib = np.array(bb, dtype=np.uint32).reshape(640, 360)
            rgb = lambda m: np.stack([(m & 255), (m >> 8) & 255, (m >> 16) & 255], -1).astype(np.uint8)
            dm = ia != ib; im = np.concatenate([rgb(ia), rgb(ib), np.where(dm[..., None], np.array([255, 0, 255], np.uint8), rgb(ia) // 3)], 1)
            Image.fromarray(im).save(f'{OUT}_{odd}.png')
        page.close()
    b.close()
print('errors', errs or 'none')
