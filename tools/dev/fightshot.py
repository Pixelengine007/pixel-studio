# Staged pictures of the fist fight in real play mode: python3 fightshot.py W H prefix [stage,...]   -> /home/claude/shots/fight/
import sys
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import launch, serve_repo
w, h, prefix = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
want = sys.argv[4].split(',') if len(sys.argv) > 4 else None
out = Path('/home/claude/shots/fight'); out.mkdir(parents=True, exist_ok=True); errors = []
SC = "window.__ffSnap = true; const g = window.__studio.game, sc = g.scene.scenes[0], P = sc.p, E = sc.e; sc.wait = 0; const hold = () => { g.loop.sleep(); sc.draw(); };"
STAGES = {
  'ready': None,
  'taunt': "sc.wait = 0.9; sc.t = 3.10; hold();",
  'taunt2': "sc.wait = 0.9; sc.t = 3.31; hold();",
  'counter': "sc.set(E, 'stun', 0.95); E.t = 0; E.hurt = sc.t; sc.cuts += 1; sc.freeze = 0.09; sc.set(P, 'punch', 0.26, 'jab'); P.t = 0.12; sc.spark('hit', E, true); hold();",
  'guardbreak': "sc.set(E, 'swing', 0.46); E.t = 0.14; sc.set(P, 'stun', 0.9); P.t = 0.02; P.hp = 60; sc.broken += 1; sc.spark('crack', P, true); hold();",
  'tired': "P.hp = 24; E.hp = 22; hold();",
  'tired2': "P.hp = 24; E.hp = 22; sc.t += 0.2; hold();",
  'bruised': "P.hp = 52; E.hp = 48; hold();",
  'fresh': "E.hp = 64; sc.set(E, 'hit', 0.44); E.hurt = sc.t; sc.freeze = 0.1; sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.1; sc.spark('hit', E); hold();",
  'effort': "sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.07; sc.set(E, 'miss', 0.4); E.t = 0.2; hold();",
  'impact': "E.hp = 0; P.hp = 58; sc.set(E, 'ko', 99); E.t = 0; E.hurt = sc.t; sc.set(P, 'win', 99); P.t = 0; sc.state = 'won'; sc.endT = 0; sc.freeze = 0.3; sc.spark('ko', E, true); hold();",
  'bigimpact': "P.hp = 40; sc.set(E, 'swing', 0.46); E.t = 0.121; sc.set(P, 'floored', 0.7); P.t = 0; P.hurt = sc.t; sc.freeze = 0.14; sc.spark('hit', P, true); hold();",
  'afterko': "E.hp = 0; P.hp = 58; sc.set(E, 'ko', 99); E.t = 0.35; E.x = 0; sc.set(P, 'win', 99); P.t = 0.35; sc.state = 'won'; sc.endT = 0.35; hold();",
  'pump': "E.hp = 0; P.hp = 58; sc.set(E, 'ko', 99); E.t = 1.3; sc.set(P, 'win', 99); P.t = 1.3; sc.state = 'won'; sc.endT = 1.3; hold();",
  'bell': "sc.wait = 0.9; hold();",
  'guard': "hold();",
  'block': "P.block = true; sc.ctl.guard = true; for (let i = 0; i < 12; i++) sc.draw(); sc.set(E, 'punch', 0.26, 'jab'); E.t = sc.num.start; P.guardT = sc.t - 0.03; sc.spark('guard', P); sc.fx[0].a = 0.05; for (let i = 0; i < 12; i++) { sc.t += 0; sc.draw(); } hold();",
  'hisjabcock': "sc.set(E, 'punch', 0.26, 'jab'); E.t = sc.num.start * 0.6; hold();",
  'hiscross': "sc.set(E, 'punch', 0.26, 'cross'); E.t = sc.num.start + 0.01; sc.set(P, 'hit', 0.28); P.hurt = sc.t - 0.02; P.hp = 78; sc.spark('hit', P, true); sc.fx[0].a = 0.06; hold();",
  'jab': "sc.set(E, 'stun', 0.9); E.t = 0.3; sc.set(P, 'punch', 0.26, 'jab'); P.t = 0.1; hold();",
  'jabhit': "sc.set(E, 'hit', 0.36); E.t = 0.03; E.hurt = sc.t - 0.03; E.hp = 86; sc.set(P, 'punch', 0.26, 'jab'); P.t = 0.12; sc.spark('hit', E); sc.fx[0].a = 0.04; sc.count = 1; sc.countT = sc.t; hold();",
  'cross': "sc.set(E, 'hit', 0.36); E.t = 0.02; E.hurt = sc.t - 0.02; E.hp = 70; sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.11; sc.spark('hit', E); sc.fx[0].a = 0.03; sc.count = 2; sc.countT = sc.t; hold();",
  'hook': "sc.set(E, 'reel', 0.62); E.t = 0.04; E.pos += 6; E.hurt = sc.t - 0.03; E.hp = 52; sc.set(P, 'punch', 0.38, 'hook'); P.t = 0.12; sc.spark('hit', E, true); sc.fx[0].a = 0.05; sc.count = 3; sc.countT = sc.t; sc.cheer = 0.8; hold();",
  'bounce': "E.block = true; for (let i = 0; i < 12; i++) sc.draw(); sc.set(P, 'punch', 0.26, 'jab'); P.t = 0.13; P.done = true; P.stopped = true; E.guardT = E.chipT = sc.t - 0.03; E.g = 0.76; sc.spark('guard', E); sc.fx[0].a = 0.04; sc.say('HIS GUARD STOPS IT, BUT|EVERY PUNCH TIRES IT.', 2.4); hold();",
  'wind': "sc.set(E, 'windup', 0.8); E.t = 0.5; P.block = true; sc.ctl.guard = true; for (let i = 0; i < 12; i++) sc.draw(); hold();",
  'swing': "sc.set(E, 'swing', 0.46); E.t = 0.13; sc.set(P, 'floored', 0.7); P.t = 0.1; P.pos -= 10; E.pos -= 8; P.hurt = sc.t - 0.02; P.hp = 44; sc.spark('hit', P, true); sc.fx[0].a = 0.05; sc.cheer = 0.8; hold();",
  'crack': "sc.set(E, 'swing', 0.46); E.t = 0.14; sc.set(P, 'stun', 0.9); P.t = 0.1; P.hp = 60; sc.spark('crack', P, true); sc.fx[0].a = 0.07; hold();",
  'stun': "sc.set(E, 'stun', 0.95); E.t = 0.4; E.hp = 40; hold();",
  'kofall': "E.hp = 0; sc.set(E, 'ko', 99); E.t = 0.3; E.pos += 6; sc.set(P, 'win', 99); P.t = 0.3; sc.state = 'won'; sc.endT = 0.4; sc.cheer = 1; hold();",
  'won': "E.hp = 0; sc.set(E, 'ko', 99); E.t = 2; E.pos += 9; sc.set(P, 'win', 99); P.t = 1.5; sc.state = 'won'; sc.endT = 2.4; sc.cheer = 1; P.hp = 64; hold();",
  'lost': "P.hp = 0; sc.set(P, 'ko', 99); P.t = 2; P.pos -= 9; sc.set(E, 'win', 99); E.t = 1.5; sc.state = 'lost'; sc.endT = 2.4; sc.why = 'HE HIT YOU MID-PUNCH.|SHORT STRINGS, GUARD UP.'; E.hp = 37; hold();",
  'edge': "P.pos = -96; E.pos = -12; P.block = true; sc.ctl.guard = true; for (let i = 0; i < 12; i++) sc.draw(); hold();",
  'edge2': "P.pos = 2; E.pos = 96; sc.set(E, 'reel', 0.62); E.t = 0.1; hold();",
  'walkin': "P.pos = -70; E.pos = 50; sc.ctl.move = 1; for (let i = 0; i < 9; i++) { P.pos += 1; P.walk = 60; sc.t += 0.016; sc.draw(); } hold();",
  'walkback': "sc.ctl.move = -1; for (let i = 0; i < 14; i++) { P.pos -= 1; P.walk = -60; sc.t += 0.016; sc.draw(); } hold();",
  'hewalks': "P.pos = -80; E.pos = 60; for (let i = 0; i < 17; i++) { E.pos -= 0.8; E.walk = -46; sc.t += 0.016; sc.draw(); } hold();",
  'miss': "P.pos = -70; sc.note = { who: 1, t: sc.t - 0.1 }; sc.set(E, 'miss', 0.62); E.t = 0.2; sc.say('HE MISSED. STEP IN, HIT!', 1); hold();",
  'missbig': "P.pos = -78; E.pos = 30; sc.set(E, 'miss', 0.9, 'big'); E.t = 0.3; hold();",
  'far': "P.pos = -80; sc.note = { who: -1, t: sc.t - 0.05 }; sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.1; sc.say('TOO FAR. STEP IN FIRST.', 1.4); hold();",
  'close': "P.pos = -30; E.pos = 40; sc.set(E, 'stun', 0.9); E.t = 0.3; sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.1; hold();",
  # version 14: both men's guards are real, guards tire, and you have the big punch too
  'v14both': "P.block = true; E.block = true; sc.ctl.guard = true; for (let i = 0; i < 14; i++) sc.draw(); hold();",
  'v14hisdown': "P.block = true; sc.ctl.guard = true; E.block = false; E.downFor = 0.6; E.g = 0.22; for (let i = 0; i < 14; i++) sc.draw(); sc.say('HIS GUARD IS DOWN. PUNCH!', 1, true); hold();",
  'v14tired': "P.block = true; sc.ctl.guard = true; P.g = 0.18; E.block = true; E.g = 0.55; for (let i = 0; i < 14; i++) sc.draw(); sc.say('YOUR GUARD IS TIRING.|LET GO OF IT A MOMENT.', 2.2); hold();",
  'v14spent': "P.spent = true; P.g = 0.12; P.block = false; E.block = true; E.g = 0.7; for (let i = 0; i < 14; i++) sc.draw(); hold();",
  'v14cock': "E.block = true; P.down = true; P.used = false; P.downT = 0.08; for (let i = 0; i < 14; i++) sc.draw(); hold();",
  'v14yourwind': "E.block = true; P.down = true; P.used = true; sc.set(P, 'windup', 1.2); P.t = 0.3; for (let i = 0; i < 14; i++) sc.draw(); hold();",
  'v14yourready': "E.block = true; P.down = true; P.used = true; sc.set(P, 'windup', 1.2); P.t = 0.62; for (let i = 0; i < 14; i++) sc.draw(); hold();",
  'v14yourbreak': "sc.set(P, 'swing', 0.46); P.t = 0.14; sc.set(E, 'stun', 0.9); E.t = 0.02; E.hp = 70; sc.breaks += 1; sc.spark('crack', E, true); sc.fx[0].a = 0.06; hold();",
  'v14yourbig': "sc.set(P, 'swing', 0.46); P.t = 0.13; sc.set(E, 'floored', 0.7); E.t = 0.1; E.pos += 10; E.hurt = sc.t - 0.02; E.hp = 52; sc.spark('hit', E, true); sc.fx[0].a = 0.05; hold();",
  'v14hiscounter': "sc.set(P, 'stun', 0.9); P.t = 0.05; P.hurt = sc.t - 0.04; P.hp = 70; sc.set(E, 'punch', 0.26, 'jab'); E.t = 0.13; sc.cutYou += 1; sc.spark('hit', P, true); sc.fx[0].a = 0.05; hold();",
  # version 15: a punch on a guard just stops there (no stagger) and tires it; the piece of the bar it cost flashes
  'v15block': "E.block = true; E.g = 0.9; for (let i = 0; i < 14; i++) sc.draw(); sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.11; P.done = true; P.stopped = true; P.combo = 2; E.guardT = E.chipT = sc.t - 0.01; E.g = 0.66; sc.spark('guard', E); sc.fx[0].a = 0.01; hold();",
  'v15bounce': "E.block = true; E.g = 0.9; for (let i = 0; i < 14; i++) sc.draw(); sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.16; P.done = true; P.stopped = true; P.combo = 2; E.guardT = E.chipT = sc.t - 0.06; E.g = 0.66; sc.spark('guard', E); sc.fx[0].a = 0.06; hold();",
  'v15hook': "E.block = true; E.g = 0.7; for (let i = 0; i < 14; i++) sc.draw(); sc.set(P, 'punch', 0.38, 'hook'); P.t = 0.16; P.done = true; P.stopped = true; E.guardT = E.chipT = sc.t - 0.06; E.g = 0.42; sc.spark('guard', E); sc.fx[0].a = 0.06; hold();",
  'v15hisblock': "P.block = true; sc.ctl.guard = true; P.g = 0.8; for (let i = 0; i < 14; i++) sc.draw(); sc.set(E, 'punch', 0.26, 'cross'); E.t = 0.13; E.done = true; E.stopped = true; P.guardT = P.chipT = sc.t - 0.03; P.g = 0.56; sc.spark('guard', P); sc.fx[0].a = 0.03; sc.say('HIT BACK BETWEEN HIS|PUNCHES, OR STEP BACK.', 1.8, true); hold();",
  # 11 Dec review: a reeling or rocked man covers his face (the rules count him covered), and a punch that meets him stops on his fists
  'reelcover': "sc.set(E, 'reel', 0.62); E.t = 0.3; hold();",
  'reeljab': "sc.set(E, 'reel', 0.62); E.t = 0.3; for (let i = 0; i < 6; i++) sc.draw(); sc.set(P, 'punch', 0.26, 'jab'); P.t = 0.12; P.done = true; P.stopped = true; E.guardT = sc.t - 0.02; sc.spark('guard', E); sc.fx[0].a = 0.02; hold();",
  'floorcover': "sc.set(E, 'floored', 0.7); E.t = 0.3; hold();",
  'floorjab': "sc.set(E, 'floored', 0.7); E.t = 0.3; for (let i = 0; i < 6; i++) sc.draw(); sc.set(P, 'punch', 0.26, 'cross'); P.t = 0.12; P.done = true; P.stopped = true; E.guardT = sc.t - 0.02; sc.spark('guard', E); sc.fx[0].a = 0.02; hold();",
  'youreel': "sc.set(P, 'reel', 0.62); P.t = 0.3; for (let i = 0; i < 6; i++) sc.draw(); sc.set(E, 'punch', 0.26, 'jab'); E.t = 0.12; E.done = true; E.stopped = true; P.guardT = sc.t - 0.02; sc.spark('guard', P); sc.fx[0].a = 0.02; hold();",
  'v15hitback': "sc.set(E, 'hit', 0.4); E.t = 0.03; E.hurt = sc.t - 0.03; E.hp = 81; sc.set(P, 'punch', 0.26, 'jab'); P.t = 0.12; P.landed = true; P.done = true; sc.spark('hit', E); sc.fx[0].a = 0.04; hold();",
  **{'sheet%d%s' % (n, 'ab'[w]): "g.loop.sleep(); window.FFPixel.sheet(g.context, %d, %d);" % (n, w) for n in range(6) for w in range(2)},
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
