# The arcade quality bar

- **Thomas, 13 Dec 2026 01:10:** "use floor 13 and outrun the flock as a game and visual standard".
- **01:20:** "as standart i dont mean copy, but the quality standart".

Floor Thirteen and Outrun the Flock set the **level** every arcade game must reach. They do not set its look, its story or its mechanics. Each game designs its own characters, setting, palette, mood, camera and screens, as CLAUDE.md already says ("samples show technique only").

**01:24:** "it is alowed to share in the 100 games some visuals, but it should never feel like a copy".

Shared across games, because Thomas asked for reuse:
- The engine (`shared/hd.js`: buffer, ramps, outlines, light, colour twins, font) and the machinery: camera and zoom, levels, stars and saves, input, sound, and the test tools.
- Visual parts where they help: figure construction, props, scenery pieces.

Each game still has its own identity: its own characters, setting, palette, mood and screens, so that it never feels like a copy of another game or of the two references. The check: put a new game's start and play frames beside those of the games already built. If it feels like one of them, it is not done.

The references, for the level:
- **Floor Thirteen**: `games/floor-thirteen/` (`look.md` records how far each look round went).
- **Outrun the Flock**: artifact `2960aba3-fba5-447d-9df4-47cd2a8ead13`, `claude/flock-review-2026-12-10.md`, `FLOCK_FEEDBACK_CHECKLIST.md`.

The nine games built before 13 Dec are below this level and are rebuilt.

## The game: as good as those two

1. **A real game, not a minigame.** You are someone with something at stake. Something pushes back. The ending pays off, and the game can grow into more chapters.
2. **The core action feels good in the first ten seconds.** It is easy to control and taught without reading, and difficulty never comes from fighting the controls.
3. **Something reacts in its own way** to what you do, so every run makes its own moments. Floor Thirteen has the guests and the thing; Flock has the flock and the fox.
4. **Threats are fair.** You can read them before they strike, and one bad try costs little.
5. **Levels ask for different things,** not more of the same. Each has a reason to replay (stars or a best). A retry never erases a better result, and progress is saved.
6. **The pacing has an arc:** teach, pressure, payoff, and a breath after the tension.
7. **No obvious problems:** art that matches collision, no stuck states, no sliding or floating, text that fits, a quick restart. Flock's escaped-defect checks apply.
8. **Bot tests:** no page errors, no trivial strategy (idle, spam, hold, random) wins, and the intended strategy can win.

## The picture: the same craft, its own design

1. **HD pixel art at 360 × 640,** drawn pixel by pixel in colour ramps with clean shade steps and selective outlines. No dithering, no lower resolution, no blend modes.
2. **Its own art direction,** written down before drawing as a short look sheet in the game's folder (like `look.md`): mood, light, palette, shape language, characters. It must not look like Floor Thirteen, Flock or another arcade game.
3. **Light and atmosphere** that give the scene a mood, with one clear focal point and a picture that reads at a glance.
4. **Depth:** layers and parallax, with near, mid and far ground.
5. **Characters drawn with care:**
   - They are large enough on a phone that faces read.
   - Faces and expressions follow the play.
   - Clothes have form. Each character has its own build, silhouette and accent colour.
   - Animals have real gaits and idle life.
6. **Life and motion:** ambient life and weather, weight in how things move, characters that breathe, blink and react.
7. **Screens that belong to the game:**
   - A start screen that shows the world.
   - An end screen that shows what happened.
   - An interface that reads at a glance, in the picture where it can be.
8. **Phone:**
   - Sharp pixels, a Loading... line, a notice to turn the phone upright, and taps that forgive the way a thumb lands.
   - Readable by the numbers, measured with `tools/dev/look.py` on the play area:
     - Night scenes: near-black ≤ 8%, median luma ≥ 55, colourfulness ≥ 65.
     - Day scenes: median luma ≥ 55, colourfulness ≥ 75.
     - These are the levels both references reached.
9. **Sound:** a sound for every event, the warnings loudest, nothing clipping.

## Checks for every game

- `tools/bot_test.py` and `arcade/probe.py`.
- Frames at fixed moments (start, play, a key moment, end), looked at full size and at phone size.
- `look.py` numbers.
- For a rebuilt game: the old frame beside the new one.
