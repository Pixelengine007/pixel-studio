"""Top Heavy (grey toy): staged pictures of the real page in clip mode, played by a test player.

Usage:  python3 tools/dev/th_shots.py W H prefix [stages] [player] [seed]
  stages (comma list, default all): times in seconds of a run by the player (e.g. 4,12,30), or named moments:
    tall   the stack at its tallest, walking        lean  the moment the stack leans furthest
    rope5  five or more things on the clothesline
    slide  the first frame a thing is sliding        fall  0.25 s after something falls
    breath the giant breathing out at the vase       awake 1.2 s after he wakes   hand  his hand winding up
    end    the end card
Pictures go to /home/claude/shots/th/<prefix>_<stage>.png. Look at them enlarged.
"""
import base64
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from browser import launch, serve_repo  # noqa: E402
import os  # noqa: E402
GAME = os.environ.get("GAME", "toy-top-heavy")      # GAME=top-heavy for chapter one

W, H = int(sys.argv[1]), int(sys.argv[2])
prefix = sys.argv[3]
stages = sys.argv[4].split(",") if len(sys.argv) > 4 and sys.argv[4] else ["4", "tall", "lean", "slide", "fall", "breath", "awake", "hand", "end"]
player = sys.argv[5] if len(sys.argv) > 5 else "intended"
seed = int(sys.argv[6]) if len(sys.argv) > 6 else 1
out = Path("/home/claude/shots/th"); out.mkdir(parents=True, exist_ok=True)

STEP_JS = """
([player, frames]) => {
  const S = window.__studio;
  for (let i = 0; i < frames; i++) {
    if (S.api.status().state !== 'playing' && S.api.sim().endT > 3) break;
    S.setInput(S.api.policies[player]());
    S.step(1);
  }
  const s = S.api.sim();
  return { t: s.t, on: s.p.on, over: s.over, n: s.st.items.length, th: s.st.th, slide: s.st.slideOn.some(Boolean), awake: s.awake, wt: s.wt, hand: s.hand ? s.hand.st : null, fell: s.fell, br: s.breath().k, wind: s.windF || 0, endT: s.endT };
}
"""

errors = []
with serve_repo() as base, sync_playwright() as p:
    browser = launch(p)
    page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
    page.on("pageerror", lambda e: errors.append(f"page error: {e}"))
    page.on("console", lambda m: errors.append(f"console {m.type}: {m.text}") if m.type == "error" else None)
    page.goto(f"{base}/games/{GAME}/index.html?mode=clip&seed={seed}")
    page.wait_for_function("window.__studio && window.__studio.ready", timeout=20000)
    page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }")

    def snap(name):
        data = page.evaluate("window.__studio.capture()")
        (out / f"{prefix}_{name}.png").write_bytes(base64.b64decode(data.split(",")[1]))
        print("saved", out / f"{prefix}_{name}.png")

    todo = list(stages)
    st = page.evaluate(STEP_JS, [player, 1])
    best_n, lean_max, fell0, frame = 0, 0.0, 0, 0
    while todo and frame < 60 * 240:
        st = page.evaluate(STEP_JS, [player, 1]); frame += 1
        for name in list(todo):
            hit = False
            if name.replace(".", "").isdigit(): hit = st["t"] >= float(name)
            elif name == "tall": hit = st["n"] >= 5 and not st["over"]
            elif name == "rope5": hit = st["n"] >= 5 and st.get("on") == "rope" and not st["over"]
            elif name == "lean": hit = abs(st["th"]) > 0.16 and st["n"] >= 3
            elif name == "slide": hit = st["slide"] and st["n"] >= 2
            elif name == "fall":
                if st["fell"] > fell0 and "fallT" not in globals(): globals()["fallT"] = st["t"]
                hit = "fallT" in globals() and st["t"] >= globals()["fallT"] + 0.25
            elif name == "breath": hit = st["wind"] > 0.5 and st["br"] == "out"
            elif name == "awake": hit = st["awake"] and st["wt"] >= 1.2
            elif name == "hand": hit = st["hand"] == "wind"
            elif name == "end": hit = st["over"] and st["endT"] >= 1.6
            if hit:
                snap(name); todo.remove(name)
        if st["over"] and st["endT"] > 2.5: break
    if todo: print("never reached:", ",".join(todo))
    browser.close()
for e in errors[:10]: print(e)
