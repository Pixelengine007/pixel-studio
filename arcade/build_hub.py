"""Write the arcade hub pages from arcade/games.json.

arcade/hub.html: published as the artifact's index.html (links games/<slug>/index.html).
arcade/index.html: the same page for GitHub Pages inside the repo (links ../games/<slug>/index.html).
Thumbnails: games/<slug>/thumb.png if present (made by arcade/thumb.py).
"""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
games = json.load(open(ROOT / "arcade/games.json"))
built = [g for g in games if g["status"] == "built"]

CSS = """
* { box-sizing: border-box; }
body { margin: 0; background: #14102a; color: #f0eaff; font-family: ui-monospace, Menlo, Consolas, monospace; }
header { padding: 22px 16px 10px; text-align: center; }
h1 { margin: 0; font-size: 26px; letter-spacing: 2px; color: #ffd84a; text-shadow: 3px 3px 0 #3a1e4a; }
header p { margin: 8px 0 0; color: #b8b0d8; font-size: 13px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; padding: 12px; max-width: 980px; margin: 0 auto; }
a.card, div.card { display: block; background: #231c3c; border: 3px solid #3a3060; border-radius: 6px; color: inherit; text-decoration: none; overflow: hidden; }
a.card:hover, a.card:focus { border-color: #ffd84a; }
.thumb { width: 100%; aspect-ratio: 9 / 16; display: block; image-rendering: pixelated; background: #1a1430; object-fit: cover; }
.meta { padding: 8px 9px 10px; }
.name { font-size: 15px; font-weight: 700; color: #ffe27a; }
.type { font-size: 11px; color: #9ad0ff; margin-top: 2px; }
.pitch { font-size: 11px; color: #cfc8ea; margin-top: 6px; line-height: 1.35; }
.soon { opacity: 0.45; }
.rank { float: right; color: #7a70a0; font-size: 11px; }
footer { text-align: center; color: #7a70a0; font-size: 11px; padding: 18px; }
"""


def page(prefix):
    cards = []
    for g in games:
        ok = g["status"] == "built"
        thumb = ROOT / "games" / g["slug"] / "thumb.png"
        img = f'<img class="thumb" src="{prefix}games/{g["slug"]}/thumb.png" alt="" loading="lazy">' if ok and thumb.exists() else '<div class="thumb"></div>'
        body = (f'{img}<div class="meta"><span class="rank">#{g["rank"]}</span><div class="name">{html.escape(g["name"])}</div>'
                f'<div class="type">{html.escape(g["type"])} · {html.escape(g["controls"])}</div><div class="pitch">{html.escape(g["pitch"])}</div></div>')
        cards.append(f'<a class="card" href="{prefix}games/{g["slug"]}/index.html">{body}</a>' if ok else f'<div class="card soon">{body}</div>')
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pixel Studio Arcade</title><meta name="claude:search" content="A menu of small original pixel-art phone games by Pixel Studio. Each card shows a game's picture, name and one-line idea; tap one to play it in portrait. Arcade, casual and party games drawn in HD pixel art."><link rel="icon" href="data:,"><style>{CSS}</style></head>
<body><header><h1>PIXEL STUDIO ARCADE</h1><p>{len(built)} of {len(games)} games built · tap a game to play · portrait phone first</p></header>
<main class="grid">{''.join(cards)}</main>
<footer>Original games by Pixel Studio, made with AI assistance (Claude). Art and sound are drawn and synthesized in code.</footer>
</body></html>
"""


(ROOT / "arcade/hub.html").write_text(page(""))
(ROOT / "arcade/index.html").write_text(page("../"))
print(f"hub: {len(built)} built of {len(games)}")

TEMPLATE = (ROOT / "arcade/page.html").read_text()
for g in built:
    search = f"{g['name']} is a small pixel-art phone game: {g['pitch']} One-touch controls, five rounds that get harder, played in portrait."
    page_html = TEMPLATE.replace("{{TITLE}}", html.escape(g["name"])).replace("{{SEARCH}}", html.escape(search, quote=True))
    (ROOT / "games" / g["slug"] / "index.html").write_text(page_html)
print("pages written:", len(built))
