"""The look tests from docs/good-looking-games-plan.md, run on a screenshot: squint (blur: where is the brightest contrast?),
value bands (does the picture use dark, mid and light?), colour (warm/cold split, colour count), the phone numbers (near-black share,
median luma, colourfulness), and a silhouette strip of a region.
Usage: python3 tools/dev/look.py picture.png [x0 y0 x1 y1 of the focal figure]  -> prints the findings, writes picture_look.png
"""
import sys
from pathlib import Path
from PIL import Image, ImageFilter, ImageOps, ImageDraw

p = Path(sys.argv[1]); im = Image.open(p).convert('RGB'); W, H = im.size
focal = tuple(int(v) for v in sys.argv[2:6]) if len(sys.argv) >= 6 else None
g = ImageOps.grayscale(im); px = g.load()
# 1. value bands: share of pixels in dark (<64), mid (64..160), light (>160)
hist = g.histogram(); n = W * H
dark = sum(hist[:64]) / n; mid = sum(hist[64:160]) / n; light = sum(hist[160:]) / n
print(f'value bands  dark {dark:.0%}  mid {mid:.0%}  light {light:.0%}   (a readable picture has all three; one band over 75% is flat)')
# 2. squint: blur hard, then find the brightest and the most contrasting 48x48 cells
blur = g.filter(ImageFilter.GaussianBlur(10)); bp = blur.load(); cell = 48
cells = []
for cy in range(0, H - cell, cell // 2):
    for cx in range(0, W - cell, cell // 2):
        vals = [bp[x, y] for y in range(cy, cy + cell, 4) for x in range(cx, cx + cell, 4)]
        m = sum(vals) / len(vals); c = max(vals) - min(vals); cells.append((c, m, cx, cy))
cells.sort(reverse=True); top = cells[:3]
print('squint       strongest contrast at', [(cx, cy, f'contrast {c}') for c, m, cx, cy in top])
if focal:
    fx0, fy0, fx1, fy1 = focal; hit = any(cx < fx1 and cx + cell > fx0 and cy < fy1 and cy + cell > fy0 for c, m, cx, cy in cells[:5])
    print('             focal figure', focal, 'is among the five strongest cells:', 'YES' if hit else 'NO  <- the eye goes elsewhere first')
    # the figure against its surroundings: mean value inside vs a ring around it
    inside = [px[x, y] for y in range(fy0, fy1) for x in range(fx0, fx1)]
    ring = [px[x, y] for y in range(max(0, fy0 - 24), min(H, fy1 + 24)) for x in range(max(0, fx0 - 24), min(W, fx1 + 24)) if not (fx0 <= x < fx1 and fy0 <= y < fy1)]
    mi, mr = sum(inside) / len(inside), sum(ring) / len(ring)
    print(f'             figure mean value {mi:.0f} vs surroundings {mr:.0f}: difference {abs(mi - mr):.0f}  (under 40 the figure does not separate)')
# 3. colour: count distinct colours, and the warm/cold split (hue by r-b)
cols = im.getcolors(1 << 20); print('colours      distinct', len(cols))
rgb = im.load(); warm = cold = 0
for y in range(0, H, 3):
    for x in range(0, W, 3):
        r, gg, b = rgb[x, y]
        if max(r, gg, b) - min(r, gg, b) < 18: continue
        if r > b + 12: warm += 1
        elif b > r + 12: cold += 1
tot = max(1, warm + cold); print(f'colour       warm {warm / tot:.0%} of coloured pixels, cold {cold / tot:.0%}   (a split between 20/80 and 80/20 reads as lit; 95/5 is monochrome)')
# 5. broad taste (research, 8 Dec 2026: dark games are reported unreadable on phones; bright, colourful screens win store tests):
#    on the play area (under the top 80 px of a phone shot) the near-black share (luma under 24), the median luma, and colourfulness M
#    (Hasler and Suesstrunk 2003: about 33 reads as moderately, 45 averagely, 59 quite, 82 highly colourful)
import math
y0 = 80 if H > 600 else 0; ls = []; rgv = []; ybv = []
for y in range(y0, H, 2):
    for x in range(0, W, 2):
        r, gg, b = rgb[x, y]; ls.append(0.299 * r + 0.587 * gg + 0.114 * b); rgv.append(r - gg); ybv.append(0.5 * (r + gg) - b)
nn = len(ls); mrg = sum(rgv) / nn; myb = sum(ybv) / nn
M = math.sqrt(sum((v - mrg) ** 2 for v in rgv) / nn + sum((v - myb) ** 2 for v in ybv) / nn) + 0.3 * math.sqrt(mrg ** 2 + myb ** 2); ls.sort()
print(f'phone        near-black {sum(v < 24 for v in ls) / nn:.0%}   median luma {ls[nn // 2]:.0f}   colourfulness {M:.0f}   (compare old and new: fewer near-blacks and more colour read better on a phone)')
# 4. the look sheet: original, blurred, posterised to three values, and the focal silhouette
post = g.point(lambda v: 0 if v < 64 else 128 if v < 160 else 255)
sheet = Image.new('RGB', (W * 3 + 16, H + 20), (20, 20, 24)); d = ImageDraw.Draw(sheet)
sheet.paste(im, (0, 20)); sheet.paste(blur.convert('RGB'), (W + 8, 20)); sheet.paste(post.convert('RGB'), (W * 2 + 16, 20))
d.text((4, 4), 'as is', fill=(230, 220, 200)); d.text((W + 12, 4), 'squint', fill=(230, 220, 200)); d.text((W * 2 + 20, 4), 'three values', fill=(230, 220, 200))
if focal: d.rectangle([fx0, fy0 + 20, fx1, fy1 + 20], outline=(255, 80, 80))
out = p.with_name(p.stem + '_look.png'); sheet.save(out); print('sheet       ', out)
