# The Pixel Studio arcade: 100 full games, built by reuse

Thomas, 13 Dec 2026 00:27: "i want you to build 100 full games, without my validation. the only knowledge you have are the previous games you have build. It is important that you build the games efficient by reusing." He gave no approval per idea and no verdict by play. The list is the top 100 of the rated idea Sheet (`arcade/games.json`, rank 1–100). The log entry is in `logs/decision-log.md`, and the project's `claude/creative-log-part-2.md`.

**Published:** the claude.ai artifact "Pixel Studio Arcade", slug `e4b478ae-b306-40dc-ac48-061bbead9283` (url https://claude.ai/artifact/VF1Haa5kBSwpZvwivqVJ74). Republish with publish_files in patch mode: `index.html` from `arcade/hub.html`, plus each new game's `games/<slug>/index.html`, `game.js` and `thumb.png`, and any changed `shared/*.js`.

**Any session can continue this work:** pick the next `todo` in `arcade/games.json`, build it as described below, test it, mark it `built`, run `python3 arcade/build_hub.py`, commit and push.

## Since 13 Dec 01:10: the quality bar (read this first)

Thomas: "use floor 13 and outrun the flock as a game and visual standard", then "as standart i dont mean copy, but the quality standart", then "it is alowed to share in the 100 games some visuals, but it should never feel like a copy". The bar is `arcade/STANDARD.md`.

Every game is built (or rebuilt) on the new kit:

- **`shared/hd.js`:** the pixel engine, taken from Floor Thirteen's renderer. It has the palette (and any colour as a ramp: `HD.RI['#c8644a']`), `Buf` with outlines and rim light, `light` rings, the colour twins (cold, warm, haze, red), the hours (`hourKeys`), `resolve`, `kit` (world units to pixels at a scale), `tube`, `shadow`, `ring`, the 5×7 font (`btext`, `text`), and `big` letters at their own size. F13's `CAST`/`mini` are kept only as a technique reference; no game uses them as its look.
- **`shared/people.js`:** `People.draw(b, x, y, spec, o)` is the shared figure construction. Each game dresses its own cast: tops, sleeves, bottoms, aprons, hats, hair, build, neck, accent. It supports expressions (calm, smile, hope, worry, fear, angry, splat), arm poses, the walk, breath, blink, a back view, and cream on the face. It returns the head and the hands.
- **`shared/stage.js`:** `Stage.run(def)` is the machinery.
  - **Canvas and pixels:** canvas, sharp pixels, the turn-upright notice.
  - **The still world:** drawn once per scale (`def.paint(G, w, b, g, s)`).
  - **Camera:** a camera with eased zoom (`def.camera`, `def.establish`) and `G.closeUp(x, y, k, dur)` for moments that matter.
  - **Levels and saves:** five levels with stars and a save (`def.levels`, `def.level`, `def.stars`).
  - **Input:** lives, input in screen and world coordinates (`G.in.wx/wy`).
  - **Interface:** an interface on the canvas at the game's pixel size (`G.ui.text/big/box/px/star/heart`), with hooks for the game's own screens (`hud`, `titlePanel`, `clearPanel`, `endPanel`, `overlay`).
  - **Shared parts:** sounds, the teaching hand, and the bot and clip hooks.
- **`arcade/shots.py <slug>`:** frames as a person sees them (start screen, then play after a tap). `tools/dev/look.py frame.png` gives the phone numbers.

**Per game:**
1. Write `games/<slug>/look.md` first: mood, light, palette, shapes and cast, all its own.
2. Write `game.js` on `Stage`.
3. Run `bot_test`.
4. Look at frames from `shots.py` and `probe.py --clipshot`, full size and at phone size.
5. Check the `look.py` numbers against STANDARD.md.
6. Put the frames beside the other built games: if it feels like a copy, change it.
7. Run `finish.py`, then commit and push.

**Done to this bar:**
- Pie Fight (rebuilt 13 Dec: a silent-film bakery in five reels; colourfulness 80, median luma 172, near-black 2%; intended 6/6, trivial 0).
- Lantern River (rebuilt 13 Dec: Wish Night, five stretches of river to the sea gate, the night turning to dawn; night numbers: colourfulness 68, median luma 85, near-black 0%; intended 6/6, trivial 0).

- Kid Soccer (rebuilt 13 Dec: Saturday morning league in an autumn park, five match days with mud, daisies, big kids and a dog; colourfulness 70, median luma 144; intended 2–4/6, trivial 0).

- Dust Bunnies (rebuilt 13 Dec: Theo's house before Mum comes up, five rooms with blocks, a cat and gusts; colourfulness 96, median luma 165; intended 6/6, trivial 0).

- Wasp Jam (Grandma Rose's picnic in the hay meadow), Lawn Stripes (Grace mows the stadium on match morning, the camera following the mower), Boomerang (Nico and Grandpa's orange grove at golden hour), Brick Toss (a terrace going up one floor a day; the camera zooms out to frame high throws), Human Cannonball (Carla at the Great Galvani Circus at night): all rebuilt 13 Dec, intended 33–100%, trivial 0, phone numbers met.

- Brakeman (new 13 Dec: the Switchback Railway on the pier, 1904; you brake before each crest, a ride photo at airtime; colourfulness 75, median luma 172; intended 6/6, trivial 0).
- Swan Pedalo (new 13 Dec: a first date on the park boating lake, five evenings; you pedal one side, Rosa the other in her own rhythm, so the swan goes straight only when you pedal together; ducklings, a fountain that bubbles before it sprays, the rowing club, fireworks night; both faces large in the bottom corners; day colourfulness about 98, luma 118; night luma 68, colourfulness 59–64; intended 6/6 in about 80 s, trivial 0).

- Scoop Toss (new 13 Dec: Luca's ice-cream van crawls through a pastel suburb on the hottest day and the kids chase it with empty cones; swipe back to flick scoops onto the cones, the scoops each cone still wants shown dotted on it; pigeons, a bike gang, a dog, a heatwave that melts the stacks; colourfulness 74–81, luma 172; intended 6/6 in about 60 s, trivial 0).

- Baggage Handler (new 13 Dec: on a sunny apron you throw cases into a jet's hold, in perspective, into the picture; every case's owner watches from a window and is shown close up in a window frame; the belt loader is broken; fragile cases and a cat that must not be missed, heavy trunks and light bags, a crosswind with a windsock, last call with the door closing and the plane pushing back; colourfulness 75–80, luma 179; intended 6/6 in about 44 s, trivial 0).

- Recycling Night (new 13 Dec: midnight on a terraced street, seen through your own eyes from a third-floor balcony; you lob the empties into the bottle banks below by colour; every miss smashes and a neighbour across the street wakes up in a lit window (the first one each night shown close up); four awake and the night starts again; the fox on the lids, the banks across the road with night traffic and car alarms, after the party; night numbers: colourfulness 57–62, luma 121, near-black 1% (colour just under the 65 aim); intended 6/6 in about 40 s, trivial 0).

- Frisbee Dog (new 13 Dec: a big city park side on; Juno throws, Biscuit the scruffy terrier works out where the disc will land, runs, hops the hedges by himself and leaps to snatch it; only catches before it touches the ground count, a catch in a leap is shown close up; the meadow, hedges, the pond (splash, he swims), Flash the greyhound who steals low throws, sunset with trees that keep a high throw; colourfulness 93–98, luma 159; intended 6/6 in about 35 s, trivial 0).
- Trapeze (new 13 Dec: a flying-trapeze rig on a city rooftop at sunset; tap to leave the board when Teo calls HEP!, tap again to let go, meet his hands in the air; Teo hangs by his knees and swings in his own rhythm; in the somersault round a tap in the air tucks; after a catch you may fly back to your bar for a bonus; a miss drops you in the net and you climb back up; the sunset in clean bands with a ringed sun, puffy clouds lit from below, two layers of towers rimmed by the sun; the night show with a city glow, a ringed moon, searchlights and spotlight pools on the crowd; the catch shown close up. Bot 100% in about 83 s; idle, spam, hold and random never win; colourfulness 97–99 by day, 67 at night; frame median 50 ms on a processor slowed four times)
- Rope Swing Lake (new 13 Dec: a summer lake seen from the side with the water cut away, so the shallow sand, the drop-off and the deep water are plain to see; press and hold to leap off the high bank on the oak's rope, let go to fly, press again in the air to tuck (you turn faster), let go to open out; doing nothing turns you onto your back for a flop; Ade, Noor and Pip hold up a card each, shown big at the top; too shallow, the bank, the dock or Mr Osei's canoe costs a life; rounds: warm-up, splash Noor on her pink ring with a cannonball, head first, the canoe, golden hour with a bigger swing and a backflip in reach. Bot 100% in about 50 s; idle, spam, hold and random never win; colourfulness 98–128; frame median 50 ms on a processor slowed four times)
- Bungee Operator (new 13 Dec: a red truss bridge over a layered sandstone gorge; each customer's weight shows on the scale; drag to set the cord's slack length (a dashed line with its length), let go and they jump; heavier jumpers stretch the cord further; a perfect dip (head just in the river) scores most, too short is a dull jump, too much cord dunks them (a life); chalk marks on the wall record where each one reached and their weight; rounds: first jumpers, all sizes, only perfect dips, couples jumping together, the dam (the river rises and falls); jumpers drawn upright in a small picture and turned about the ankles (a new `spin` copy in game.js, reusable). Bot 100% in about 76 s; idle, spam, hold and random never win; colourfulness 104–110; frame median 50 ms on a processor slowed four times)
- Pendulum Painter (new 13 Dec: an attic studio seen from above; a paint can swings on a long rope over a deep indigo canvas and drips a glossy neon line; swipe to push it (each push costs a little paint, the PAINT bar is the time); paint every chalk circle, never drip on the cat, the mug of coffee or the phone (a life); every round adds a colour to the same painting, shown framed on each round's panel and sold at the end; drips are drawn straight into the still picture so the painting stays (one scale only, so nothing is redrawn mid-play); shadows and the sunbeam step the colours already there darker or lighter (`shadeEll` in game.js, reusable). Bot 100% in about 33 s; idle, spam, hold and random never win; colourfulness 82–84; frame median 33 ms on a processor slowed four times)
- Spinning Plates (new 13 Dec: an old variety theatre seen from the stalls; the Great Marco keeps a china plate spinning on every pole; tap a pole to send him (taps queue up, three at most, numbered over the poles); plates slow, wobble and precess faster as they slow (drawn in 3D: tilted rims with painted flowers that turn), a red warning before one falls; a fall smashes it (a life); the applause bar claps every 4.5 s and adds a pole; rounds: first act, a full row, soup bowls (slow down faster), Fifi the poodle bumps the poles, grand finale. Lit by painting, not the light system: a follow-spot cone and pools made by stepping colours lighter (`brighten` and `shadeEll` in game.js), after light pools drew pale discs over the backdrop. Bot 100% in about 82 s; idle, spam, hold and random lose; colourfulness 94–96; frame median 33 ms on a processor slowed four times)
- Trampoline Rescue (new 13 Dec: a comic emergency at dusk, after the old handheld Fire games but nobody hurt: residents wave HELP! from the windows of a smoking brick block and jump; drag (or the arrow keys) to slide two firefighters and their trampoline along the street and bounce each one into the rescue van's open back and its mattress; where they land on the trampoline steers the bounce, the very edge throws them off; a missed jumper lands on their bottom, OOF (a life), and sits dazed; residents tumble at any angle (Bungee Operator's `spin`, turned about the middle); rounds: first floors, all floors, Ginger the cat bounces high, gusts, everyone out (granny floats under her umbrella, a big man bounces low). Bot 100% in about 87 s; idle, spam, hold and random lose; colourfulness 97–98; frame median 50 ms on a processor slowed four times)
- Freefall Catch (new 13 Dec: skydiving seen from above over a patchwork earth that zooms up as the altimeter drops (fields set off like bricks, strips of crops, hedgerow trees, farmhouses, a river, roads, a village, the landing target); your student's main has failed into a streamer and they tumble below you; drag like a stick to fly; taking their hands works only when you have matched their speed (a ring turns green), too fast and you bounce off; the catch is shown close up and your rainbow canopy opens over you both; at reserve height their reserve pops open and they drift off to the cow field (a life); skydivers drawn from above in the box position, backs and rigs to us, banking toward where they fly; rounds: first catch, the tumbler, a cloud deck that hides them, gusts, golden hour. Bot 100% in about 64 s; idle, spam, hold and random lose; colourfulness 83–87; frame median 50 ms on a processor slowed four times)
- Picnic Dog (new 13 Dec: a sunny park seen from low on the grass just behind Biscuit the beagle (unlike Frisbee Dog's side view): the kids on a checked picnic blanket toss treats that fly toward you in perspective, growing as they come, a shadow sliding over the striped lawn to where they land; drag left and right to be under the good ones; catching broccoli is PTUI! (a life), shown close up with Biscuit turning in profile to spit it out; rounds: first bites, two throwers, green things (a pickle is fine), the seagull steals treats in the air, granny's pie (worth two). Bot 100% in about 64 s; idle, spam, hold and random lose; colourfulness 98–101 in play; frame median 33 ms on a processor slowed four times)
- Leaping Carp (new 13 Dec: a lazy river seen from the side, close on a little aluminium boat, the water cut away below the surface; the outboard scares carp out of the river in arcs straight at Hank in the bow; tap to swing the net (each swing costs arm strength, which refills, so mashing runs dry); a carp in the hoop during the swing is netted and drops into the cooler as the net comes back, one that flies into the boat counts too, one into Hank is a SPLAT to the face (a life) while Marge laughs at the tiller; dark shapes gather under the water before each leap; rounds: slow cruise, full throttle, the big ones (worth two), double jumps (pairs fly together), sunset run. Bot 100% in about 50 s; idle, spam, hold and random lose; colourfulness 86–98; frame median 50 ms on a processor slowed four times)
- Drawbridge (new 13 Dec: an old harbour canal with a double bascule bridge, seen from downstream so each ship grows as it comes down between the gabled houses and passes through the opening; hold to raise the leaves (two seconds all the way), let go to lower; ships cannot stop and each needs its own opening (yacht with a spinnaker, barge, white ferry, tall ship with square sails), too low and the mast crunches (a life); cars will not stop: on a leaf just starting to rise they jump the gap (AIRTIME!), too steep and they splash into the canal (a life); cars are scheduled outside the windows a well-timed opening needs, so good timing loses nothing; a dial shows the leaf angle, the next ship's need and its countdown; the keeper in his tower window; rounds: first ships, rush hour, tall ships, night ferry, regatta. Bot 100% in about 78 s; idle, spam, hold and random lose; colourfulness 98–106 by day, 67 at night; frame median 50 ms on a processor slowed four times)
- Sneeze (new 13 Dec: a village church on a wedding day, seen from the back over five packed rows of guests in hats, the couple, the priest, a choir, an organ and a rose window; the sneeze keeps coming (a tickle bar, pollen from the posies on the pew ends); hold to sniff and bring it on, keep holding through the AH... AH... to swallow it (MMPH!, one of three pressure pips, each drains after 9 s) or let go and it comes out: safe under the organ, a hymn, the applause or the bells, but in the quiet the whole church turns round at once and glares (SHHH!, a life); your face in a frame shows it all; rounds: the wedding, so many flowers, the long vows, any objections? (a lady in a feathered hat right in front of you), the grand wedding. The church and both crowds (from behind and turned round) are painted once a page, so a new round only copies them (about 50 ms on a processor slowed four times). Bot 100% in about 91 s; idle, spam, hold and random lose; colourfulness 76–79; same result on the artifact's older stage copy)
- Chairlift (new 13 Dec: the bottom station of an old chairlift in the Alps, side on: the bull wheel's red housing, the cable along a packed-snow platform and then steeply up the mountain past a tower, the return chairs coming back down behind it (so the next chair shows before it swings out); tap to send the next group from the queue in the foreground up the ramp to the loading line; each type shuffles at its own pace (skiers, snowboarders hopping, ski-school kids, a grandpa in a flat cap, a racer); a chair seats everyone waiting up to its seats; anyone still shuffling when a chair reaches them, or one too many, hangs off the front of the seat (a life, at most one a chair), you slam STOP once they are up the slope, everything waits while they kick, they drop into the snow pile and rejoin the queue; beanies with pompoms, goggles pushed up; you wave from the hut window; rounds: first chairs, snowboarders, ski school (quads), powder day (snowing), last lift (sunset). Bot 100% in about 79 s; idle, spam, hold and random lose; colourfulness 58 (powder day, overcast) to 80; same result on the artifact's older stage copy)
- Cuckoo Shop (new 13 Dec: a clock shop wall front on, a big carved shop clock at the top whose rim carries a mark in each cuckoo clock's roof colour at the time that clock has stopped at; Black Forest chalets with carved white trim, leaves, a bird on the ridge, swinging leaf pendulums and pine-cone weights; tap a clock as the big hand passes its mark to start it, the error stays (ON TIME / CLOSE / EARLY / LATE); on the hour the shop clock bongs and every bird slides out crying CUCKOO, all within a minute PERFECT, within two and a half a sale, worse or a clock never started and the customer walks out (a life); a customer per round reacts (tourist with a camera, an old lady, a collector with a monocle and top hat, a young man, a grand lady); pictures hang where a round's clocks don't; the wall changes per round (green, the collector's red room, teal, navy); the clocks' still parts are painted once a round. Bot 100% in about 74 s; idle, spam, hold and random lose; colourfulness 77–95; same result on the artifact's older stage copy)
- Giant Pumpkin (new 13 Dec: a cottage garden at the edge of a village, a giant ribbed pumpkin on straw lit from the upper left (lobes with lit edge, light, middle, shadow and dark creases), the gardener in a flat cap and blue overalls with a green watering can, a picket fence with sunflowers, a shed, village roofs and a spire; each tap is a can of water and feed: the pumpkin swells with a wobble and the skin strains (more the closer to the goal), the strain eases at a steady rate, cracks run across the ribs from 45%, at 100% it splits into two halves with seeds and pulp flying and the gardener splattered (a life and a fresh pumpkin); rounds: first pumpkin, heatwave (the swelling sun doubles the strain), thunderstorm (showers feed and strain it by themselves, clouds warn first), frosty night (brittle skin, a lantern by the patch), the county fair (Ferris wheel, heat and showers). Bot 100% in about 88 s; idle, spam, hold and random lose; colourfulness 57 (night) to 100; same result on the artifact's older stage copy)
- Gull Watch (new 13 Dec: a seaside promenade front on, the chip shop on the left (striped awning, a steamy window with the fryer, a red sign), blue iron railings, beach huts, a pier with lights and a turquoise sea, clouds and wheeling gulls; café tables on terracotta paving with a customer behind each eating fish and chips; a gull tucks its wings and dives at a meal (its shadow grows on the paving), lands on the table edge and eyes the fish (a little bar fills); tap it once it is low to shoo it (feathers, SHOO!), it wheels away and comes back later; if it grabs, it flaps off with the whole fish while the customer throws up their arms (a life); a finished meal is a customer served; rounds: quiet lunch (2 tables), the pier (3), a bold one (a big gull that takes two shoos), the crowds (4 tables, evening), bank holiday (sunset, 5 gulls). Bot 100% in about 93 s; idle, spam, hold and random lose; colourfulness 90–98; same result on the artifact's older stage copy)
- Umbrella Gust (new 13 Dec: a hot beach front on, surf and a headland across the top, golden sand, striped umbrellas staggered in a row (two rows later, the back one smaller) with their owners on towels, a lifeguard tower whose flag streams with the wind, a sandcastle, bucket and ball; a GUST! warning, then a front of streaming sand sweeps across; tap each umbrella as it reaches it and the owner grabs the pole (held half a second); one it reaches unheld pops out and cartwheels away end over end (a life, at most one a gust) and is planted again a moment later; rounds: a breezy day, windy, both ways, two rows, the storm (violet sky, big umbrellas need two taps). Bot 100% in about 87 s; idle, spam, hold and random lose; colourfulness 92–105; same result on the artifact's older stage copy)
- Clean Puppy (new 13 Dec: a back garden from above after the rain: a striped wet lawn, brown puddles with sky in them, flower borders, a picket fence with a gate (the cat walks along it), a shed and a washing line, the owner in her blue show dress at the bottom with a basket of balls; a freshly washed white puppy with a pink bow dashes in straight lines after butterflies, a frog by the puddles, the cat; tap the lawn and a ball is thrown there and she dashes for it instead, plays a moment, then anything that moves wins her back; a ball too close to her, or at the same spot as the last one, gets a MEH; a dash through a puddle is a SPLASH (a life, a wipe-down at the edge); survive to show time; rounds: after the rain, muddy lawn (frog), the cat, downpour (puddles grow), show time (bunting, everything). Bot 100% in about 90 s (it follows the butterflies' known paths to see a muddy dash coming and throws to a dry spot); idle, spam, hold and random lose; colourfulness 77–90; same result on the artifact's older stage copy)

**Artifact's live version:** `1797180427-e9b8` (13 Dec 16:47 UTC). The arcade artifact keeps its own copy of `shared/stage.js` from before the Invented Worlds additions (13 Dec 14:5x, another session); those additions are optional and change nothing for the arcade games (Drawbridge and Leaping Carp give identical bot results on both), so the copy is not republished. Use it as `base_version` for the next republish.

**Queue:**
1. All games built under the first kit are rebuilt (13 Dec).
2. Next, new games in rank order: tree-cat, greenhouse-goal, sea-sparkle, ... (four throwing games in a row: each needs its own twist so the arcade does not feel like one game reskinned)
3. Booster Landing stays parked.

## The first kit (before 13 Dec 01:10), kept for the old builds

## What a full game is here

It follows the chapter-one standard of the earlier games, kept small:

- **Title screen.** The game's world sits behind a panel with the name, one line of goal and a hand that shows the move. A tap starts play.
- **The run.** Five rounds that get harder. Each round has a goal (a count) and a clock. Running out of time costs a life and replays the round.
- **Lives.** 3 by default, 4–5 where the game is hectic.
- **End.** Clearing round 5 wins. Losing the last life is game over.
- **Score and best.** A time bonus is added per round. The best score is saved, and the end panel offers PLAY AGAIN and MENU.
- **Art.** HD pixel art at 360 × 640 in the house style (`docs/visual-standard.md`): ramps of six shades, light from the upper right, selective outlines, no dithering, no blend modes, no enlarged pixels.
- **Sound.** Original synthesized effects (`shared/arcade.js`), audible on a phone speaker. There is no music yet.
- **Bot tests.** `tools/bot_test.py` must pass. Idle, spam, hold and random lose every run, and the intended policy wins at least sometimes.

## Lessons from the earlier games that every game follows

These are Thomas's feedback, as recorded in the logs:

- The goal is clear in the first 5 seconds without reading. The hint hand plays until the first touch.
- Figures are large: people are 54–66 px tall. The screen is bright and colourful, with no near-black areas, and one clear subject.
- The difficulty climbs, because "Now it's to easy" was the verdict that came back.
- A thumb is forgiving. A tap counts within about 30 px, and every throw or hit has a moment of flight or warning.
- Something reacts to what you do (a crowd, water, a creature) so every run makes its own moments.
- Juice: faces react, the screen shakes, particles fly, callouts and floating points appear.
- The view is sharp on phones, and a phone held sideways shows "Turn your phone upright".

## The kit (reuse first)

| File | What it holds |
|---|---|
| `shared/studio.js` | Rng, sound, input and the bot and clip hooks. It is unchanged apart from exporting `unlockAudio`. |
| `shared/paint.js` (`window.Paint`) | The night-ferry pixel engine made general. `ramp(hex)` builds six shades from any colour; `Buf(W,H)` offers `put rect ell disc poly line tube outline light shadow shade`; `resolve` turns the buffer into colour. It also has `text` (5 × 7 font), `big` (large letters snapped to pixels), the figures `person`, `quad` (dog, sheep, cow, pig, fox, cat, goat, horse, llama, deer, wolf), `bird` and `fish`, the scenery `sky`, `ridge`, `cloud`, `tree`, `bush`, `house`, `fence`, `water`, `ground` and `lamp`, and the UI pieces `panel`, `heart` and `bar`. |
| `shared/arcade.js` (`window.Arcade.run(def)`) | The shell: canvas and scaling, the fixed 60 Hz step, input with gestures, rounds, lives, clock, score, best, HUD, callouts, particles, floating text, shake, the hint hand, title and end screens, and the bot API. No Phaser, so pages load fast. |
| `arcade/page.html` | The page for every game. Replace `{{TITLE}}`. |
| `arcade/probe.py` | Shows how far each bot gets per run, and grabs frames (`--clipshot out.png:SECONDS`, `--shot` for the title). |

### The `def` a game passes to `Arcade.run`

- **`slug`, `title`, `sub`, `hint`.** `sub` is one goal line. `hint` is `{type: 'tap' | 'hold' | 'swipe' | 'drag', x, y, x2, y2}`.
- **`lives`.** Optional, default 3.
- **`setup(G)`.** Returns the world `w`.
- **`round(G, w, r)`.** Sets `G.goal`, `G.limit` (seconds) and the round's difficulty.
- **`retry(G, w, r)`.** Optional; runs after a timeout.
- **`bg(G, w, b, P)`.** Draws the static picture once per round. Call `G.redrawBg()` when it should change.
- **`update(G, w, dt)`.** The rules. Calls available from it:
  - `G.in`: `down`, `pressed`, `released`, `x`, `y`, `sx`, `sy`, `held`, `dx`, `dy`, `swipe` and `tap`.
  - `G.gain(k)` adds progress towards the goal. `G.add(points, x, y)` adds score and shows floating points.
  - `G.hurt(msg, x, y)` costs a life.
  - Effects and sound: `G.sfx(name)`, `G.burst`, `G.float`, `G.callout` and `G.shake`.
  - Randomness: `G.rand`, `G.rnd(a, b)` and `G.pick(arr)`.
- **`draw(G, w, b, P)`.** Draws the moving things, back to front. Give each figure its own id with `G.id()` so it gets an outline.
- **`observe(G, w)` and `intended(o, f)`.** The bot policy returns `{down, x, y}` in game pixels. A tap means `down` true then false: throws happen on release.

Built-in sounds: `tap pop good great splat whoosh thud crash splash boing fail round lose cheer tick alarm bark chirp`.

## Process per game (about an hour)

1. Read its line in `games.json`, decide the one act, what pushes back, and what changes over the five rounds.
2. Copy the closest built game's shape. Reuse its painters and rules; write only what is new.
3. Create `games/<slug>/index.html` from `arcade/page.html` and write `games/<slug>/game.js`.
4. Run `python3 arcade/probe.py <slug> --runs 6 --strategies intended,spam,hold,random`, then `python3 tools/bot_test.py <slug> --runs 6`. Tune until the trivial strategies lose and intended wins about 2–5 times in 6.
5. Look at a frame (`--clipshot /tmp/x.png:10`). Fix anything unclear at phone size.
6. Mark the game `built` in `games.json`, rebuild the hub, commit and push.
