# Brief: toy builder (cycle step 7)

You build one pitch as a playable phone toy in the pixel-studio repo (`/home/claude/pixel-studio`). Other contexts will
test it later; you do not judge it, and you never write "fun" about it.

## Read first
- `CLAUDE.md` ("Every game must", process rules, original assets and sound only) and `docs/visual-standard.md`.
- `shared/studio.js` (seeded `Studio.rng(seed)`, `Studio.sfx()`/`defineSfx`, input, `Studio.registerApi`, the `?mode=bot`
  and `?mode=clip` hooks) and `games/_template/` (the minimum a game needs).
- `shared/hd.js`, the studio's pixel engine (360 x 640, ramps, outlines), and one recent game that uses it without Phaser,
  for example `games/firework-hop/` (it also uses `shared/stage.js`; a toy needs none of its levels, stars or menus).

## What a toy is (the plan's done-test)
- One screen, one core action, rounds of about 30 seconds to 2 minutes, upright phone screen (360 wide), touch controls
  (mouse works too), plain Canvas 2D or Phaser, original sound through `Studio.sfx`.
- The pitch's action, its decision and its escalation are all in play. Menus, extra levels and look rounds are not part
  of a toy: a title line, the round, and an end screen with the score and a quick retry are enough.
- Look: the house style at toy level. Real pixel art on the 360 x 640 grid with `shared/hd.js` (one pixel size, ramps of
  clean shade steps, selective outlines, no dithering, no canvas blend modes), simple but clearly drawn things. No grey
  boxes, no "NO ART YET" labels, no text drawn over other text. Things stand on what carries them and never slide.
- The goal and the control must be clear from the first seconds of play (a short line on screen is fine).

## The rules underneath
- Game logic in fixed steps from `delta`, all randomness from `Studio.rng(seed)` (never `Math.random`), and the logic must
  also run without drawing (`?mode=bot` skips drawing) so bots can play many seeded rounds.
- Call `Studio.registerApi({ observe, status, reset, policies: { intended } })`. `status()` returns at least
  `{ over, won, score }` and the escalation stage as `step` (0 at the start). `reset(seed)` starts a fresh round. `observe()`
  returns what a player can see on screen, nothing hidden. `policies.intended` plays the game sensibly from `observe()`.
- Two structures from the studio's fun test (`ideas/setup/fun-test/design.md`; research says fun games have
  them and chores lack them): the game state or score must be able to FALL and RECOVER within a round (a
  setback the player can claw back, not only one-way accumulation), and the pressure must come from something
  that ACTS with its own variable timing (a hunter, a rival, a thing that chooses) — a countdown alone, however
  dressed, is not opposition. When the player does nothing, when and how the round ends should differ by seed.
- Design it so the decision matters: a choice between options with different outcomes every few seconds; difficulty that
  rises by adding new elements or rules, not only speed; a riskier option worth more; rounds that differ with the seed; no
  single move or rhythm that always works. If the skeptic passed on a risk, design against that risk first.
- `python3 tools/bot_test.py <folder> --runs 8` must pass: no page errors, idle, spam, hold and random lose, the intended
  player can win.

## Check your own build before you hand it back
- `node --check` every script; run the bot test.
- Clip all playfield drawing to the field rectangle: nothing (terrain, water, snow, effects) may spill past the
  walls or edges into the margin. Check the margins in your enlarged screenshots. (A cycle-2 toy was killed for
  exactly this.)
- Take screenshots at 390 x 844 and 360 x 640 (Playwright, as `tools/bot_test.py` and `tools/gameplay_check/first_look.py`
  do) of the start, the middle and the end of a round, and look at them enlarged. Fix seams, sliding, mixed pixel sizes and
  overlapping text.

## Hand back
- Work only inside your game folder (`games/<folder>/`, the name you are given). Do not edit shared files, other games,
  `ideas/` or `tools/`, and do not commit, push or publish.
- End with a short report: the folder, how a round goes, what the decision and the escalation are in the build, what
  `step` counts, the bot-test result, and anything from the pitch you could not build.
