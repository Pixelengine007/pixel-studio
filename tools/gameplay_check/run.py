#!/usr/bin/env python3
"""Part 1 of the gameplay check: play seeded rounds of a game with every bot and save what happened.

usage: run.py ADAPTER [--root DIR] [--game FOLDER] [--rounds 200] [--bots strong,noisy,...] [--out FILE]
              [--query level=1] [--workers 2] [--noise 0.25]
  ADAPTER   tools/gameplay_check/adapters/<ADAPTER>.js (it names its game folder; --game overrides)
  --root    the folder to serve as the site root (default: this repository). For an old build, export it first
            with build.py and pass its folder.
Writes a JSON file (default /home/claude/gc-results/<ADAPTER>.json) that tests.py reads.
Seeds are 1..rounds for every bot, so bots are compared on the same rounds. The page is reloaded every
--reload rounds (default 40) so that nothing builds up over hundreds of scene restarts.
"""
import argparse
import functools
import http.server
import json
import multiprocessing as mp
import os
import socketserver
import sys
import threading
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
sys.path.insert(0, str(REPO / "tools"))
from browser import launch  # noqa: E402

DEFAULT_BOTS = ["strong", "noisy", "calm", "sameSide", "sameRhythm", "atOnce", "alwaysWait", "greedy", "safe", "random"]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(root):
    handler = functools.partial(Quiet, directory=str(root))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}"


def adapter_game(adapter_src):
    for line in adapter_src.splitlines():
        if "GAME_FOLDER" in line and "=" in line:
            return line.split("=", 1)[1].strip().strip(";").strip().strip("'\"")
    return None


def open_page(browser, base, game, query, scripts, errors):
    page = browser.new_page(viewport={"width": 360, "height": 640})
    page.on("pageerror", lambda e: errors.append(f"page error: {e}"))
    page.goto(f"{base}/games/{game}/index.html?mode=bot&seed=1" + (f"&{query}" if query else ""))
    page.wait_for_function("window.__studio && window.__studio.ready", timeout=30000)
    page.evaluate("() => { let i = 0; while (!window.__studio.api && i < 240) { window.__studio.step(1); i++; } }")
    for s in scripts:
        page.add_script_tag(content=s)
    return page


def worker(args):
    jobs, base, game, query, scripts, reload_every, noise, max_frames = args
    from playwright.sync_api import sync_playwright
    out, errors = [], []
    with sync_playwright() as p:
        browser = launch(p)
        page, done = None, 0
        for bot, seed in jobs:
            if page is None or done % reload_every == 0:
                if page:
                    page.close()
                page = open_page(browser, base, game, query, scripts, errors)
            opts = {"noise": noise}
            if max_frames:
                opts["maxFrames"] = max_frames
            try:
                res = page.evaluate("([b, s, o]) => GC.round(b, s, o)", [bot, seed, opts])
            except Exception as e:  # a crash in one round is recorded, not hidden
                res = {"bot": bot, "seed": seed, "error": str(e)[:500]}
                page.close(); page = None
            out.append(res)
            done += 1
        browser.close()
    return out, errors


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("adapter")
    ap.add_argument("--root", default=str(REPO))
    ap.add_argument("--game", default=None)
    ap.add_argument("--rounds", type=int, default=200)
    ap.add_argument("--bots", default=",".join(DEFAULT_BOTS))
    ap.add_argument("--out", default=None)
    ap.add_argument("--query", default="")
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--reload", type=int, default=40)
    ap.add_argument("--noise", type=float, default=None, help="share of the noisy bot's decisions that are wrong (default: check-settings)")
    ap.add_argument("--max-frames", type=int, default=0)
    ap.add_argument("--first-seed", type=int, default=1)
    a = ap.parse_args()

    settings = json.loads((REPO / "ideas" / "check-settings.json").read_text())
    noise = a.noise if a.noise is not None else settings.get("gameplay", {}).get("noise", 0.25)
    src = (HERE / "adapters" / f"{a.adapter}.js").read_text()
    game = a.game or adapter_game(src)
    scripts = [src, (HERE / "gc.js").read_text()]
    bots = a.bots.split(",")
    seeds = list(range(a.first_seed, a.first_seed + a.rounds))
    jobs = [(b, s) for b in bots for s in seeds]
    chunks = [jobs[i::a.workers] for i in range(a.workers)]
    httpd, base = serve(Path(a.root))
    t0 = time.time()
    with mp.Pool(a.workers) as pool:
        parts = pool.map(worker, [(c, base, game, a.query, scripts, a.reload, noise, a.max_frames) for c in chunks])
    httpd.shutdown()
    results, errors = [], []
    for r, e in parts:
        results += r
        errors += e
    results.sort(key=lambda r: (bots.index(r["bot"]), r["seed"]))
    out = Path(a.out or f"/home/claude/gc-results/{a.adapter}.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"adapter": a.adapter, "root": a.root, "game": game, "query": a.query, "rounds": a.rounds,
                               "noise": noise, "seconds": round(time.time() - t0, 1), "errors": sorted(set(errors))[:50],
                               "results": results}))
    bad = [r for r in results if "error" in r]
    print(f"{out}: {len(results)} rounds in {time.time() - t0:.0f} s; {len(bad)} crashed; {len(set(errors))} distinct page errors")
    for e in sorted(set(errors))[:5]:
        print("  ", e[:200])


if __name__ == "__main__":
    main()
