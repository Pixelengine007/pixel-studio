# Game lessons (from our own builds)

Read before starting a new game. Newest game first; each lesson says what to do differently.

## From Shell Swap (Nov 2026)

1. **Run a greedy bot against the first playable.** If "do the obvious thing for each creature" wins fast, the game is a matching task. Shell Swap's single level fell in 9 s; waves delivering crabs over time fixed it.
2. **Check every threat has an answer.** A gull aimed at a crab that no free shell could save made losses random, not skill-based. For each threat, make sure the player has at least one possible move.
3. **Clip the beach with the best moment, not the start of the campaign.** Use `--query level=N`, and cut the clip on the result panel.

## From Red Dot (Nov 2026)

1. **Calibrate with human-like bots from day one.** A perfect bot tells you nothing about difficulty. Build `intended` + `casual` (shaky thumb, slow reactions, lifts finger) + `clumsy` policies with the first playable, and set timers from their results.
2. **One fixed playfield for every phone.** Extra height on tall phones is decoration (wall, sky, sea), never playfield. Otherwise the game is harder on some phones than in the clips.
3. **Timers start on the first tap, not on load.** Title screen first in play mode; clip and bot modes skip it.
4. **The stars of the clip must be big.** Characters at least ~24 px wide on the 180 × 320 grid; 16 px creatures read as specks on a phone.
5. **Check the starting layout for free wins.** Nothing that matters should start next to the goal.
6. **The goal must read without text.** Give it a distinct object, a mat or arrow, and contrast with the floor.
7. **Progress must be undoable by the living system.** Restless cats climbing out made Red Dot a juggling game instead of a checklist. Plan the "undo" force from the start.
8. **Drama must happen in normal play.** Red Dot's vase only breaks with messy play; bots and clips never show it. Put the big moments on the main path (timed threats, chain reactions).
9. **The first second of the clip must already be action.** Red Dot's clip opens calmly. Next games should open on the hook (a threat arriving, a chain starting).
10. **Test real play mode on a touch viewport before calling it done.** The title-timer bug and the tall-phone layout only showed there.
11. **Dragged things sit above the thumb** (about 20 px) so the finger never hides them.
12. **Different core verb each game.** Red Dot is "drag a lure". The next game should use a different action so the studio does not repeat itself.

## From the first phone test (Nov 2026)

1. **No Phaser blend modes.** Shell Swap's MULTIPLY sunset worked in our headless Chrome but rendered as a solid white sheet on Thomas's browser. Use plain alpha tints for light and mood.
2. **Deliver games as links, not files.** Phone file previews often show HTML without running scripts. Publish a web page (`tools/bundle.py --cdn`) or use GitHub Pages.

## Night Ferry (side view), 23 Nov 2026
- Thomas: "graphics are good, gameplay is boring and does not really work". Two art passes were spent before the core action had been judged by a human.
- Rule from now on: build a playable feel test of only the core action first, send it to Thomas, and polish only after he says the feel works.
- Bots prove a game can be won, never that it is fun. Also test "doing nothing": in River Run v1 doing nothing won every run, because bumping the banks acted like guide rails.
- A strong core action needs a decision the player makes every few seconds, plus a visible cause → effect (I crashed → a spirit flew out → I can steer over it to save it).

## Black screen on toy 2, 23 Nov 2026
- Thomas saw a black screen right after I published a new version onto a link he already had open. The published file was byte-identical to one that ran in my phone-sized and desktop tests, so I could not reproduce it.
- Changes: links for Thomas are now built with `tools/bundle.py <game> --site` (index.html + phaser.min.js published together, nothing loaded from another server), every page shows "Loading..." and then any error as text on the screen, and a changed toy goes on a fresh link instead of replacing a page he may have open.
- If a page is ever blank again, the first question is what the screen says, not a guess.

## Using the engine is not the same as matching the look (Tanglefoot, 24 Nov 2026)
- The first Tanglefoot picture used the Night Ferry pixel engine and still did not look like Night Ferry; Thomas saw it at once. The look is the composition (sky, moon, layers, mist, light pools, characters with faces), not the renderer.
- Before sending any new art: put a screenshot next to Night Ferry at the same size and compare. If the new one has fewer layers, flatter ground, smaller or faceless characters, it is not ready.

## Review by staging, not by watching a bot (Tanglefoot, 24 Nov 2026)
- The bot's run never showed the worst mistakes. Staging them did: put the hero behind every tall thing, walk an enemy into every edge of the field, make something fall in each direction, then look at the screenshot.
- Measure the cost of one frame against a game that is known to run well on Thomas's phone, with the field at its busiest, before sending.
- Count the letters: at text size 2 a line holds 29 characters, less inside a panel.
- Play the retry path: from the end screen back into play must be one tap.
- With a tilted ground, steer in screen directions and convert to ground, not the other way round.
- Look at the picture itself, not only at situations: exact pixel size, cut into regions, enlarged three times, normal and tall screen. Colours borrowed from another part of the palette (cloud blue for dust), things painted "on top so they are visible" (rope loops), and anything laid flat that should stand up (mist) only show up this way.

## A test player that does the mission but ignores the threat (Night Train toy, 4 Dec 2026)
- Idle, mashing, holding and random all lost, and the toy was still broken: a player who searched as fast as possible and never reacted to the dark won nine runs in ten. The standard trivial strategies do not find this.
- For every game with a threat, add a test player that pursues the goal and ignores the threat, and one that pursues it sensibly without inside knowledge. The first must lose; the second must win a fair share.
- Trace why the test player dies (where, how long still, how far from where it was seen) before changing numbers. Half the early deaths were a bug in the test player, not in the game.

## What a second check found that the first did not (Night Train toy, 4 Dec 2026)
- The test tools run every game at 360 x 640. If anything in the rules depends on the screen height, a tall phone plays a different game from the one that was tested. Keep the rules independent of screen size, or test at the tall size as well.
- In normal play the seed is always 1. A game with random seating must pick a new seed per run in normal play, or every retry is the same.
- A toy must wait for a tap. Thomas opens the link and reads first; a game that starts on load can be dark or lost before he looks.
- Think like a lazy player: is there a place that is never searched, or a door that is never tried? Write a test player for each such idea.
- Report only numbers that were measured on the build that is sent. "12 of 12" had been 6 of 6, and 11 of 12 one change earlier.
- Identical grey shapes cannot carry a "who moved?" mechanic. In a grey toy give each a letter.

## The Night Train, chapter one (4 Dec 2026)
- **Twenty runs is not a measurement.** The toy-2 balance table (16 / 13 / 8 of 20) did not survive 120 seatings (87 / 82 / 68 of 120). Before quoting a win rate: at least 100 runs, and seeds spread out the way a real player's are.
- **Put the house look where the game's main signal is.** The first build was a tidy interior with a plain HUD strip and did not look like ours next to Night Ferry. Turning the countdown strip into a small painted night (moon, hills, the train, the tunnel coming) fixed the look and the readability at once.
- **A sprite that only stands for a rule may be drawn a few pixels away from it** (seated people on the bench, you never on a bench), as long as nothing the player must judge by eye depends on those pixels. Write each such offset down.
- **Darkness must hide by replacing, not by darkening.** Shade 0 of a pale ramp is still paler than shade 0 of a dark one; people out of sight are drawn as the floor behind them.

## Thin Ice toy, review pass (5 Dec 2026)
- **A test player that reacts in no time hides how hard a game is.** The first version's table looked fine and the toy was too hard: with a person's delay on the red ring the same player lost a third of its crossings. Give at least one test player a delay on surprises (0.45 to 0.9 s from the signal to the thumb, plus 0.2 s on all steering). Do not delay what a person can time (a bar that runs out, a patch ahead): a model that delays everything invents deaths that are the model's own.
- **A warning is as short as its worst case.** The prediction was only renewed when a step was heard, so the ring could open one step late, on top of the player. Anything that aims at where the player will be must keep reckoning between events.
- **Ask what the best routine does to the threat.** A stamp used the moment it was ready kept the hunter busy for the whole crossing. Count, in the wins of a good test player, how often the threat acted on its own; if the answer is zero the threat is a clock.
- **Draw every frame in a test run.** Test players run without drawing, so a mistake in a rare branch of the drawing code would first show on Thomas's phone. `tools/dev/icedraw.py` forces a draw on every frame of whole runs and lists which states it reached.
- **What lies on what must agree with the rules.** A crack ring over a rock, a shadow over a rock, a hole in the bank: draw things that are in or under the ice before the solid ground, so the ground covers what cannot be there, and keep generated things a full width clear of every edge (check it in every run).
- **A press shorter than a frame must count.** Reading a key once a frame misses it; use the key event. (The same was found in Floor Thirteen that morning.)
- **Say why the player lost.** One line on the end screen that names the cause teaches more than the start screen does; the start screen went from fourteen lines to five.
- **Measure on a quiet machine, and freeze the file.** Copy the game to a scratch folder and measure that copy, so editing can go on; but do not run screenshots at the same time: one run in 720 differed between two measurements of the same file when other browser work was running.

## Thin Ice, from toy to game (7 Dec 2026)
- **Prove "rules unchanged" instead of promising it.** Copy the toy's rules, change only texts and the draw call, then run the same test players on the same seeds in toy and game and compare the output line for line. It must be identical.
- **A test run must start under the tools' own stepping.** While a page loads the game already runs a few real frames, and how many depends on how heavy the page is; two identical rule sets then give different results. Call the game's `reset(seed)` and step once before each run (`tools/dev/ice.py` does). The official `bot_test.py` does not, so its numbers can shift by a run when a page gets heavier.
- **When the screen is a close-up, check what the player must be able to see** (the farthest warning, the farthest thing they react to) against the distance to the screen edge, in rule units, before choosing the zoom.
- **Light the frame row by row.** Working out each ring of the lantern as a span per row halved the time per frame (10 ms to 5) against testing every pixel against every light.
- **Signs on the ground (rings, arcs) must only be drawn on ground.** The stamp ring crossed the hut wall until it was limited to ice pixels. Seen only in an enlargement.
- **A sheet of every pose** (`window.TIPixel.poses`, stage `poses` in `tools/dev/iceshot.py`) found a pack floating behind the walker and a tail made of dots within a minute. Make one for every game with figures.

## Fist Fight, first build (7 Dec 2026)

- When Thomas names a known kind of game ("a 1 vs 1 fist fight"), build that. I answered with three twists and he set all three aside; then I dressed it as boxing and he took the ring and the gear off again. "Fist fight" was meant literally, and "plain" was meant literally.
- A fighter drawn as a jointed figure is cheap to animate well: fists and feet are placed, elbows and knees are solved, and a pose is twenty numbers. Blend poses by the state's own clock and every state can end back in the guard without a jump. A hit should jump (no blend into it): that is the impact.
- Each part first draws its own dark edge one pixel wider, then its form. Parts that belong together (upper arm, forearm, fist) draw all their edges first, so no line cuts through a joint, while a limb in front of the body gets a line for free.
- A test helper must take `S.api` after the reset, not before: the old scene's test players still answer, playing a fight that no longer exists (every "person" lost, which looked like a balance problem).
- Once positions are real, every shove changes who can reach whom. Two loops appeared at once (a missed answer that left him "open" for ever; being hit pushing you to safety). Test players that walk, and a time limit that reports fights which never end, found both in one run. Give the attacker a way to follow what he hits.
- A rule about distance needs a picture that agrees with it at the border. With reach 92 a fist drawn at full stretch touched a guard 100 away: every near miss looked like a hit. Clamp the pose by the same number the rule uses, and look at the border case in a film strip.
- Dark clothes on a dark wall vanish at phone size however good the outline is. Decide the wall's value from the two figures: one lighter than it, one darker.
- A plain background can still carry a show: the figures' own shadows on the wall, a view that jumps in on hits, a wall that flashes with lines for a hard blow, dust and a moment off the floor. All of it reads the fight and writes nothing back, so the rules need no new measurement.
- A trail behind a fast limb fails twice in a jointed figure: along the approach the limb itself covers it, on the way back it floats ahead of the fist. Stretch the fist instead.
- A function that hands back a stored pose and a caller that adjusts what it gets will bend the stored pose a little every frame. It looked fine in every short test and wrong after half a minute of play. Copy before adjusting, and lock shared data in test runs so a change fails at once.
- Look at film strips from late in a long fight, not only from the start: drift shows there.
- Judge motion from films of set moments played by the real rules (`tools/dev/fightfilm.py`), every frame, not from stills: a straight-line head snap, a fist that slows into the face and a plank-stiff fall all looked fine as single pictures.
- A hit reads when the parts arrive one after another: the head at once (so the frozen hit frame shows the blow), the body a moment later, the arms last, each swinging back past rest before it settles. One shared curve for all parts reads as a puppet.
- A two-bone arm or leg solver needs a floor as well as a ceiling: a hand closer to the shoulder than the difference of the two bone lengths has no elbow, and the formula throws it far away (a long pole of an arm for one frame). Keep the target out of that inner circle.
- A detail pass (folds, fingers, inner edges) does not survive the thumbnail test: at a quarter of phone size the before and after looked the same. Scale (a closer view) and light (a dark room with one visible lamp) changed the picture at a glance; plan a round around those axes first, details after.
- A closer view costs pixels: test only the stretch of each row a shape can reach (exact for an ellipse, bounded for a limb), write the plain case straight into the frame, and use a table for per-pixel colour lookups. Prove the picture is unchanged by drawing the same fight with both versions and comparing frames.
- Shadows a figure throws on itself (head on neck, arm on chest) are cheap with a pixel-owner buffer: draw the part again, offset away from the lamp, darkening only pixels this figure owns. The same buffer lets inner edges be a dark tone of their own colour while the outline against the room stays black.
- A light pool taller than wide reads as a doorway; wider than tall and centred low reads as light falling on the wall.
- A replay costs little if the picture keeps poses and places rather than pictures: the same drawing code draws the stored moment again from another camera.
- A camera that eases toward the room a man needs will be late on exactly the frame that matters (the blow). Ease when relaxing, jump when protecting.
- A start code in a test script that triggers on more than it should films the wrong moment; check that a film shows what its name says before judging it.
- A drawing cache keyed only on screen size survives PLAY AGAIN. If it keeps anything about the game's own objects (houses, rooms), key it on those objects too, and test play again with the picture on, after a win and after a loss (Hearsay froze there for three days unnoticed).
- On a slow phone the per-pixel colouring is the cost. Decide the rule once per frame into a table (emission x light x ramp x shade) and keep the pixel loop to one table read. Prove a speed change gives the same picture by drawing old and new from the same state in one page: screenshots of separate runs differ by a few real frames.
- A sound context started once and never resumed stays silent after a phone interrupts it. Wake it on every touch.
- Phaser's pause on a hidden page only notes the time; the browser stopping frames does the pausing. Test leaving the app by holding the frames, not by sending the 'hidden' event alone.
- Text at the font's smallest size is about 7 px tall on a phone: unreadable. Help lines at the normal size, 27 letters a line at most.
- Red and green frames are one frame to a red-green colour-blind player: give the meaning that matters a shape too (a cross). A pale frame on bright snow vanishes: give its dashes a dark shadow.
- Check the sound as a phone speaker plays it: a phone plays nothing below about 400 Hz, so a sub-bass thud is silence there. Give every low sound a tone in the middle too. Measure loudness the way an ear does (A-weighted, over the loudest 125 ms), not by peak: a bright sustained tone feels far louder than an impulse with the same peak, so the most important sound (a knock) can end up the quietest.
- In Web Audio a gain set only from a note's start time can let a sample through at full volume just before it (a click on noisy notes). Set the gain to 0 first. Fixed in `shared/studio.js` on 8 Dec; offline renders (clips) showed it on most noisy sounds.
- Test taps the way a finger lands, not on the exact pixel: scatter them around the aim point (1.5–3 mm) and count what each tap does. Look for tap areas that reach over something else that can be tapped (Hearsay: a house's area covered the head of whoever stood at its door, so half the taps on them sent someone else). Prefer mistakes that only change a choice over mistakes that make a move, and make a wrong choice correctable with one tap.
- A moving target is caught where it was a moment ago: test taps against the stretch it covered in the last 0.15 s.
- Time the restart, not only the frames: a fix that rebuilds a cached drawing on PLAY AGAIN can freeze a slow phone for half a second at the very tap. If the drawing does not change between games, keep it and hand the new objects what they need. Play a dozen games in a row and watch memory and listeners.
- A figure that covers four times its height a second is running: drive its steps from the distance walked (a planted foot slides back exactly as fast as the body moves on) and draw the way it faces (side-on left and right, its back going up), or it glides.
- Show a rule's consequence where it happens and say why on the spot (Hearsay: the taken dragged along the prints into the trees with ALONE / OUTSIDE / OPENED over the house; THEY KEEP STILL after the knock), not only in the morning's text.
- A shadow thrown by one light can be worked out backward once the figures are drawn: for each pixel behind them, follow the line toward the light back to the figures and look up whether a figure's pixel is there (one read per pixel instead of drawing every figure again larger). Fist Fight version 9: the same shape, the frame from 6.0 to 4.6 ms.
- A view that eases its zoom lets a man thrown back leave the picture for a few frames. Cap the zoom at once by the room the poses need (how far a head sticks out behind the feet) and pick the sideways shift from the range that keeps everyone in; pushing for one side pushes the other out.
- Realism in a side-view fight (his "more realistic", 8 Dec): a boxer's guard (fists at the face, elbows in, chin down, knees bent); a hit man staggers on his feet and only a knockout takes him down, folding at the knees; the lamp in the picture lights the men (bright near it, darker away, a rim on the side facing it); cartoon signs leave the room (stars, speed lines, white flashes) and game signs (an arrow over an open man) stay in the interface.
- Flat bands of "smoke" across a beam of light read as banding in a still picture (planks of light): judge atmosphere in stills as well as in motion.
- A darker room looks moodier on a monitor and fails on a phone. Fist Fight version 9 tried one (near-black 7% → 30%, median luma 49 → 37–45 by `look.py`) and lifted it back; the mood came instead from the light's colour: the bulb's beam and floor pool warm against the cool wall (warm share 5% → 19%, colourfulness 32 → 37, darks unchanged).
- Measure motion faults over whole fights, not in stills or films: a test hook noting where each joint was drawn every frame (Fist Fight: `tools/dev/fightpop.py`) found a head that jumped 50 units in one frame at a change of state and feet sliding along the floor in 3,000 frames of 12 fights, none of which five rounds of pictures and films had shown.
- Blend every change of state from the pose on screen (time the blend by the picture's clock, so it also runs while a hit holds the game still), and skip the blend in staged pictures, or they show the pose before.
- Feet that stand on the floor should stay where they are put and move only by stepping (lift, swing, come down, one at a time). A walk cycle keyed to the distance walked, with an amount that eases in and out, skates the feet at every start, stop, shove and change of stance.
- Phaser's `scene.restart()` (PLAY AGAIN) reuses the scene object: anything the picture keys to it survives into the next game. Fist Fight's knockout replay played only in the first fight on a page from version 7 to 9. Start a fresh memory when the game's clock goes back.
- After `api.reset()` in a test, step once before reading `S.api` again: the restart happens on the next step, and the old test players still look at the finished game.
- A resting thumb wanders: on Fist Fight a 3.3 mm still zone read a 2 mm wander as a step in 6% of frames; 4.4 mm brought that to 0.8% (`tools/dev/fightthumb.py`, real touches on the bundle).
- Sounds fired at the same instant add up past full scale (the knockout: the blow, the boom and the tune); spread them by tens of milliseconds. Check each warning sound as a phone speaker plays it: two of ours were mostly bass a phone cannot play.
- Words that pop up in one strip of the screen collide once the picture changes under them (Fist Fight version 9's bigger men pushed the hint line, the hits count and the callouts into the same band). Give each kind of word its own place, hold the lesser one while a hint is up, and let a hint that asks for an action go once the action is done, so the reward shows.
- A replay or any camera fixed for a stretch of time must fit the whole stretch, including what the bodies do in it (a man going over swings his head back by most of his height). Work the view out for every frame from the recorded poses, look ahead for zoom-outs, ease it, and measure heads and hands against the screen edge (`tools/dev/fightframe.py`).
- A speed-up that keeps the picture identical but gains nothing measurable is not worth its code: two such tries on Fist Fight were left out.
- A deterministic test player falls from always winning to always losing within one level; read such a table as where the wall is, not how steep it feels to a person.
- A punch's end fixed to where the other man stands cannot follow his head: when he leaned back, Fist Fight's jab ended at his outstretched fist some 19 units short while the rules counted a blow to the face (98 of 98 in the main opening, version 11). Aim the picture at what the rules say was hit, as it is that frame, let the body make up the distance (a step in behind the punch), and measure it per blow over whole fights (`tools/dev/fightcontact.py`), not in stills.
- A hit that holds the game still must hold what makes it a hit. The hook's follow-through, the struck man's stagger and the winner's cheer all ran on during Fist Fight's hold, so the held frames showed the fist away from the face. Keep the striking fist on the face until the hold ends.
- A spark placed between two body parts lands in the air once the view or the poses change; put it where the two things meet (Fist Fight's guard spark sat on the striker's own cheek at the close view).
- When a measuring tool picks the closest of several frames, compare in one unit: the first version of `fightcontact.py` compared pixels with floor units and reported the wrong frames.
- Judge an action by what the player saw when he pressed, not by what is true when it arrives. Fist Fight's punch takes a tenth of a second to land and was judged on landing: a player a little late saw an open man, tapped, and was hit back for it. Nearly every blow a guard-holding test player took was of that kind (`tools/dev/fightfeel.py`). Since version 13 a punch thrown while he is open lands.
- What the picture shows as an opening must last exactly as long as the rules' opening. Fist Fight's open man brought his hands back up over the last quarter of the window: the visible cue ended before the rules did.
- A test player that reads the game's state instantly never makes the mistakes a person makes. Give it a moment in which its mind is made up before the thumb comes down (0.12 s here) and let the tap come regardless; let a combo be one burst. A test player that stopped stepping back when the wind-up became the swing made stepping back look twice as bad as it was.
- A threshold on reaction time makes a cliff: a fight is won nearly always or nearly never, one fight apart. Equal steps per level put the cliff at fight 2 for slow players; steps that shrink (a share of what is left above a floor) let each kind of player have two or three contested fights.

- An opponent that plays by the player's own rules is best written as a mind with the player's buttons: it sees the other man late (a short history of what he looked like, read `react` seconds back) and presses the same thumbs. The same mind with other skills is then the test player, and every rule change tests both sides at once (Fist Fight version 14, `think()`).
- With equal rules, a slow opponent can be beaten by tempo alone: anything faster than his reaction (a wind-up of 0.4 s against a mind that sees after 0.47 s) cannot be answered. Give him something other than speed to answer with (reading a held-back fist early, keeping a guard rather than swinging too late, getting readier each time it happens), and accept that the gentlest level stays beatable by it.
- Measure the cheap strategies a player will find, not only idle, spam, hold and random: in Fist Fight "hold and let go at random" won 11 of 12 first fights while the four standard ones lost every fight.
- When two things resolve in the same moment, take what each one is before resolving either: the first can change the second (in Fist Fight the first punch to land knocked the other man out of his own punch, cleared its kind, and its damage became NaN).
- A mind that only reacts makes long standoffs between two careful fighters. Give it a patience that runs out (try something after 1–2 s of nothing), and let what it tries change with skill: beginner's mistakes that open him early, real threats later.
- Measure every line of text against the space it is drawn in (characters x the font's width): Fist Fight had a hint line 394 px wide on a 360 px screen and loss reasons wider than their panel since version 13.
- A rule that punished a habit cannot simply be taken out: something else must punish the habit, or the habit wins. Fist Fight version 15 removed the stagger after a punch on a guard; mashers that had lost every first fight then won most of them until the computer's mind learned to keep out of a guardless masher's reach and step in with a punch. Measure the trivial players before the people.
- "Hit back between his punches" only exists if a man hitting back is open for less time than the gap between two of the other man's punches. In Fist Fight the guard came down the moment the thumb went down (0.06–0.12 s before the punch even left, then 0.1 s of flight): longer than a string's 0.2 s gap, so every answer lost the race until the guard stayed up until the fist went.
- A fixed reaction time against a fixed rhythm lands in the same place every time: Fist Fight's mind answered a steady jabber at "felt + 0.47 s" and met his next punch on the way, fight after fight. Test against steady beats at several speeds, and give the mind a sense of rhythm (or a spread wide enough to break the lock).
- A perception that stands still for a few frames (the seen moment held while a longer reaction time catches up) repeats the same snapshot: count an event when the change is first seen, not by comparing timestamps, or one punch is counted several times.
