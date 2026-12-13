#!/usr/bin/env python3
"""Part 3 of the gameplay check (defects): runs of consecutive frames for a reviewer, as a phone draws them.

usage: defect_strips.py GAME --out DIR [--root DIR] [--seed 5] [--policy intended] [--query ...]
Plays a round in clip mode with the game's own test player and saves three contact sheets (consecutive frames, so motion
can be judged from a run of frames, never from one still):
  start.png  the first 24 frames of play, every 4th frame (seconds 0-1.6)
  mid.png    24 frames, every 3rd, from the middle of the round (the round's length is measured first)
  end.png    the last 12 frames before the round ends, the end screen, then a tap and the first 11 frames after it
             (what a retry costs)
and `strips.json` with the frame numbers, the round's length and how many frames the restart took.
"""
import argparse
import base64
import functools
import http.server
import io
import json
import socketserver
import sys
import threading
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(REPO / "tools"))
from browser import launch  # noqa: E402

STEP = """([n, pol]) => { const S = window.__studio, P = S.api.policies || {}; for (let i = 0; i < n; i++) {
  const st = S.api.status(); if (st.state !== 'playing') return { f: S.frameIndex, state: st.state };
  S.setInput(P[pol] ? P[pol](S.api.observe ? S.api.observe() : {}, S.frameIndex) : { down: false }); S.step(1); }
  return { f: S.frameIndex, state: S.api.status().state }; }"""


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def grab(page):
    data = page.evaluate("() => window.__studio.capture()")
    return Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1]))).convert("RGB")


def sheet(frames, cols=6, width=240):
    w = width
    h = int(frames[0].height * w / frames[0].width)
    rows = (len(frames) + cols - 1) // cols
    out = Image.new("RGB", (cols * w, rows * h), (30, 30, 30))
    for i, im in enumerate(frames):
        out.paste(im.resize((w, h), Image.NEAREST), ((i % cols) * w, (i // cols) * h))
    return out


def open_page(browser, base, game, seed, query):
    page = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=1, has_touch=True, is_mobile=True)
    page.goto(f"{base}/games/{game}/index.html?mode=clip&seed={seed}" + (f"&{query}" if query else ""))
    page.wait_for_function("window.__studio && window.__studio.ready", timeout=30000)
    page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 240) { window.__studio.step(1); i++; } }")
    return page


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("game")
    ap.add_argument("--out", required=True)
    ap.add_argument("--root", default=str(REPO))
    ap.add_argument("--seed", type=int, default=5)
    ap.add_argument("--policy", default="intended")
    ap.add_argument("--query", default="")
    ap.add_argument("--max-seconds", type=int, default=300)
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=a.root))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{httpd.server_address[1]}"
    info = {}
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = launch(p)
        # 1. how long is a round with this player and seed?
        page = open_page(browser, base, a.game, a.seed, a.query)
        r = page.evaluate(STEP, [a.max_seconds * 60, a.policy])
        length, info["end_state"] = r["f"], r["state"]
        info["round_frames"] = length
        page.close()
        # 2. the start, the middle and the end, on a fresh page with the same seed (the round is deterministic)
        page = open_page(browser, base, a.game, a.seed, a.query)
        f0 = page.evaluate("() => window.__studio.frameIndex")
        start = []
        for i in range(24):
            start.append(grab(page))
            page.evaluate(STEP, [4, a.policy])
        mid_at = f0 + max(100, (length - f0) // 2)
        page.evaluate(STEP, [max(0, mid_at - page.evaluate("() => window.__studio.frameIndex")), a.policy])
        mid = []
        for i in range(24):
            mid.append(grab(page))
            page.evaluate(STEP, [3, a.policy])
        page.evaluate(STEP, [max(0, length - 12 - page.evaluate("() => window.__studio.frameIndex")), a.policy])
        end = []
        for i in range(12):
            end.append(grab(page))
            page.evaluate(STEP, [1, a.policy])
        page.evaluate("() => { const S = window.__studio; for (let i = 0; i < 90; i++) { S.setInput({ down: false }); S.step(1); } }")
        end.append(grab(page))
        # the retry: tap until the round is playing again, counting frames
        n = page.evaluate("""() => { const S = window.__studio; let k = 0; while (S.api.status().state !== 'playing' && k < 600) {
            S.setInput({ down: k % 2 === 0, x: 180, y: 400 }); S.step(1); k++; } return k; }""")
        info["restart_frames_after_end_screen"] = n
        for i in range(11):
            end.append(grab(page))
            page.evaluate("() => { const S = window.__studio; S.setInput({ down: false }); S.step(1); }")
        browser.close()
    httpd.shutdown()
    sheet(start).save(out / "start.png")
    sheet(mid).save(out / "mid.png")
    sheet(end).save(out / "end.png")
    info.update({"seed": a.seed, "policy": a.policy, "start": "frames 0-92 every 4th", "mid_from": mid_at, "end": "last 12 frames, end screen after 1.5 s, then the first 11 frames after the restart"})
    (out / "strips.json").write_text(json.dumps(info, indent=1))
    print(json.dumps(info))


if __name__ == "__main__":
    main()
