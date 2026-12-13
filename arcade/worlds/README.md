# Invented Worlds: the top 100 of the second idea bank, built as full games

Thomas, 13 Dec 2026 15:08: "Create the first 100 ranked games, with the same rules as the chat Fun game ideas. Not allowed to use humans as charachters. quality benchmark is floor 13 and outrun the flock." At 15:10: "you dont have to litterly everything the same as the previous chats if you think you can do things better in a other way".

- **The list:** `worlds.json`, the top 100 rows of the Sheet "1000 invented-world game ideas" (https://claude.ai/artifact/MU3Y2NK5sqKZNpnuDBC7TM), in rank order. Each entry has the pitch, its non-human cast (`cast`), a one-line description for the hub (`line`, once built) and its status.
- **Published:** the claude.ai artifact "Invented Worlds", slug `a956d228-8564-4a90-9e05-984eedb0f85e` (https://claude.ai/artifact/MupfJBWp8rxCURvp9Cv9v5).
  - Republish it with publish_files in patch mode: `index.html` from `arcade/worlds/hub.html`, plus each new game's `games/<slug>/index.html`, `game.js` and `thumb.png`, and any changed `shared/*.js` (studio, hd, beasts, stage).
  - Live version: `1797175005-c7af`.
- **Rules (from the first arcade, 13 Dec 00:27):** no approval per idea, no verdict by play, reuse. Bot tests before publishing, original art and sound, and nothing posted to Instagram without Thomas's OK.
- **No humans:** every character is a creature, an animal, an object or a spirit. Where a pitch names villagers, knights, children or a king, the cast is recast (see `cast` in the list). Witches, wizards and giants that look like people are recast too.
- **The bar:** `arcade/STANDARD.md` (Floor Thirteen and Outrun the Flock).

## What this series does differently from the first arcade, and why

The first arcade's games were put beside Floor Thirteen. Their figures are about 30 px tall, a panel of rules covers the start picture, and every game shares the same level badges, hearts and panels. They took about 15 minutes each, with no look round.

- **Creatures with big faces that read.** `shared/beasts.js` holds eyes with lids that close and slant, brows, mouths and ten expressions, plus shaded body parts, all in screen pixels. Each game builds its own cast from them. Main characters are 50–60 px tall in play.
- **The start screen plays the game itself.** It runs the game's intended player, and the hand shows each tap (`demo: true` in Stage). The game draws its own level picker in the world (`badges: false`, `levelAt`). There is no paragraph of rules.
- **The end screen is a picture of what happened,** with Stage's `establish` pointed at the outcome.
- **Each game owns its interface:** HUD, clear panel and end panel.
- **Test players with human reaction times.** Each game registers `policies` such as `person25`, `person40` and `person60` (people who react 0.25, 0.4 or 0.6 s late). `arcade/worlds/levels.py` plays each level on its own, with fresh lives, for each player. Difficulty is set from these numbers, not from the perfect bot alone.
- **A look round per game.** `arcade/worlds/frames.py <slug> <secs> [--level N]` takes frames of the intended player in clip mode, plus a sheet. Frames are compared with Floor Thirteen and Flock, faults are fixed, and the frames are taken again.
- **A quick web check per idea.** If a polished phone version exists, the idea gets a twist or is skipped, and Thomas is told.

## Per game (about 1–2 hours at this bar)

1. Run the web check. Write `games/<slug>/look.md`: mood, light, palette, shapes, a cast with no humans, life, interface, and five levels that each ask for something different.
2. Write `game.js` on Stage with the shared pieces (`shared/hd.js`, `beasts.js`, `stage.js`). Make the page with `arcade/worlds/page.html` (build.py writes it once the game is marked built).
3. Write a planner the intended player and the demo both use, and the person policies.
4. Run `arcade/probe.py <slug> --strategies intended,idle,spam,hold,random`, then `arcade/worlds/levels.py <slug> intended,person25,person40,person60`. The target: a 0.4 s person clears level 1 nearly always and level 5 about one time in four, and the trivial players never win.
5. Take frames with `frames.py`, look at them, fix, and take them again (at least one round). Check the start picture with `arcade/shots.py <slug>`.
6. Run `tools/bot_test.py <slug> --runs 6 --max-seconds 240`. It must pass.
7. Run `python3 arcade/thumb.py <slug> <secs>`, set the status to `built` with a `line` in `worlds.json`, run `python3 arcade/worlds/build.py`, republish, commit and push.

## Built

1. **Firework Hop** (#1, 13 Dec):
   - **The game:** Pip the red-eyed tree frog rides the Lantern Festival's rockets from the lake town's pier to the moon. You tap the rocket you want, and she hops to meet it (the hop is aimed for her; too far is too far). Her rocket's fuse is a burning cord that flashes red in its last 0.8 s.
   - **Levels:** five shows. FIRST SPARK; NIGHT BREEZE (gusts); CLOUD BANK (rockets hidden in clouds, only their glow shows); CRACKERS (red rockets that burst early in a ring that knocks her off); GRAND FINALE (land on the moon). Each goal ends with Pip hanging from a lantern garland, and the finale with her cheering on top of the moon under fireworks.
   - **Start screen:** the lake town at night, the willow, the logo. The festival plays itself with the hand tapping. Five lantern boats on the lake pick the show.
   - **Measured:**
     - Bot test: idle, spam, hold and random 0%; intended 83% over all five shows in about 57 s.
     - Per show, a 0.4 s person (8 runs each): 6–8/8, 6/8, 6/8, 4/8, 2/8.
     - A 0.6 s person: 3/8 on show 1, rarely further.
   - **Not checked:** the sound by ear, a real phone, fun.

2. **Runaway Wheel** (#2, 13 Dec):
   - **The game:** the fair's big Ferris wheel has broken loose with six animal passengers: badger, hen, goat, owl, pig and rabbit. You drag right to make them lean forward (faster) and left to lean back (brake). The wheel rolls down the cobbled streets of a hill town at golden hour.
   - **Levels:** stop inside the marked zone before the fountain, the bakery wall, the chapel, the town wall or the river. In between: humps that need speed, stalls to smash, steps with a speed limit (too fast throws the passengers about: a life), and a ramp jump over a gap that needs the run-up taken at speed. The third star is a perfect stop, within 30 px of the zone's middle.
   - **Physics:** the wheel rests where its rim meets the ground (a circle on the street line), so it rolls over steps and edges like a big wheel. It flies when the street a few frames ahead is below its ballistic path. Gondolas swing on their pivots with every push and jolt.
   - **Measured:**
     - Bot test: idle, spam, hold and random 0 of 6 (the wheel breaks loose already rolling, so doing nothing crashes it); intended 6 of 6 over all five streets in about 49 s.
     - Per level (6 runs each): people at 0.25 and 0.4 s clear levels 1–5. The steps cost a 0.4 s person 2 lives. A 0.6 s person clears levels 1–4 and fails the river.
   - **Not checked:** the sound by ear, a real phone, fun. Real people overshoot the stopping zone more than these test players do.

## Queue

The rank order is in `worlds.json`. #3 Avalanche Ball, #4 China Shop, #5 Rocket Snail, #6 Lightning Run, ...

Of the 100, 22 are throwing games and 16 catching games, so each one needs its own twist and look, or the series will feel like one game reskinned.
