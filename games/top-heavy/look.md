# Top Heavy, chapter one: the look

## Look 2 (27 Dec 2026, on Thomas's "improve the art")

**In one sentence:** a close-up that follows a masked thief no taller than the giant's nose through a giant's kitchen at night, where one lamp throws a cone of gold on a blue wall and the sleeping face fills half the screen as you creep past it.

That sentence could not describe look 1 (the whole room in view, the thief 16 x 26 px, a brown wall).

- **What changed, by the plan's four axes** (`docs/good-looking-games-plan.md`):
  1. *Composition and scale:* two pixels to one unit of the rules, a view that follows the thief (180 x 320 units of the 360 x 640 room on a 360 x 640 screen; a taller phone sees more above and below). A first visit opens on the giant's sleeping face and slides to the thief on the first tap (one scale all the way: no zoom).
  2. *Light, colour and value:* a blue-grey wall whose light end is straw, so the lamp turns it sand and gold in a cone with clean steps; the moon's shaft slanting from the window to the floor; home (the lantern in the hole, the candle in the den under the floor) is warm, and so are a candle in a sconce over the high shelf and one on the window sill. The table shades what is under it.
  3. *Hero shapes:* the thief is 32 x 52 px with a face (eyes in the mask that blink and say how it goes: calm, straining under four things or more, alarmed when something slides or he is awake, pleased when he takes a thing or goes home; they look up at a leaning tower), a beanie with a headlamp, a red neckerchief that flies behind him. The six things carry twice the detail (bolts on the anvil, a zigzag band on the vase, a bee on the honey's label, ticking on the pillow, a tail fan and a blinking eye on the hen). The giant's face is about 290 px: bushy brow, lashes, a wart, folds, stubble, a striped nightcap, a dark outline as every figure has.
  4. *Motion:* the view itself; the opening slide; his eye in a frame at the screen's edge while his face is out of view (the same eye at its own size; it grows when he wakes); clouds across the moon; the pendulum; a moth at the bulb; washing that swings; the candle.
- **References (technique only):** Floor Thirteen and Black Box (a close-up that follows, the whole place as the opening picture), Undertow chapter one (`shared/hd.js`: ramps, rings of light, outlines). Research for this round: `logs/research-log.md`, 27 Dec. Nothing is copied; every drawing is code in `pixel.js`.
- **Palette** (ramps of six steps): wall `tealw` (steel blue in the dark; sand, then gold in the lamp), floor, shelves and table `plank`, furniture and the boards under the rail `wood`, the window `sky` recoloured by the hour with `hill` and `cloud`, the giant `skin` with `wood` hair, a red-and-cream striped cap, `navy` pyjamas with cream cuffs, `leather` boots. The thief: cream and black stripes, a black mask, a dark beanie, one red accent. The lamp's shade `enamel` green. Under the floor `dirt` and `stone`.
- **Value bands:** dark: under the table, the earth, the corners. Mid: the wall, the boards, the moon's shaft. Light: the lamp's cone and pool, his face, the tower, the lantern and the candle, words. Measured: the light band is 11 to 22% of the screen (look 1: 4 to 5%).
- **Light:** worked out once for the whole room (`lampLight`): the cone under the shade, a glow round the bulb, the warmth the lit table throws up onto his face (eye, nose and mouth are in it, his cap and the back of his head are not), the lantern in the hole, the candle in the den, the candle in the sconce, the candle on the sill; nothing under the table is lit by the lamp. The moon's shaft is drawn into the room (the wall two steps lighter, everything else one). The thief's headlamp lights him and his tower and nothing else; loot that lies about always catches a little light, so it reads as loot. No blend modes: light is a number per pixel that picks the shade (`HD.resolve`).
- **Shape language:** the giant all round; furniture straight boards; the thief small, upright, striped. A bright top edge means you can stand on it; the chair's back and other decoration have none.
- **Scale:** thief 32 x 52, things 26 to 68 px, his face about 290 px, the hand about 100 px. One pixel size everywhere in the picture; the words in the strip and the teaching line are the 5 x 7 font at twice its size, as before.
- **Colour script of a night:** blue wall, gold cone; toward dawn (120 s) the sky in the window goes violet, rose, gold, the moon sets and the cold side of the room warms with it; stirring: brow and lid twitch, a slit of white, the frame round his eye turns red; awake: the eye opens (green iris, veins), the screen's edge pulses red, the hand comes down; home: the lantern; caught: your head looks out of the top of his fist.
- **What is under the floor:** your own home, a den at the foot of a ladder from the hole (a bed with a quilt of scraps, a candle on a crate, a spare striped shirt, a picture of the moon). It is where the thumb rests, and it makes the first screen warm.
- **Interface:** unchanged and thin: the strip, the teaching line under it, best, retry. New: the eye in a frame (above), TAP TO START under the name on a first visit. The numbers over things step aside while you stand at a thing and stack when two things lie together. Nothing is told by colour alone.
- **On a computer:** as in look 1 (the frame is put on the canvas at a whole size and scaled down smoothly).

### Measured (27 Dec, `tools/dev/look.py`, the same four moments of the same runs in both looks, 360 x 640)
| moment | dark / mid / light | near-black | median brightness | colourfulness |
|---|---|---|---|---|
| start | 68 / 28 / 4 → 59 / 30 / 11 | 2% → 1% | 60 → 60 | 55 → 56 |
| on the table, by his face | 68 / 27 / 5 → 53 / 24 / 22 | 2% → 1% | 60 → 68 | 55 → 74 |
| high shelf, five things | 68 / 28 / 4 → 62 / 28 / 9 | 2% → 1% | 59 → 60 | 54 → 55 |
| his hand winding up | 67 / 30 / 4 → 50 / 34 / 16 | 2% → 1% | 60 → 64 | 56 → 65 |

- A whole night of the same test player, a frame every four seconds (17 frames): near-black 1 to 2% → 0 to 1%, median brightness 59 to 60 → 60 to 79, colourfulness 54 to 55 → 54 to 69 (median 59), the light band 3 to 5% → 9 to 23% of the screen, warm 24 to 74% of the coloured pixels. Look 1 showed the whole room in every frame, so its numbers barely moved; look 2's follow the view. The first measurement of the start and of the high shelf came out under look 1 (brightness 49, colourfulness 48 and 53); that is why home's lantern and the den's candle grew, the moon's shaft is strong, and a candle stands in a sconce over the high shelf and one on the window sill.
- The thief is 52 px tall on the 360 grid (56 px on a 390-wide phone; the plan asks 48 for a face). Look 1: 26.
- Frame time, the same moment alternately: 2.4 ms → 2.2 to 2.3 ms; on a processor slowed four times 11.7 to 11.8 ms → 10.4 to 12.4 ms (one later run of look 1 gave 19 ms: this machine is noisy). By moment on the slowed processor: 10 to 12.5 ms; the heaviest (awake, his hand over you) 15 to 16 ms. The room is drawn once in about 150 ms (about 530 ms slowed four times). Memory 16 to 27 MB → 27 to 38 MB over twelve nights, no growth.
- The picture: `Top Heavy look 1 and look 2.png` (three pairs at full size, the same at a quarter of phone size).

### What is weaker than it should be, or got worse
- **You no longer see the whole room at once.** Where the things are has to be found out (the opening slide passes the table, not the left shelves); the giant's state away from him is the bar, his eye in the frame and the words. The pitch says "the stakes are on screen at all times": the stack and the sleep bar still are, his face is not. This is the trade of the round and Thomas's to judge by play; look 1 keeps its page.
- A first visit costs one tap more and a slide of 1.5 s. Retries start at once.
- The moving arm is plain navy; the arm that lies on the table has seams. The strip's two small face icons are look 1's.
- The top of the room (ceiling beam, soot) is rarely in view; the earth under the floor right of the den is plain.
- Seen in headless Chrome only, enlarged and in film strips; not on a real phone, and the view's motion was not judged by eye at 60 frames a second.

## Look 1 (26 Dec 2026): the whole room in view
A giant's kitchen seen whole, one pixel to the unit: the thief 16 x 26 px, the things 13 to 34 px, his face about 140 px, a mauve wall (`plaster`) that turned brown in the lamp, the lamp's light a warm ellipse. Opening screen then: median brightness 59, colourfulness 52, near-black 1%. Its page stays (artifact 46a267de-4412-4d5f-bb83-b3f8ba03ff57); its picture code is `games/top-heavy/pixel.js` at commit fae2df6.
