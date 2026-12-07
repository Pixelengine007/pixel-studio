# Staged pictures of the fist fight in real play mode: python3 fightshot.py W H prefix [stage,...]   -> /home/claude/shots/fight/
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
w, h, prefix = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
want = sys.argv[4].split(',') if len(sys.argv) > 4 else None
out = Path('/home/claude/shots/fight'); out.mkdir(parents=True, exist_ok=True); errors = []
SC = "const g = window.__studio.game, sc = g.scene.scenes[0], P = sc.p, E = sc.e; sc.wait = 0; const hold = () => { g.loop.sleep(); sc.draw(); };"
STAGES = {
  'ready': None,
  'bell': "sc.wait = 0.9; hold();",
  'guard': "hold();",
  'block': "P.block = true; sc.touchBlock = true; for (let i = 0; i < 12; i++) sc.draw(); sc.set(E, 'punch', sc.k.next, 'jab'); E.t = sc.k.tell; P.guardT = sc.t - 0.03; sc.spark('guard', P); sc.fx[0].a = 0.05; for (let i = 0; i < 12; i++) { sc.t += 0; sc.draw(); } hold();",
  'hisjabcock': "sc.set(E, 'punch', sc.k.next, 'jab'); E.t = sc.k.tell * 0.6; hold();",
  'hiscross': "sc.set(E, 'punch', 0.52, 'cross'); E.t = sc.k.tell + 0.01; sc.set(P, 'hit', 0.28); P.hurt = sc.t - 0.02; P.hp = 78; sc.spark('hit', P, true); sc.fx[0].a = 0.06; hold();",
  'open': "sc.set(E, 'recoil', 0.76); E.t = 0.3; sc.say('HE IS OPEN. PUNCH!'); hold();",
  'jab': "sc.set(E, 'recoil', 0.76); E.t = 0.3; sc.set(P, 'punch', 0.26, 'jab'); P.t = 0.1; hold();",
  'jabhit': "sc.set(E, 'hit', 0.36); E.t = 0.03; E.hurt = sc.t - 0.03; E.hp = 86; sc.set(P, 'punch', 0.26, 'jab'); P.t = 0.12; sc.spark('hit', E); sc.fx[0].a = 0.04; sc.count = 1; sc.countT = sc.t; hold();",
  'cross': "sc.set(E, 'hit', 0.36); E.t = 0.02; E.hurt = sc.t - 0.02; E.hp = 70; sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.11; sc.spark('hit', E); sc.fx[0].a = 0.03; sc.count = 2; sc.countT = sc.t; hold();",
  'hook': "sc.set(E, 'reel', 0.62); E.t = 0.04; E.x = 8; E.hurt = sc.t - 0.03; E.hp = 52; sc.set(P, 'punch', 0.38, 'hook'); P.t = 0.12; sc.spark('hit', E, true); sc.fx[0].a = 0.05; sc.count = 3; sc.countT = sc.t; sc.cheer = 0.8; hold();",
  'bounce': "sc.set(P, 'recoil', 0.56); P.t = 0.2; E.guardT = sc.t - 0.05; sc.spark('guard', E); sc.fx[0].a = 0.06; sc.say('HIS GUARD IS UP. WAIT.'); hold();",
  'wind': "sc.set(E, 'windup', 0.8); E.t = 0.5; P.block = true; sc.touchBlock = true; for (let i = 0; i < 12; i++) sc.draw(); hold();",
  'swing': "sc.set(E, 'swing', 0.46); E.t = 0.13; sc.set(P, 'floored', 0.7); P.t = 0.1; P.x = 14; P.hurt = sc.t - 0.02; P.hp = 44; sc.spark('hit', P, true); sc.fx[0].a = 0.05; sc.cheer = 0.8; hold();",
  'crack': "sc.set(E, 'swing', 0.46); E.t = 0.14; sc.set(P, 'stun', 0.9); P.t = 0.1; P.hp = 60; sc.spark('crack', P, true); sc.fx[0].a = 0.07; hold();",
  'stun': "sc.set(E, 'stun', 0.95); E.t = 0.4; E.hp = 40; hold();",
  'kofall': "E.hp = 0; sc.set(E, 'ko', 99); E.t = 0.3; E.x = 14; sc.set(P, 'win', 99); P.t = 0.3; sc.state = 'won'; sc.endT = 0.4; sc.cheer = 1; hold();",
  'won': "E.hp = 0; sc.set(E, 'ko', 99); E.t = 2; E.x = 30; sc.set(P, 'win', 99); P.t = 1.5; sc.state = 'won'; sc.endT = 2.4; sc.cheer = 1; P.hp = 64; hold();",
  'lost': "P.hp = 0; sc.set(P, 'ko', 99); P.t = 2; P.x = 30; sc.set(E, 'win', 99); E.t = 1.5; sc.state = 'lost'; sc.endT = 2.4; sc.why = 'HIS GUARD WAS UP.|WAIT UNTIL HE STAGGERS.'; E.hp = 37; hold();",
  'edge': "sc.mid = 62; for (let i = 0; i < 200; i++) { sc.t += 0.016; sc.draw(); } sc.set(E, 'reel', 0.62); E.t = 0.1; E.x = 20; hold();",
  **{'sheet%d%s' % (n, 'ab'[w]): "g.loop.sleep(); window.FFPixel.sheet(g.context, %d, %d);" % (n, w) for n in range(4) for w in range(2)},
}
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for name, js in STAGES.items():
        if want and name not in want: continue
        page = b.new_page(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True)
        page.on('pageerror', lambda e: errors.append(name + ': ' + str(e)))
        page.goto(f'{base}/games/fist-fight/index.html'); page.wait_for_function('window.__studio && window.__studio.ready'); page.wait_for_timeout(600)
        if js is not None:
            page.touchscreen.tap(w // 2, h // 2); page.wait_for_timeout(250)
            st = page.evaluate('window.__studio.game.scene.scenes[0].state')
            if st != 'playing': errors.append(name + ': tap did not start the fight, state ' + st)
            page.evaluate('() => { ' + SC + js + ' }'); page.wait_for_timeout(80)
        page.screenshot(path=str(out / f'{prefix}_{name}.png')); page.close()
    b.close()
print('errors', errors[:4])
