# Plan: the 100 Invented Worlds games, built to be fun

Proposed on 21 Dec 2026. Not approved yet: the build restarts only on Thomas's word. A newer message from him wins over this plan.

## What is fixed

- **100 games.** The count stays (Thomas, 21 Dec: "making the 100 games has to stay"). The list is `arcade/worlds/worlds.json`: 8 built, 2 skipped, 92 to go.
- **Only this series' own record.** (Thomas: "use only info of this project not others".) Every rule below comes from the list of 100, the 8 built games and their measurements, the three improve rounds of 13 Dec, or the series' bar in `arcade/STANDARD.md`. Each rule names its source.
- **No time.** (Thomas: "i dont want time in the plan".) This plan has no hours, dates or pace. Steps run in order, and a step is done when its test is met.
- **Fun is part of the plan.** (Thomas: "include in the plan to amke te games more fun".) The fun list below is part of what "built" means.
- **The series' rules stay:** no humans as characters, original art and sound, the shared engine, bot tests before publishing, and nothing posted to Instagram without Thomas.

## Before the build restarts

Do these once, in order.

1. **Web-check all 92 remaining ideas.**
   - *Done when:* every row in the list has the closest game found and a verdict: keep, twist or skip. A skipped idea is replaced by the next one in the bank, so the count stays 100.
   - *Source:* the quick check before each build found that 2 of the first 10 already existed, and the list changed twice mid-build.
2. **Set a new build order for the same 100.** Rotate through the kinds, so that no two neighbours are the same kind.
   - *Done when:* the list holds the order.
   - *Source:* the list runs in blocks. #11 to #29 are 19 throwing games in a row, and #36 to #51 are 16 catching games.
3. **Fix the measuring.** Use one recipe for the test players, the same for every game. Repair the shared random generator's first draw.
   - *Done when:* the bot tests pass again for the 8 built games and for every other game that uses the shared files.
   - *Source:* Firework Hop's first show measured 6–8 of 8 at build and 2 of 6 later. The generator's first draw leans high for small seeds, which hid China Shop's variety in tests.
4. **Bring the 8 built games up to the two lists below.**
   - *Done when:* each of them passes every test in both lists.

## For every game

1. **Write the game's sheet before any code,** in `games/<slug>/look.md`.
   - *Done when:* every line below is filled in.
   - The promised moment (the list's `clip` field) and the feel (its `feel` field).
   - Who you are, and what is at stake.
   - The safe way and the daring way to play, and what the daring way wins.
   - What pushes back, and how the player sees it coming.
   - Five levels, each with the one thing the player must do differently.
   - What is random in each level.
   - What each of the three stars asks.
2. **Build it** on the shared engine.
3. **Work through the fun list.**
4. **Work through the clear-and-fair list.**
5. **Check it:** the bot test, the difficulty target, and a review sheet of frames (the start screen, level 1 early and late, levels 3 and 5, and the end of a lost game).
   - *Done when:* a fresh review sheet shows no fault.
6. **Publish** to the Invented Worlds page, write the game's entry in `README.md`, log and push.

## The fun list

A game counts as built only when it passes all five.

1. **The promised moment is the heart of the game.** The list names, for every idea, the one moment that sells it. The player sees it early in level 1, as the biggest thing on screen, and again in every level. Where the moment is a mistake (a flip, a wrong head, a sneeze), the mistake costs little and is the game's biggest show, or good play can trigger it on purpose for a reward. The rules never only punish it.
   - *Test:* an average test player's run of level 1 shows the moment at least once, and so does the start screen.
   - *Source:* in 3 of the 8 built games, good play never shows the promised moment, because the rules punish it. Measured on 21 Dec, the computer player never flips the rocking chair, never turns the king into a frog, and breaks no china on China Shop's first day. Rocket Snail's rocket barely showed until round 1.
2. **It delivers the feel the list promises.** For 70 of the 100 that is "Funny". Every way to lose is a small scene worth watching, and every character reacts to what the player does with its face and body.
   - *Test:* on the review sheet, each way to lose has its own scene, and each character shows at least two expressions that follow the play.
   - *Source:* the bar ("Faces and expressions follow the play"). Round 3 gave Frog Spell a king who laughs and scowls, and Hedgehog Bowling's guests cheer and slump.
3. **The daring way pays.** The player can play safe or cut it close, and cutting it close scores more.
   - *Test:* each game has a named reward for a near miss and one for a perfect, both shown on screen. A daring computer player ends with a clearly higher score than a careful one, and loses more lives.
   - *Source:* CLOSE ONE!, BULLSEYE!, JUST IN TIME! and the line that marks the perfect stop were all added in rounds 2 and 3. Only Hedgehog Bowling had its STRIKE! from the start.
4. **It pushes back, in an arc.** Teach, pressure, payoff, and a breath after the tension. If a pitch has no choice in it, the sheet adds one.
   - *Test:* the perfect player wins every run. An average test player (one who reacts 0.4 s late) clears level 1 nearly always and level 5 about one time in four, and no level is easier than the one before it. Each level's line on the sheet names what the player must do differently.
   - *Source:* the bar, and the series' own target. 5 of the 8 missed that target on the easy side, and Firework Hop missed it on the hard side. Hedgehog Bowling only pushed back once the gangs came out two or three at a time, so that you had to choose.
5. **Every run makes its own moments, and there is a reason to come back.** Every level has something random and something alive that reacts. The three stars ask for three ways of playing: finish it, finish it clean, finish it daring.
   - *Test:* two plays of the same level open differently, checked by script. The three stars cannot all be won by the same kind of play.
   - *Source:* the bar ("Something reacts in its own way"). China Shop was identical every time until round 3.

## The clear-and-fair list

1. **The hero reads.** It is at least 50 px tall in play and has a face.
   - *Source:* the snail and the chair were too small until round 3, and China Shop's elephant read as a slug from behind.
2. **What to do is in the picture.** The goal and the targets are marked, and no teaching line is ever covered.
   - *Source:* Runaway Wheel's stopping zone, Frog Spell's green hats, and Lightning Run's lines under a callout.
3. **Losses are fair.** Every threat shows before it strikes, a stray tap never costs a life, and one mistake costs one life.
   - *Source:* Firework Hop in round 1.
4. **A phone can play the sounds,** checked by script.
   - *Source:* Hedgehog Bowling's bounce and landing were pitched too low.
5. **The key moment pays off** with a callout, particles, a sound and a shake.
   - *Source:* all 8 games got this only in round 2.

## What this plan cannot do

It cannot show that a game is fun. Each test checks that something is in the game. The record behind the tests holds no remark from anyone's play: every entry ends with "not checked: the sound by ear, a real phone, fun". If Thomas says anything after playing a game, that outranks every test here.
