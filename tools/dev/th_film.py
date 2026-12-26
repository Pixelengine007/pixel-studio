"""Top Heavy (grey toy): a strip of frames of the real page (clip mode) around a moment, cropped to the thief.
Usage: python3 tools/dev/th_film.py player seed t0 t1 [every_frames] [crop_w crop_h] -> /home/claude/shots/th/film_<player>_<seed>_<t0>.png
Use it to see whether the reason a thing fell can be seen before it falls.
"""
import base64
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from browser import launch, serve_repo  # noqa: E402
import os  # noqa: E402
GAME = os.environ.get("GAME", "toy-top-heavy")      # GAME=top-heavy for chapter one

player, seed, t0, t1 = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4])
every = int(sys.argv[5]) if len(sys.argv) > 5 else 6
cw, ch = (int(sys.argv[6]), int(sys.argv[7])) if len(sys.argv) > 7 else (150, 230)
out = Path("/home/claude/shots/th"); out.mkdir(parents=True, exist_ok=True)
STEP = """([player, frames]) => { const S = window.__studio; for (let i = 0; i < frames; i++) { S.setInput(S.api.policies[player]()); S.step(1); }
  const s = S.api.sim(); return { t: s.t, x: s.p.x, y: s.p.y, over: s.over, n: s.st.items.length, slide: s.st.slideOn.map((v, j) => v ? s.st.items[j].id : '').filter(Boolean).join('+'), th: s.st.th }; }"""
frames = []
with serve_repo() as base, sync_playwright() as p:
    b = launch(p)
    page = b.new_page(viewport={"width": 360, "height": 640})
    page.goto(f"{base}/games/{GAME}/index.html?mode=clip&seed={seed}")
    page.wait_for_function("window.__studio && window.__studio.ready", timeout=20000)
    page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 120) { window.__studio.step(1); i++; } }")
    st = page.evaluate(STEP, [player, 1])
    while st["t"] < t0 and not st["over"]: st = page.evaluate(STEP, [player, 1])
    while st["t"] < t1:
        img = Image.open(io.BytesIO(base64.b64decode(page.evaluate("window.__studio.capture()").split(",")[1]))).convert("RGB")
        k = img.width / 360; oy = (img.height / k - 640) * 0.5 if img.height / k > 640 else 0      # the toy draws at twice the size, chapter one at 1:1
        cx, fy = st["x"] * k, (st["y"] + int(min(120, max(0, img.height / k - 640)) * 0.5)) * k
        box = (int(cx - cw), int(fy - ch * 2 + 24), int(cx + cw), int(fy + 24))      # from just under his feet up past the stack
        frames.append((img.crop(box), f"{st['t']:.2f} {st['slide']} {st['th']:+.2f}"))
        if st["over"]: break
        st = page.evaluate(STEP, [player, every])
    b.close()
from PIL import ImageDraw
cols = min(8, len(frames)); rows = (len(frames) + cols - 1) // cols
fw, fh = frames[0][0].size
sheet = Image.new("RGB", (cols * (fw + 4), rows * (fh + 18)), (0, 0, 0))
d = ImageDraw.Draw(sheet)
for i, (im, label) in enumerate(frames):
    x, y = (i % cols) * (fw + 4), (i // cols) * (fh + 18)
    sheet.paste(im, (x, y + 16)); d.text((x + 2, y + 2), label, fill=(255, 255, 255))
name = out / f"film_{player}_{seed}_{t0:g}.png"; sheet.save(name); print("saved", name, len(frames), "frames")
