"""Make games/<slug>/thumb.png: a frame of the intended bot after N seconds in clip mode, scaled to 180 x 320.

Usage: python3 arcade/thumb.py <slug> [seconds]
"""
import base64
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
from PIL import Image  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
from browser import launch, open_game, serve_repo  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
slug = sys.argv[1]
secs = float(sys.argv[2]) if len(sys.argv) > 2 else 8
errors = []
with serve_repo() as base, sync_playwright() as p:
    browser = launch(p)
    page = open_game(browser, base, slug, "clip", 3, errors)
    page.evaluate("""([n]) => { const S = window.__studio; for (let f = 0; f < n; f++) { S.setInput(S.api.policies.intended(S.api.observe(), f)); S.step(1); } }""", [int(secs * 60)])
    data = page.evaluate("window.__studio.capture()")
    browser.close()
im = Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1]))).convert("RGB").resize((360, 640), Image.NEAREST).resize((180, 320), Image.BOX)
im.save(ROOT / "games" / slug / "thumb.png", optimize=False)
print("thumb", slug, "errors:", errors[:3])
