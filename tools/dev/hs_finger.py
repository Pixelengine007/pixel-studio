# Hearsay: how forgiving the taps are to a real finger. A finger lands a few millimetres from where it aims; this aims at
# every villager (to pick them) and at every house (to send someone there) and scatters the taps around the aim point, then
# asks the game's own villagerAt/houseAt what each tap would do. About 5.5 canvas pixels are a millimetre on a phone.
# usage: hs_finger.py [seeds] [taps-per-aim]
import sys, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
SEEDS = [int(s) for s in (sys.argv[1] if len(sys.argv) > 1 else '3,8,11').split(',')]
N = int(sys.argv[2]) if len(sys.argv) > 2 else 300
JS = """([sigma, n, seed]) => {
  const S = window.__studio, sc = S.game.scene.scenes[0];
  let r = seed >>> 0; const rnd = () => { r = (r + 0x6d2b79f5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  // what a tap at (x, y) would do: the game's own answer (tapAction) where it has one, else the same order as the old tap()
  const what = (x, y, sel) => {
    if (sc.tapAction) { const keep = sc.sel; sc.sel = sel; const a = sc.tapAction(x, y); sc.sel = keep; return a[0] === 'send' ? ['send', a[2].id] : a[0] === 'pick' ? ['pick', a[1].id] : [a[0]]; }
    const p = sc.villagerAt(x, y), h = sc.houseAt(x, y);
    if (sel !== null) { const s = sc.v[sel]; if (h) return s.house === h.id && s.state === 'home' ? ['drop'] : ['send', h.id]; if (p && p !== s) return ['pick', p.id]; return ['drop']; }
    if (p) return ['pick', p.id];
    if (h && h.occ.length) return ['pick', h.occ[0].id];
    return ['none'];
  };
  const out = { pick: { right: 0, wrong: 0, none: 0, n: 0 }, send: { right: 0, wrong: 0, pick: 0, drop: 0, n: 0 } };
  const home = sc.alive().filter((p) => p.state === 'home');
  // 1. pick a villager: aim at the middle of the figure (feet are 9 px below p.y, the head about 27 px above the feet)
  home.forEach((p) => { for (let i = 0; i < n; i++) { const w = what(p.x + gauss() * sigma, p.y - 5 + gauss() * sigma, null); out.pick.n++; if (w[0] === 'pick' && w[1] === p.id) out.pick.right++; else if (w[0] === 'pick') out.pick.wrong++; else out.pick.none++; } });
  // 2. send someone: with a villager chosen, aim at the middle of each other house
  const s = home[0];
  sc.houses.forEach((h) => { if (h.id === s.house) return; for (let i = 0; i < n; i++) { const w = what(h.x + gauss() * sigma, h.y - 5 + gauss() * sigma, s.id); out.send.n++; if (w[0] === 'send' && w[1] === h.id) out.send.right++; else if (w[0] === 'send') out.send.wrong++; else if (w[0] === 'pick') out.send.pick++; else out.send.drop++; } });
  // 3. pick someone standing outside a door while another villager is chosen (after a storm-out or a refusal)
  out.outside = { right: 0, sent: 0, other: 0, n: 0 };
  const pairs = sc.houses.filter((h) => h.occ.length === 2);
  if (pairs.length >= 2) {
    const leaveP = pairs[0].occ[1], chosen = pairs[1].occ[0];
    const keep = { x: leaveP.x, y: leaveP.y, state: leaveP.state, door: leaveP.door, house: leaveP.house, slot: leaveP.slot };
    sc.leave(leaveP); sc.standOut(leaveP, pairs[0]);
    for (let i = 0; i < n * 4; i++) { const w = what(leaveP.x + gauss() * sigma, leaveP.y - 5 + gauss() * sigma, chosen.id); out.outside.n++; if (w[0] === 'pick' && w[1] === leaveP.id) out.outside.right++; else if (w[0] === 'send') out.outside.sent++; else out.outside.other++; }
    // 6. the other way round: with the same person standing outside that door, send the chosen one into the house (aim at its room)
    out.past = { right: 0, n: 0 };
    for (let i = 0; i < n * 4; i++) { const w = what(pairs[0].x + gauss() * sigma, pairs[0].y - 5 + gauss() * sigma, chosen.id); out.past.n++; if (w[0] === 'send' && w[1] === pairs[0].id) out.past.right++; }
    sc.place(leaveP, pairs[0]);
  }
  // 4. a walker: the finger lands where they were a moment ago (0.15 s at walking pace), nothing else chosen
  out.walk = { right: 0, n: 0 };
  const W = sc.alive().find((p) => p.state === 'home'), lag = 110 * 0.15;
  for (let i = 0; i < n * 4; i++) {
    const ang = rnd() * Math.PI * 2, vx = Math.cos(ang), vy = Math.sin(ang);
    // a walker in an open lane: put them in the middle of the lane between rows 1 and 2, walking in direction (vx, vy)
    const cx = 180 + (rnd() - 0.5) * 200, cy = sc.laneY[1] + 4;
    const saved = { x: W.x, y: W.y, state: W.state, path: W.path };
    W.x = cx; W.y = cy; W.state = 'walk'; W.path = [{ x: cx + vx * 200, y: cy + vy * 200 }];
    const w = what(cx - vx * lag + gauss() * sigma, cy - vy * lag - 5 + gauss() * sigma, null);
    out.walk.n++; if (w[0] === 'pick' && w[1] === W.id) out.walk.right++;
    W.x = saved.x; W.y = saved.y; W.state = saved.state; W.path = saved.path;
  }
  // 5. the wrong one of a pair is chosen; the finger aims at the other one, to correct it
  out.fix = { right: 0, n: 0 };
  sc.houses.filter((h) => h.occ.length === 2).forEach((h) => { const [a, c] = h.occ; for (let i = 0; i < n; i++) { const w = what(c.x + gauss() * sigma, c.y - 5 + gauss() * sigma, a.id); out.fix.n++; if (w[0] === 'pick' && w[1] === c.id) out.fix.right++; } });
  return out;
}"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p); errors = []
    tot = {}
    for seed in SEEDS:
        page = open_game(b, base, 'hearsay', 'clip', seed, errors, '')
        page.evaluate("() => { const S = window.__studio, sc = S.game.scene.scenes[0]; if (sc.state === 'ready') sc.state = 'playing'; S.step(30); }")
        for mm in (1.5, 2, 3):
            o = page.evaluate(JS, [mm * 5.5, N, seed * 7 + int(mm * 10)])
            t = tot.setdefault(mm, {'pick': {}, 'send': {}, 'outside': {}, 'walk': {}, 'fix': {}, 'past': {}})
            for k in o:
                for kk, v in o[k].items(): t[k][kk] = t[k].get(kk, 0) + v
        page.close()
    for mm, t in tot.items():
        pk, sd = t['pick'], t['send']
        print(f"finger off by {mm} mm (one standard deviation): picking a villager: right {100 * pk['right'] / pk['n']:5.1f}%, the other one {100 * pk['wrong'] / pk['n']:4.1f}%, nothing {100 * pk['none'] / pk['n']:4.1f}%"
              f" | sending to a house: right {100 * sd['right'] / sd['n']:5.1f}%, wrong house {100 * sd['wrong'] / sd['n']:4.1f}%, picked someone else {100 * sd['pick'] / sd['n']:4.1f}%, choice dropped {100 * sd['drop'] / sd['n']:4.1f}%")
        ou, wk = t['outside'], t['walk']
        fx, ps = t['fix'], t['past']
        print(f"      someone outside a door, another chosen: picked {100 * ou['right'] / ou['n']:5.1f}%, sent the chosen one into the house instead {100 * ou['sent'] / ou['n']:4.1f}% | a walker: picked {100 * wk['right'] / wk['n']:5.1f}% | the wrong one of a pair chosen, one tap on the other: corrected {100 * fx['right'] / fx['n']:5.1f}% | sending into a house with someone outside its door: sent {100 * ps['right'] / ps['n']:5.1f}%")
    print('errors', errors[:2])
    b.close()
