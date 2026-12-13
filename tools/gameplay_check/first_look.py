#!/usr/bin/env python3
"""Part 2 of the gameplay check (first look): six frames from the start of a round, as a phone shows them.

usage: first_look.py GAME --out DIR [--root DIR] [--seed 3] [--times 1,2,3,4,6,8] [--policy intended] [--query ...]
Opens games/GAME in clip mode (drawn, stepped by the tool at 60 frames a second), lets the game's own test player
(S.api.policies[POLICY], default 'intended') play from the first frame, and saves the canvas at each time (seconds)
as DIR/frame-1.png ... frame-6.png. These go, with no words, to five fresh viewers (see ideas/calibration.md).
"""
import argparse
import base64
import functools
import http.server
import socketserver
import sys
import threading
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(REPO / "tools"))
from browser import launch  # noqa: E402


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("game")
    ap.add_argument("--out", required=True)
    ap.add_argument("--root", default=str(REPO))
    ap.add_argument("--seed", type=int, default=3)
    ap.add_argument("--times", default="1,2,3,4,6,8")
    ap.add_argument("--policy", default="intended")
    ap.add_argument("--query", default="")
    ap.add_argument("--width", type=int, default=390)
    ap.add_argument("--height", type=int, default=844)
    a = ap.parse_args()
    times = [float(t) for t in a.times.split(",")]
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=a.root))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{httpd.server_address[1]}"
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = launch(p)
        page = browser.new_page(viewport={"width": a.width, "height": a.height}, device_scale_factor=1, has_touch=True, is_mobile=True)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(f"{base}/games/{a.game}/index.html?mode=clip&seed={a.seed}" + (f"&{a.query}" if a.query else ""))
        page.wait_for_function("window.__studio && window.__studio.ready", timeout=30000)
        page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 240) { window.__studio.step(1); i++; } }")
        frame = 0
        for k, t in enumerate(times, 1):
            target = int(round(t * 60))
            frame = page.evaluate("""([from, to, pol]) => { const S = window.__studio, P = S.api.policies || {}; let f = from;
                while (f < to) { const o = S.api.observe ? S.api.observe() : {}; S.setInput(P[pol] ? P[pol](o, f) : { down: false }); S.step(1); f++; }
                return f; }""", [frame, target, a.policy])
            data = page.evaluate("() => window.__studio.capture()")
            (out / f"frame-{k}.png").write_bytes(base64.b64decode(data.split(",", 1)[1]))
        browser.close()
    httpd.shutdown()
    print(f"{out}: {len(times)} frames at {times} s, seed {a.seed}, policy {a.policy}; page errors: {errors[:3]}")


if __name__ == "__main__":
    main()
