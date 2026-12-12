#!/bin/sh
# arcade/page.sh <slug> "<Title>": write games/<slug>/index.html from the template (build_hub.py rewrites it with the search line later)
sed "s/{{TITLE}}/$2/; s/{{SEARCH}}/$2, a small pixel-art phone game by Pixel Studio./" "$(dirname "$0")/page.html" > "$(dirname "$0")/../games/$1/index.html"
