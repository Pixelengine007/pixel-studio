# Plan: the 100 Invented Worlds games, built to be fun to play

Proposed on 21 Dec 2026. Not approved yet: the build restarts only on Thomas's word. A newer message from him wins over this plan.

## What is fixed

- **100 games.** The count stays (Thomas, 21 Dec: "making the 100 games has to stay"). The list is `arcade/worlds/worlds.json`: 8 built, 2 skipped, 92 to go.
- **Only this series' own record.** (Thomas: "use only info of this project not others".) Every rule below comes from the list of 100, the series' bar in `arcade/STANDARD.md`, the 8 built games, the three improve rounds of 13 Dec, or the play measurements of 21 Dec (`README.md`, "How the 8 play"). Each rule names its source.
- **No time.** (Thomas: "i dont want time in the plan".) This plan has no hours, dates or pace. Steps run in order, and a step is done when its test is met. Where a test names seconds, they are seconds of play inside a game, counted by the test players.
- **Fun to play comes first.** (Thomas: "include in the plan to amke te games more fun to play".) The play list below is the first part of what "built" means. It is about what the thumb does: whether there is always something to do, a choice to make, a score that follows skill, controls that obey, mistakes that cost little, and levels that push back.
- **The series' rules stay:** no humans as characters, original art and sound, the shared engine, bot tests before publishing, and nothing posted to Instagram without Thomas.

## Before the build restarts

Do these once, in order.

1. **Web-check all 92 remaining ideas.**
   - *Done when:* every row in the list has the closest game found and a verdict: keep, twist or skip. A skipped idea is replaced by the next one in the bank, so the count stays 100.
   - *Source:* the quick check before each build found that 2 of the first 10 already existed, and the list changed twice mid-build.
2. **Set a new build order for the same 100.** Rotate through the kinds, so that no two neighbours are the same kind.
   - *Done when:* the list holds the order.
   - *Source:* the list runs in blocks. #11 to #29 are 19 throwing games in a row, and #36 to #51 are 16 catching games.
3. **Fix the measuring.**
   - Write one recipe for the test players, the same for every game: a perfect player, an average one (it reacts 0.4 seconds late) and a slow one (0.6 seconds late); the average one again with an unsteady thumb; and a careful and a daring setting of the perfect player.
   - `arcade/worlds/playfeel.py` plays every level with them and reports the moves, the longest wait, the lives and the score.
   - Repair the shared random generator's first draw.
   - *Done when:* every game uses the one recipe, and the bot tests pass again for the 8 built games and for every other game that uses the shared files.
   - *Source:* each game's test players were written anew, so their numbers do not compare: Firework Hop's first show measured 6–8 of 8 at build and 2 of 6 later. The generator's first draw leans high for small seeds, which hid China Shop's variety in tests.
4. **Bring the 8 built games up to the two lists below,** the end screen they share included.
   - *Done when:* each of them passes every test in both lists.
   - *Source:* `README.md`, "How the 8 play", shows where each one stands.

## For every game

1. **Write the game's sheet before any code,** in `games/<slug>/look.md`.
   - *Done when:* every line below is filled in.
   - Who you are, and what is at stake.
   - What the thumb does, what answers the first touch, and what there is to do while a move plays out.
   - The safe way and the daring way to play, and what the daring way wins.
   - What earns points: the perfect, the chain and the close call, each with the name it shows on screen.
   - What a mistake costs first, how the player wins it back, and where a lost life puts the player.
   - What pushes back, and how the player sees it coming.
   - Five levels, each with the one thing the player must do differently.
   - What is random in each level, and what each of the three stars asks.
   - The promised moment (the list's `clip` field) and the feel (its `feel` field).
2. **Build it** on the shared engine.
3. **Work through the play list.**
4. **Work through the show-and-clarity list.**
5. **Check it:** the bot test, the play measures (`playfeel.py`), and a review sheet of frames (the start screen, level 1 early and late, levels 3 and 5, and the end of a lost game).
   - *Done when:* every test in both lists passes, and a fresh review sheet shows no fault.
6. **Publish** to the Invented Worlds page, write the game's entry in `README.md`, log and push.

## The play list

A game counts as built only when it passes all seven. The tests use the test players of step 3. The numbers in the tests are starting values, set from the 8 built games.

1. **There is always something worth doing.** While one move plays out, the next is already there to choose. The player never watches the hero do the work. When the player clears what is on screen, the next thing comes at once, so the game keeps up with a good player.
   - *Test:* the average test player makes at least 10 moves in level 1. (A move is a press, a release or a clear change of direction. Holding still to let a threat pass counts.) No test player goes more than 6 seconds of play without one, in any level.
   - *Source:* measured on 21 Dec. Six of the 8 stay under 6 seconds. In Rocket Snail the average test player goes up to 13 seconds on the first lawn, and up to 36 in the vegetable patch, without a move, because the snail crawls by herself. On China Shop's first day it is 19 seconds of walking straight. Frog Spell's first dance is over after 3 throws. Hedgehog Bowling's gangs come out on a clock, so the perfect player waits about 5 seconds for the next ones.
2. **The player chooses, and does not only time or aim.** In every level there is a safe way and a daring way, and the daring way wins more. Where a pitch has only timing or aiming in it, the sheet adds a choice: two targets at once, something to spend or save, a short cut that costs.
   - *Test:* the careful and the daring player both finish level 1. The daring one scores at least a quarter more and loses more lives.
   - *Source:* Hedgehog Bowling only pushed back once the gangs came out two or three at a time, so that you had to choose. By their rules, Rocking Chair Pilot is one tap rhythm, Runaway Wheel is one speed to manage, and Frog Spell is mostly aiming.
3. **Playing better scores more, and the game says so at once.** Points come from what the player does well: a perfect, a chain, a close call taken on purpose. Each has a name that shows on screen when it happens. Failing never pays: a level that starts again starts its score again, and no reward can be collected by being slow.
   - *Test:* on every level the perfect player scores at least a quarter more than the average test player, and the slow one scores no more than the average one.
   - *Source:* measured on 21 Dec. In Firework Hop a slower player outscores the perfect one in every show (first show: 179 for the perfect player, 615 and 676 for the two slower ones), because points come per hop and a slower player needs more hops. In Frog Spell a player who fails the grand ball and starts it again ends on 974, against 676 for the perfect one. Rocket Snail and Rocking Chair Pilot give no points for anything the player does, and China Shop gives 100 once. Rocket Snail, Rocking Chair Pilot and Frog Spell have no perfect, chain or close call at all. Only Hedgehog Bowling and Lightning Run pay for playing well.
4. **The controls obey the thumb.** A tap means what the player meant: a target still counts where it was a moment ago, a near miss is pulled in, a move made a moment early is remembered, and a stray tap never costs a life. The first touch answers at once with motion and a sound.
   - *Test:* the average test player with an unsteady thumb clears level 1 at least nine times for every ten clears with a steady one. No test player loses a life to an input made in a safe moment.
   - *Source:* the bar ("difficulty never comes from fighting the controls"). Firework Hop was the hardest game until round 1 made its taps forgiving and took the life out of a stray tap. Hedgehog Bowling remembers a flick made while Spike still rolls, and Lightning Run's rods pull a near bolt in.
5. **A mistake is a setback first, and the player is back in play at once.** Every threat shows before it strikes. A mistake first costs something the player can win back (a spell, slime, speed, a place), and a life goes only when the player does not recover. After a lost life the player is back at the last safe place with the action already going, never at the start of the level. After the last life, one tap starts the same level again.
   - *Test:* in the average test player's runs some mistakes are recovered without a lost life, and the game counts them. After a lost life the hero is no further back than the last safe place. From the end screen, one tap restarts the level.
   - *Source:* the bar ("one bad try costs little", "a quick restart"). Firework Hop's SAVED!, Rocket Snail's return to the last wide place with full slime, and Rocking Chair Pilot's restart already rocking do this. Runaway Wheel starts the whole street again after a crash, and Frog Spell the whole dance when the spells run out. In all 8 the end screen leads back to the start screen, so trying again takes two taps.
6. **It pushes back in an arc, and every level asks for something new.** Teach, pressure, payoff, and a breath after the tension. Each level adds one thing that changes what the player does, not only more speed. No trick wins.
   - *Test:* the perfect player wins every run. The average test player clears level 1 nearly always and level 5 about one time in four, and no level is easier than the one before it. Doing nothing, mashing, holding, random taps and every single habit (always the same side, always at once, always waiting) lose.
   - *Source:* the bar, and the series' own target. At first publish 5 of the 8 missed that target on the easy side, and Firework Hop missed it on the hard side. In Lightning Run a bolt held to one side used to ride the screen's edge down onto a rod.
7. **No two runs are alike, and there is a reason to come back.** Every level has something random and something alive that reacts to the player. The three stars ask for three ways of playing: finish it, finish it clean, finish it daring. Each level shows its best score.
   - *Test:* two plays of the same level open differently, checked by script. The careful player can win the clean star and the daring player the daring star.
   - *Source:* the bar ("something reacts in its own way", "a reason to replay"). China Shop was identical every time until round 3. In 6 of the 8 the stars are the shared ones: finished, fast, no life lost.

## The show-and-clarity list

1. **The promised moment happens in play.** The list names, for every idea, the one moment that sells it. Good play shows it in level 1, and so does the start screen. Where the moment is a mistake (a flip, a wrong head, a sneeze), it costs little and is the game's biggest show, or good play can trigger it on purpose for a reward.
   - *Test:* the average test player's run of level 1 shows the moment at least once.
   - *Source:* in 3 of the 8, good play never shows it. Measured on 21 Dec, the computer player never flips the rocking chair, never turns the king into a frog, and breaks no china on China Shop's first day.
2. **It delivers the feel the list promises.** For 70 of the 100 that is "Funny". Every way to lose is a small scene worth watching, and every character reacts to the play with its face and body.
   - *Test:* on the review sheet, each way to lose has its own scene, and each character shows at least two expressions that follow the play.
   - *Source:* the bar ("Faces and expressions follow the play"). Round 3 gave Frog Spell a king who laughs and scowls.
3. **The key moment pays off** with a callout, particles, a sound and a shake.
   - *Source:* all 8 games got this only in round 2.
4. **The hero reads.** It is at least 50 px tall in play and has a face.
   - *Source:* the snail and the chair were too small until round 3, and China Shop's elephant read as a slug from behind.
5. **What to do is in the picture, and nothing covers the play.** The goal and the targets are marked. No panel or line of text lies over the play while the game runs.
   - *Source:* Runaway Wheel's stopping zone, Frog Spell's green hats, and Lightning Run's teaching lines under a callout. In Frog Spell and Hedgehog Bowling the level's name sits over the middle of the floor while the game already runs.
6. **A phone can play the sounds,** checked by script.
   - *Source:* Hedgehog Bowling's bounce and landing were pitched too low.

## What this plan cannot do

It cannot show that a game is fun to play. The play list checks that what makes play good is in the game: something to do, a choice, a score that follows skill, controls that obey, cheap mistakes, a rising arc and variety. The test players are computer players that know each game's rules, so real people will play differently. The record behind the tests holds no remark from anyone's play: every entry ends with "not checked: the sound by ear, a real phone, fun". If Thomas says anything after playing a game, that outranks every test here.
