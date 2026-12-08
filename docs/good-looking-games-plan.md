# How I make a game look good on my own (7 Dec 2026)

The full text with sources is the Project doc `claude/good-looking-games-plan.md`. The short form, to follow in every chat:

1. **Art-direction sheet first** (`games/<game>/look.md`, ten lines): references (technique only), palette with hue-shifted ramps, the three value bands and who lives in each, key light and fill colour (warm against cold), shape language, detail density, figure height at play scale, camera scale, colour script of the beats.
2. **Key frame before the world**: one still of the clip moment, judged at phone size next to the reference. Nothing else is built until it passes.
3. **The five tests**, run by `python3 tools/dev/look.py shot.png [x0 y0 x1 y1 of the focal figure]`: squint (the focal figure is among the strongest-contrast cells), value (dark, mid and light all present; one band over 75% is flat), silhouette (every figure told apart in black), colour (a warm/cold split; not monochrome), phone (figures at least 48 px on a 390-wide screen).
4. **Motion** for every figure (anticipation, follow-through, slow in and out, secondary motion) and for every verb (eased tween, hitstop, shake scaled to the impact, particles of the right material, a sound). Something in every scene moves on its own.
5. **Interface** thin and quiet: one accent, cream not white, translucent bands.
6. **Self-review before Thomas sees it**: look.py, enlargements against the fault list (jaggies, banding, pillow shading, speckle, seams, mixed pixel sizes), a before/after at phone size.
7. **Delivery on a fresh page** for a changed look, with the before/after picture; he judges the picture.

What went wrong before this plan: five passes on Floor Thirteen with no key frame and no measured check; the interface and the windows held the strongest contrast, so the eye went to the top-left, not to the cage. Pass 6 fixed that by measurement (cage lamp brighter and wider; windows, plates, props and the interface a step darker).

## The stop rule (Thomas, 8 Dec 2026: "only stop if the difrence is big enough, when that is not the case do it agaian")
A round of improvement is finished only when all three hold; otherwise do another round before reporting:
1. **Thumbnail test**: before and after side by side at about a quarter of phone size; the difference is obvious within two seconds, without being told what changed.
2. **Three of four axes changed visibly**: composition and scale; light, colour and value; the hero shapes (characters, the central object); motion that shows at thumbnail size. Details you see only when told (a few pixels of swing, small props, moths) count for nothing.
3. **One sentence** describes the after and could not describe the before.
