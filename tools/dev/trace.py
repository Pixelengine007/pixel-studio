import sys, json
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
pol, runs = sys.argv[1], int(sys.argv[2])
RUN = """(pol) => {
  const S = window.__studio, sc = S.game.scene.scenes[0], A = S.api; let f = 0, hid = 0, darkF = 0, seatedDark = 0, stare = 0, firstHid = [], lastT = -1;
  while (A.status().state === 'playing' && f < 60 * 240) { S.setInput(A.policies[pol](A.observe(), f)); S.step(1); f++;
    if (sc.dark) { darkF++; if (sc.hidden) hid++; if (sc.seated) seatedDark++; if (sc.stared > 0) stare++; if (sc.hidden && sc.tunnels !== lastT) { lastT = sc.tunnels; firstHid.push(+sc.darkT.toFixed(1)); } } }
  return { state: A.status().state, t: Math.round(sc.t), tunnels: sc.tunnels, hidPct: Math.round(100 * hid / Math.max(1, darkF)), seatedPct: Math.round(100 * seatedDark / Math.max(1, darkF)), stareS: +(stare / 60).toFixed(1), firstHid, log: sc.log.map((g) => [g.t, g.darkT, g.p, g.still]) };
}"""
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    for k in range(1, runs + 1):
        page = open_game(b, base, 'night-train', 'bot', (k * 7919 + 104729) % 1000003, [])
        r = page.evaluate(RUN, pol); page.close(); print(json.dumps(r)[:330])
    b.close()
