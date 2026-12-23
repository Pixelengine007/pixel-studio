"""Write the Invented Worlds hub (arcade/worlds/hub.html, published as the artifact's index.html) and each built game's page.
Usage: python3 arcade/worlds/build.py   (reads arcade/worlds/worlds.json; a game counts as built when its status is 'built')"""
import html, json
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent.parent
games = json.load(open(ROOT / "arcade/worlds/worlds.json"))
built = [g for g in games if g["status"] == "built"]
CSS = """:root{color-scheme:dark;--bg:#0f0d26;--ink:#f3eedd;--soft:#b6b0d6;--gold:#ffc94a;--rose:#ff6f9a;--card:#1c1940;--edge:#3a3470}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overflow-x:clip}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
header{padding:28px 16px 18px;text-align:center;background:linear-gradient(#1a1650,#0f0d26)}
h1{font-family:'Pixelify Sans',system-ui,sans-serif;font-size:40px;line-height:1.05;margin:0;color:var(--gold);text-shadow:0 3px 0 #5a2a6a}
header p{margin:10px auto 0;max-width:620px;color:var(--soft);font-size:15px}
main{max-width:1100px;margin:0 auto;padding:18px 16px 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:16px}
a.card{display:block;background:var(--card);border:3px solid var(--edge);border-radius:8px;color:inherit;text-decoration:none;overflow:hidden}
a.card:hover,a.card:focus-visible{border-color:var(--gold);outline:none}
.thumb{display:block;width:100%;aspect-ratio:9/16;image-rendering:pixelated;background:#14123a;object-fit:cover}
.meta{padding:10px 12px 12px}.name{font-family:'Pixelify Sans',system-ui,sans-serif;font-size:21px;color:var(--gold)}
.line{font-size:14px;color:var(--ink);margin-top:4px}.tag{font-size:13px;color:var(--soft);margin-top:6px}
details{margin:24px 0 8px;background:#15123a;border:2px solid var(--edge);border-radius:8px;padding:10px 14px}
summary{cursor:pointer;font-weight:600;color:var(--gold);min-height:44px;display:flex;align-items:center}
ol{margin:6px 0 4px;padding-left:2.4em;columns:2 260px;column-gap:28px}li{font-size:14px;color:var(--soft);break-inside:avoid;margin:2px 0}li b{color:var(--ink);font-weight:600}
footer{text-align:center;color:var(--soft);font-size:13px;padding:22px 16px 30px}"""
def card(g):
    return (f'<a class="card" href="games/{g["slug"]}/index.html"><img class="thumb" src="games/{g["slug"]}/thumb.png" alt="{html.escape(g["name"])}: a frame of play" loading="lazy">'
            f'<div class="meta"><div class="name">{html.escape(g["name"])}</div><div class="line">{html.escape(g.get("line", g["pitch"]))}</div>'
            f'<div class="tag">{"Thomas&#39;s own idea" if g.get("own") else "#" + str(g["rank"])} · {html.escape(g["type"])} · {html.escape(g["controls"])}</div></div></a>')
own = [g for g in games if g.get("own")]      # an idea of Thomas's own: built and shown like the others, not one of the ranked hundred
live = [g for g in games if g["status"] != "skipped" and not g.get("own")]      # a skipped idea (a polished phone version exists) gives its place to the next in rank
nxt = "".join(f'<li value="{g["rank"]}"><b>{html.escape(g["name"])}</b> · {html.escape(g["type"].lower())}</li>' for g in live if g["status"] != "built")
page = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Invented Worlds</title>
<meta name="claude:search" content="Invented Worlds is a menu of small original pixel-art phone games by Pixel Studio, where nothing is real life and no character is human. Each card shows a frame of the game, its name and its idea; tap one to play it in portrait. Arcade games drawn in HD pixel art: a frog riding fireworks to the moon, a runaway Ferris wheel, an invisible elephant in a china shop, a snail with a rocket for a shell, lightning over a stormy town, a flying rocking chair, frog spells at a palace ball, a hedgehog bowled at balloon monsters, and more to come.">
<link rel="icon" href="data:,"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@600&display=swap" rel="stylesheet">
<style>{CSS}</style></head><body>
<header><h1>INVENTED WORLDS</h1><p>Pixel Studio's second arcade: the top 100 of 1000 ideas where nothing could happen in real life, and every character is a creature, never a person. {len(built) - len(own)} of {len(live)} built{", and " + str(len(own)) + " of Thomas's own" if own else ""}. Tap a game to play; portrait phone first.</p></header>
<main><div class="grid">{''.join(card(g) for g in built)}</div>
<details><summary>The next {len(live) - len(built) + len(own)}, in rank order</summary><ol>{nxt}</ol></details></main>
<footer>Original games by Pixel Studio, made with AI assistance (Claude). Art and sound are drawn and synthesized in code.</footer>
</body></html>
"""
(ROOT / "arcade/worlds/hub.html").write_text(page)
tpl = (ROOT / "arcade/worlds/page.html").read_text()
for g in built:
    search = f"{g['name']} is a small pixel-art phone game by Pixel Studio: {g.get('line', g['pitch'])} One-touch controls, five levels with stars, played in portrait."
    (ROOT / "games" / g["slug"] / "index.html").write_text(tpl.replace("{{TITLE}}", html.escape(g["name"])).replace("{{SEARCH}}", html.escape(search, quote=True)))
print(f"hub: {len(built) - len(own)} built of {len(live)}, and {len(own)} of Thomas's own")
