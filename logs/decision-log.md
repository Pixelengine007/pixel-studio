# Decision log

Every decision: date, what, why, sources. Newest first.

## 2026-11-23 — Night Ferry built (HD pixel art), first playable link
- **Look:** after "B but more pixel-like": HD pixel art at 360 x 640 with pixel lighting, no dithering (Thomas: the dither read as a grey filter), no lower resolution (looked cheap). Canvas is 360 px wide and scaled up with crisp pixels; clips are 3x = 1080 x 1920.
- **Character and mood (Thomas skipped the question, my call):** a sleepy toad boatman in a straw hat, the boat's heavy counterweight; cosy-funny night with light suspense from the Deep One.
- **Design calls from testing:** the lantern first pulled spirits toward the toad, which made the boat balance itself (every bot won 5/5); now it only calms nearby spirits. Spirits that fall can only climb back when the boat is level, and a spirit in the water draws the Deep One. Toad weight 1.6 (spirits 4.4 total), so a bad cluster cannot be fixed by position alone. Tilt capped (0.42 target, 0.48 hard; shown at 75%) after a phone test showed the boat almost capsizing; spirits cling for 0.7 s at the edge before falling, to give beginners reaction time.
- **Bot calibration (5 seeds):** idle/spam/hold/random lose in 7–19 s; intended 4.8/5 spirits, casual 4.4, clumsy 3.4 with 20% losses.

## 2026-11-23 — Samples define technique, not characters or vibe
- **What:** Thomas: the style samples were only for the art style, not for the characters or mood. Night Ferry gets its own protagonist; Wren is no longer a house hero.
- **Also:** lowering the resolution (painterly pixel art at 240 px wide) looked cheaper to Thomas. "More pixel-like control" must not mean lower resolution.

## 2026-11-23 — Art direction: hand-painted 2D (Thomas's choice)
- **What:** after five rounds of samples (pixel, flat, ink, 3D looks, genre tests), Thomas chose hand-painted 2D (direction B in `out/2d-directions.png`). The pixel-grid rules are retired; CLAUDE.md updated.
- **Lessons from the sample rounds:** samples that share a scene, palette and lighting read as "the same" even when the rendering changes; real art directions differ in shape language, character design, palette and light. Test every direction across genres (fighting, horror, racing, chill) before asking for a choice.

## 2026-11-23 — Thomas approves game concepts from now on
- **What:** Thomas did not like the Shell Swap idea. New rule: before building a game, pitch several different concepts; build only the approved one. Shell Swap stays in the repo but is parked (not posted).

## 2026-11-23 — Shell Swap: three beaches, calibrated
- **Three beaches instead of one level.** First Move (3 crabs, teaches the chain), Bully Beach (6 crabs, eviction, bottle cap), Rush Hour (8 crabs, waves bring a new naked crab and shells, gull every 11 s). **Why:** the first single level was beaten in 9–15 s by a greedy "drag each shell to its crab" player, which made it a basic matching task. Waves that deliver crabs and shells over time force juggling instead of a one-pass solve.
- **Calibration (6 seeds each):** idle, spam, hold and random all lose to the first gull at about 12 s. Perfect player wins the whole campaign in 50 s, casual in 51 s, clumsy wins 67% (losses on beach 3). Real data will overrule this.
- **Fairness fix:** on Rush Hour the wave that brings the new naked crab also brings a small shell. Without it, the casual player lost half its runs to a situation with no possible action.
- **Stars:** finish, at least 40% of the time left, and a chain of at least 3 (beach 1) or 4 (beaches 2–3). This rewards the chain, the clip moment.
- **Tools:** bot_test and record_clip accept `--query` (e.g. `level=2`) so one beach can be tested or clipped on its own.

## 2026-11-23 — Next game: Shell Swap (hermit crab vacancy chains)
- **What:** one beach screen, portrait. Drag empty shells; hermit crabs with their own behaviour inspect them, queue by size and swap in chains. Cramped crabs bully smaller crabs out of their shells; a naked crab is gull food; waves wash shells in and out; the sun sets (timer). Win when every crab wears a shell that fits.
- **Why:** research round 3. Ant trails and murmurations are crowded or too close to Red Dot. Vacancy chains are real, famous, instantly readable and produce a satisfying chain reaction, the strongest clip moment so far. The core verb is new for us: placing, not luring.
- **Applied lessons (docs/game-lessons.md):** human-like bot calibration from the start, fixed playfield (extra height = sky and sea), timer starts on tap, big readable creatures, nothing near the goal, the gull and bullies undo progress, drama on the main path (the gull's first dive and the first wave happen in every run), the clip opens on the threat.

## 2026-11-23 — Red Dot level 1: design calls after the first internal review
- **Restless cats:** cats in the carrier climb back out after a while (Smokey 9 s, Pip 12 s, Mango 16 s, Oreo naps 40 s). **Why:** the first build was a checklist (lure, drop, next). Escapes create the juggling tension and "nooo, Smokey!" moments that a living system should produce, as the flock does in Outrun the Flock.
- **Spread start positions:** no cat starts next to the carrier. **Why:** the first build let a perfect bot win in 15 s; two cats were basically free.
- **Timer 75 s; third star for finishing within 45 s.** **Why:** calibrated with three bot players: perfect 23 s, casual (shaky thumb, slow reactions) 32 s, clumsy 48 s. First-time humans should usually make it, but tightly; stars reward skill. Real data will overrule this.
- **Fixed room for every phone:** the room is always 180 × 320; taller phones get extra wall (picture and a calendar with the vet day circled), not extra floor. **Why:** extra floor made the carrier further away, so the game was harder on tall phones than in clips.
- **Bigger cats (30 × 24 frames) and long floor planks.** **Why:** the cats are the stars of the clip, and the first floor read as a brick wall.
- **Open item:** the vase crash only happens with human-style messy play (the bots never cause it). Check in real play whether it happens often enough to matter.

## 2026-11-23 — Build Red Dot (cats + laser pointer) next
- **What:** top-down apartment, drag the laser dot, lure cats with personalities into the carrier before the vet appointment. "Not basic" is enough; full uniqueness is not required (Thomas).
- **Why:** highest score in research round 2 (clip/send potential, one-thumb fit, replay, unlock potential). Design takes the jam players' lessons: clear attention signals (! ? z), rest-then-pounce rhythm, no battery limit.

## 2026-11-23 — Unique concepts, not twists
- **What:** concepts must be original in their core action and fantasy, not "proven genre + twist". Thomas: Outrun the Flock had no twist; it was simply a unique concept.
- **How research is used now:** for what players respond to (instant understanding, short runs, quick retry, clip-able moments), not to pick a genre.

## 2026-11-23 — Sky Stack rejected as a concept (visuals accepted)
- **What:** Thomas judged the visuals fine but the idea generic: "a basic stacking game, there are a million of those". Sky Stack stays only as a visual and tooling reference; it will not be posted.
- **Lesson:** the twist was cosmetic (the world changes), not a change in what the player does. New rule: the twist must change the core action, and the game needs living systems (creatures or things with behaviour the player influences, like the flock and fox in Outrun the Flock) so play produces surprising moments.

## 2026-11-23 — Proof game: Sky Stack
- **What:** before any posting or automation, build one new small game at the Outrun the Flock visual bar, as proof for Thomas. Concept: one-tap stacking (proven, instantly understood, quick retry) with a world that changes with height: city, clouds, sunset, night, space.
- **Why:** Thomas asked for evidence of quality first. Stacking has the strongest fit with research round 1 for a one-session proof: one-thumb, instant understanding, failure is dramatic, and height gives a built-in "scale reveal" clip hook (research: fails, satisfying loops and scale reveals hook strangers in the first second).

## 2026-11-23 — Phaser 3.90 (not 4.x) for now
- **What:** vendor Phaser 3.90.0 as one file, no build step.
- **Why:** stable, well-documented API; plain files work directly on GitHub Pages. Revisit Phaser 4 if load size or performance becomes a problem.

## 2026-11-23 — Grid 180 × 320, bright 16-colour palette, five concepts
- **What:** 180 × 320 portrait grid (6× = 1080 × 1920), fixed width with extending height on taller phones; original high-contrast 16-colour palette; first five concepts and build order as in research round 1.
- **Why and sources:** `logs/research-log.md`, round 1.

## 2026-11-23 — Clip audio rendered offline from game sound events
- **What:** games log sound events; the clip recorder renders the same sounds offline so clips have exact, original audio.
- **Why:** deterministic, original sound only; no music licensing.

## 2026-11-23 — Thomas's past taste is background, not a rule
- **What:** creative choices (style, feel, grid, genre) are made on research and audience data, not on PocketForge preferences.
- **Why:** owner decision.

## 2026-11-23 — Autopilot
- **What:** Claude decides everything; Thomas is only asked for accounts, money, legal, irreversible steps and the stop rules.
- **Why:** owner decision.

## 2026-11-23 — Phaser, portrait, small scope
- **What:** Phaser browser games, portrait orientation, one core action per prototype.
- **Why:** PocketForge's Godot web builds took 19–22 s to start (review 0049); Instagram traffic is phone-first; small scopes were the only PocketForge successes.

## 2026-11-23 — Night Ferry quality pass 1: composition and art
- What: boat and characters about 35% bigger (deck 100 → 132 px half-width, spirits r 13–19), so they fill the screen width. New renderer (pixel.js v2): 12-band sky with moonlit clouds, a far village with lit windows, moon path and stern-lantern reflections, moonlight shafts under water, lily pads, foreground reeds, a detailed toad (warts, belly folds, big mouth, domed eyes with sleepy/worried lids, woven straw hat), squashy spirits with tails, cheeks and blinks, a planked hull with gunwale, nails, bow post, a rope coil and bucket, and a Deep One with a slit-pupil eye and tentacles. The sunken part of a tilted hull reads as a dark shape under the water. A 5×7 pixel font with an outline, and a HUD panel with a boat-and-gate progress line and spirit faces. The toad is drawn in front of the spirits so the player character always reads.
- Why: Thomas: "the game is very cheap, every aspect can be better". The old frame left the boat small in the middle with empty sky and water, and the characters were simple blobs.
- Balance: the bigger boat put spirits that fell overboard at the screen edge, which made the game harder (intended 3.8/5). Overboard offset 28 → 20 and lost line −60 → −50. Bot test: idle/spam/hold/random lose; intended 100% (3.9), casual 100% (4.2), clumsy 100% (3.6).
- Next: pass 2 (animation, feedback, sound), then the clip and republish.

## 2026-11-23 — Night Ferry quality pass 2: animation, feedback, sound
- What: the toad turns to face where he walks and blinks while awake. Screen shake when the Deep One rises, when a spirit falls in and when one is taken. Sparkles in the spirit's colour when one climbs back or lands home. A blinking red "!" and a heartbeat sound while a spirit clings to the edge. An original lullaby in D major pentatonic (waltz time) that turns slow and low while the Deep One is up. Water laps and crickets as ambience. Clips are now loudness-normalised (loudnorm I=-16) in tools/record_clip.py.
- Not done: slow motion at the edge, because it would change the balance (it gives the player more time).
- Fix: splash, bubble and sparkle randomness now uses its own generator (this.fx), so visual effects never shift gameplay events.
- Bot test (20 seeds): idle/spam/hold/random lose; intended 100% (4.5/5), casual 100% (4.2), clumsy 90% (3.5). Phone check: 60 fps, no errors.
- Published: artifact version 1795457732-47bd. Clip: out/night-ferry-clip.mp4 (seed 3, casual, 17 s, 1080x1920).

## 2026-11-23 — Night Ferry gameplay rejected; new core "River Run" (Thomas's choice)
- Thomas: "the gameplay is boring and does not really work, graphics are good". What broke for him: "the boat tips and I can't stop it".
- My diagnosis: the player only reacts (counterbalances spirits that move on their own); there is no real decision; there is a delay between action and effect; spirits fall and climb back by rules the player can't influence; a 75 s run with a slow start. The bots proved the game can be won, not that it is fun.
- Process lesson: before any art, send Thomas a 30-second playable feel test of the core action only.
- Options pitched: Lantern Lure (my recommendation), Load the Ferry, River Run, a new game. Thomas chose **River Run**: steer the ferry down a night river; sharp turns and bumps make the spirits slide, and too hard throws them overboard; rescue them by steering over them before they drift away.
- Decisions: top-down / high-angle view (steering and sideways sliding can't be read from the side); swerve control (the thumb stays down; the boat follows relative finger movement immediately; source: GameAnalytics on swerving vs turning); endless river with rising speed, score = distance, spirits are rescuable lives; obstacles telegraphed (rocks, logs, tentacles with a bubble warning). The old side-view Night Ferry stays in git and on its link.
- Prior art: a 1980s raft game where passengers fall out and are picked up again (MobyGames entry), plus Rafting Adventure (dodge only). No polished phone version with passengers sliding from steering was found.

## 2026-11-23 — River Run feel test 1 (games/night-ferry-river)
- Rules: steer by swerve (relative drag). Sideways acceleration makes spirits slide (each has its own grip: Mote 900 … Old Moss 1900 px/s²); hitting the side wall faster than 250 px/s throws a spirit out. Every crash (rock, log, bank, tentacle) throws the spirit nearest the impact out (a tentacle throws two). A spirit in the water swims after the boat at 68% of its speed; steer over it to save it before it leaves the bottom of the screen. A tentacle shows a red "!" and bubbles about 1 s before it rises where the boat was. About 40 s river; you lose when all 5 are gone; your score is how many get home.
- Why: a crash causing a spirit to fall out is a clear cause and effect (the first version let doing nothing win, because bumping the banks acted like guide rails); smooth steering is the skill; rescuing gives the player an active comeback.
- Generator: a shorter boat (128 px) and a 215 px slalom spacing (the 160 px boat could not weave between rocks 130 px apart); every pattern is checked for a passage at least one boat wide plus margin.
- Bot test (10 seeds): idle/spam/hold/random all lose (~20 s); intended 100% (2.9 home), casual 90% (2.0), clumsy 60% (0.6). Phone viewport: about 54 fps, drag steering works.
- Art: top-down in the same HD pixel engine (shared palette, spirits, lantern and font copied from night-ferry/pixel.js); clean grass with sparse tufts instead of a noise texture (Thomas reads noise as a grey filter).
- Link: https://claude.ai/artifact/73E1n6fZPyekzeEkVofwh1 (feel test, not final art).

## 2026-11-23 — River Run rejected; new way of finding ideas (the Flock test + toy first)
- Thomas: River Run is "still not very interesting"; Outrun the Flock is his example of an interesting game. He asked for a system that gives good ideas every time.
- My diagnosis: I started from a world and mood (night lake, toad, spirits) and attached a worn action to it (balance, then dodge). Flock started from the action: a dog influences sheep that have a will of their own.
- Decision: ideas start from action + creature rule; seven-question Flock test; funnel of 20 → 5 one-sentence pitches → Thomas picks up to 2 → grey-box toys with no art → art only after he enjoys a toy. Taste log in logs/taste-log.md. No tooling (PocketForge's Concept Foundry, project review 0053, could not predict fun).
- Sources: project reviews 0103, 0133 and 0053; "toys before games" (tinysubversions.com/2009/02/toys-before-games); Unity Learn "Why prototype?".
- River Run and the side-view Night Ferry are parked; both links stay up. The HD pixel engine and the art lessons carry over.

## 2026-11-23 — Idea system approved with one change; first idea round pitched
- Thomas: "all good, only like the game does not need a flock or other creatures. I did like the graphics of previous games so we can keep that".
- Changes: the "Flock test" is now the "interest test"; question 1 no longer asks for creatures, only for something that reacts in its own way. Art rule: keep the Night Ferry / River Run look and engine.
- Round 1 of the funnel: five one-sentence ideas pitched (lava hose, harbour tug, trolley snake, timber, long ladder); details and sources in research-log round 4. Waiting for Thomas to pick up to two for grey-box toys.

## 2026-11-23 — Idea round 1 rejected; interest test gets two more questions; round 2 pitched
- Thomas: "better, but i still dont like the concepts."
- Diagnosis from his own earlier verdicts (project reviews 0056, 0058, 0067, 0134, 0142): he accepts games where you are a character on a mission with a threat and an ending, and rejects "simple app minigames". Round 1 was five chores with no enemy.
- Decision: interest test questions 8 (mission, threat, ending) and 9 (level one of a bigger game). Scope per prototype stays one room and 1–3 minutes.
- Round 2 pitched: bait the beast, don't look away, thin ice, candle thief, Outrun the Flock for phones. Sources in research-log round 5.

## 2026-11-23 — The hours test (question 10); idea round 3 pitched
- Thomas: "more focus on the fact that the activity what you are doing is fun enough to do for a while, does baiting a dragon sounds fun for hours long?" My answer: no; it is a trick, not an activity.
- Decision: interest test question 10, the hours test (a skill with a visible gap between beginner and expert, plus named proof that people do it for hours). It weighs most.
- Asked which activities he could do for hours: he ticked all four types and "either" for session shape, so depth decides, not type.
- Round 3 pitched: heavy sword, trap house, thin ice, night flight, Outrun the Flock for phones. Sources in research-log round 6.

## 2026-11-23 — Ideas must be my own; round 4 pitched
- Thomas: "now you are using ideas from the internet, you have to think of them youreself". He is right about round 3: three of the five started from existing games, which I even gave as the "proof of hours".
- Decision: ideas start from real life and my own thinking; never from an existing game. The web is only used afterwards to check whether the idea exists. Proof for the hours test must come from real life or from Thomas's own play, not from another game.
- Round 4: eight own ideas; four dropped because they already exist; three pitched (false trail, wolf net, your feet are your sword). Sources in research-log round 7.

## 2026-11-23 — "Sounds fun to do" becomes the first gate; real life no longer required; round 5 pitched
- Thomas: "it does not have to exist in the nature, the the activity should sound fun to do."
- My read: round 4 was clever, not fun: thinking games rather than doing games.
- Decision: fantasy is allowed; the first gate is whether the activity sounds fun in one short sentence; the hours test no longer asks for real-life proof.
- Round 5 pitched: tie up giants with a rope, ride a war boar, throw and recall a hammer, dig under the enemy. Fire bending dropped (exists). Sources in research-log round 8.

## 2026-11-23 — Stop pitching lists; my own pick goes straight to a grey-box toy
- Thomas: "you need to be more self thinking and not go fully what i say ... Be more kritsch and dont take everything to extreme/literal."
- My own read of the evening: (1) I turned every remark into a rule and swung each round to it; (2) his remarks point at one thing: the doing must be fun, stay fun and feel like a real game; (3) one-sentence pitches cannot show fun, which PocketForge already showed (reviews 0054–0058) and tonight repeated.
- Decisions: idea rules cut from ten questions to four; real/fantasy and creatures are explicitly not criteria; I choose the idea and build a grey-box toy; Thomas approves a game by playing its toy (his approval of every game stays).
- First toy: "rope and giants" (tie up giants by running a rope round their legs). Why: physical doing, danger grows with reward, room for skill (trees as anchors, dropping giants on each other). Known: a similar desktop-only browser game exists (Giantfall, Nov 2026); no phone version found.

## 2026-11-23 — Grey toy 1: rope and giants (games/toy-giants)
- What it is: plain shapes, no art. Drag anywhere to run (floating thumb stick). A fixed length of rope trails behind you and wraps where it touches a giant's legs or a tree. Two full rings trip a giant at its next step (big ones need three); one ring plus running away and pulling brings it down too; a rope held by a tree works as a tripwire. A giant falls toward you and knocks down any giant it lands on. Giants stamp at you when you are close; the red ring shows where the foot comes down.
- Rope model: wraps use up rope, the loose end is reeled in first, and 0.75 turns in total hold by friction (below that the rope slips).
- Checked: a test bot that only runs rings brings giants down and also gets stamped on, so blind circling is punished; on a phone-sized screen with touch it runs at about 60 fps without errors. Not checked and not claimed: whether it is fun. That is Thomas's call after a minute of play.
- Not a game yet: no bot test for trivial strategies, no goal, nothing posted. Link is private to Thomas.

## 2026-11-23 — Grey toy 2: one clear rule for bringing a giant down
- Thomas on toy 1: "fun, game play, but not very easy or logical in making them fall".
- My diagnosis of toy 1: three different ways to fall (two rings, one ring plus pull, tripwire), a rope that could slip without showing it, rings that only started counting once the rope happened to touch, a delay between "enough rope" and the fall, and a giant that fell on top of you.
- Toy 2: one rule. Run a full ring round the legs (the lap shows as a growing arc, the caught rope as a band); then run away: when the rope goes tight the legs are pulled from under it and it falls away from you. A dashed circle shows how far to run and a faint shape shows where it will land. Big giants need two rings; too few and the rope slips off after a short pull, with a message. Ring a second giant before pulling and both fall; a giant tied to a tree trips itself.
- Kept on purpose: the stamping feet and the full ring under them. I did not make it easier by removing the danger, only by making cause and effect readable.
- Checked: test bot 5 giants down in 34 s (was 5 in 45 s) and still stamped on once; phone-sized screen with touch, about 60 fps, no errors. Same link, new version.

## 2026-11-23 — Toy 2 showed a black screen for Thomas; new self-contained link
- Could not reproduce: the published file matched the tested file byte for byte, and it runs on phone-sized and desktop screens with every outside server blocked.
- Likely causes I could not confirm: the page being swapped to the new version while open, or Phaser not arriving from the CDN.
- Fix for both: fresh link, Phaser published next to the page (checked against the official 3.90.0 package: same sha256), and errors shown on the screen. bundle.py got a --site option. Lesson in docs/game-lessons.md.

## 2026-11-23 — Grey toy 3: something to plan (giants follow you, dominoes, one night)
- Thomas on toy 2: "gameplay could be better" (no detail given).
- My own read, not a guess at his words: in toy 2 every giant was the same separate job (ring, pull, repeat). Nothing to plan, nothing at stake, no reason to stand in one place rather than another.
- Changes: (1) giants turn and come after you when you are within 150 px, so you can lead them together or away from the village; (2) a falling giant knocks the next one over like dominoes, and one pull that fells several scores 10 × n² each; (3) one night is 14 giants in waves, the village has 3 lamps, a giant that gets through or falls on the houses puts one out, and the night ends in dawn or darkness with a score and "play again".
- Kept: the ring-then-pull rule, the stamping feet, falling away from you. Not added: new buttons, power-ups, more kinds of giant.
- Checked in bot runs: doing nothing loses at 36 s; a bot that only rings one giant at a time wins the night in 67–82 s with 0–2 lamps lost and 200–270 points; several-in-one pulls are worth far more, so there is room above that. Phone-sized and desktop screens, about 60 fps, no errors. Fresh link.

## 2026-11-23 — Toy 3: keyboard control added (Thomas asked)
- Arrow keys or WASD run, Enter restarts after a night; dragging with a thumb or the mouse works as before. The keys are read in the toy itself, not in shared/studio.js.
- Checked on a desktop-sized screen: up, right (D), down-left together, W; and dragging on phone-sized and desktop screens. No errors. Fresh link.
- For later: when this becomes a game, keyboard control should move into the shared input code so every game gets it.

## 2026-11-23 — Concept approved by play: rope and giants. Trees get one clear use
- Thomas after playing toy 3: "great, contineu, only the use of the tree trunks is not clear". This is his approval of the concept under the toy rule; the next step is the real game.
- Trees (toy 4): ring one tree and the rope is tied to it; the other trees pulse and a prompt says what you can do next. Ring a second tree and a tripwire is strung between them: the next giant to walk into it goes down the way it was walking, and the wire is used up. Ring a giant instead and it is tied to the tree and trips when it walks on (works in either order). The opening hint names the tripwire.
- Checked: a test that strings a wire between the two upper trees and waits: the giant trips on it; ringing bot still wins 2 of 3 nights; doing nothing loses. Phone-sized and desktop screens, no errors. Fresh link.

## 2026-11-23 — Tanglefoot (working title): first look in pixel art
- The approved toy rules moved unchanged into games/tanglefoot; the picture is drawn by the HD pixel engine (shared palette, buffer, font copied from the River Run renderer).
- My choices, not asked: working title "Tanglefoot" (the desktop game with a similar idea is called Giantfall, so not that); high-angle view so figures stand up from the ground; stone giants with moss and glowing eyes that turn red when they come after you; a small rope-maker in a yellow cloak with a lantern; a dirt path down to a thatched village whose three lit windows are the lamps; light from the lantern and the windows falls on the ground in clean rings.
- First pass fixes after looking at it: the path was blue and read as a river (now dirt), giants were too dark on the grass (lighter rock ramp), fallen giants were stretched (more compact).
- Not done yet, known: no music, no walk animation for the hero beyond a bob, plain ground, the fallen giant is simple, one night only. Bot test: idle, spam, hold and random lose at 36 s; the ringing bot wins (the night and the bot are both fixed, so all seeds play the same: needs variation later). Phone-sized and desktop screens, about 60 fps.

## 2026-11-24 — Tanglefoot look 2: redrawn to match Night Ferry
- Thomas on the first look: "i dont have the feeling the graphics arte the same as the previous game". He was right. Side by side with Night Ferry and River Run the first look had no sky, moon, depth or mist, a near-black flat ground, lollipop trees, a 18 px hero without a face, and giants built from plain balls. It used the engine but none of what makes the look.
- Redrawn, rules untouched (same bot results): the ground is now seen at a tilt (ground y is drawn at HZ + y * K, so ground circles are ellipses and art still matches collision), which makes room for a banded night sky, moon with halo, clouds, far mountains and a pine ridge the giants rise over. Meadow in a blue-to-green ramp so lantern light turns it green in clean rings; moon shadows; drifting mist bands; tiered pines with visible trunks (the rope winds on the trunk); giants with a face, moss, cracks and a glowing heart stone in their own colour that lights the ground at their feet; a hooded rope-maker with a face and a lantern on a stick; four timbered cottages with thatch, smoke and three street lanterns as the lamps; a foot's shadow with a red rim instead of a bare red circle; dust when a giant lands; a fallen giant breaks into rubble instead of blinking out.
- Removed on review: speckled pine texture and scattered flower dots (too close to the dithering Thomas dislikes), blotchy three-tone ground (now two tones).
- Still open: no music, hero has two run frames only, every night plays the same.

## 2026-11-24 — Tanglefoot look 3: "more professional" pass
- Thomas on look 2: "The game needs to feel and look more professional". I read it as two gaps, and judged feel the bigger one: nothing had weight or answered the player, there was no music, and the interface was debug text in boxes.
- Feel (logic, rules unchanged; visual randomness on its own generator): hit-stop when a giant goes over and when it lands; every footfall drops the giant's body, shakes the ground, kicks up dust and leaves a footprint; landing throws dust and stone chips; score and "N IN ONE PULL!" pop up where it happened; sparks when the rope catches; sparks and a glass sound when a lamp goes out; dust behind the running hero; fade in, fade out on restart; an original plucked tune in A minor pentatonic whose drum joins in as the field fills.
- Look: ground repainted (haze under the ridge, long moonlit swells, shadow strokes, grass clumps, flower patches, a rutted track) instead of blotches; pines of different sizes; giants with thicker legs, knees and sway; hero with a four-step run, breathing, blinking, hood streaming, leaning back on a tight rope; thicker two-tone rope.
- Interface: a two-line logo with a rope under it instead of sentences on a dark overlay; top bar shows one small head per giant (waiting, on the field, down, got through), lamp icons and score; lessons appear when they apply ("DRAG TO RUN", a turning dashed ring round the first giant with "RUN A RING ROUND ITS LEGS", "NOW RUN AWAY!", one tripwire tip after the first fall); end panel with the lamps you kept, a counting score, and dawn climbing the sky on a win or the meadow going dark on a loss; a faint thumb-stick marker.
- Checked: bots (idle, spam, hold, random lose at 36 s; ringing bot wins all runs), phone-size and desktop at 60 fps, title/win/lose screens by screenshot. Not checkable by me: whether it now feels right in the hand. Still open: every night is the same, a fallen giant's pose is stiff, the hero has one facing (left/right).

## 2026-11-24 — Tanglefoot: review for my own mistakes, and fixes
Thomas asked for a review of mistakes. Method: read the logic, then stage awkward situations in the real page and look at the screenshots; measure the cost of one frame against Night Ferry.
Found and fixed:
- You disappeared behind a giant or a tree (tall sprites, tilted view) exactly while running a ring. Now a plain gold shape of you shows through.
- A giant that reached the village simply vanished. Now it tramples on through the houses and out of the picture; the lamp goes out as before.
- One frame cost about twice Night Ferry's with a busy field (13.9 ms against 7.2 ms on the test machine): thick limbs were drawn many times over, lights used slow maths, village and trees were redrawn every frame. Now 7.6 ms with five giants.
- The thumb direction did not match the direction on screen, because the ground is tilted and I steered in ground units. Now the screen direction is the thumb direction (bots adjusted).
- "Play again" went back to the title, so a retry cost two taps. Now straight back into the night.
- A heart stone still behind the ridge lit a patch of grass in front of it. The end panel's last line ran outside the panel. "0/2" over big giants explained nothing (now two loops that fill). The tree tip was vague (now "RING TWO TREES: A TRIPWIRE"). Desktop got touch wording and no hint that arrow keys work. A giant that fell on the houses was drawn under them. Firefly light made wandering blobs on the grass.
Found, not fixed: giants walk straight through trees; a giant falling towards the camera still reads oddly for a moment; every night is identical; sound cannot be judged by me; real phone speed is estimated from a slowed-down desktop, not measured.
Checked after the fixes: bots (idle, spam, hold, random lose at 36 s; ringing bot wins all runs), phone-size and desktop pages at 60 fps without errors.

## 2026-11-24 — Tanglefoot look 5: visual faults I had missed
Thomas: "there are still some obvious visual mistakes you have missed". The earlier review checked situations, not the picture. This time: the picture at exact pixel size, cut into regions and enlarged three times, on a normal and a tall phone screen.
Found and fixed:
- Dust under the giants and chimney smoke were drawn in the sky's cloud colours, so they looked like blue bubbles. Now grey dust and thin grey plumes.
- The rope loop round a giant's ankles, and the rope wound on a trunk, were painted on top of everything, so they showed through a giant standing in front. Now they belong to their giant or tree: far half behind the legs, near half in front.
- Rope turned into a dark line whenever it ran upwards (each piece painted its dark underside over the piece before). Ropes are now drawn as one piece.
- Mist bands lay on the meadow like flat blue bars and puddles at the ridge. Mist now drifts between the far mountains and the pines, where it reads as mist.
- The title's rope loop cut through the letters of FOOT. It is now a lasso beside the name.
- The tripwire was a white bar; now a taut rope. Small pine cones on the giants' shoulders read as spikes; removed. Cyan flowers read as stray sparkles; replaced. Houses and lamp posts were cut off by the bottom edge; moved up. The thumb marker was a ring of loose dots with a square; now a clean ring and round knob. Footprints lingered as dark holes; shorter and smaller.
Still not right: a giant that gets through stands on the roofs as it walks out; giants pass through trees; a fall towards the camera is awkward.
Bots and page tests unchanged (pass, 60 fps).

## 2026-11-24 — Tanglefoot approved; next concept: survival horror
- Tanglefoot (look 5) approved by Thomas. Parked as it is; open items: a final name, variation between nights, clip.
- Thomas asked for a survival horror game and wants to pick from ideas. Our rule says toys decide, not sentences. I do both: three ideas (after dropping three that already exist), my own pick stated, and whichever he picks becomes a grey toy before any art.
- My pick: The Line. It is the closest relative of Outrun the Flock (a group that reacts to you), and it carries stakes without text. Afterimage is the scariest and best for clips but the most likely to frustrate.

## 2026-11-24 — Horror ideas: three lists, no pick; my position
Thomas asked for more ideas twice without saying what was missing. I gave a third round but said plainly that a fourth list is the route that failed on 23 Nov (about thirty ideas, none picked), and proposed toys of The Horde and Thin Ice. Asked him one thing: what is missing.

## 2026-11-24 — Horror concept: re-ranked for "can become a longer story game"
- Thomas's criterion: the idea should eventually become a longer story game. This fits the business model (first chapter free, the story is the paid unlock) and our small-scope rule (chapter 1 is still one place, a few minutes).
- Re-ranking of the ten ideas by whether the core action carries a story of chapters: strong: The Line (a journey with named people you can lose), The Dog (you and a companion), Afterimage (the photographs tell the story). Middling: Sleepwalkers, Thin Ice, The Swarm, Burn It Back, The Corn. Weak: The Horde (arcade), Bitten (a single twist, not a journey).
- I withdraw The Horde as my pick; it was chosen for toy fun only. My pick is The Line. Several of the other ideas can be chapters of that journey (the frozen lake, the sleepwalking village, the corn) without changing the core action.
- Caution logged: a story game is many months of content. Order stays: grey toy of the core action, then chapter 1, then the clip test, and only then more chapters.

## 2026-12-04 — Horror concept: The Night Train goes to a grey toy
- After four written rounds without a pick, I changed the method: twelve one-liners in three tappable groups. Thomas marked The Night Train, Station Six and Rot. Web check of the three: train horror is a well-used setting (Nightmare Train, Subway Midnight, The Conductor, ReTurn); nothing found for picking a false dog among your own sled dogs (premise in the tradition of The Thing); spreading-fungus house exists as jam games (Creeping Fungus, A Fixer Upper).
- I recommended Rot (best doing). Thomas chose The Night Train. The concept is his call; my job is to make its doing ours, since the setting is not.
- What I am putting in the toy to make it ours: (1) you can see the next tunnel coming on a track strip, so the light is for preparing and the dark is for surviving; (2) in the dark some passengers get up and go to where they last saw you, so you let yourself be seen in one place and slip away slowly to another; (3) running is heard, walking slowly is not; (4) when the light comes back they are sitting in other seats, so you learn who they are by noticing who moved.

## 2026-12-04 — The Night Train, grey toy 1: what is in it and why
- One carriage seen from above, the train running up the screen. Mission: find the key in the luggage (the fifth of seven cases), unlock the door at the front.
- The doing, chosen to make a well-used setting ours: a track strip shows the next tunnel coming; in the dark the false passengers get up and walk to where they last saw you; running is heard, a light push on the stick is silent; when the light returns they sit in other seats and a line tells you how many moved; one more of them gets up in every tunnel; the aisle cannot be squeezed past, so you step into a seat bay to let one go by; a WC that bolts but whose door does not last.
- Balance was set with test players, not by feel, because I cannot play it: the first version was beaten nine times out of ten by a player who ignored the dark and simply searched fast. Changes that fixed it: a grab became a hold that drains nerve until you tear loose (standing still in it is the end), searching needs light, nerve returns slowly in the light, the search is long enough that everyone meets at least two tunnels.
- Final numbers over twelve runs each: a player who knows who the false ones are wins 11-12; a sensible player who does not know wins 7; a player who ignores the dark wins 0; hiding in the WC every time wins 0; idle, mashing, holding and random lose in 18-30 s. Winning runs take about 65-120 s over three to six tunnels.
- Not in the toy: talking to passengers, any story, art, more than one carriage. Open question only Thomas can answer: is the doing fun.

## 2026-12-04 — Night Train: double check of grey toy 1, and toy 2
Thomas asked for a double check ("Doe een dubbel check"). Method: read the whole logic again, compared the published files with the tested ones by fingerprint (identical), added test players that try loopholes, measured on a tall-phone layout, fuzzed 80 runs with invariant checks every frame, staged the awkward moments on three screen sizes.
What was wrong in toy 1:
- The balance table I gave him described a different carriage from the one a tall phone shows. The test tools run at 360 x 640 (8 seat bays); a tall phone got 11 bays. On 11 bays the uninformed player won 12 of 12, so on his phone the toy was far easier than I said. And I wrote "12 of 12" for the informed player where I had measured 6 of 6 after the last change and 11 of 12 before it.
- Every run was identical: in normal play the seed is always 1, so the same passengers, the same four false ones and the same luggage order came back each time.
- Two loopholes beat the toy without the intended play: stepping into the WC unseen (10 of 12 wins) and standing at the front door in the dark, a spot that was never searched (9 of 12).
- The toy started running on load, so it could be dark, or over, before the player touched it.
- "Notice who moved" asked a person to tell eleven identical grey circles apart.
- Small: a stale 'holding' flag after the light returned, the losing sound could play twice, start and retry prompts blinked fully off.
Toy 2: the carriage is 8 bays on every screen (a taller phone gets room below it for the thumb); each run in normal play gets new seating; a start screen waits for a tap (which also gives the keyboard focus on a computer); passengers carry letters; the WC and both ends of the aisle are searched like any seat and the bolt is heard nearby; the dark keeps a faint outline of the carriage; the end screen names the false passengers on a clean panel.
Measured on toy 2, 20 runs each: informed player 16 wins; sensible uninformed player 13; ignores the dark 0; camps in the WC 0; WC entered unseen 1; stands at the front door 8; idle, mashing, holding, random 0 of 8 (lost in 18-24 s). Winning runs 65-118 s over 3-6 tunnels. 80 fuzzed runs: no invariant broken, no page errors. Page on tall phone, short phone and desktop sizes: 60 fps, no errors. Published file fingerprint equals the tested build.
Not checkable by me: sound, real phone speed, and whether the doing is fun.

## 2026-12-04 — The Night Train approved as the next game
- Thomas after the grey toy: "Ja dit moet het spel worden." Concept approved. Build starts in `games/night-train/`: chapter one, one carriage, the toy's rules unchanged, drawn with the HD pixel engine.

## 2026-12-04 — The Night Train, chapter one: how the real game was built
- **Rules: exactly those of grey toy 2** (the one Thomas approved by playing). `games/night-train/game.js` is the toy's logic with the drawing taken out; added only what cannot change a result: a nine-hundredth of a second of hit-stop on a grab, a heartbeat, a small music-box tune that sinks an octave as the tunnel nears, and a line of story on each searched case.
- **View: the carriage from above, people upright** (as the toy was played), drawn with the HD pixel engine at 360 wide. Warm lamp rings inside; outside the night country scrolls past in the two margins (ballast, fields, a lane, a stream, mist banks, telegraph wires).
- **The countdown became a painted picture.** The grey rail strip is now a small side view along the top: moon, hills, mist, the train with its lit windows, and each tunnel as a hill with a bore that comes to meet the train at eleven pixels a second. Why: next to Night Ferry the first build lacked the painted night that Thomas calls our look (he said the same of Tanglefoot look 1), and the countdown is the heart of the game, so that is where the picture goes. In a tunnel your carriage's windows go dark inside the bore.
- **The dark: no lamp in your hand.** They cannot see you in a tunnel, so a lantern would contradict the rule. Instead you see a few steps around you in drained blue (every colour ramp has a cold twin), furniture shows faintly, people beyond your sight do not show at all, risen ones show as two pale eyes within 130 px (red within 60), and a passing tunnel lamp shows everything for a tenth of a second. This is the same information as the toy's black overlay, hole and strobe.
- **Eleven passengers with faces instead of letters**, shuffled every run so the false ones are never the same people. Seated they blink; risen they have hollow eyes and never turn their faces away.
- **You:** a cap, a red scarf, a pale shirt; four directions. **Story hook:** "She never got off this train" on the start screen, her ribbon in the third case; the win text points at the next carriage. Chapter two is where the story continues; nothing of it is built.
- **Drawn positions that differ from the rules by a few pixels, on purpose:** seated people are drawn 12 px up so they sit on the bench; you are never drawn standing on a bench (clamped 5 px); once bolted in the cubicle you are drawn a step back from the door.
- **Measured on the final code** (60 fps, 4 ms a frame against Tanglefoot's 4.6; no page errors on 390 x 844, 360 x 640 and 1280 x 800): idle, spam, hold and random lose 8 of 8 (the quickest after 18 s, 26 s on average); ignoring the dark loses 20 of 20; camping in the cubicle 20 of 20; cubicle unseen 19 of 20. Over 120 seatings each: the informed player wins 88, the sensible uninformed one 86, "be seen in the middle, then stand at the front door" 90. Winning runs take 62-120 s over 3-6 tunnels.
- **Correction to what I told Thomas about toy 2.** I reported informed 16, uninformed 13, front door 8 of 20. Those 20 seatings were too few: over 120 seatings the same toy gives 87, 82 and 68. So the three sensible ways of playing all win about seven runs in ten, and my test players cannot show that knowing who is false helps. Not changed (he approved these rules by playing); it is the first thing to design for in chapter two.

## 2026-12-04 — The Night Train: a close-up view that follows you
- **Thomas after the first build:** "I want more of a close up so that the map feels bigger."
- **Decision: the carriage is drawn 2.5 times larger and the screen is a window that follows you.** On a phone you now see about five of the eight bays and the aisle with the seats beside it; the window seats, the luggage and the night outside come into view when you step into a bay. People are about 32 x 68 pixels with real faces instead of 16 x 28.
- **Redrawn, not enlarged.** Enlarging the first build's pixels would have been the lower resolution Thomas ruled out on 23 Nov ("looks cheap"), so floor, benches, walls, cubicle, stove, luggage, the eleven passengers and you were all drawn again at the new size, one screen pixel per drawn pixel.
- **Why 2.5 and not 2 or 3:** at 2 a tall phone still shows seven of the eight bays, which barely changes the feeling; at 3 the aisle seats fall off the sides. At 2.5 the screen edge is about as far as the 130 units at which their eyes show, so eyes tend to appear as they come onto the screen.
- **Rules unchanged** (`game.js` untouched; bot test and frame cost measured again: trivial strategies lose 8 of 8, 4.4 ms a frame, 60 fps). **But the play changes without a rule changing:** you can no longer check every seat at a glance after a tunnel; to know who moved you have to walk the carriage and remember. That is more of a game and more frightening, and it is also harder. Thomas judges it by playing.
- Outside is now a strip of ground smeared by speed (at this size and 260 units a second nothing else would be readable). The end panel moved to the bottom so the open door stays visible when you win.

## 2026-12-05 — The Night Train: a pass on life and feedback
- **Thomas after the close-up build:** "Improve." No target given, so this is my reading: the picture was correct but still; things stood on the floor without weight and the big moments passed without a sign.
- **Added (drawing only; `game.js` untouched):** shadows under people, luggage and you; seated passengers breathe and their eyes follow you when you are within 110 units (all of them, so it is not a tell); you breathe when idle, reach into a case while searching and kick up dust when running; risen ones sway and reach when close; the key rises from its case; the edges of the picture redden while you are held and pulse when nerve is under 35; a DOOR arrow once you hold the key and the door is off screen; you walk through the door on a win; the view looks a little ahead of where you walk.
- **Bay numbers 1-8 on brass plates and a few things left on seats.** Reason: in the close-up you can no longer see every seat at once, so "who moved" needs something to hang a memory on ("the widow was in bay 3").
- **Deliberately not touched:** the rules. Still open from 4 Dec: knowing who is false does not measurably help my test players. That is a rules question and the next thing to work on if Thomas wants more than polish.
- Measured after the pass: trivial strategies lose 8 of 8, no page errors, 60 fps.

## 2026-12-05 — The Night Train: hiding among the passengers (a rule change)
- **Thomas:** "improve the game play." My own diagnosis of the play as it stood: in a tunnel the best move was to slip away and stand still, so half of every run was waiting; and working out who is false, the thing the game is about, did not pay (4 Dec measurement).
- **New rule: sit down among them.** Stand still on an empty seat and you take it. In a tunnel, on a bench beside a real passenger and more than 50 units from where they last saw you, you pass for a passenger: they do not grab you. One that comes close stands over you and looks for 1.6 s; keep still and it moves on, at a cost of about a fifth of your nerve (and your nerve can break). Move while it is close and it turns to you. Sit beside a false one and it has you at once (30 nerve gone, then the grab). Alone on a bench nothing changes.
- **Who gets up changed with it:** always the false one nearest to you (as before), then others at random, one more per tunnel, at most three; one always stays seated. With "the nearest four" every false one near you was already up, so any seated stranger near you was safe and the choice of neighbour meant nothing.
- **Why this and not something else:** it gives the dark a goal instead of a wait, it uses only the input we have (stand still), and it makes "who changed seats" the knowledge you live by. Considered and left out: throwing things to lure them (needs a second input on a phone), searching in the dark (blurs light for searching, dark for surviving), tap-to-mark suspects (worth doing next if he likes this).
- **Measured, 120 seatings each:** knows who is false and sits beside real ones 118; sits only beside people it has not seen change seats 105; sits beside anyone 93; never sits (plays the old way) 86. Ignoring the dark 0 of 20, camping in the cubicle 0 of 20; idle, spam, hold, random 0 of 8. So knowing them now pays, in steps. The game is also easier than before for anyone who hides (the old way was about 70 in 100); a person is clumsier than these test players, so I left it.
- **Not approved by play yet.** The rules Thomas approved on 4 Dec are changed here on his request to improve the play; his verdict after playing decides whether this stays.

## 2026-12-05 — The Night Train: art review and a lighting pass
- **Thomas:** "Review the game and improve the art."
- **Review (four fresh pictures of the close-up, judged assuming failure).** The main fault: every bay was lit alike, so the screen was one flat warm-brown field with a red stripe and green bars. A tidy room, not a night train, and nothing like Night Ferry's dark blue night with small warm lights. Smaller faults: black slabs either side of the door, seated people reading as standing in front of the bench, the lit ground outside looking like static.
- **Changed:** the carriage is one shade dimmer and the lamp pools are smaller (clean rings to 98 px instead of 145), so the aisle glows and the window seats sit in gloom; cold moonlight falls through the windows on the moon's side in slanted panes across seats and floor (the same colour ramps in their cold twins, no blend modes); the black slabs became dark wooden cupboard tops; seated people cast a shadow on the bench back and have a seat edge under the knees; the window light on the ground outside is cut back.
- **Caught on the way:** in the first try the moonlight turned faces blue, which made ordinary passengers look like the risen ones. People now keep their own colours in moonlight, one step brighter.
- **Not changed, and why:** the characters stay blocky (a redraw of eleven people is a job of its own and was not the main fault); the left side has no moonlight on purpose (one moon, one side).
- Rules untouched in this pass. Bot test passes (trivial strategies lose 8 of 8); 4.4 to 4.8 ms a frame.

## 2026-12-05 — The Night Train: characters redrawn in detail and animated properly
- **Thomas:** "can you make the characters art more profesional and more moving animation. do research on how to improve". Research and sources: `logs/research-log.md`, same date.
- **Walk:** four frames (contact, passing, contact, passing) for you and for the ones that get up; body one step higher in the passing frames; arms swing against the legs; in side view the back foot leaves the floor. Step rate lowered to fit the stride (it was 11 steps a second running; now 7), so feet slide less.
- **Something that lags:** the end of your scarf trails the step. You blink; held, you shake.
- **Idle habits so the seated are not all alike:** everybody breathes, blinks and glances about; two doze (head sinks and lifts); the boy swings his legs. The face itself is never deformed.
- **Drawing:** rounded shoulders, a darker inner line between arm and body and at the cuff, costume details that tell people apart at a glance (the nun's cross, the officer's epaulettes, ties, the boy's sailor collar, a sash, a belt).
- **Not done:** side and back views for the passengers (the risen still face you while they walk; that is deliberate and cheaper), and a proper turn-around when you change direction.
- Drawing only; rules untouched. Bot test passes.

## 2026-12-05 — The Night Train: the "wow" pass
- **Thomas:** "it still can be a lot better, take it to the next level, give it the wow facor". My reading: the passes so far made it correct; none of them gave a moment you would show somebody. So this pass is about moments and about the first second.
- **A painted start screen.** The train crossing a viaduct under a great moon: three ranges of hills sliding by at their own speeds, mist between them, every carriage window lit, the engine's lamp and smoke, the moon broken on the river. This is the Night Ferry kind of picture that the top-down carriage can never be, and it is the first thing a player or a clip viewer sees.
- **The dark arrives.** Entering a tunnel no longer flickers: the darkness comes down the carriage from the front in half a second, lamp after lamp going out, and the light returns the same way.
- **Light that moves.** The moonlight on the seats is broken by trees passing outside, so the panes come and go down the carriage. Standing figures throw a shadow away from the nearest lamp, and it swings round as you walk past. Dust drifts in the lamplight and the moonlight. The corners of the picture are a step darker.
- **Their eyes glow** (a dim ring round each).
- All of it is drawing; the rules are untouched. Bot test passes; 4.3 to 4.5 ms a frame; 60 fps; no errors on three screen sizes.
- **Honest limit:** I judged all of this from still pictures. The sweep of the dark, the moving moonlight and the swinging shadows are things of motion, and whether they land is for Thomas to see.

## 2026-12-05 — The Night Train: the drawings themselves redone
- **Thomas:** "would you call this next level, its still the same art ... i want better art, more detail, needs to be very good art". He was right. The two passes before this changed lighting, motion and the title; the figures were still boxes with a face on.
- **Characters are now built as figures, not boxes** (`tube`, `head`, `face` in `pixel.js`): limbs are tapering tubes shaded across their width as cylinders lit from the upper right, with an elbow; torsos have sloped shoulders and shading across the chest; heads have a skull-and-jaw outline instead of an oval; faces have whites, iris and an upper lid, brows, a nose with a shadow and a glint, lips, a blush on some; skirts are bells with folds that swing; coats have lapels over a shirt front, a closing line, pocket flaps; hands have a thumb; shoes a sole and a toe-cap glint.
- **You** got rolled sleeves, braces, a belt with a buckle, boots, a knotted scarf whose tail streams behind when you run, a cap with seams; in profile the legs angle with the stride.
- **The risen** have sunken cheeks and teeth in the open mouth.
- **Surroundings, a first step:** quilted and buttoned bench backs, a carpet with a diamond border and nested medallions, floorboards of slightly different tones.
- **Caught while checking enlargements:** in profile the face was on the shadow side and went grey (lifted one step); a speckle pattern in the hair read as dithering (replaced by strands).
- **Limits, said plainly to Thomas:** everything is drawn by code I write, checked by looking at enlargements. That is slower and less sure than a pixel artist's hand; passengers still have only a front view; the walls, windows, luggage and lamps have not had the same treatment yet. If this is still short of "very good", the honest alternatives are a human pixel artist or a licensed character pack, and both cost money, which is his decision.
- Rules untouched. Bot test passes; 4.4 to 5.5 ms a frame.

## 2026-12-05 — The Night Train: a tell to spot, and marks to keep
- **Thomas:** "imrpove the gameplay further". My diagnosis: the light phase was still a chore between tunnels (walk, stand by a case) and the only way to learn who is false was to wait for them to change seats.
- **A tell.** Real passengers breathe and blink (two doze, the boy swings his legs). The false ones sit perfectly still; only their eyes follow you, like everyone's. Watching one person for a few seconds now tells you something, and those seconds come out of the time you have for the luggage: looking or searching is the new choice in the light. The close-up view finally earns its keep.
- **Marks.** A short tap (or click) on a seated passenger puts a red cross over them, and a second tap takes it off. It is the player's own note; it does nothing in the rules and it stays with the person when they change seats. Taught after the first tunnel.
- **Teaching:** after a lost run the panel says "TIP: REAL PASSENGERS BREATHE", so the tell is not a secret you can miss for ever.
- **Not measured:** what the tell does to win rates. My test players either know everything or look at nothing, so they cannot tell me; an attentive person should now be able to play close to the 118 of 120 of the all-knowing player. That may make the game too easy for sharp players; Thomas's play decides.
- Checked: bot test passes (trivial strategies lose 8 of 8); a 90 ms tap marks and unmarks on a touch screen and does not move you; a tap shorter than one frame may be missed.

## 2026-12-05 — The Night Train: smoothing the play that is there, and an error hunt
- **Thomas:** "I mean make the present gameplay better, more smooth en find errors". I had read "improve the gameplay" as "add to it" twice. This pass adds nothing.
- **Errors found and fixed:** (1) a tap shorter than one frame did not mark a passenger: marking now listens to the pointer's own release, so any tap counts; (2) the tap that starts or restarts a run could mark whoever was under the finger: taps are ignored for half a second after it; (3) sitting made you jump up to 25 pixels onto the seat and back: you now ease on and off; (4) nothing told you that a bench with nobody beside you does not hide you: there is a line for it now.
- **Smoother controls:** pushing sideways against the end of a bench slides you to the nearest way into a bay (before, you stuck there); pushing up or down against a bench walks you out to the aisle; the thumb stick follows a finger that strays past its edge, so turning back answers at once; walking and running no longer flutter at the edge of the inner ring; the spot that counts as a seat is a little larger (13 units, was 10).
- **Less work per frame:** the ground outside is only filled where it can show.
- **How I hunted:** forty runs of wild random input and ninety runs of three test players with the rules checked on every frame (position inside the carriage, nobody on two seats, hidden only with cause, no numbers gone bad): no violations. A scripted run in the real mode with drags and taps (corner help, leaving a bay, turning, sitting hidden through a whole tunnel, standing up): no page errors, 60 frames a second. Bot test passes; trivial strategies lose 8 of 8; ignoring the dark and camping lose 20 of 20.
- **Not covered:** a real phone and a real thumb. These are the two places where "smooth" is decided.

## 2026-12-05 — An introduction for new chats, and a new rule from Thomas
- `docs/start-here.md` written (and copied to the Project as `claude/start-here.md`): how to read Thomas, where things are, the loop for every change, the helper scripts (now in `tools/dev/`), how The Night Train is built, what I cannot check, and what waits for him.
- **Rule from Thomas, 5 Dec:** he approves an idea before it is worked out. Added to `CLAUDE.md`. Consequence today: the next horror idea (a sinking ferry where the thing only follows the water you let in) is described to him and **not** built. I had started preparing a grey toy; nothing of it was written.
- Web check for that idea, done after thinking it up: sinking-ship horror exists on PC (Under: Depths of Fear; Watertight on Steam; Still Wakes the Deep), and Barotrauma is a 2D PC co-op simulation with flooding compartments, doors and monsters. No phone game found that is built on the monster following only the water you let in.

## 2026-12-05 — One place for the art style
- Thomas asked how other chats know which art style to use. Honest answer: `CLAUDE.md` said it in one paragraph, but `docs/visual-standard.md` still described the older Outrun the Flock look and recommended dithering, which he rejected on 23 Nov, and the Project description still says 90 x 160 with 16 colours. A new chat could have picked the wrong one.
- `docs/visual-standard.md` rewritten as the single description of the style (HD pixel art with painted mood, how the engine makes it, what is forbidden, how to check). `CLAUDE.md` and `docs/start-here.md` point to it. Copied to the Project. The Project description itself can only be changed by Thomas.
- Thin Ice: chosen by Thomas from four ideas for a grey toy. Web check done; the toy is not built yet (he interrupted with this question).

## 2026-12-05 (02:04) — Floor Thirteen: chosen by Thomas, grey toy built
- **Thomas:** "greate a new horror game idea". Pitched three in a few lines each, as the 5 Dec rule asks (Mirror Flat, Floor Thirteen, The Lamp), recommended Mirror Flat. He pasted Floor Thirteen back with "yes".
- **The idea:** night porter driving an old hotel lift drawn as a tall shaft (portrait fits it). Drag up or down to drive, let go to brake, it takes about a floor to stop. The call board at the top shows which floors rang; the corridor lamps show who really stands there. A real guest rings and stands in a lit corridor; one caller rings from a dark corridor. Tap to open the gate only when board and lamp agree. Six guests before dawn, then back to the lobby.
- **Grey toy** `games/toy-thirteen/` (plain shapes, one shaft, 13 stops): lose by opening for it, by standing level with its gate for 2.2 s (it opens the gate itself), by two guests walking off (22 s patience each), or by dawn (170 s). It only starts ringing after the first guest is served, so the first trip teaches the controls. Between calls it climbs to within two floors of the car, so you cannot park. A stopped car that is not level gets a nudge hint; a nearly level car snaps to the floor.
- **Measured (8 runs each, seeds 1–8):** idle, spam, hold and random all lose at 31.5 s (two walk-offs); the intended player, which knows the lamps, wins 8 of 8 in 41–47 s; a newcomer who answers the nearest bell regardless of the lamp loses 8 of 8 within 8–13 s. So the tell decides the game, and the trivial inputs cannot drive. A full-throttle driver who still brakes by the numbers also wins 8 of 8: overshoot punishes a thumb, not a formula.
- **Checked:** no page errors on 390x844, 360x640 and 1280x800; a real touch drag climbs and brakes; screenshots enlarged (`tools/dev/ft_check.py`, pictures in `/home/claude/shots/ft/`). Published as a new private page (slug `3441c0ed-81ac-400f-94aa-ec0ab2d4215c`, sha256 of index.html checked against the file tested).
- **Not checked:** sound, a real phone, and whether reading the lamps is too easy for a person (my honest risk: the lamp rule may make it a chore once learned; a later wrinkle such as the thing learning to light its lamp would need his approval).
- **Process note:** the Project creative log shows Thomas choosing Hearsay (02:06) and Black Box (02:10) in parallel chats, and Thin Ice was chosen earlier and never built. Four ideas against a limit of two toys in flight; flagged to him.
## 2026-12-05 (02:06) — Hearsay chosen; worked out before the toy
- **Thomas:** "greate a new horror game idea" → "more ideas" → "more" → quoted Hearsay: "yes" → "improve".
- Three rounds, sixteen ideas. He picked Hearsay (a village in winter; the thing takes whoever sleeps alone; you move people into each other's houses; feuds; seven nights). Logged in the Project creative log and the taste log.
- "improve" read as: work the idea out properly first (nothing is built yet, so it cannot mean polish). Rule set sent to him before building:
  12 villagers, 10 houses of two beds, 7 nights; day clock ~15 s; tap villager then tap house; outside at nightfall = taken; alone at night = taken; paired = safe;
  feuds from the start plus quarrels after sharing a roof; morning hearsay names the taken and the new feuds; win = 6 of 12 alive at the seventh dawn.
- Risk said plainly: it is a matching puzzle; random-feeling feuds = unfair, too few = solved by night two. The toy exists to find that balance. No web check yet; done after the toy (see research log).

## 2026-12-05 (02:20) — Hearsay grey toy built and published
- `games/toy-hearsay/`: 12 villagers (letters), 10 houses of two beds, seven nights. Day clock 18 s on night 1 down to 12 s on night 7; night 5.5 s; morning hearsay 4.2 s (tap to skip). Tap a villager, tap a house: they walk there (95 units/s). At dusk everyone alone or outside is taken, one by one. Three feuds at the start; every dawn 1,2,2,3,3,4,4 of the sharing pairs quarrel: one storms out, the pair becomes a feud. A feuding or full house turns the walker away at the door. Win: 6 of 12 at the seventh dawn; lost at once when fewer than 6 remain.
- **Measured (8 seeds each unless said):** idle, spam, hold and random all lose (idle lasts 3 nights). An all-knowing planner who re-pairs everyone each day wins 8 of 8 with 12 alive, even at 2.3 s per move (16 seeds: 3 end with 8 alive, 10 with 10, 3 with 12). A planner who only pairs the loose people and never breaks a good pair ends with 10 or 8 of 12 (24 seeds) because a quarrel leaves exactly two loose people who hate each other: the skill of the game is seeing that a good pair has to be split and swapped. Speed only matters if you move everyone: a full re-shuffle at 0.6 s per tap lost every run before I made the planner keep pairs where they are.
- **What this says:** a perfect player never loses anyone, so dread has to come from the human's mistakes and from reading the feud lines under the clock. Whether that is tense or a chore is what Thomas's play decides. If it is too easy for him: more quarrels per night, fewer beds, or a NEED of 8.
- Bugs found by the test players before publishing: a house tap landed on the villager inside it (selected them instead of sending); a walker crossing a house intercepted the tap; the first tap of a day was lost after the morning skip. All fixed; the top strip overlapped on a 360-wide screen, fixed.
- Published as its own artifact page (slug `6dae79c1-5e6d-40bb-b4fd-e3796991e9e5`), sha256 of `index.html` checked against the tested bundle. No errors on 390x844, 360x640, 1280x800.
- Bot test needs `--max-seconds 220` (a full run is ~147 s).
- **Not checked:** sound, a real phone, and whether it is fun.
- Web check (done after building, as the rules say): see research log.
## 2026-12-05 — Thin Ice: grey toy 1
**Approval:** the sinking-ferry idea was put to Thomas first and he said no. Of four other ideas he picked Thin Ice for a toy. Built only after that.
**What the toy is:** a lake 1800 long seen from above, a different one every run; you start on the bottom shore and must reach the hut on the far shore. Plain shapes.
**Rules (my choices, all open to his play):**
- It hears steps on the ice and swims to where you will be when it has got there and come up: it works out your speed from your last two steps. A red ring shows the place for 0.8 s, then the ice bursts. Walking or running in a straight line always ends in the ring.
- After coming up it is deaf for 2.2 s. That is the time to run.
- A stamp (tap; a second finger works while the thumb steers; space on a keyboard) sends it straight to that spot, and a quiet walk does not turn it. The stamp can be used again after 6 s. Before this wait was added, stamping the moment it could hear again made the crossing risk-free, so I added it.
- A light push walks (42 a second, exact, heard within 130). A full push runs (88, heard anywhere, and on bare ice you slide before stopping).
- Every strike leaves a hole you cannot cross and cracked ice round it. Thin ice (natural patches and the cracked rings) carries a walk; a run or a stamp breaks it. Snow gives grip, muffles steps and hides the shadow. Rocks are solid ground. Warmth runs out after 50 s.
- When it hears nothing it follows faint steps slowly, and after 3.5 s of real silence it tries a place near where it last heard you.
**Two errors found by the test players and fixed before publishing:** a hole at the bank could push you off the lake; the prediction aimed far too far ahead of a runner when it was already close, so a straight runner was not caught.
**Measured (test players that play perfectly except for the stated weakness; 120 lakes each, two families of seeds):**
| Player | Wins of 120 | Typical time |
|---|---|---|
| Walks, runs only while it is deaf, stamps; reacts at once | 120 | 32 s |
| Same, sees the ring after 0.25 s | 120 | 34 s |
| Same, sees the ring after 0.4 s | 107 | 34 s |
| Runs all the time, never stamps, 0.25 s | 92 | 29 s |
| Runs all the time, never stamps, 0.4 s | 1 | |
| Never stamps, runs only while it is deaf | 117 | 42 s |
| Only ever walks | 50 | 49 s (the cold takes the rest) |
Blind players (straight walk, straight run, fixed zigzag, run and stamp, random input) and the four simple strategies: 0 wins of 40 each. Official bot test passes.
**What this does and does not say:** the rules hold and there is a slope from careful to reckless. It says nothing about fun. Real people hesitate, misjudge the stick and take detours, so they will do worse than these numbers; by how much I do not know. Not checked: sound, a real phone, how the slide feels under a thumb.
**How it could grow into a story game (his requirement):** the crossing is chapter one. Later chapters are other crossings with other ice (a river with a current, spring thaw, pulling a sledge, bringing someone back), and the story is what lives in the lake and why the village on the far shore keeps a light burning.
**Published** as its own artifact page (slug 240834a3-2b6a-4389-8e84-1affecbd7d48); the bundle's sha256 was checked against the tested file.

## 2026-12-05 (11:16) — Hearsay toy: "review and imrpove"
- Read as his standing meaning of "improve": make what is there smoother and find the errors; no new mechanics. Plus a review (the four questions, and the web check that was still owed). Nothing in the rules changed; the numbers are the same as at 02:20.
- **Checked first:** real taps through the browser's own pointer on 390x844, 360x640, 412x915 and a letterboxed 1280x800: select and send work on all four. Random-tap fuzz, 12 runs of ~90 sends each with the rules checked every frame (two to a house, nobody home and outside at once, no feuding pair under one roof, no walker without a path, nobody off screen): no faults, no page errors.
- **Found and fixed:** (1) two people turned away at the same door stood exactly on top of each other, so one could not be seen or tapped: outsiders now step 26 px aside per extra person; (2) walkers cut straight through other houses: they now walk the lanes under the houses and the two corridors between the columns (walk speed 95 → 110 to pay for the longer way; a re-sent walker re-routes from wherever it is); (3) no sign that a tap skips the morning: "TAP TO GO ON" after 0.6 s; (4) "NIGHT 1 OF 7" was shown during the day: now DAY n OF 7 / NIGHT n OF 7 / DAWN n; (5) on a tall phone the village sat against the top with an empty band below: it now sits up to 90 px lower, centred; (6) the twelve were letters only: the circles keep the letter, the hearsay and the end screen use names (ANNA, BRAM, COR, DIRK, ELS, FENNA, GERRIT, HENDRIK, JAN, KLAAS, LOTTE, MARTA), long lines wrap; (7) the storm-out line wrapped to two lines: shortened; (8) the bottom house had no lane drawn; (9) start overlay darker so the houses do not show through the text.
- **Measured again after the lanes (16 seeds per pace):** a planner who re-pairs everyone wins 16/16 with 12 alive at 0.1 s and 0.5 s per tap; at 0.75 s per tap 15 end with 12 and 1 with 10; at 1.2 s per tap (2.3 s per move) 1x12, 10x10, 5x8. So the longer walk costs the slow player about one pair more than before; the clock still never beats a planner who sees the swaps. Idle, spam, hold, random lose 8/8 each. Bot test needs `--max-seconds 220`.
- **Review against the four questions (my honest view, for him to weigh):** 1. The doing: tapping people into houses is calm, not visceral; in the first ten seconds you are reading letters, lines and a list. Weak on "doing", strong on "deciding". 2. Stays fun: yes as a puzzle, because the feud web grows and a quarrel always forces a swap chain; but a careful player never loses anybody, and dread needs loss. 3. Real game: you are nobody yet (no name, no reason), the names at stake help, the ending pays off; it can grow (more villages, who in the village knows). 4. Ours: web check done (research log): nothing found with "pair them or the thing takes the lonely one" on a phone; nearest are Werewolf-likes where you vote, and a village card game where exposed buildings get destroyed.
- **If he wants it harder (needs his yes, these are rule changes):** more quarrels per night; nine houses instead of ten so somebody must always be squeezed; needing 8 of 12; or the thing taking one paired house a night when nobody was alone (a knock on a door with two inside), so a perfect night is never safe.
- Republished to the same slug (version 1796466412-9042), sha256 checked. Not checked: sound, a real phone in hand, fun.

## 2026-12-05 (11:16) — Floor Thirteen: review pass on "review and improve"
- **Thomas:** "review and imrpove" (sent to several chats at once). Read as on 5 Dec: smoother and fewer errors, no new rules. Nothing was added to the rules; the fixes below are feel, teaching and bugs.
- **Errors found and fixed:** (1) a tap shorter than one frame did not open the gate (the same bug Night Train had on marking): taps now use the input layer's latch; (2) the tap that starts or restarts a run could open the gate at the lobby: taps are ignored for half a second after a start; (3) a stale message (e.g. "GOOD NIGHT. 5 TO GO", 2.4 s) could hide "IT IS AT THE GATE. DRIVE ON" for the whole 2.2 s window: that warning now outranks every other line; (4) its first bell could ring at the car's own floor, so the first lesson was a death with the teaching line still on screen: the first bell is never at your floor (later ones can be); (5) the lever was dead for 0.6 s after every gate: driving on now shuts the gate at once.
- **Smoother:** the lever follows a thumb that strays past its end, so pulling back reverses within about 70 px instead of the whole way back (measured with real touch events: full up, 80 px back, lever reads down); easing the thumb back no longer snaps the speed down in one frame, the car eases down at the brake's rate; pulling against the motion brakes harder than letting go; the first guest waits 32 s instead of 22 while you learn the lever (later guests 22 s as before); the rider's floor glows yellow in the number column; a specific tip after "it opened the gate itself".
- **Measured:** bot test passes (idle, spam, hold, random lose 8 of 8; intended wins 8 of 8). 120 seeds per player with the rules checked on every frame (`tools/dev/ft_wild.py`, seeds 1–60 and 500010–500069): intended 120/120 won in 41–49 s; rough (full lever, brakes by the numbers) 120/120; naive (answers the nearest bell, lamp or no lamp) 0/120, dead within 7–24 s; wild random thumb 0/120, never aligned a tap, lost to two walk-offs; 0 rule violations in 480 runs (car inside the shaft, speed within limit, never two guests on a floor, it never on a guest's floor or the rider's destination). Real touch on 390x844 and 360x640 (`tools/dev/ft_check.py`): 9 of 9 checks pass on both. Keyboard on a desktop window: Enter start does not open the gate, arrows drive, Space opens only when level.
- **Web check ("is it ours"), done now:** the night-shift hotel lift operator as a horror premise exists twice on PC this year: The Ardmore: Last Shift (Steam, Dead Frame Interactive, release TBA, first-person, six nights, a journal of rules from the previous operator) and After Hours Elevator Operator (itch.io, Windows, text-based, rule-reading, nine days old). Both are about reading rules; neither is about driving the lift by hand or a lamp-versus-board tell, and neither is on phones. Told Thomas plainly. The premise is in the air, which proves appeal and costs some "ours"; the act is ours as far as I found.
- **Not checked:** sound, a real phone, and whether the lamp rule stays interesting once learned (my standing doubt).
## 2026-12-05 (11:29) — Hearsay toy: the knock, built on Thomas's "build"
- After the review (11:16) I proposed four ways to make a perfect night unsafe and picked one. Thomas: "build" (one word; in another chat that morning he was told "say build and I'll start", so the word is his yes). Read as: build my pick. If he meant the full game in the house style he will say so; the rule goes in there anyway.
- **The rule as built** (a decision, not a dice roll): the thing comes out of the forest at the top of the village. On a night when nobody is alone it knocks at the occupied house nearest the forest (top row first, middle column first, then left before right). A pair who have slept under one roof before keep still and it passes; a pair on their first night together open the door and one of them, at random, is gone. The four pairs who start together count as old pairs. A candle in the window marks an old pair. By day, when everybody is paired, a dashed outline shows the house the knock would go to, grey for an old pair, red for a new one, and the top strip says which. At night: "KNOCK KNOCK" at that door; the morning hearsay says who kept still or who opened.
- **Why this shape:** a knock that always takes someone makes 12 - 7 = 5 < 6 and the game unwinnable; a random knock is unfair. This one is fully in the player's hands (keep an old pair at the edge) and still bites: quarrels break old pairs, every storm-out makes a new pair that must be kept away from the forest, and swapping pairs costs moves under the clock. A night with no old pair left is the one night it takes someone whatever you do.
- **Measured (16 seeds per player):** a planner who manages the edge keeps 12 of 12 at 0.1 s and 0.5 s per tap. At 0.75 s per tap (1.5 s per move): 6x12, 8x10, 2x8, all won. At 1.2 s per tap (2.4 s per move): 12 of 16 won, 3x10, 3x8, 1x7, 5x6, lost 4 with 4 or 5 left: these lose to the clock late in the week (5-6 moves on a 12-14 s day), never to a refusal. Before the knock the same slow player won 16 of 16 with 8-12 alive, so the knock roughly doubles the moves on a bad day and that is where the pressure now is. Idle, spam, hold, random lose 8 of 8. Fuzz, 12 runs of ~90 random sends with the rules checked every frame: no faults.
- **Planner lessons (test player, not rules):** a pair walking into a house whose occupants have not been sent out yet gets "NO ROOM"; the planner now sends leavers before arrivers, gives the displaced new pair the empty house farthest from the forest, and breaks a two-way swap by using an empty house. A first version put the displaced pair in an empty house nearer the forest than the guard and lost people to its own knock.
- **Pictures checked enlarged:** forest band with the path, candle windows, dashed target in grey and red, the knock at night, the hearsay lines for both outcomes, the deeper forest on a tall phone (the empty band above the village is now trees).
- Republished to the same slug (version 1796467459-3a13), sha256 checked. Not checked: sound, a real phone in hand, fun.
- **If he finds it too tight late in the week:** day length is `19 - night` seconds; `20 - night` or a flat 16 would be the first dial. Not changed without his word.
## 2026-12-05 (11:16) — Black Box: chosen by Thomas at 02:10, grey toy built on "build"
- **Thomas:** "greate a new horror game idea" → "more" three times (four rounds, eighteen ideas, see the taste log) → pasted the Black Box card back: "yes". I sent the rules I would toy (aisle up the screen, signs on their own timers, it moves only in the dark and sits still in any lit row, a lit row is safe, smoke from the tail, stand still at the cockpit door) with two doubts (the loop could feel like a crosswalk; a thing that moves only in the dark is the Weeping Angels / SCP-173 idea). He answered "build" at 11:16.
- **Grey toy** `games/toy-blackbox/` (plain shapes, 16 rows on one screen, 8–16 s a run): each row's seatbelt sign is on for 2–4 s and off for 3–6 s on its own clock, with a 0.7 s flicker before it goes out; about 40% of rows are lit at any moment. It starts in rows 3–6 in a lit row (2.5 s), moves only while its row is dark, towards you, at 110 against your 80, and takes 0.8 s to get up when its light goes. The moment it enters a lit row it sits down in a seat in plain view, so it cannot cross a lit row unseen; in a lit row you cannot be caught; in a dark row it has you when it reaches you. Smoke rises from the tail at 18/s (reaches the tail row after 9 s, the door after 36 s). The door opens after 2 s standing still in row 1.
- **One rule of mine beyond what he read, flagged to him:** a sign over it holds at most 1.6 s once it sits (`HOLD`). Without it, it sits in light most of the time (it stops at every lit row for that row's whole remaining time) and a straight walk past it is free; the first measurement had a straight walker winning 32 of 32. With HOLD the pass is a short window and the chase behind you is real. It is a timer, not a new act, but it is not in the lines he approved.
- **Measured (48 seeds; `tools/dev/bb.py`, every frame checked against the rules):** idle, spam, hold and random inputs lose every run (smoke or caught in the tail). A straight walker who only stops at the door wins 16 of 48 (passes it by luck while it sits). A player who sees only what a person sees and reasons "it cannot have crossed a row that stayed lit" wins 37 of 48 in 8–15 s. An all-knowing player (knows where it is in the dark and how long every sign has left) also wins 37 of 48 in 11–16 s: the losses are cabins where no row near you is lit when it comes, which no skill fixes (about 1 run in 8 is decided by the lights, my estimate from the losses). Slower walking (60) or a brighter cabin (47% lit) blur the split between walker and reader, so they were not kept. Official `tools/bot_test.py`: no errors, trivial inputs 0 of 8, intended 8 of 8.
- **Checked:** no page errors on 390x844, 360x640, 1280x800; a real touch drag (Chrome's own touch input) walks you forward on both phone sizes (`tools/dev/bbsite.py`); pictures at the staged moments enlarged (`tools/dev/bbshot.py`, `/home/claude/shots/bb/`): it sits visibly in a lit row, dark rows show nothing, the reveal line fires, the end card rings where it was.
- **Published** as its own private page, slug `0bbb748c-6ee8-4d7b-9875-88e33af05362` (two files: index.html + phaser.min.js); sha256 of index.html checked against the tested bundle (197aef50…).
- **Not checked:** sound, a real phone, fun. **Honest weaknesses:** one beat (see it, pass it, run) and a run of 8–16 s is short; roughly one run in eight is lost to the light pattern, not to a mistake; the walker still survives 1 in 3 by luck. If he likes the beat, the ideas I would put to him before building: a call button that lights one row of your choosing (so the player makes the wall instead of waiting for one), a longer cabin with a following camera, or a second thing behind you. None built.
- **Process note:** this is the fourth toy waiting for him (Thin Ice, Hearsay, Floor Thirteen, Black Box) against the two-in-flight limit. He said "build" knowing the count was flagged; he prunes.

## 2026-12-05 (11:31) — Floor Thirteen: from toy to game ("build")
- **Thomas:** "build", with the reviewed toy open beside the chat. Read as approval of the toy and the order to build chapter one, as with The Night Train. Said so at the top of the work. The toy keeps its own page; the game is a new page (slug `ebf4fb1f-1c90-4d35-a22c-7b602ac114b2`).
- **Rules:** `games/floor-thirteen/game.js` is the toy's `game.js` with the plain-shape drawing removed and the picture handed to `pixel.js`; every number, the test players and the API are unchanged. Three messages were shortened to fit the pixel font's plates (text only).
- **The picture (`pixel.js`, the studio's ramp-and-shade engine):** the hotel cut open like a doll's house at the rules' own scale (40 px a floor): twelve corridors and the lobby on the left, each with wallpaper (three papers, a sparse motif), dado and wainscot, a carpet with a gold border, a numbered room door, a framed picture, a sconce, now and then a plant; the shaft in the middle with guide rails, a pulley, the cable, a counterweight that slides the other way, and the cage: a wooden cabin with a brass rail, a floor dial with a needle, its own lamp, a brass quadrant lever that leans with the throttle, and bar gates that slide open (the cage's and the landing's); the brass floor plates and the bells on the right, then windows on the night with curtains and the moon in one of them. The lobby has a desk with a bell, a palm, a chandelier and marble. The call board is a brass-framed panel whose windows glow when a floor rings. Tall phones get the sky over the roof (it turns to dawn colours as the night runs out) and the street below.
- **Light:** a lit corridor is warm with three rings round its sconce; a dark corridor is the cold twin two steps down; the shaft is dark except round the cage's lamp, which flickers while it is at the gate and spills through the open gate into whatever corridor you stand level with, so the thing shows as a black shape against the lit wall. Its eyes are pale within 2.6 floors and red when you are level; ringed in red when the run is lost.
- **People:** a new small figure builder (`mini`, about 26 px: tubes for limbs, a shaded oval head, hats: bowler, cloche, cap, top hat, fedora, pillbox; suitcase, purse, basket, cane; a four-frame walk; breathing and blinking), eight guests in a cast, you as a bellhop in red with a hand on the lever, and the thing as a tall faceless silhouette whose arms rise as it works the gate. Guests walk into the cage when they board and down the corridor when delivered or when they give up.
- **Interface:** hints under the board while you are low in the building and over the lobby while you are high, so they never cover where you are; the rider's floor marked with a gold arrow beside its plate; a title painting of the hotel from the street, with one window that should not be there.
- **Measured:** bot test passes (trivial players 0 of 8, intended 8 of 8); 120 seeds per player with the rules checked every frame: intended 120/120, naive 0/120, wild 0/120, 0 violations; real touch on 390x844 and 360x640: 9 of 9 checks; no errors on three screen sizes; 2.5 to 3.0 ms a drawn frame against Night Train's 3.9.
- **Checked by eye, enlarged:** a lit corridor with a guest, the cage with the porter and a rider, the thing at the gate and in the dark, the board, the lobby, the title, dawn sky, both end panels.
- **Not checked:** sound, a real phone, and whether the look is at the level of Night Train in motion; the figures are small by the nature of a thirteen-storey cut-away, which is the one thing I would expect Thomas to push back on (a close-up that follows the cage, as in Night Train, is the answer if he does; it would change what you can see from afar).
## 2026-12-05 (11:52) — Hearsay toy: second "review and improve", after the knock
- Same reading as at 11:16: smoother, find errors, no new rules. No verdict from him yet; four toys now wait.
- **Checked first:** the knock's own invariants every frame (knock only when nobody is alone, at the nearest occupied house, victim from that house, never an old pair, flag right) over 48 planner runs, 12 slow runs and 12 random-tap runs: no faults; the planner was never refused at a door; every one of its 411 knocks met an old pair (so a player who reads the candle never loses to the knock; a slow one loses only to the clock). Real taps on four screen sizes still select and send.
- **Found and fixed:** (1) the end overlay let the circles behind show through the text (0.9 → 0.97); (2) a four-storm-out morning filled a panel of eleven lines that hid the bottom house: three or more storm-outs are now one line ("STORMED OUT: MARTA ON LOTTE, DIRK ON BRAM, ... NEVER AGAIN, ANY OF THEM."), nine lines at worst.
- **Smoothed:** (3) the day-one intro panel goes on your first tap (or after 14 s) instead of sitting on the bottom house for 12 s; (4) the morning list says why each person was taken: "HENDRIK (ALONE), GERRIT (OUTSIDE)", the knock victim explained by the knock line; (5) when nobody is chosen, faint feud lines are drawn from everyone who still needs a roof, so planning a day no longer needs a tap on each person; the chosen villager's lines stay clear red.
- Measured again after the changes: trivial players lose 8/8, planner wins 8/8 with 12; fuzz 12 runs, no faults. Republished to the same slug (version 1796468273-698f), sha256 checked.
- **Still my honest view:** the toy now shows its rules well; whether it is tense or homework only his minute of play says. Dials, untouched without his word: the day clock (`19 - night`), quarrels per night, NEED.
## 2026-12-05 (11:52) — Black Box: review pass on "review and imrpove"
- **Thomas:** "review and imrpove", 40 minutes after the toy went up. Read by his standing meaning: find the errors, make what is there smoother, no new rules without his yes. Four fixes, no rule changes beyond one fairness fix:
  1. **Caught while it was still getting up.** The catch test ignored the 0.8 s "getting up" delay: it could take you the instant your shared row went dark, while the hint promised a moment. Now it takes you only once it is up. This is the one change that moved the numbers: the reading player went from 37 of 48 to 92 of 96; the straight walker stayed at 1 in 3 (34 of 96). The runs it still loses are at the door (standing still in a dark door row with it loose behind) and in the tail at the start.
  2. **The first hint gave its position away.** "THAT IS IT, IN ROW n" used its live row for 5.5 s, so for two seconds after its light went out the hint named the row it had moved to in the dark. Now the hint shows only while it is visible and has not moved.
  3. **The lever follows the thumb** past its range (and sideways), so turning round mid-drag is quick instead of a 90-pixel journey. Checked with a real touch: up, straight on down without lifting, lift to stop.
  4. Hint order: "YOU ARE IN THE DARK AND IT IS LOOSE. FIND LIGHT" comes before the general tips; the counter reads ROWS TO GO and reaches 0 at the door.
- **Measured (two seed families, 48 each; every frame checked, now also: never caught while getting up, never alive inside the smoke, never a door opening from afar):** idle 0, random thumb 0 of 96, straight walker 34 of 96 (7.8 s), reading player 92 of 96 (8–14.5 s), all-knowing 91 of 96 (10–18 s). Official bot test: no errors, trivial 0 of 8, intended 8 of 8.
- **Real touch on four screens (390x844, 360x640, 412x915, 1280x800), seven checks each, all pass:** tap starts, drag up walks, lever drawn with the knob up, turning round walks back, lifting stops you, a tap after the end card plays again with a new cabin, no drag carried into the new run.
- **Review against the four questions, honestly:** (1) the doing is sayable in a sentence and the first ten seconds deliver the image (it sits, its light dies, it is sitting closer). (2) It does not yet stay fun: one pass and a chase in 8–16 s, and a player who has learnt "wait in light, pass the moment it sits, go" wins 24 of 25 against a perfect clock; a person with a thumb will do worse, but the ceiling is low. (3) It is a real game in shape (survivor, smoke, door, more cabin to come). (4) Known trope and setting; the rows-as-walls reading is ours.
- **Rule changes that would need his yes (none built), one recommended:** (a) **a call button**: tap any row to light it for 2 s, three uses a run; the player makes the wall and the reveal instead of waiting for one, and the luck of the lights becomes a decision of when to spend a light. Recommended: one tap, clip-able, turns deduction into an act. (b) Two of them, one ahead and one in the tail behind you from the start, so the chase runs the whole way. (c) It finds you only by light: in the dark you are as hidden from it as it is from you, so standing still in a dark row becomes a hiding place and a lit row a trap when it is close. Different game, deeper, riskier to read.
- Republished to the same page (slug `0bbb748c-6ee8-4d7b-9875-88e33af05362`), sha256 of index.html checked (eda10dab…). **Not checked:** sound, a real phone, fun.

## 2026-12-05 (16:16–17:40) — Hearsay, chapter one: the village drawn in the house style
- **Thomas's word:** asked by card what his "build" had meant for Hearsay (the knock only / the whole game / bin it), he chose **"The whole game, chapter one"** (16:16). So the toy is approved as a game; the rules of `games/toy-hearsay/` go into `games/hearsay/` unchanged (the knock included), and the picture is drawn with the studio's HD pixel engine in `games/hearsay/pixel.js`.
- **The picture:** a village of ten houses in the snow at the edge of a pine forest, seen from above and a little in front, so that every room is open to the eye: a snowy roof slab with icicles and a chimney, side walls, a plank floor with a rag rug, a stove, a bench, and the window in the back wall whose glass is lit when two sleep there and holds a candle for an old pair; the doorway in the low front wall. Lanes of trodden snow with prints between the houses and two corridors down to the bottom house; the forest along the top with the gap where the path comes out of the trees, mist between the back rows, deeper on a tall phone; a snow fence, two haystacks and a well in the field below on a tall phone. Twelve villagers in winter coats, scarves and caps or hoods, each with its own colours, a four-frame walk, breathing and blinking; the letter under each figure keeps the hearsay readable. Day in full colour; the last fifth of a day a shade darker; night the cold twin of every colour with the lit rooms, a fan of light out of every door onto the snow and a soft glow around the house; the taken sink into a black silhouette and go. The knock: footprints come out of the gap in the trees, down the nearer corridor and along the lane to the door in the second before it is heard, the door lights, "KNOCK KNOCK" on the lane; a pair that opens loses one, the door stays dark. By day: a dashed box on the house nearest the forest once everybody is paired (grey for an old pair, red for a new), green and red dashed boxes for the chosen villager's choices, feud lines in red (faint for everyone still without a roof, bright for the chosen one). The strip along the top is a dark plate in a wooden frame with the day, the living, the clock and a line of help in the 5x7 font; the hearsay is a panel in the same font at size 2, 27 characters a line, so its lines were shortened ("TAKEN: COR (ALONE).", "IT KNOCKED AT COR AND GERRIT'S. COR OPENED.", "STORMED OUT: JAN ON BRAM, DIRK ON HENDRIK.").
- **Faults caught by looking enlarged:** the first light pools were hard discs on the roofs (now the room, a door fan and a soft glow); the first knock trail cut straight over a roof and through a room (now along corridor and lane); the strip was 88 px tall and left the forest a thin hedge on a 640 screen (now 64 px, two rows of trees even there); start-screen lines wider than the plate; "CHAPTER ONE" off the right edge; feud lines on the title screen.
- **Measured:** bot test: idle, spam, hold, random lose 8/8, the planner wins 8/8 with 12; the knock's invariants every frame over 48 planner, 12 slow, 12 random runs: no faults; random taps at real size, 12 runs of ~90 sends: no faults; drawing in every state through four whole runs: no page errors, about 2 ms a frame in headless Chrome; real taps select and send on 390x844, 360x640, 412x915 and a letterboxed 1280x800.
- Published as its own page, slug `70f19347-a185-4e47-9f1f-afe6f0175837` ("Hearsay — chapter one"), sha256 of `index.html` checked against the tested bundle. The toy page stays as it is.
- **Not checked:** sound (unchanged from the toy), a real phone in hand, and the look beside Night Train on his screen. **Open:** final name, a clip, chapter two (what the village knows; a second village), and whether the village should have a person who is "you".
- Helpers: `tools/dev/hs_shot.py W H prefix stages` (staged pictures of chapter one), `tools/dev/c1_phone.py` (the bundle on a phone, day and night), `tools/dev/c1_check.py` (every state drawn, frame cost); the `hs_*` helpers take `HS_GAME=hearsay HS_RES=1`.
## 2026-12-05 (16:40) — Thin Ice: review pass on "review and improve"
**Reading:** his standing meaning (find errors, make it smoother, no new rules). No rule was added or removed; numbers were retuned and feedback added.

**What the review found**
1. **The red ring gave too little time for a thumb.** My first test players reacted in no time, so the table of the first version looked fine. With a person-like player (steering 0.2 s late, the ring answered 0.3 to 0.9 s late) the first version lost a third of its crossings from 0.6 s up (table below).
2. **A bug in the prediction made it worse.** It only re-aimed when it heard a step, so the ring could open up to one step late, almost on top of a quiet walker. It now keeps reckoning between steps; the ring always opens a full warning ahead.
3. **A stamp on cooldown turned the hunter into a clock.** After a strike it was so slow to find a quiet walker again (64 a second) that the next stamp was always ready first. In wins of the person-like players it came up on its own 0 times (median); it only came where it was called. Its speed after faint steps is now 100; it comes up on its own once or twice a crossing for a disciplined stamper, eight times for someone who never stamps.
4. **An unfair death:** the ice round a fresh hole was thin at once, so someone who had just got out of the ring at a run broke through a moment later. The cracks now take 1 s to spread (and are drawn spreading).
5. **Bugs:** holes could reach into a bank or lie against a rock (the new check caught it in runs of the first version); the thing could follow you under the far shore; a stamp it could not hear (while it is up) used up the 6 s wait without a word; the shadow was drawn over rocks and showed through snow at the edges; crack rings were drawn over the banks and rocks; a key press shorter than a frame was missed; the cause of a loss was not shown; a stamp on land counted as "has stamped" for the hints.
6. **Controls:** the quiet zone of the stick was 27 points of thumb travel on a 390-wide phone screen, roughly 5 mm. The stick is 40% larger (quiet zone to 35 of 56), shows QUIET or RUN beside it, and on a keyboard arrows now walk and Shift runs (it was the other way round, wrong for a game where walking is the normal pace). The tap that starts the next run can turn straight into a drag.
7. **Feedback:** nothing showed how long it stays deaf. Now a green bar under the top strip, a green arc round the hole and one round you run out together; red while it is coming up. The first two rings and bursts carry a label on the lake ("IT COMES UP HERE", "NOW RUN"). The end screen waits half a second so the strike is seen, then says why ("IT HEARD YOU RUN...", "YOUR STAMP CALLED IT...", "NEVER STAMP ON THIN ICE"...). Fastest crossing of the sitting is kept. The start screen went from fourteen lines to five plus a key to the three kinds of patch. What comes up in the hole is a ring of teeth, not a star (a star reads as a reward).

**Numbers changed (all existed before):** warning 0.8 s -> 1.2 s after a walk, a probe or a stamp (a stamp had 0.6 s), 0.9 s after a run, so running while it listens stays dangerous; its speed after faint steps 64 -> 100; thin ice holds a runner 0.3 -> 0.5 s; warmth 50 -> 55 s.

**Measured on the published file (game.js sha 4cddb3e0, bundle sha 34b7abe6), 120 lakes each (two families of 60), on a quiet machine:**
| Player | First version | Now | Typical time now |
|---|---|---|---|
| Person-like, answers the ring after 0.30 s | 118* | 120 | 37 s |
| after 0.45 s | 108* | 120 | 37 s |
| after 0.60 s | 78 | 119 | 37 s |
| after 0.75 s | 76 | 119 | 38 s |
| after 0.90 s | 76 | 107 | 38 s |
| Reacts at once, stamps, runs only while it is deaf | 120 | 120 | 33 s |
| Runs all the time, never stamps, 0.25 s | 92 | 101 | 28 s |
| Runs all the time, never stamps, 0.4 s | 1 | 61 | 28 s |
| Never stamps, runs only while it is deaf | 117 | 120 | 43 s |
| Only ever walks | 50 | 117 | 52 s (of 55) |
| Stands still until it has come up, then runs | not measured | 0 | the cold takes it |
(*three of those runs were stopped by the new, stricter check for holes in the bank, so the true figures were a little higher. The lower half of the "first version" column is the table of this morning, measured before the person-like players existed.)
Blind players, 60 lakes each, measured while other work was running: straight walk 0, straight run 0, fast weave 0, stop-and-go 0, run and stamp 0, random input 0, idle 0, hold 0, tap 0. **Slow zigzag 2** (and only 16 of 60 were caught; the cold took the rest). Official bot test passes. No rule check failed in any run; every frame of 134 whole runs was drawn without an error (`tools/dev/icedraw.py`); 32 real pointer, touch and keyboard checks pass on three screen sizes (`tools/dev/icelive.py`).

**What this does not say:** the person-like players are a model I made up, not people. They never panic, never misjudge the stick and never run onto thin ice by mistake. Whether it is fun is not measured at all. Not checked: sound, a real phone, how the slide and the larger stick feel under a thumb.

**Two things I did not change, for Thomas to decide:**
- A steady slow zigzag is rarely caught, because it only reckons from your last two steps. That is the skill the toy teaches ("do not walk in a straight line") and the cold stops the blind version, but someone who has found the rhythm is hard to catch. Making it learn a rhythm would be a new rule: his call.
- With the longer warning, running all the time became possible for quick players (61 of 120 at 0.4 s, in 28 s against 37). It is a risk for a faster time, which I think is right; if he finds running too safe, the 0.9 s after a run is the number to lower.

**A measuring lesson:** two measurements of the same file differed in one run of 720; the only difference was screenshots and other browser work running at the same time. The table above is from the quiet run.

## 2026-12-07 — Route 1 (better drawing in code): a proof sheet, old beside new
- Thomas chose "route 1" from the art research (`claude/art-research.md` in the Project): better figures by code alone, no money.
- Correction to that research: the Night Train figures are already ~68 px tall (the carriage is drawn at 2.5x), not ~30 px. Size is not the problem here; Floor Thirteen's 26 px figures still are.
- What was wrong with the old figures, seen enlarged: a box head with flat sides, the body shaded in three vertical bands (banding, no volume), sticker eyes of 5x4 px, no neck, no cast shadows from head or arms.
- New construction (`games/look-figure/figure2.js`, a drop-in for `person()`): oval head with jaw and neck; one curved light/shadow split with a core shadow and reflected light on the body; the head's shadow on the chest, the arms' shadow on the coat, the hem's shadow on the legs; 4x3 eyes with a glint; a real profile (forehead, nose, lips, chin) and a four-frame side walk. Three passes: pass 1 (sphere/cylinder shading) was not better than the old; pass 2 (textbook split, profile) was; pass 3 softened the jaw and sockets.
- Honest result at 1x: the standing and seated figures look nearly the same as before; the differences show only enlarged. The side view and the walk are real gains (the "front view only" gap closes). This matches the research: code-drawn small figures plateau around "3 of 5"; the leap he asks for is not in pass four.
- Published as a look page (not a game), old left / new right, lamp light and tunnel, seated casts, a 3x magnifier: artifact slug `63aad558-ac01-4fe9-9186-c87e8290bbe0`. `tools/dev/lookshot.py` takes its pictures. `pixel.js` now exposes its figure primitives as `NTPixel.fig` (no visual change; bot test not needed, rules untouched).
- Not done: a fresh-eyes review by a second session; putting person2 into the game (needs his verdict on the sheet first).
