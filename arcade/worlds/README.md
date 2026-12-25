# Invented Worlds: the top 100 of the second idea bank, built as full games

Thomas, 13 Dec 2026 15:08: "Create the first 100 ranked games, with the same rules as the chat Fun game ideas. Not allowed to use humans as charachters. quality benchmark is floor 13 and outrun the flock." At 15:10: "you dont have to litterly everything the same as the previous chats if you think you can do things better in a other way".

- **The list:** `worlds.json`, the top 100 rows of the Sheet "1000 invented-world game ideas" (https://claude.ai/artifact/MU3Y2NK5sqKZNpnuDBC7TM), in rank order. Each entry has the pitch, its non-human cast (`cast`), a one-line description for the hub (`line`, once built) and its status.
- **Published:** the claude.ai artifact "Invented Worlds", slug `a956d228-8564-4a90-9e05-984eedb0f85e` (https://claude.ai/artifact/MupfJBWp8rxCURvp9Cv9v5).
  - Republish it with publish_files in patch mode: `index.html` from `arcade/worlds/hub.html`, plus each new game's `games/<slug>/index.html`, `game.js` and `thumb.png`, and any changed `shared/*.js` (studio, hd, beasts, stage).
  - Live version: `1798157084-1f8b` (25 Dec: Undertow's review pass, with `shared/stage.js`; before it `1798031023-0993`, 23 Dec: game 14, Undertow; before it `1797980888-2600`: game 13, Death's Arm Wrestle; before it `1797980159-2cfb`: game 12, Moon Batter; before it `1797948182-496b`: game 11, Mandrakes; before it `1797947439-2da2`: games 9 and 10 a bit harder; `1797946807-5e12`: game 10, Star Net; before it `1797945967-48c2`: game 9, Sock Monster; before it `1797939579-c10d`: the score follows skill, one tap to try again, a new run on every try).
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

## Per game: how the first 8 were built

From the restart, the series follows `PLAN.md` in this folder (proposed 21 Dec, not approved yet). It has no time in it and it makes fun part of what "built" means.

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

3. **China Shop** (rank #4, built third, 13 Dec):
   - **Why third:** #3 Avalanche Ball was skipped. A web check found steering a growing snowball down a mountain is crowded with polished phone and portal versions: Snowball Evolution (CrazyGames, Nov 2026) even opens with a yeti hurling the snowball. #101 Balloon Body joins the list so it stays 100.
   - **The game:** you are an elephant nobody can see, come to Madame Hoot's china shop (a barn owl in spectacles) for the piece of the day. You drag to walk (a floating stick; the arrow keys or WASD on a desktop).
   - **The body:** your big body has weight. It speeds up and slows down gradually and turns toward where it walks. Asked to go straight back, it backs up instead of turning round in an aisle.
   - **The china:** a bump rattles everything on a table by how hard and how near it was. Scraping along a table edge rattles it too, more the faster you go. A piece that wobbles past its limit falls toward you and shatters around your feet, and it knocks its neighbours as it goes.
   - **The owl:** every crash brings the owl. A red ring shows where her flour will land. She hovers, listens, and follows footsteps twice at most (tiptoeing is quiet), then throws flour. Floured, the elephant shows up white and dizzy: a life lost, back to the door.
   - **Carrying:** a hard bump while carrying drops the piece. It breaks (except the gold teapot, which is metal) and a new one is put out.
   - **Cast:** Biscuit the cat sees what nobody else can and hisses, which brings the owl. On dusting day the owl flies a round with her feather duster, and the dust shows you up.
   - **The look:** the elephant is glass. The shop shows through it, bent and a step lighter, with a bright rim on the lit side and a dark one below. It is drawn part by part in depth order (body, head with trunk, two ears), so a side view reads as an elephant. The floating eyes and brows carry its feelings. The shop has sunbeams from a bay window and a rug of a different colour each day.
   - **Levels:** THE TEAPOT (wide aisles), TALL VASES (narrow aisles, floor vases to weave round), THE CAT (she patrols the cross aisle), DUSTING DAY (a maze of tables round two round tables, the owl dusting a loop), THE GRAND DISPLAY (the gold teapot at the back of a round table with a tower of china, the cat circling it).
   - **Stars:** the third star is "nothing broken".
   - **Planner:** a room map (6-unit cells, clearance to the nearest solid thing) and Dijkstra fields to the piece and to the door, dearer near tables. It flees the flour ring and the cat, keeps still while the owl listens nearby, and waits for the cat or the duster to pass. The fields need 64-bit costs: with 32-bit ones a rounded-down cost made the search skip cells, and the bot never moved.
   - **Measured:**
     - Bot test: idle, spam, hold and random 0 of 6 (each ends by closing time three times, 240 s); intended 6 of 6 over all five days in 186 s.
     - Per level (6 runs each), everyone clears every level. Lives lost: none on levels 1, 3 and 4; one for a 0.4 s person on level 2 and on level 5.
   - **Web check:** Invisible Elephant (Artless Games) is a short, odd jam puzzle. In Elephant in the China Shop (Game Off 2022) the elephant is the hazard, not you. No game of walking an invisible elephant through a china shop was found.
   - **Not checked:** the sound by ear, a real phone, fun. The test players steer with the planner's paths, so real people will bump tables more than they do.

4. **Rocket Snail** (#5, 13 Dec):
   - **The game:** Shelly's shell is a rocket that burns her own slime. On the ground she crawls (slowly, by herself) and sticks to anything she meets: up a wall, over the top and on. Hold to burn and she flies up and ahead; let go and she falls. A burn on a wall rockets her up it.
   - **Slime is fuel and life:** the sun takes it slowly, a burn takes a lot, and dew, sprinklers and the bird bath give it back. At zero she dries up.
   - **Levels:** MORNING LAWN; THE POND (lily pads and a rock, too wide for one burn); THE GREENHOUSE (shelves stepping up to an open window, hot heating pipes on the floor, sprinklers); THE THRUSH (it hunts on the lawn, so you rest on high things); THE VEGETABLE PATCH (a tall fence, cabbages, hot paving stones, a hedgehog, and a snail party on top of the compost heap).
   - **Look:** the garden from a snail's height. A different hour each garden, from dawn to golden evening. A house and hedges in the far layer; through the greenhouse glass, the garden beyond.
   - **Rules:** a death sends her back to the last wide place she landed on, never at its very edge, with full slime. The flight is one shared step of the rules, used by the game and the planner alike.
   - **Planner:** it tries burns of eleven lengths and takes the best landing. It counts slime as distance (a dewdrop is worth a long hop), never lands on the same perch, leaves room for the next burn, and keeps a reserve unless the thrush or the hedgehog is near. The test players' errors now vary by seed, so their runs differ.
   - **Measured:**
     - Bot test: idle, spam, hold and random 0 of 6 (idle ends at three time-outs, 270 s); intended 6 of 6 over all five gardens in 134 s.
     - Per level (6 runs each): the intended player clears all without a loss. People at 0.25 and 0.4 s clear every level, losing at most 0.8 lives on average. People at 0.6 s clear 4 of 6 at the pond and in the greenhouse (1.3 to 1.5 lives lost), and all the rest.
   - **Web check:** Rocket Snail (Pearacidic Games, a 2017 jam game for the web) is a snail with boosters collecting hearts. No phone game of a snail burning its own slime to fly was found.
   - **Not checked:** the sound by ear, a real phone, fun. The look is simpler than China Shop's; the far house is the same in every garden.

5. **Lightning Run** (#6, 13 Dec):
   - **The game:** you are the lightning. Each strike drops from a storm cloud and zig-zags down over a night town. Tap (or hold, or swipe) left or right and it forks that way; the old line runs on as a fork that dies, so every run draws forked lightning.
   - **Goal:** land on the lightning rods, which pull a near bolt in (as rods do). A house you strike goes dark (blackout: a life). Trees, gardens and water are harmless misses.
   - **Levels:**
     1. FIRST STORM.
     2. RAIN CLOUDS: they put the bolt out.
     3. THE HARBOUR: ships with rods on their masts, a lighthouse.
     4. WINDY CITY: gust bands push the bolt sideways, taller buildings.
     5. THE BIG STORM: the town hall's spire.
   - **Look:** night mode. The bolt lights the town around it in true colour (white light, not gold). Every strike flashes the picture. Cats sleep on the roofs and scatter when a strike lands near them.
   - **Tuning, by measuring:**
     - A steeper zig-zag (0.45 sideways to 0.89 down).
     - Rods pull a bolt within 26 units.
     - Gardens between the houses.
     - No rod near the screen's edges: a bolt held to one side used to ride the edge down onto one.
     - 52 s per storm: random tapping used to win 1 of 8 runs with more time.
   - **Measured:**
     - Bot test (8 runs): idle, spam, hold and random 0 of 8; intended 8 of 8 over all five storms in about 105 s.
     - Per level (6 runs each): a 0.25 s person clears all, losing at most 0.7 lives. A 0.4 s person and a 0.6 s person clear levels 1, 2 and the harbour, but on the windy city and the big storm they clear only 1 to 3 of 6.
   - **Web check:** Thunder On (Ludum Dare 34) and Brain Bolt are jam games where a bolt picks left or right on its way down. No phone game with forks, rods against houses, gusts and moving masts was found.
   - **Not checked:** the sound by ear, a real phone, fun.

6. **Rocking Chair Pilot** (#7, 13 Dec):
   - **The game:** Granny Tortoise's rocking chair flies while it rocks. The rocking is a spring with a little friction. A tap pushes the chair back: as it swings back through the middle, a push rocks it harder; going forward, a push calms it.
   - **Flight:** a harder rock lifts her and carries her faster; a calmer one lets her sink. Past the red end of the meter the chair flips over and she floats down under her umbrella (a life). Bumping a roof, chimney, tree, washing line, sail, goose or balloon also costs a life; landing on grass is fine. Land in the goal garden to finish.
   - **Levels:**
     1. THE VILLAGE GREEN.
     2. WASHING DAY.
     3. THE WINDMILL: a clock tower, poplars, turning sails.
     4. THE GEESE: flocks come round again ahead; a red mark at the edge shows their height.
     5. THE FAIR at sunset: bunting, a helter-skelter, a Ferris wheel, rising balloons, a tea tent.
   - **Restarting:** after a crash she starts again at the last open ground with 320 units of runway ahead, already rocking.
   - **Planner:** a flight path over the still village, worked out by dynamic programming across columns, with margin round everything. At each pass through the middle, it runs the chair's rules 2.4 s ahead with and without a tap and takes the one that does not crash and stays nearer the path.
   - **How the planner came about:** a first, purely reactive tapper lagged the slow rocking and crashed on every flight. Test people use the same look ahead, but judge her place late and tap a little late.
   - **Measured:**
     - Bot test: idle, spam, hold and random 0 of 6 (spam flips the chair at once); intended 6 of 6 over all five flights in 215 s.
     - Per level (6 runs each): everyone clears the green, the washing and the windmill (at most 0.5 lives lost). The geese are the hard one: 0.25 s 5 of 6, 0.4 s 2 of 6, 0.6 s 1 of 6. At the fair: 0.25 s 3 of 6, 0.4 s 5 of 6, 0.6 s 1 of 6.
   - **Web check:** no flying rocking chair game was found. "Flying Chairs" on the App Store is a spinning game.
   - **Not checked:** the sound by ear, a real phone, fun. Whether real people find the push timing (as the chair swings back) easy to learn without the meter.

7. **Frog Spell** (rank #9, built seventh, 13 Dec):
   - **Skipped before it:** #8 Golden Goose. Pooby Goody (iOS, listed on TouchArcade) is already that game: a bird that lays golden eggs, gets heavier, and drops them into nests. #102 Liar's Nose joins the list, its hero recast as a wooden fox puppet.
   - **The game:** a palace ball seen from the gallery. You are Madame Newt, the court magician. Tap where to throw (or swipe): the spell bounces off the walls and pillars up to three times and turns the first dancer it touches into a frog.
   - **Rules:** green hats are the targets. A wrong hat croaks for 4 s and turns back, costing a spell, 3 s and 50 points. The lion king costs a life. Each dance has the green hats plus two spells; running out costs a life and the dance starts again.
   - **The choreography:** couples go round the floor and turn while they go; on the grand ball an inner ring turns the other way.
   - **Levels:**
     1. THE FIRST WALTZ.
     2. THE QUICKSTEP.
     3. THE PILLARS.
     4. THE KING DANCES: he is on the floor.
     5. THE GRAND BALL.
   - **Look:** night, chandeliers throwing ringed pools of warm light. Frogs keep their hats and keep dancing.
   - **Planner:** the dance is a function of time, so for every angle (0.7° steps) it flies the spell with its bounces against the dance as it will be, and takes the quickest throw whose first touch is a green hat. A test person plans for the moment they will throw, misjudges the dance's timing by up to 0.6 of their delay, and aims 3° to 6° off.
   - **Measured:**
     - Bot test (8 runs): idle, spam, hold and random 0 of 8. Spam and random throw straight up the middle and hit the king. Intended 8 of 8 over all five dances in about 29 s.
     - Per level (6 runs each): everyone clears dances 1 to 4, losing at most 0.7 lives. The grand ball: 0.25 s 6 of 6, 0.4 s 5 of 6, 0.6 s 3 of 6.
   - **Web check:** Find the Frog (itch.io) runs the other way (turning frogs back at a party). No game of bouncing frog spells at chosen dancers was found.
   - **Not checked:** the sound by ear, a real phone, fun. Real players aiming at turning dancers will miss more than the test players, who know the dance.

8. **Hedgehog Bowling** (rank #10, built eighth, 13 Dec):
   - **The game:** a birthday party seen from above. Gangs of balloon monsters lift the cakes off the table and float them towards the open window. Flick Spike the hedgehog (a swipe, or a tap where he should roll) and he rolls as a spiky ball, bouncing off the walls and the presents.
   - **Popping:** he pops every balloon he touches while he rolls. A resting hedgehog lays his spines flat, so lying in wait does nothing.
   - **Gangs:** each pop slows its gang. Pop them all and the cake drops and is carried back. A gang springs up off the table before it settles to its float, and gangs come out two or three at a time, so you choose which to chase.
   - **Scoring:** a whole gang in one roll is a STRIKE. A cake out of the window costs one of three lives.
   - **Levels:**
     1. PARTY TIME.
     2. MORE CAKE.
     3. THE BIG CAKE: eight balloons, presents to bounce off.
     4. THE FAN: it pushes the gangs right.
     5. THE BIRTHDAY: ten gangs, presents, a fan pushing left.
   - **Guests:** four animal guests watch from behind and cheer or slump.
   - **Planner:** for every direction (1.7° steps) at four strengths, it rolls Spike against where every balloon will be, and takes the roll worth most. Balloons near the window count more, and finishing a gang adds a bonus.
   - **Test persons:** each plans for the moment they will flick, misjudges the gangs' timing by up to 0.6 of their delay, sees only one bounce ahead, and flicks 4° to 8° off with 14% to 28% error in strength.
   - **Measured:**
     - Bot test (8 runs): idle, spam, hold and random 0 of 8 (spam and random tap one point and stall there). Intended 8 of 8 over all five parties in 93 s, losing no cake.
     - Per level (6 runs each): 0.25 s players clear everything without a loss. 0.4 s players lose at most 0.5 lives a party. 0.6 s players lose 0.2 to 1.2 lives a party and fail 1 of 6 on parties 3 and 5.
   - **Web check:** hedgehog-and-balloon games exist (Hedgehog Balloon Race, Hedgy Pop, Hedgehog Go! Go!), and so does a thorn ball bounced into balloons (Thorn And Balloons, a slingshot puzzle with gravity). No game of bowling a rolling hedgehog at balloon gangs that carry things away was found.
   - **Not checked:** the sound by ear, a real phone, fun. Real players aim worse than the test players, who know the physics.

9. **Sock Monster** (#11, 22 Dec, on Thomas's "build new games" and "begin to build the 9 game and so on"): `games/sock-monster/`. The first game built by the plan of 22 Dec: a card, a grey toy, the play checks, and only then the picture. Card: `games/sock-monster/look.md`.
   - **You are** the house mouse who feeds the sock monster under the bed.
   - **Move:** press a sock, drag towards the mouth, let go. The sock flies 2.6 times the drag; a dotted arc and a ring show where it lands. You aim ahead of the waddling mouth.
   - **Rule:** it eats pairs. The first sock in its mouth decides what the second must be. An odd sock makes it sneeze back every pair it has not swallowed for good (three pairs and a burp make them safe), and their points go back too. The sneeze never costs a life.
   - **Hand:** three socks, a new one 0.45 s after a throw. Socks differ in pattern as well as colour. A laundry basket takes socks you want to put away; a sock on the floor breaks the combo.
   - **Push-back:** its hunger runs down; a pair feeds it. When it runs out it eats a slipper (a life). The bar flashes, it turns red and glares before that.
   - **Scoring:** a pair pays 100 times the combo (pairs in a row without a miss, up to 5). At the end of a night a fast night and a night without a lost slipper pay.
   - **Levels:**
     1. FIRST PAIRS: two kinds, a slow waddle.
     2. LAUNDRY DAY: three kinds, so the hand does not always hold a pair.
     3. THE CAT: its eyes show at the side, then its paw sweeps the floor and bats socks away.
     4. THE LITTLE ONE: a second, smaller, faster mouth with its own pair.
     5. MIDNIGHT FEAST: four kinds, both mouths and the cat.
   - **Changed from the list's pitch:** the pitch said "the wrong colour". Feeding a monster the colour it asks for exists as polished phone games, so the rule became pairs: the player's own first sock sets the colour.
   - **The grey toy** (plain shapes, before any art) passed the checks on its first run, and the rules were not changed after it. The only change was the hunger on nights 3 to 5 (17, 14 and 12 s, from 18, 16 and 14) and a burp that feeds 0.3 instead of filling the bar.
   - **Measured:**
     - Order test (levels 1, 3, 5; three runs each; nothing, random, slow, average, perfect): 0, 0, 1644, 1733, 2654 (perfect against average 1.53) / 0, 0, 2105, 2301, 4369 (1.90) / 0, 0, 2269, 2517, 6064 (2.41). In order on every level, and the perfect player's lead grows from night 1 to night 5.
     - Seconds a night (slow, average, perfect): 20.8, 16.2, 8.9 on night 1; 56.5, 41.4, 18.1 on night 5. The longest wait without a move is 1.4 s.
     - Bot test (6 runs): idle, spam, hold and random 0 of 6. Intended 6 of 6 over all five nights in 69 s.
     - On the easy side: the slow and the average test player clear every night, and lose a slipper in one run of three on night 5.
   - **Made a bit harder (22 Dec 14:46, on Thomas's "the games can a bit harder"), numbers only:** the waddle on nights 2 to 5 is 58, 62, 62 and 72 px a second (from 52, 56, 56, 64); the hunger runs out in 17, 12, 9.5 and 8.8 s (from 20, 17, 14, 12); a pair feeds 0.3 and a burp 0.25 (from 0.34 and 0.3). Night 1 is unchanged. Lives lost a night, slow / average / perfect: 0/0/0, 0/0/0, 1.0/0.3/0, 1.7/0/0, 2.7/0.7/0; the slow player passes night 4 in 2 runs of 3 and night 5 in 1 of 3. The average one now loses about one life in a whole run (it was a third). Bot test (6 runs) passes. The scores of the order test above are from before this change.
   - **Web check (two searches):** colour-feeding monsters exist (Monster Snack and Feed Me Munchy on phones; Feed the Fiend and Hungry Zombies on the web). Sock-pair puzzles exist (Odd Socks, with a sock monster as a hazard; SockSense). No game was found where pairs are thrown into a moving mouth. Two searches are not a full check.
   - **Not checked:** the sound by ear, a real phone, fun. No fixed-habit player was run (one that always throws the same sock). The test players wait for a sock to land before the next throw; a person can throw faster.

10. **Star Net** (#36, 22 Dec): `games/star-net/`. Taken out of the list's order: the 18 ideas after Sock Monster are all throwing games, and this is the series' first catching game. Card: `games/star-net/look.md`.
   - **You are** two owls carrying a net over a sleeping town.
   - **Move:** hold and drag to fly the net under the falling stars (it flies 520 px a second); let go to toss what it holds back into the sky.
   - **Rule:** stars in the net heat it, each one more faster (a gold star 0.08 a second, a blue one 0.16). At the top the net burns through: the stars pop up and come down again, and the hole mends in 0.7 s, in time to catch them once more. A star on the roofs is a life (at most one every 1.5 s).
   - **Scoring:** a toss pays 10 times the square of its stars, plus 20 a blue one. At the end of a night: 100 for no roof lost and 100 for a net that never burnt. No pay for speed: the sky sets the pace.
   - **Progress:** every star tossed back takes its place in the night's constellation, and the lines draw the figure.
   - **Levels:**
     1. FIRST LIGHT (the hare): gold stars, slowly.
     2. BLUE STARS (the fish): faster and twice as hot.
     3. THE WIND (the cat): gusts push falling stars sideways.
     4. THE CLOUD (the bear): a cloud hides what falls behind it.
     5. THE SHOWER (the dragon): four stars at once, with the wind and the cloud.
   - **Fairness:** a new star appears only where a net flown well can still reach it between the stars already falling.
   - **The grey toy** passed the checks on its first run; the rules were not changed after it.
   - **Measured:**
     - Order test (levels 1, 3, 5; three runs each; nothing, random, slow, average, perfect): 0, 13, 717, 761, 841 (perfect against average 1.11) / 0, 10, 978, 997, 1127 (1.13) / 0, 30, 1036, 1271, 1500 (1.18). In order on every level; the lead grows, but it is small: the stars' spacing caps a net at about four, so the perfect player gains one star a toss at most.
     - Lives lost a night (slow, average, perfect): 0, 0, 0 on night 1; 1.3, 0.3, 0 on night 3; 2.0, 1.3, 0 on night 5, where the slow player fails one run in three.
     - Bot test (6 runs): idle, spam, hold and random 0 of 6 (they last about 12 s). Intended 6 of 6 over all five nights in 122 s.
   - **Made a bit harder (22 Dec 14:46), numbers only:** nights 2 and 4 have a denser sky and more blue stars (gaps 0.95 to 1.5 s and 0.85 to 1.3 s; blue 35% and 38%). Nights 1, 3 and 5 are unchanged: the average test player already lost lives there. Lives lost a night, slow / average / perfect: 0/0/0, 1.0/0.3/0, 1.3/0.3/0, 1.7/0/0, 2.0/1.3/0. The average one loses about two lives in a whole run. Bot test (6 runs) passes.
   - **Web check (one search):** catching falling stars is common (Star Fall, Starfall Keeper, Tiny Star Fall on phones), and filling a basket before you score exists (Catch a Falling Star, Windows). Not found: a net that heats with its load and burns through, and stars caught again after the burn.
   - **Not checked:** the sound by ear, a real phone, fun. The cloud changes nothing for the test players (they know where a hidden star is); it only makes it harder for people.

11. **Mandrakes** (#66, 22 Dec, on Thomas's "go on the games van a bit harder"): `games/mandrakes/`. The series' first "grow and tend" game. Card: `games/mandrakes/look.md`.
   - **You are** the apothecary's mole in a night garden with three beds.
   - **Move:** press a bed and drag up to pull its mandrake; let go to leave it.
   - **Rule:** deep sleep (big Z) allows 120 px a second, light sleep (small z) 36, awake none. Over the limit a red bar fills: halfway a grumble, at the top a scream (a life; the root sinks half its way back; the others sleep lightly for a second). A "?" shows a sleeper about to turn. Dawn ends the night: a life, and the night starts again.
   - **Scoring:** a root pays 100 (an old one 200), up to 200 for the share of its pull done close under the limit (the green band of the gauge), and 50 if it never grumbled. At the end: a night done before dawn and a night without a scream pay.
   - **Levels:** 1 SOUND ASLEEP. 2 LIGHT SLEEPERS. 3 THE OWL (its hoot makes all sleep lightly; it opens its eyes first). 4 OLD ROOTS (longer, touchier, double). 5 FULL MOON (moonlight makes all sleep lightly; with the owl and old roots).
   - **What the grey toy changed:** the first toy failed the plan's first check in spirit: all three skilled test players scored the same (perfect against average 1.01 to 1.05), because a combo paid and nobody ever broke it. So before any drawing the pay became the share of the pull done close under the limit, the tells were shortened and the nights given less time. That is the plan's order doing its work.
   - **Measured:**
     - Order test (levels 1, 3, 5; three runs each; nothing, random, slow, average, perfect): 0, 0, 1652, 1828, 2104 (perfect against average 1.15) / 0, 0, 1946, 2428, 2935 (1.21) / 0, 0, 2303, 3121, 3726 (1.19). In order on every level.
     - Lives lost a night (slow, average, perfect): 0, 0, 0 on night 1; 0.3, 0, 0 on night 3; 1.3, 0, 0 on night 5.
     - Bot test (6 runs): idle, spam, hold and random 0 of 6. Intended 6 of 6 over all five nights in 145 s.
   - **Not as hard as asked, by the test players:** the average one loses no life in a whole run. Shorter tells did not change that; they only stopped the slow one from passing night 5. The test players pull with a steadier hand than a thumb on glass has, so people will find it harder than these numbers; how much is not known.
   - **Web check (one search):** Mandora (phone) is a polished game about pulling mandrakes, by speed. Not found: pulling at the speed a sleeper allows.
   - **Not checked:** the sound by ear, a real phone, fun.

12. **Moon Batter** (#69, 22 Dec 23:47, on Thomas's "go on"): `games/moon-batter/`. The series' first guarding game. Card: `games/moon-batter/look.md`.
   - **You are** the moon rabbit with a bat, in front of its burrow on top of the moon.
   - **Move:** tap to swing. The list said "swipe"; a tap is enough, because the whole skill is when.
   - **Rule:** the swing meets the meteor nearest the burrow within reach (110 px). On the gold ring (53 to 67 px out) it flies straight back, faster, through everything behind it. Nearer or further (44 to 80) it flies off to one side, up to 43 degrees, and stops at the first meteor it meets. Further out still (80 to 110) it is only nudged back. A swing at nothing costs half a second. A meteor that reaches the burrow leaves a crater: a life.
   - **Scoring:** 100 on the ring (200 for a big rock), 40 beside it, and 100, 200, 300 for each further meteor one hit knocks out. 100 for a night without a crater.
   - **Levels:** 1 FIRST METEORS. 2 TWINS. 3 FAST ONES. 4 BIG ROCKS. 5 THE SWARM (three in a row on one path).
   - **Fairness:** no two meteors reach the ring within 0.42 s of each other (the bat is ready again after 0.3 s), and a dotted line shows where the next meteor would fly if met now.
   - **The grey toy** passed every check on its first run, the difficulty mark of 22 Dec included; the rules and numbers were not changed after it.
   - **Measured (the toy; only the drawing changed after it):**
     - Order test, all five nights, three runs each (nothing, random, slow, average, perfect): 0, 127, 986, 1147, 1329 (perfect against average 1.16) / 0, 220, 1312, 1435, 1573 (1.10) / 0, 47, 1179, 1622, 1828 (1.13) / 0, 113, 1553, 1738, 2125 (1.22) / 0, 153, 2298, 2357, 3451 (1.46). In order on every night.
     - Lives lost a night, slow / average / perfect: 0/0/0, 0/0/0, 1.3/0/0, 1.0/0.3/0, 0.3/1.0/0. The average test player loses about one life in a run, most of it on the last night: the mark Thomas's "a bit harder" was taken to mean.
     - Bot test (6 runs, final file): idle and hold die in 7 s, random in 11 s, spam in 26 s with 818 points; none wins. Intended 6 of 6 over all five nights in 112 s.
   - **Web check (one search):** nothing found with this rule. Near it: The Moon is our Friend (Playdate), where you are the moon and pull meteors aside with gravity.
   - **Not checked:** the sound by ear, a real phone, fun. On night 5 the slow test player lost fewer lives than the average one (0.3 against 1.0): three runs each, so that may be noise.

13. **Death's Arm Wrestle** (#95, 22 Dec 23:57, on Thomas's "go on"): `games/deaths-arm-wrestle/`. The series' first fighting game, and the first with an opponent who acts on his own timing. Card: `games/deaths-arm-wrestle/look.md`.
   - **You are** an old tomcat on his fifth life, arm-wrestling Death for the next one. The five levels are lives 5 to 9.
   - **Move:** tap to push. A tap adds 0.45 push and costs 0.06 strength; the push fades at 1.5 a second; strength comes back at 0.3 a second at rest.
   - **Rule:** Death pushes (stronger than you can), sags, tires for about two seconds, flares and pushes again. He is strong but slow, you are quick when you get the chance. Out of strength the arm cramps for 1.6 s and he slams it. From level 2 he sometimes only pretends to tire (his eyes stay gold). From level 3 he looks at your arm now and then, and if your strength is in the red he goes wild.
   - **Scoring:** a pin pays 400 less 15 a second, plus the strength left, plus 100 if you were never close to being pinned. 100 for a level without a lost pin.
   - **Levels:** 1 A SLOW HAND. 2 HE PRETENDS. 3 HE WATCHES. 4 SHORT BREATHS. 5 THE LAST LIFE.
   - **What the grey toy changed:** the first toy could not be won beyond level 1, not even by the perfect test player: holding against his push cost as much strength as pushing, so nobody ever recovered. A trace showed it. Before any drawing the balance became "he is strong but slow": resting through his push costs ground but wins strength back. A trick no longer chains two full pushes, and his look was softened. Four rounds of numbers on plain shapes.
   - **Measured (final file):**
     - Order test, all five levels, three runs each (nothing, random, slow, average, perfect): 0, 0, 908, 1010, 1095 (perfect against average 1.08) / 0, 0, 625, 795, 952 (1.20) / 0, 0, 616, 775, 808 (1.04) / 0, 0, 447, 620, 790 (1.27) / 0, 0, 212, 570, 919 (1.61). In order on every level.
     - Lives lost a level, slow / average / perfect: 0/0/0 on levels 1 to 3; 0.3/0/0 on level 4; 1.3/0.3/0 on level 5. Seconds for level 5: 110 (not done), 89, 50. The slow test player does not finish level 5 in the measured time; the average one does in 2 runs of 3.
     - Bot test (6 runs): mashing (spam) is pinned three times in 10 s; idle, hold and random lose too. Intended 6 of 6 over all five levels in 127 s.
   - **Web check (one search):** tapping arm-wrestle games are common on phones, won by tapping speed. Not found: an opponent to read.
   - **Not checked:** the sound by ear, a real phone, fun. Whether people can tell his dim eyes from his gold ones on a phone is not tested; the test players are simply told.

14. **Undertow** (Thomas's own idea, 23 Dec 00:10: "You're a single kraken tentacle. Whip it up from the deep, pluck sailors off decks to grow longer, and coil masts to pull ships under. Harpoons sever everything past the cut, so length is both your power and your exposure."): `games/undertow/`. Not one of the ranked hundred (`"own": true` in `worlds.json`; the hub counts it apart). The series' first game with a body that grows and can be cut, and the first with a circling gesture. Card: `games/undertow/look.md`.
   - **You are** one arm of the kraken (it has three: the lives). The sailors are ship's rats, because no character of this series is human.
   - **Move:** hold and drag: the arm comes out of the sea above the kraken and its tip goes where the thumb points, 110 px above the thumb. Let go and it slides back under at 700 px a second. Circle a mast to coil it; with the coils on, letting go pulls the ship under.
   - **Rule:** the arm is 150 px at the start of a tide and 10 px longer for every rat plucked (420 at most). It is above the water at its full length: eighteen links held up by the arm's own strength, so slack stands up as an arch. A coil uses 30 px of arm and a bigger ship has a taller mast and takes more coils (1, 2, 3), so a bigger ship needs a longer arm. A harpooner aims as low on the arm as he can reach (100 px from the deck, 300 from the crow's nest); once he has aimed for 0.15 s he will throw; his aim is fixed for the last quarter second; the harpoon comes down on that spot and what is past it is gone. A cut in the lowest 80 px costs a life and half of what the arm had grown. A harpooner who holds his harpoon cannot be plucked. The crew run below deck when the arm's tip comes near or a deck harpooner takes aim. The fleet sails past once.
   - **Scoring:** plucks in a row 20, 40, 60, up to 120 (a harpooner 20 more); a sloop 200, a brig 400, a galleon 700, and 50 more when every rat was plucked first. At the end of a tide: 200 when no ship got away, 2 a pixel the arm is longer than it started, 150 when it was never cut. A tide in which fewer ships went under than it asks is lost: a life, the points of that try, and the fleet comes again.
   - **Levels:** 1 FIRST SAILS (three sloops, one must go under). 2 HARPOONS. 3 THE BRIGS. 4 THE GALLEON. 5 THE WHOLE FLEET (four ships, three must go under).
   - **What the grey toy changed:** nearly everything. Six rounds on plain shapes.
     - Toy 1 (the arm rises from the deep, safe under the surface): all five test players scored the same on every level; with the harpooners made to matter, still the same. A free dive and a clear tell mean nobody is ever hit, and there was no reason to stay out.
     - So the arm went above the water at its full length (his sentence, taken literally), harpooners aim low, and sliding back takes time by the length.
     - The fleet passes once, and a lost tide's points go back: until then a slower player scored more by farming ships that came round again.
     - The crew run below deck: the reason to stay out while a line is on the arm. Without it the test players ducked at leisure.
     - A harpooner commits to his throw after 0.15 s: before that, a player who ducked early could wait for ever for a throw that never came.
     - A harpoon cuts only at the spot it was aimed at (it used to cut whatever it crossed, so a miss at the tip went on into the root).
     - The test players got a hand (the thumb travels at 480, 360, 260 px a second), wait until they have seen a harpoon land, and leave a crew alone until its whole deck is in reach.
   - **Measured (final file):**
     - Order test, all five tides, three runs each (nothing, random, slow, average, perfect): 0, 80, 2040, 2040, 2080 (perfect against average 1.02) / 0, 53, 1837, 1993, 2093 (1.05) / 0, 167, 2357, 2560, 2950 (1.15) / 0, 93, 2547, 2617, 3550 (1.36) / 0, 60, 387, 4327, 5067 (1.17). In order on every tide; on tide 1 the slow and the average player are level.
     - Lives lost a tide, slow / average / perfect: 0/0/0 on tides 1 to 3; 0.5/0.1/0 on tide 4; 3.0/0.6/0 on tide 5 (tides 3 to 5: eight runs each with `tools/dev/undertow_feel.py`). Ships under on tide 5, of four: 0.6, 3.6, 4.0. The slow test player passed tide 5 in none of eight tries; the average and the perfect one in all eight.
     - Bot test (6 runs): idle, spam, hold and random never win (three lost tides in 106 s). Intended 6 of 6 over all five tides in 118 s.
     - A frame takes 9.0 to 9.4 ms in headless Chrome; Star Net takes 7.5 to 11.1 ms on the same machine.
   - **Against the difficulty mark:** tide 1 costs no test player a life. The average one loses about 0.7 of a life in a run, most of it on the last tide (the mark says about one). The slow one loses lives from tide 4 (the mark says 3) and does not pass tide 5 (the mark says now and then): three coils on a galleon do not fit between two throws for its hand. A longer wait for a new harpoon on tide 5 lets it pass one time in eight, but then the average one loses only 0.3 of a life in a run; left at the harder setting.
   - **Web check (two searches):** kraken games that sink ships exist on phones (Lets Get Kraken: tap to send a tentacle, it grabs small ships by itself and throws them at big ones; Kraken Attack; Octopus Prime; Sleepy Kraken; Kraken - Thief Puzzle Game: tentacles grab food to grow) and as jam games (Krakem, Calamari Capsize, Kraken Up, Tentacles). A card game on Board Game Arena, Kraken Up, has "the more valuable cards require a longer tentacle". Not found: an arm whose length is also what there is to cut, harpoons that sever what is past the cut, a mast coiled by circling.
   - **Not checked:** the sound by ear, a real phone, fun. No hand has tried the tip 110 px above the thumb, or the circle. Whether the white and the red aim line can be told apart on a phone is not tested; the test players are simply told.
   - **Review pass (25 Dec, on Thomas's "Review and improve"; no rule added):** read as a pass on the game added last, against the review list (first seconds, the finger, fairness, picture, sound, speed).
     - **The finger.** The circle was unforgiving: it had to stay within 46 px of the mast and was counted round the mast only. A scripted thumb (`tools/dev/undertow_circle.py`) got a grip with a circle 20 px off the mast only at radius 26, never with a radius of 52 or more, never with a radius that wobbled from 36 up, and a thumb that lifted for two frames began again. Now: within 75 px, turns counted round the mast and round the circle's own middle (taken at most 16 px from the mast), whichever is further on. Every tried radius from 12 to 60, a middle up to 30 px off, ovals, 8 px of jitter: a grip in 45 to 70 frames. A thumb up for up to 11 frames keeps its turns. Circles beside the mast (45 px off and more) never grip. A centred circle takes the same time as before, within a frame. TOO SHORT! is now large and also comes when the arm is held back while circling.
     - **Fairness.** A harpoon in the air had no mark: a red ring now closes on the spot it will land on. The fixed aim was told by colour only: now a solid line and a cross (the following aim stays dotted, with a ring). On a sloop the harpooner could stand beside the mast, under the ring of marks: a tip that followed the ring exactly ran into his harpoon (the perfect test player, 3 of 24 fleets on tide 2). He now stands at an end of the deck. A jab on an arm too short to be cut did nothing and showed nothing: now a puff, the sound and HE HAS A HARPOON!
     - **First seconds.** The start screen showed the demo's taps only, so the drag and the circle were played without a thumb: the thumb is now drawn all the way and travels at a person's speed (`demoHand: false`, a new opt-in of the stage). The first tide's hint hand pointed at where the rowing boat had started; two seconds later the boat was 80 px further on. It now follows the nearest crew within reach. After the first touch a hand circles under a mast the arm is long enough for, until the first coil; then LET GO! (large; it was a small line). Every tide opens with what it asks (PULL A SHIP UNDER, PULL 2 OF 3 UNDER), and the top strip shows it as a count (0/2) where it had a one-pixel line under the ships.
     - **Sound** (measured as a phone speaker plays it). The warning ran backwards: the bell -40, the fixed aim -42, the throw -49 dBA, the second quietest sound of the game; the lookout taking aim had no sound at all. Now: taking aim -41 (the bell -39), fixed -35, the throw -35, the cut -33. New: a harpooner has a harpoon again, a ship got away; the coil's turns rise in pitch. A whole run: nothing over full scale.
     - **Picture.** The stern lantern's two discs read as a button: a lamp with four glints. The crew of a ship in the grip throw up their arms; a rat going below leaves a puff.
     - **Under the hood.** Sparks that are picture only now take their numbers from their own generator: the puffs drew from the game's random numbers, so adding one shifted which waits and ships came. The test players begin a coil only where the ring shows (one had circled a mast at the screen's edge, where the tip is held back). The perfect one allows for an aim that slides down the arm until it is fixed: it lost a life on tide 5 in 4 of 48 fleets, in the live game too. That was not seen on 23 Dec because eight fleets were measured.
     - **Tried and taken back.** A taller pluck zone (14 wide, 19 high, for 13 round): over 60 fleets the slow test player passed tide 5 in 3 with it and in 14 without. The pluck test is as it was.
     - **Measured (final file, 24 fleets each with `tools/dev/undertow_feel.py`, slow / average / perfect).** Lives lost: tide 1 0/0/0, tide 2 0/0/0, tide 3 0.2/0/0, tide 4 0.7/0.3/0, tide 5 2.6/0.9/0. Tide 5 cleared in 5, 21 and 24 of 24; ships under 1.3, 3.4, 4.0 of four. The perfect one is never cut on any tide. The live file, measured the same way on tides 3 and 5: slow 0.1 and 2.5 (5 of 24), average 0 and 0.5 (24 of 24); the spread between two sets of 24 fleets is about that large.
     - Order test, three runs each (nothing, random, slow, average, perfect): 0, 80, 2040, 2040, 2080 (1.02) / 0, 53, 1970, 2070, 2117 (1.02) / 0, 167, 2257, 2590, 2813 (1.09) / 0, 93, 2283, 2703, 3550 (1.31) / 0, 60, 2010, 4220, 4637 (1.10). In order on every tide. Bot test (6 runs): idle, spam, hold, random 0%; intended 6 of 6 in 117 s. A frame: 4.5 to 4.7 ms, the live file 4.5 to 4.8 ms on the same machine.
     - **Against the difficulty mark:** tide 1 costs no test player a life; the average one loses about 1.2 of three lives in a run, 0.9 of it on the last tide; the slow one loses lives from tide 3 and passes tide 5 about one time in five.
     - **Left as it was, on purpose:** all ships of a tide come from one side (the card said each ship's side was uncertain; corrected). The slow and the average player are level on tide 1. The longest stretch without a move is 2.8 to 4.7 s, waiting for a ship.
     - **Still not checked:** the sound by ear, a real phone, fun. No hand has tried the circle or the tip above the thumb; how forgiving the circle feels is measured with a scripted thumb only.

## Improve pass on all 8 games (13 Dec, 19:25, on Thomas's "imrpove all existing games")

Each game was reviewed from frames: the title, level 1 early and late, levels 3 and 5, and the end of a lost game. Each was also measured per level with the test players. The biggest weaknesses were fixed, and each game passed the bot test again. All four shared files were left untouched, because the other chat's arcade uses them.

- **Firework Hop.** It was the hardest by far. A 0.4 s test player cleared show 1 two times in six, and the planner won only 83% of whole runs.
  - A tap now means the rocket where the thumb came down, as it is or as it was up to half a second ago.
  - A burst under Pip no longer takes a life by itself; only the fall does. Catching a rocket on the way down shows SAVED!.
  - A tap on empty sky, or in the first 0.2 s after a landing, no longer throws her off. Stray second taps had sent her into the lake.
  - Rockets in reach wear a green ring.
  - A rocket she is flying to waits for her.
  - A cracker's ring reaches 64 px instead of 95, and the planner keeps away from crackers about to go.
  - The first show is gentler.
  - Now: planner 100%. A 0.4 s player clears 7/8, 6/6, 6/6, 5/8 and 2/8 of the shows (was 2/6, 1/6, 3/6, 2/6, 1/6).
- **Runaway Wheel.** The stopping zone was a thin strip.
  - It is now a tall green-and-white chequered band with flag poles at both ends and a STOP board above the wheel.
  - A route bar along the top shows the wheel, steps, gaps, humps and the zone.
  - Going too fast on the steps costs one life per flight of steps (it was one every 1.5 s).
  - The test players now push on when the wheel stops on a step (before, it could stand there for ever).
- **China Shop.** From behind, the glass elephant read as a slug with eyes, and up the shop is the way it walks most.
  - Its ears are now big and out to the sides, its body is shorter, and the back of its head has no eyes.
  - A quicker owl was tried. It made the test players loop, so it was left out.
- **Rocket Snail.** The rocket now shows: a jet twice as long and wider, slime drops that fall, and puffs of steam.
- **Lightning Run.** The teaching lines sat under the callouts (GROUNDED! covered them) and now sit below them. Storm 3 is a little harder and storm 4 a little easier. A 0.6 s player now clears 5/6 and 5/12 of them (was 6/6 and 0/6).
- **Rocking Chair Pilot.** The geese flight has smaller, slower flocks. That flight is still the hard one for test players.
- **Frog Spell.** Every dancer in a green hat stands on a green ring and wears a taller hat, so the targets read at a glance. The chandelier pools are softer.
- **Hedgehog Bowling.** The bounce and the cake landing are now pitched for a phone speaker (they were below what it plays). The window flashes red when a cake gets out.
- **Bot tests (all 8):** idle, spam, hold and random win 0%; the intended player wins 100%.
- **Not checked:** the sound by ear, a real phone, fun.

## Improve pass 2 on all 8 games (13 Dec, 19:38, on Thomas's "again")

This pass is about feel and push-back: each game's key moment shows more, and three games push back harder.

- **Firework Hop:**
  - CLOSE ONE! (+50 and a jolt) when the rocket she just left goes off behind her within 0.6 s.
  - A trail of sparks behind every hop, and a ring where she lands.
- **Runaway Wheel:**
  - The stopping zones are shorter on streets 2 to 4: 170, 170 and 150 px (were 200, 200 and 180). Street 5 stays at 150, because 130 made 0.4 s players fail it every time.
  - A white line marks the perfect stop, also on the route bar.
  - Braking hard throws sparks off the rim.
- **China Shop:** tighter time limits: 60, 65, 70, 80 and 85 s (were 80, 80, 85, 100 and 100). The test players still make it; real players have to hurry.
- **Rocket Snail:**
  - A red ! over the thrush once it has seen her.
  - The thrush sees farther (380 px, was 330) and hops faster.
  - The hedgehog walks faster (30 px/s, was 22).
  - Gardens 4 and 5 now cost the test players a little more.
- **Lightning Run:** strikes hit harder: 26 sparks (were 16), a shock ring where the bolt lands, and a jolt on a grounded bolt.
- **Rocking Chair Pilot:**
  - The rock meter says SINK, FLY and FLIP.
  - Every push puffs air behind the chair: gold for a push in time, grey for one against the swing.
- **Frog Spell:** the change into a frog is a moment: a swelling cloud of green smoke, a ring and a small jolt.
- **Hedgehog Bowling:**
  - Dust behind fast rolls.
  - x2, x3 … over a chain of pops.
  - Confetti on a strike.
- **Bot tests (all 8):** trivial 0%, intended 100%.
- **Not checked:** the sound by ear, a real phone, fun.

## Improve pass 3 on all 8 games (13 Dec, 20:05, on Thomas's second "again")

- **Rocket Snail and Rocking Chair Pilot:** the view is a quarter closer (scale 1.25), so the snail and the chair are a quarter bigger.
  - The middle painted scale was dropped, so the phone memory stays about the same as before (about 34 MB for the snail's garden, 29 MB for the chair's flights).
  - You see a little less ahead: 234 world px instead of 270 for the snail.
- **China Shop:** no longer the same every time. On half the days of the first four, the piece of the day waits on the table across the aisle, at its mirror place, so the way there changes.
  - The mirrored dusting day is the harder one: a 0.6 s player fails it 4 times in 6.
  - Found on the way: the shared random generator's first draws lean high for small seeds, so a game's first `G.rand() < 0.5` nearly always failed. China Shop now uses the third draw.
- **Firework Hop:** the moon you are climbing to waits in the corner of the sky from the first show, and grows as you climb.
- **Runaway Wheel:** off the ground at speed, the passengers shout WHEEE!.
- **Lightning Run:** a bolt dead on a rod's tip is a BULLSEYE (+150 instead of +100).
- **Frog Spell:** the lion king laughs when a green hat croaks and scowls at a wrong one.
- **Hedgehog Bowling:** the last balloon of a gang popped right under the window is JUST IN TIME! (+50).
- **Bot tests (all 8):** trivial 0%, intended 100%.
- **Not checked:** sound by ear, a real phone (the closer views' memory and painting time included), fun.

## How the 8 play (measured 21 Dec with `playfeel.py`)

On Thomas's "include in the plan to amke te games more fun to play", each game was played by its own test players: the perfect one, the average one (0.4 s late) and the slow one (0.6 s late), on levels 1, 3 and 5, three runs each. `python3 arcade/worlds/playfeel.py <slug>` repeats it.

- **A move** is a press, a release or a clear change of direction (more than 12 px).
- **The longest wait** is the longest stretch of play without a move: the average player's worst of three runs.
- **Score** is what one level adds, as an average of three runs.

| Game | Moves in level 1 (average player) | Longest wait on levels 1, 3, 5 | Score on level 1: perfect / average / slow | Score on level 5 | What gives points | After a lost life |
| --- | --- | --- | --- | --- | --- | --- |
| Firework Hop | 41 (21 taps) | 2.9, 3.8, 4.5 s | 179 / 615 / 676 | 818 / 874 / 1016 | 10 to 50 a hop, 50 for CLOSE ONE! | A fresh rocket lifts her from where she fell |
| Runaway Wheel | 23 (4 presses) | 3.4, 2.0, 3.0 s | 85 / 88 / 74 | 132 / 131 / 50 | 25 a stall, up to 100 for the stop | The whole street again |
| China Shop | 7 (1 press) | 19.1, 15.5, 7.5 s | 176 / 158 / 168 | 182 / 110 / 134 | 100 once for the piece; the rest is time left | Back to the door |
| Rocket Snail | 10 (5 burns) | 13.3, 6.5, 35.6 s | 115 / 131 / 114 | 107 / 93 / 130 | Nothing in play: the score is the time left | The last wide place, with full slime |
| Lightning Run | 96 (48 taps) | 2.4, 3.5, 5.9 s | 439 / 435 / 299 | 773 / 407 / 200 | 100 a rod, 150 a bullseye | The next bolt |
| Rocking Chair Pilot | 59 (30 taps) | 3.4, 4.4, 4.8 s | 93 / 91 / 72 | 73 / 25 / 0 | Nothing in play: the score is the time left | The last open ground, already rocking |
| Frog Spell | 6 (3 throws) | 1.3, 1.9, 3.0 s | 325 / 382 / 377 | 676 / 669 / 974 | 100 a frog | Out of spells: the whole dance again, points kept |
| Hedgehog Bowling | 19 (10 flicks) | 3.8, 2.2, 2.2 s | 1050 / 803 / 803 | 2670 / 2057 / 1983 | 10 a pop and more in a chain, 50 a cake, 150 a strike | Play goes on |

What it shows:
- **The score follows skill in 2 of the 8** (Hedgehog Bowling and Lightning Run).
  - In Firework Hop a slower player outscores the perfect one on every level measured, because points come per hop and a slower player needs more hops.
  - In Frog Spell everyone who finishes a dance scores about the same, and the slow player who failed the grand ball and started it again scored the most.
  - Rocket Snail and Rocking Chair Pilot give no points for anything the player does.
- **Two games leave the thumb idle.** Rocket Snail's snail crawls by herself for up to 36 s at a stretch, and China Shop's first day is a 19 s walk in a straight line. The other six stay under 6 s.
- **Two games open with very little to do:** Frog Spell's first dance is 3 throws, and China Shop's first day is 7 moves.
- **The perfect player waits in Hedgehog Bowling.** Its gangs come out on a clock, so a player who pops them fast waits about 5 s for the next ones (5.4, 5.7 and 5.1 s on levels 1, 3 and 5).
- **Named rewards for playing well** (a perfect, a chain or a close call): Firework Hop, Runaway Wheel, Lightning Run and Hedgehog Bowling have them. Rocket Snail, Rocking Chair Pilot and Frog Spell have none. China Shop has its "nothing broken" star and no reward during play.
- **Stars:** Runaway Wheel (a perfect stop) and China Shop (nothing broken) have a third star of their own. The other six use the shared ones: finished, fast, no life lost.
- **After the last life,** all 8 go back to the start screen, so trying again takes two taps.

Limits:
- Three runs per number, so small differences mean nothing.
- The test players were written anew for each game, so numbers compare within a game better than between games.
- Not measured, because the players for it do not exist yet: an unsteady thumb, and a careful against a daring way of playing.
- None of this shows whether people enjoy a game.

## The score follows skill (22 Dec, on Thomas's "research on how to make fun games" and "go on")

The research (`RESEARCH.md`) puts one check before all others: five test players play every level, and their mean scores must rise in this order: nothing, random taps, slow (0.6 s late), average (0.4 s late), perfect. `python3 arcade/worlds/playfeel.py <slug>` now runs that order test (levels 1, 3 and 5, three runs each; a tie within 2% of the perfect score counts as level).

**What changed in the games.** Points now come only from something done well. Nothing else in the rules changed.

| Game | What paid before | What pays now |
|---|---|---|
| Firework Hop | every hop, a long ride, a close one, a save | new height, a fast climb, a climb without a fall. A wild tap (far from every rocket) is a miss of 0.3 s |
| Frog Spell | 100 a green hat, and a dance that started again kept its points | green hats in a row (100, 150, 200), every spell left over; a dance that starts again starts its score again |
| Runaway Wheel | 25 a burst stall, the stop (up to 100) | the stop in four grades (hub within 12 of the new gold mark: 300), a fast ride, a ride nobody was thrown about on |
| China Shop | 100 for the errand, minus 15 a break | the errand, a quick one, a careful one (200, minus 50 a break), one nobody caught you on |
| Rocket Snail | nothing | a fast crossing, the slime left, a crossing without a death |
| Rocking Chair Pilot | nothing | a fast flight, a flight without a crash |
| Hedgehog Bowling | pops, saves, strikes, and 50 extra for a save at the last moment | the same without the 50 (being slow must not pay), and 200 for a level without a lost cake |
| Lightning Run | 100 a grounded bolt, 150 a bullseye | unchanged |

**The order test after the change** (mean score that one level adds: nothing, random, slow, average, perfect; then perfect against average):

| Game | Level 1 | Level 3 | Level 5 |
|---|---|---|---|
| Firework Hop | 55, 57, 114, 321, 525 (1.64) | 48, 140, 120, 706, 891 (1.26) | 44, 113, 679, 664, 1008 (1.52) |
| Frog Spell | 0, 67, 610, 632, 634 (1.00) | 0, 200, 939, 834, 1030 (1.24) | 0, 433, 823, 995, 1226 (1.23) |
| Runaway Wheel | 0, 0, 599, 621, 636 (1.02) | 0, 0, 480, 504, 684 (1.36) | 0, 0, 0, 674, 719 (1.07) |
| China Shop | 0, 0, 591, 666, 770 (1.16) | 0, 0, 642, 644, 679 (1.05) | 0, 0, 630, 188, 867 (4.61) |
| Rocket Snail | 0, 0, 670, 716, 770 (1.07) | 0, 0, 791, 623, 999 (1.60) | 0, 0, 335, 884, 874 (0.99) |
| Rocking Chair Pilot | 0, 0, 495, 646, 655 (1.01) | 0, 0, 542, 706, 704 (1.00) | 0, 0, 0, 314, 738 (2.35) |
| Lightning Run | 133, 174, 299, 435, 439 (1.01) | 217, 283, 495, 528, 575 (1.09) | 67, 150, 200, 407, 773 (1.90) |
| Hedgehog Bowling | 0, 547, 920, 1003, 1250 (1.25) | 0, 500, 1487, 1430, 2050 (1.43) | 0, 630, 1967, 2073, 2870 (1.38) |

What the table says:

- **Level 1 is in order in all 8.** On 21 Dec it was in 3 (Lightning Run, Rocking Chair Pilot, Hedgehog Bowling). Firework Hop's first show was 179 for the perfect player against 615 and 676 for the two slower ones; it is now 525 against 321 and 114.
- **The perfect player is on top, or level with the average one, on all 24 levels measured.**
- **Where the order still breaks, it is between the two weaker players,** on one level each in five games: Firework Hop 3 (random and slow both fail and end level), Frog Spell 3, Rocket Snail 3, Hedgehog Bowling 3 (slow above average) and China Shop 5 (the average test player is caught once there in every run). With three runs each, these are within what the test players' own noise gives.
- **In four games the perfect player is only 1 to 2% ahead of the average one on level 1:** Frog Spell, Rocking Chair Pilot, Lightning Run and Runaway Wheel. The scoring cannot widen that: in those levels there is little a better player can do better. That is point 9 of the play list (a real choice, or one deep skill), and it is open.
- **Runaway Wheel:** no test player reaches the top grade of the stop (hub within 12 of the mark). All stop within 30.

**Also found:**

- **Every retry replayed the same random run.** The stage started its random generator from the same seed on every try. With `freshRuns: true` a real player now gets a new run on every try (tests and clips keep their seed). Switched on in these 8 games only; the other 36 games that share the stage are untouched.
- **China Shop and Rocket Snail have nothing random in a level:** six runs of China Shop's last day gave the same three numbers to the last digit. A new seed changes nothing there. Open (play list, point 8).
- **Lightning Run's first storm can clear itself:** the player who does nothing cleared it in 1 run of 3 and scores on every level, because a rod pulls a near bolt in. Open.
- **Hedgehog Bowling's first lane falls to random flicks** (3 runs of 3, with 2 of 3 lives lost). Open.
- **One tap to try again.** With `quickRetry: true` a tap on the end screen of a lost game starts the same level again (it went back to the start screen, two taps). The end panels now say TAP TO TRY AGAIN. Switched on in these 8 games only.
- **Rocket Snail's perfect player was slower than its average one** (32.5 s against 24.6 s on the first lawn), because its planner hoarded slime. It now spends slime on speed when it has plenty and no hot stretch is ahead (16.9 s).

**Bot tests after the changes** (4 runs each; 6 for Firework Hop and Frog Spell): idle, spam, hold and random win 0% in all 8, and the intended player wins 100% in all 8.

**Not done:** the dead stretches in Rocket Snail and China Shop, Frog Spell's three-throw first dance, a choice or a deeper skill in the four flat games, one shared recipe for the test players, the web check of the 92, the new build order. **Not checked:** the sound by ear, a real phone, fun.

## Queue

**22 Dec:** the build goes on, on Thomas's "build new games" and, a minute later, "no restart begin to build the 9 game and so on": nothing is started over, the series continues where it stood. Game 9 is the next in the list, #11 Sock Monster (built). The 18 ideas after it in the list are also throwing games, so the next games are taken by rotating the kinds, as the plan says, each with its web check before the build. Game 10 is #36 Star Net (built), the first catching game. Game 11 is #66 Mandrakes (built), the first grow-and-tend game. Game 12 is #69 Moon Batter (built), the first guarding game. Game 13 is #95 Death's Arm Wrestle (built), the first fighting game. Game 14 is Undertow (built, 23 Dec), an idea of Thomas's own that he asked for by name: it is on the page and in the list, but is not one of the hundred, so 13 of the 100 are built. Kinds not built yet: swing and pull, run and jump, timing, light, pour, shape-shift.

The rank order is in `worlds.json`. #12 Bone Fetch, #13 Head Hoops, #14 Frog Rain, ... The build had stopped after Hedgehog Bowling on Thomas's word (13 Dec 18:28, "finisch the game and stop"). On 21 Dec he wrote "making the 100 games has to stay": the count stays, and the build restarts only on his word. At 17:46 he added "use only info of this project not others", so the method proposed for the restart rests on this series' own record only. At 18:01 he added "i dont want time in the plan, include in the plan to amke te games more fun". The plan is now `PLAN.md` in this folder (project doc `claude/2026-12-21-invented-worlds-plan.md`); the decision log of 21 Dec 18:01 has the reasons. At 23:45 he sent it again with "more fun to play", so the plan now puts a play list first, built on the measurements in "How the 8 play" above (decision log of 21 Dec 23:45). Before anything is shown: an itch.io game is called Rocket Snail and has the same premise, so ours needs a new name (`ideas/setup/fantasy-test.md`). A skipped idea keeps its row with status `skipped` and a note.

Of the 100, 21 are throwing games and 16 are catching games, and the queue runs in blocks of one kind: #11 to #29 are 19 throwing games in a row, and #36 to #51 are 16 catching games. Built in that order, the series will feel like one game reskinned. So the proposed build order rotates through the kinds, and each game needs its own rule and look.
