# The arcade standard

Thomas, 13 Dec 2026 01:10: "use floor 13 and outrun the flock as a game and visual standard".

Every arcade game is held to these two games. A game counts as built only when it passes every check below.
- **Floor Thirteen**: `games/floor-thirteen/` (rules `game.js`, picture `pixel.js`, sheet `look.md`).
- **Outrun the Flock**: artifact `2960aba3-fba5-447d-9df4-47cd2a8ead13`, `claude/flock-review-2026-12-10.md`, `FLOCK_FEEDBACK_CHECKLIST.md`.

The games built before this date (Lantern River to Human Cannonball, 9 games) fall short of the standard. Each one is rebuilt to it.

## The game

1. **You are someone, in a place, with a stake.** For example, Floor Thirteen: the night porter of a grand hotel, six guests to bring home before dawn. The start picture shows who and where without words.
2. **One core action, easy and satisfying to control.** It is taught in play by a hand in the first five seconds, with no reading (Hearsay's lesson). Flock keeps steering forgiving; difficulty never comes from fighting the controls.
3. **Something that reacts in its own way** to what you do: a flock, a crowd, water, fire, a heavy machine, creatures. Every run then makes its own moments.
4. **A fair threat, and a way to recover.** Danger shows a tell before it strikes: Flock's fox wiggles in a crouch inside a gold ring, and in Floor Thirteen it waits 4 s at the gate. One bad try costs little, and a retry is quick.
5. **A run has an arc: teach, pressure, payoff.** The clock is in the picture. In Floor Thirteen the night turns from blue to gold and the great clock runs to six.
6. **Levels with different jobs, not more of the same.** In Flock, each of the eight fields asks for something the others don't. An arcade game gets five levels: four jobs, then a finale that uses everything. Each level has three stars: done, under par, and perfect (or calm). A retry never erases a better result. Progress is saved per game.
7. **The ending pays off.** There is a breath after the tension and a visible consequence. The end shows the run's moment as a picture, as Floor Thirteen frames A GUEST beside IT, and not only as numbers.
8. **It is not a minigame or a chore.** It can grow into more chapters, which the paid unlock sells.
9. **It passes the bot tests:** no page errors, no trivial strategy (idle, spam, hold, random) wins, and the intended strategy can win.

## The picture

1. **HD pixel art, 360 wide**, with real pixels at every scale: six-shade colour ramps, selective outlines, no dithering, no blend modes. It is drawn with `shared/hd.js`, the Floor Thirteen engine shared.
2. **One focal light, warm against cool.** Floor Thirteen has the lift's bulb and a lantern over every door. By day there is one sun, and everything that stands casts a shadow along it, as in Flock. Nothing else on screen is as bright as the focal light. Every ramp has four colour twins: cold (unlit at night), warm (lit), haze (far away) and red (danger).
3. **The camera.**
   - The whole place is the start picture.
   - On the tap it opens and eases into a close-up that follows the action. The zoom is continuous and eased, with a new scale every frame.
   - At the moments that matter, the camera cuts to a close-up 1.5 times nearer.
   - At the end it steps back out to the picture, which now shows the outcome (first light on a won night, one red window when it got in).
4. **People.**
   - They stand about 80 to 100 px tall in the close-up.
   - Heads are 1.45 times life size. Eyes have whites, an iris, a pupil and a catchlight; faces have brows, a nose and cheeks.
   - Five expressions are set by the play: calm, hope, smile, worry, fear.
   - Hats are shaped. Bodies are cloth over a body, with hands and shoes.
   - Each person has their own build and one accent colour.
   - The face is the lightest thing on a figure. Rim light comes from the light behind them.
   - In Flock, animals have a gait of several beats, start and stop, and idle life: they pant, wag, blink and sit.
5. **Depth.** A far layer sits in haze with parallax (about 0.6 of the size and speed), with a mid layer and a near layer in front of it. Every level has its own corner of the place.
6. **Life and motion.**
   - There is weather or ambient life: rain, lightning, moths at the lamps, dust in the light, birds, cloud shadows.
   - Things have weight: they settle, swing and bounce.
   - People breathe, blink, shift their weight and look at what matters.
   - The hour turns with the clock.
7. **The interface is in the picture wherever possible.** Floor Thirteen's top strip has figures for the goal and a bar running from moon to sun. Numbers sit on signs in the world.
8. **Phone.**
   - Dark tones are lifted toward night blue.
   - Sharp pixels, a Loading... line, and a notice to turn the phone upright.
   - Taps forgive the way a thumb lands.
   - Measured on the play area with `tools/dev/look.py`:
     - Night scenes: near-black ≤ 8%, median luma ≥ 55, colourfulness ≥ 65.
     - Day scenes: median luma ≥ 55, colourfulness ≥ 75.
   - For reference: Floor Thirteen's look 9 measures 4–9%, 63–72 and 82–85. Flock's day fields measure under 1%, 55–61 and 78–91.
9. **Sound.** Every event has a sound, and the warning is the loudest. Nothing clips.

## Checks for every game

- `tools/bot_test.py` and `arcade/probe.py`.
- Frames at fixed moments, looked at full size and at phone size: the start picture, play, a close-up, and the end picture.
- `tools/dev/look.py` numbers on a play frame, compared with the targets above.
- A frame of an old build beside the new one when a game is rebuilt.
