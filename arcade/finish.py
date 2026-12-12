"""Mark games built, make their thumbnails and rebuild the hub: python3 arcade/finish.py slug[:seconds] ..."""
import json, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
g = json.load(open(ROOT / "arcade/games.json"))
for arg in sys.argv[1:]:
    slug, _, secs = arg.partition(":")
    assert any(x["slug"] == slug for x in g), slug
    for x in g:
        if x["slug"] == slug: x["status"] = "built"
    subprocess.run([sys.executable, str(ROOT / "arcade/thumb.py"), slug, secs or "10"], check=True, capture_output=True)
    print("built", slug)
json.dump(g, open(ROOT / "arcade/games.json", "w"), indent=1)
subprocess.run([sys.executable, str(ROOT / "arcade/build_hub.py")], check=True)
