# Hearsay: two versions of the drawing code in one page, fed the very same game state every frame; pixels compared at every sample.
# usage: hs_ab.py old_pixel_js_exporting_HSPixelOld [runs]   (the page's own pixel.js is the new one)
# make the old one with: git show HEAD:games/hearsay/pixel.js | sed 's/window.HSPixel = /window.HSPixelOld = /' > /tmp/old.js
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
oldsrc = open(sys.argv[1]).read(); errors = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); total = same = 0
    for pol, seed, every, extra in [('intended', 3, 37, 'ready'), ('naive', 5, 23, 'sel'), ('naive', 4, 23, 'again'), ('slower', 8, 41, ''), ('intended', 11, 19, 'end')]:
        page = open_game(b, base, 'hearsay', 'clip', seed, errors, ''); page.set_viewport_size({'width': 360, 'height': 640})
        page.add_script_tag(content=oldsrc)
        r = page.evaluate("""([pol, every, extra]) => {
          const S = window.__studio, sc = S.game.scene.scenes[0], NEW = window.HSPixel, OLD = window.HSPixelOld, f0 = NEW.frame;
          const shadow = document.createElement('canvas'); shadow.width = S.game.canvas.width; shadow.height = S.game.canvas.height; const sctx = shadow.getContext('2d');
          NEW.frame = function (s, ctx) { f0(s, ctx); OLD.frame(s, sctx); };
          const real = S.game.canvas.getContext('2d'); let n = 0, eq = 0, firstBad = -1;
          const cmp = () => { const a = real.getImageData(0, 0, shadow.width, shadow.height).data, b = sctx.getImageData(0, 0, shadow.width, shadow.height).data; let d = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) { d++; } n++; if (!d) eq++; else if (firstBad < 0) firstBad = n; };
          if (extra === 'ready') { sc.state = 'ready'; S.step(1); cmp(); sc.state = 'playing'; }
          if (extra === 'sel') { const p = sc.alive().find(v => v.state === 'home'); sc.tap(p.x, p.y); for (let k = 0; k < 8; k++) { S.step(1); cmp(); } }
          const fn = S.api.policies[pol]; let i = 0;
          while (S.api.status().state === 'playing' && i < 60 * 240) { S.setInput(fn(S.api.observe(), i)); S.step(1); i++; if (i % every === 0) cmp(); }
          for (let k = 0; k < 8; k++) { S.setInput({ down: false }); S.step(15); cmp(); }
          if (extra === 'end') { S.setInput({ down: true, x: 180, y: 600 }); S.step(1); S.setInput({ down: false }); for (let k = 0; k < 6; k++) { S.step(10); cmp(); } }
          // a second week after PLAY AGAIN, played for a minute: the new game's houses, smoke, stoves, prints and the knock
          if (extra === 'end' || extra === 'again') {
            if (extra === 'again') { S.setInput({ down: true, x: 180, y: 600 }); S.step(1); S.setInput({ down: false }); S.step(2); cmp(); }
            const sc2 = S.game.scene.scenes[0], fn2 = S.api.policies[pol]; let j = 0;
            while (S.api.status().state === 'playing' && j < 60 * 60) { S.setInput(fn2(S.api.observe(), j)); S.step(1); j++; if (j % every === 0) cmp(); }
          }
          return { n, eq, firstBad, state: S.api.status().state }; }""", [pol, every, extra])
        page.close(); total += r['n']; same += r['eq']
        print(f"{pol:9s} seed {seed:2d}: {r['n']} frames compared, identical {r['eq']}" + ('' if r['eq'] == r['n'] else f", first difference at sample {r['firstBad']}"))
    b.close()
print(f'ALL: {same} of {total} frames identical | errors {errors[:3]}')
