# every game: play to the end with its own intended player (clip mode, picture on), wait, tap to play again, count page errors after the tap. usage: restart_check.py game1,game2,...
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
games = sys.argv[1].split(',')
PIC = "() => { const c = document.querySelector('canvas'); const g = c.getContext('2d'); if (!g) return -1; return g.getImageData(0, 0, c.width, c.height).data.reduce((s, v, i) => (i % 97 ? s : s + v), 0); }"
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for g in games:
        errors = []
        try:
            page = open_game(b, base, g, 'clip', 5, errors, '')
            end = page.evaluate("""() => { const S = window.__studio, f = S.api.policies.intended; let i = 0;
                while (S.api.status().state === 'playing' && i < 60 * 400) { S.setInput(f(S.api.observe(), i)); S.step(1); i++; }
                const st = S.api.status().state; S.setInput({ down: false }); S.step(180); return [st, Math.round(i / 60)]; }""")
            n0 = len(errors)
            for k in range(2):   # tap twice, some games want a second tap
                page.evaluate("() => { const S = window.__studio; const c = document.querySelector('canvas'); S.setInput({ down: true, x: 180, y: 320 }); S.step(1); S.setInput({ down: false, x: 180, y: 320 }); S.step(60); }")
            after = page.evaluate("() => window.__studio.api.status().state")
            a = page.evaluate(PIC); page.evaluate("() => window.__studio.step(45)"); c = page.evaluate(PIC)
            print(f"{g:15s} ended {end[0]} after {end[1]} s | after the taps: {after} | picture moving: {a != c} | errors after the taps: {len(errors) - n0} {errors[n0:n0+1]}")
            page.close()
        except Exception as e:
            print(f"{g:15s} could not run: {str(e)[:120]}")
    b.close()
