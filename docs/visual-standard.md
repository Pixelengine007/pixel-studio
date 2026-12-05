# The art style of Pixel Studio (rewritten 5 Dec 2026)

This file is the one place that says what our games look like and how that look is made. If another text disagrees (the old Project description says "90 x 160, 16 colours"; the earlier version of this file praised dithering), **this file and `CLAUDE.md` win.** Thomas chose this style on 23 Nov 2026 and confirmed it on 5 Dec ("the artstyle is fine, because i choose that").

## The style in one paragraph
**HD pixel art with painted mood.** Real pixel art on a 360-wide portrait screen (360 x 640, taller on tall phones), every pixel placed on that grid. Colour comes from ramps of six clean shade steps. Mood comes from pixel light: lamps, moon and glowing things light their surroundings in clean rings, with layered hills, solid mist bands and a dark, quiet night palette. Look at The Night Train (`games/night-train/`) and Night Ferry (`games/night-ferry/`) before drawing anything: they are the reference, not a description.

## Never
- **No dithering, checker or speckle patterns.** Thomas reads them as a grey filter. Shade with whole steps of a ramp.
- **No lower resolution and no enlarged pixels.** If something must be bigger, redraw it at that size. Never mix pixel sizes on one screen.
- **No canvas blend modes** for light or mood (they failed on his phone). Light is computed per pixel, or plain alpha.
- No image files, no copied characters or designs. Everything is drawn by our own code.

## How it is made
- The engine is the first 160 lines of `games/night-ferry/pixel.js` (copied into `games/night-train/pixel.js`): a buffer where each pixel stores a **ramp and a shade**, drawing calls (`put`, `rect`, `ell`, `poly`, `line`, `outline`), and a last pass that turns ramp and shade into colour. Because light only moves the shade up or down the ramp, colours stay clean under any lamp.
- Ramps are in `RAMP` (six shades each, dark to light). Add a ramp when a material needs one; do not pick loose colours.
- Light: lamp pools in rings (three steps), one light direction (upper right) for all shading, cold moonlight as a second colour table, darkness as a cold twin of every colour. People keep their own colours in moonlight.
- Outlines are selective: a dark rim where a figure meets the background, none inside the figure.
- Figures are built from shaded rounded limbs (`tube`), `head` and `face`, with a four-frame walk, arm swing, breathing and blinking. Each game designs its own characters and setting; only the technique is reused.
- The background is drawn once into a buffer; moving things are drawn each frame, back to front; text and bars are drawn last with the 5 x 7 pixel font.
- Art and collision come from the same numbers, so the picture never lies about where you can go.

## Before anything is shown to Thomas
- Look at every new drawing **enlarged three or four times**, in lamp light and in the dark. Most faults only show enlarged.
- Put it beside a Night Ferry or Night Train picture. If it looks cheaper, it is not done.
- Check for: seams, things that float or slide, mixed pixel sizes, flat empty areas, anything unclear at phone size, text that runs off the screen.
- Grey-box toys are the exception: plain shapes, no art. They exist to judge the doing, and get art only after Thomas approves by playing.

## What is not as good as it should be yet
The figures of The Night Train had a detail pass; its walls, windows, luggage and lamps did not, and passengers have only a front view. Thomas wants "very good art, more detail". Drawing by code is slower and less sure than a pixel artist's hand; hiring one or licensing a pack costs money and is his decision.
