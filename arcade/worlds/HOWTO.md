# How a game of this series is put together (a cheat sheet for the next session)

Read `PLAN.md` first: it says what to build in which order and what a game must pass. This file is only the mechanics. The shortest full example is `games/sock-monster/game.js` (built by the plan); `games/frog-spell/game.js` is another.

## Files of a game

`games/<slug>/game.js`, `index.html` (written by `build.py`), `thumb.png` (by `thumb.py`), `look.md` (the card). The row in `arcade/worlds/worlds.json` gets `status: "built"`, a `cast` and a `line` (the hub's text).

## The stage (`shared/stage.js`): `window.Stage.run({...})`

- **Fields:** `slug, title, world: { W: 360, H: 640 }, scales: [1], night, lives: 3, vig, levels: [{ name, par }], uiColors, timeMsg, quickRetry: true, freshRuns: true, setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel, levelAt, demo: true, demoLen, demoDone, camera, establish, hint, observe, intended, policies: { person25, person40, person60 }`.
- **`setup(G)`** returns the world `w`. **`level(G, w, n)`** sets `G.goal`, `G.limit` and the level's state, then `G.repaint()`. **`update(G, w, dt)`** runs in play and in the start screen's demo; guard everything that scores or hurts with `G.mode === 'play'`. **`idle`** runs in the other modes.
- **`G`:** `in` (`down, pressed, released, x, y`), `mode` ('title', 'play', 'clear', then the end), `modeT`, `t`, `rt`, `level`, `lives`, `got`, `goal`, `limit`, `score`, `hurtLv`, `won`, `save`, `lastStars`; `gain(n)`, `hurt(msg)`, `add(points, x, y)`, `callout(text, ramp)`, `float(text, x, y, ramp)`, `sfx(name)`, `rnd(a, b)`, `pick(list)`, `shake(amp, s)`, `id()`, `repaint()`, `mood.night`, `mood.hour`.
- **`hint`:** `{ type: 'tap' | 'hold', x, y }` or a drag `{ type: 'drag', x, y, x2, y2 }`.
- **Test players** are functions `(o, f) => ({ down, x, y })`, called once a frame with the game's `observe()` result (the stage adds `level, got, goal, lives, rt, limit, mode`). A press is `down` turning true, a release is it turning false.

## Drawing (`shared/hd.js`, `shared/beasts.js`)

- `paint(G, w, b, g, s)` draws what never moves, once (`g.rect`, `g.ell`, `g.poly`, then `b.outline(id)`). `draw(G, w, g, NB)` draws the rest every frame on `NB`.
- `rect(x, y, w, h, colour, shade, id, lit)`, `ell(cx, cy, rx, ry, colour, shade, id, lit)`, `poly(points, colour, shade, id, lit)`, `line(x0, y0, x1, y1, colour, shade, width, id, lit)`, `put(x, y, colour, shade, id)`, `outline(id)`. `shade` is 1 (dark) to 5 (light) or a function `(px, py, nx, ny) => shade`; `-9` leaves the pixel out. Everything with one `id` gets one outline. `lit = 1` keeps its colour in the dark.
- `NB.light(x, y, r, strength)`: the pool you see has a radius of about `r / 2`. One big light over the whole floor reads better than several pools that leave dark wedges between them.
- Night: `G.mood.night = 1; G.mood.hour = HD.hourKeys(0.2, 'night')` in `draw`.
- Faces: `B.eyes(NB, x, y, r, gap, expression, { iris, look: [dx, dy], skin, skinSh, id, blink })` with calm, happy, joy, worry, fear, angry, focus, sleepy, sad, dizzy; `B.mouth(NB, x, y, width, 'smile' | 'grin' | 'frown' | 'open', { id })`.
- Text in the picture: `HD.big(NB, text, x, y, size, colour)`, `HD.digits(NB, text, x, y, scale, colour, 1)`. In `hud`, `clearPanel`, `endPanel`: `ui.box`, `ui.text(text, x, y, colour, 'r')`, `ui.px`, `ui.big`, `ui.star`.
- Sounds: `S.defineSfx(name, [{ type, f0, f1, at, dur, vol, bp, q }])`; keep every tone above 300 Hz for a phone speaker.

## Tools (run from the repo root)

- `python3 arcade/worlds/playfeel.py <slug>`: the five-player order test on levels 1, 3 and 5 (takes several minutes; send the output to a file).
- `python3 tools/bot_test.py <slug> --runs 6 --max-seconds 240`: idle, spam, hold and random must not win; intended must.
- `python3 arcade/worlds/shots.py <slug> "title;L1@300;L1?o.mode==='clear'+50;L1x"`: a sheet of frames to look at.
- `python3 arcade/thumb.py <slug> 9`, then `python3 arcade/worlds/build.py` (the hub, `arcade/worlds/hub.html`, which is the page's `index.html`).
- The page: `publish_files` in patch mode to the Invented Worlds artifact with the game's three files and `index.html`; `get_artifact` first for the live version. Only after the bot test has passed on the final file.

## What paying and failing look like here

- Points only for something done well; a mistake that gives progress back takes its points back too.
- At the end of a level: `max(0, round((par * 2 - G.rt) * 10))` for a fast level and 100 for a level without a lost life, each as a labelled `G.float` below the clear panel.
- The clear panel sits where it does not cover the hero.

## Learned on Undertow (23 Dec)

- **A drag game needs test players with a hand.** With only a reaction delay, the slow player dragged as fast as the perfect one and scored the same. `player(delay, noise, thumb speed, circling speed)` in `games/undertow/game.js` limits how fast the thumb travels.
- **A test player must wait for what it has seen.** One that came back up by its own count of the seconds was hit by a harpoon it thought had landed. It now stays under until the (late) picture shows the splash.
- **Count what happens, not only the score.** A small script per game (`tools/dev/undertow_feel.py`: throws, cuts, plucks, ships for each test player; one page per level, `S.api.reset(seed)` for every run) showed in minutes what the order test could not: that nobody was ever hit.
- **When a safe move is free, nobody takes a risk.** If ducking costs nothing and nothing is lost by it, every test player ducks and all score the same. Something has to be lost while you are safe (here: the crew run below deck, and the ship sails on).
- **The tip above the thumb:** `gy = I.y - OFF` keeps what is dragged in view. `HD.tube` draws a tapering limb between two points; `b.clip` cuts a drawing off at a row (a ship going under).
- **Results that flip between runs** usually mean one thing decides a whole level (one cut, one ship). Measure with six or eight seeds before changing a number.

## Learned on Undertow's review (25 Dec)

- **Picture-only sparks must not draw from `G.rnd`.** Every `G.rnd` call moves the game's random numbers on, so one more puff changes which ships and waits come after it, and two files can no longer be compared run for run. Give such sparks their own small generator (Undertow: `puff(..., own)`).
- **Eight runs hide a fault that comes once in twelve.** The perfect test player lost a life on the last tide in 4 of 48 fleets and showed none in 8. Count with 24 seeds or more before writing "never", and compare two files only on the same seeds, side by side (a copy of the old file in a second folder, the same tool on both).
- **Two files that differ by one frame give different runs.** A change that makes one moment a frame earlier shifts everything after it; the means of 24 fleets then differ by chance (a clear rate by 2 of 24, lives lost by 0.3). To tell a real shift from that, run the same change on 60 fleets.
- **A mark the game draws must be safe to follow.** The ring of marks round a sloop's mast passed 9 px from where a harpooner could stand. Check every guide (ring, arrow, hint hand) against what can hurt on its path.
- **A gesture counts round its target and round itself.** A circle is measured round the mast and round the circle's own running middle, whichever is further on; the middle is taken no further than a few pixels from the target, so a loop beside it does not count. Test it with a scripted thumb that is wrong on purpose: small, large, off to the side, oval, jittery, lifting for a few frames.
- **The warning has to get louder as the danger grows.** Measure every sound with `tools/dev/hs_sound.py <slug> 0` (`HS_NAMES=a,b,c`): here the throw was the second quietest sound of the game.
- **One hand at a time, and none in a clip.** A game's own teaching hand follows the stage's rule (`!S.fixed`) and waits until the stage's hint is gone (`G.hintShown`). A hint that points at something that moves has to move with it.
- **`demoHand: false`** (stage option): the game draws the demo's thumb itself with `Stage.hand`, for a drag or a circle that has to be followed all the way. Let the demo be played by a player whose thumb travels at a person's speed.
