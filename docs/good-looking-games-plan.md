# How I make a game look good on my own (7 Dec 2026)

The full text with sources is the Project doc `claude/good-looking-games-plan.md`. The short form, to follow in every chat:

1. **Art-direction sheet first** (`games/<game>/look.md`, ten lines): references (technique only), palette with hue-shifted ramps, the three value bands and who lives in each, key light and fill colour (warm against cold), shape language, detail density, figure height at play scale, camera scale, colour script of the beats.
2. **Key frame before the world**: one still of the clip moment, judged at phone size next to the reference. Nothing else is built until it passes.
3. **The five tests**, run by `python3 tools/dev/look.py shot.png [x0 y0 x1 y1 of the focal figure]`: squint (the focal figure is among the strongest-contrast cells), value (dark, mid and light all present; one band over 75% is flat), silhouette (every figure told apart in black), colour (a warm/cold split; not monochrome), phone (figures at least 48 px on a 390-wide screen; near-black share, median luma and colourfulness, compared old against new).
4. **Motion** for every figure (anticipation, follow-through, slow in and out, secondary motion) and for every verb (eased tween, hitstop, shake scaled to the impact, particles of the right material, a sound). Something in every scene moves on its own.
5. **Interface** thin and quiet: one accent, cream not white, translucent bands.
6. **Self-review before Thomas sees it**: look.py, enlargements against the fault list (jaggies, banding, pillow shading, speckle, seams, mixed pixel sizes), a before/after at phone size.
7. **Delivery on a fresh page** for a changed look, with the before/after picture; he judges the picture.

What went wrong before this plan: five passes on Floor Thirteen with no key frame and no measured check; the interface and the windows held the strongest contrast, so the eye went to the top-left, not to the cage. Pass 6 fixed that by measurement (cage lamp brighter and wider; windows, plates, props and the interface a step darker).

## The stop rule (Thomas, 8 Dec 2026: "only stop if the difrence is big enough, when that is not the case do it agaian")
A round of improvement is finished only when all five hold; otherwise do another round before reporting:
1. **Thumbnail test**: before and after side by side at about a quarter of phone size; the difference is obvious within two seconds, without being told what changed.
2. **Three of four axes changed visibly**: composition and scale; light, colour and value; the hero shapes (characters, the central object); motion that shows at thumbnail size. Details you see only when told (a few pixels of swing, small props, moths) count for nothing.
3. **One sentence** describes the after and could not describe the before.
4. **It looks better to many people, not only different, and not by one person's taste** (Thomas, 8 Dec 2026: "it does needs to look better than the old one"; 16:29: "Dont measur good looking by my taste, but by the taste of Many people by doing research"). Better means better on what research says broad audiences respond to (sources in `logs/research-log.md`, 8 Dec 2026), checked on old and new at phone size, with the `look.py` numbers where there are any:
   a. **Readable on a phone**: nothing that matters sinks into black (players of dark games on phones report they cannot see; a picture that looks right on a monitor is often too dark on a phone). Numbers: near-black share down, median luma up.
   b. **Colour**: several clear hues, saturated accents, warm light against a cool night (brighter, more colourful store screenshots won A/B tests; the warm/cool split is how pixel artists make light read). Number: colourfulness up.
   c. **One clear subject**: the strongest contrast and colour on what the player acts on, the background quieter (readability guides for pixel art).
   d. **Characters big enough to read their faces** at phone size (close-ups gain in mobile ad data; viewers read faces first).
   e. **Life**: something moves in every scene, light that moves, moments that happen (the eye goes to motion first).
   f. **Craft**: one pixel size, clean clusters, no pure-black shadows.
   I can name what is better on each, and no number moves the wrong way. His own taste (Night Ferry, River Run) is one opinion among many, not the measure.
5. **Nothing got worse.** Go area by area (hero object, characters, setting, light and colour, interface, motion, frame time): anything worse than before is fixed before reporting, or the change is dropped. Look 4 broke this: the close-up cut the cage off at the edge, enlarged crude shapes, and washed the whole screen red.
