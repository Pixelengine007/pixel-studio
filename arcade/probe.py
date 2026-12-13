"""Quick look at how an arcade game plays for the bots: per run, how far each strategy gets.

Usage: python3 arcade/probe.py <slug> [--runs 4] [--strategies intended,spam] [--shot out.png]
--shot saves a screenshot of the game in play mode (title screen) and, with --play, after a few seconds of the intended bot.
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from playwright.sync_api import sync_playwright  # noqa: E402
from browser import STRATEGIES_JS, launch, open_game, serve_repo  # noqa: E402

RUN_JS = """
([strategy, maxFrames]) => {
  const S = window.__studio;
  const strategies = %s;
  const policy = strategies[strategy] || ((o, f) => S.api.policies[strategy](o, f));
  let f = 0, status = S.api.status(), o = null;
  while (status.state === 'playing' && f < maxFrames) { o = S.api.observe(); S.setInput(policy(o, f)); S.step(1); f++; status = S.api.status(); }
  o = S.api.observe();
  return { state: status.state, score: status.score, time: Math.round(status.time), round: o.round !== undefined ? o.round : o.level, got: o.got, goal: o.goal, lives: o.lives };
}
""" % STRATEGIES_JS


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("game")
    ap.add_argument("--runs", type=int, default=4)
    ap.add_argument("--strategies", default="intended")
    ap.add_argument("--seconds", type=float, default=150)
    ap.add_argument("--shot", default="")
    ap.add_argument("--clipshot", default="", help="screenshot after N seconds of the intended bot in clip mode: path:seconds")
    a = ap.parse_args()
    errors = []
    with serve_repo() as base, sync_playwright() as p:
        browser = launch(p)
        for s in a.strategies.split(","):
            rows = []
            for seed in range(1, a.runs + 1):
                page = open_game(browser, base, a.game, "bot", seed, errors)
                rows.append(page.evaluate(RUN_JS, [s, int(a.seconds * 60)]))
                page.close()
            wins = sum(r["state"] == "won" for r in rows)
            print(f"{s:9s} wins {wins}/{len(rows)} | " + " | ".join(f"{r['state'][:4]} r{r['round']} {r['got']}/{r['goal']} L{r['lives']} {r['score']}p {r['time']}s" for r in rows))
        if a.shot:
            page = browser.new_page(viewport={"width": 360, "height": 640})
            page.on("pageerror", lambda e: errors.append(f"page error: {e}"))
            page.goto(f"{base}/games/{a.game}/index.html")
            page.wait_for_timeout(1200)
            page.screenshot(path=a.shot)
            page.close()
        if a.clipshot:
            path, secs = a.clipshot.rsplit(":", 1)
            page = open_game(browser, base, a.game, "clip", 3, errors)
            page.evaluate("""([n]) => { const S = window.__studio; for (let f = 0; f < n; f++) { S.setInput(S.api.policies.intended(S.api.observe(), f)); S.step(1); } }""", [int(float(secs) * 60)])
            import base64
            data = page.evaluate("window.__studio.capture()")
            Path(path).write_bytes(base64.b64decode(data.split(",", 1)[1]))
            page.close()
        browser.close()
    if errors:
        print("ERRORS:", sorted(set(errors))[:8])


if __name__ == "__main__":
    main()
