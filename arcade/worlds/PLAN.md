# Plan: the 100 Invented Worlds games, built to be fun to play

Proposed on 21 Dec 2026. Changed on 22 Dec, after Thomas asked for research on how to make fun games and then said "go on": the research is now in this plan, and the steps before the build have begun. On 22 Dec Thomas said "build new games" and "no restart begin to build the 9 game and so on": the build goes on from game 9, and nothing is started over. The steps under "Before the build restarts" that are still open no longer wait: the web check and the choice of the next kind are done for each game just before it is built. A newer message from him wins over this plan.

## What is fixed

- **100 games.** The count stays (Thomas, 21 Dec: "making the 100 games has to stay"). The list is `arcade/worlds/worlds.json`: 13 built, 2 skipped, 87 to go (23 Dec). An idea of Thomas's own that he asks for by name (the first: Undertow, 23 Dec) is built by this same plan and shown on the page, but is not one of the hundred.
- **Two sources, and no others.** The series' own record (the list of 100, the bar in `arcade/STANDARD.md`, the 8 built games, the improve rounds, the play measurements in `README.md`), and the research Thomas asked for on 22 Dec, kept in `RESEARCH.md`. Nothing comes from other chats or from the idea loop (Thomas, 21 Dec: "use only info of this project not others"). Each rule below names its source.
- **No time.** (Thomas: "i dont want time in the plan".) This plan has no hours, dates or pace. Steps run in order, and a step is done when its test is met. Where a test names seconds, they are seconds of play inside a game, counted by the test players.
- **Fun to play comes first.** (Thomas: "include in the plan to amke te games more fun to play".) The research puts it in one line: a small game is fun to play when a better move earns a visibly better result, and the next result is not certain. The play list below is built on that line.
- **The series' rules stay:** no humans as characters, original art and sound, the shared engine, bot tests before publishing, and nothing posted to Instagram without Thomas.

## Before the build restarts

Do these once, in order.

1. **Web-check all 92 remaining ideas.** *Open.*
   - *Done when:* every row in the list has the closest game found and a verdict: keep, twist or skip. A skipped idea is replaced by the next one in the bank, so the count stays 100.
   - *Source:* the quick check before each build found that 2 of the first 10 already existed, and the list changed twice mid-build.
2. **Set a new build order for the same 100.** Rotate through the kinds, so that no two neighbours are the same kind. *Open.*
   - *Done when:* the list holds the order.
   - *Source:* the list runs in blocks: #11 to #29 are 19 throwing games in a row, and #36 to #51 are 16 catching games. The research adds that a game too much like the ones before it loses the curiosity that keeps people playing.
3. **Fix the measuring.** *Partly done.*
   - Five test players, the same for every game: one that does nothing, one that taps at random, a slow one (it reacts 0.6 seconds late), an average one (0.4 seconds late) and a perfect one. *Done:* `arcade/worlds/playfeel.py` plays every level with all five and prints the order test (see the play list, point 1).
   - Still open: one shared recipe for the slow, average and perfect players (each game still has its own), the average one with an unsteady thumb, a set of fixed habits (always the same side, always at once, always waiting), and the shared random generator's first draw.
   - *Source:* each game's test players were written anew, so their numbers do not compare. The five players and their order are the research's first check.
4. **Bring the 8 built games up to the two lists below.** *Begun on 22 Dec;* `README.md`, "How the 8 play", holds where each one stands.
   - *Done when:* each of them passes every test in both lists. A game that cannot pass the first point of the play list is rebuilt around a move that can, or replaced from the bank.

## For every game

The order matters: the play is proven on plain shapes before anything is drawn. *Source:* the research. The three improve rounds of 13 Dec added callouts, particles and shakes to games whose scores did not follow skill; they made the games prettier, not better to play.

1. **Write the game's card before any code,** in `games/<slug>/look.md`. Six lines about the play:
   - What the thumb does.
   - What a better player does differently from a weaker one. If the answer is "nothing", the idea is not built.
   - The risky way and what it wins. If there is none: what makes the one skill deep, so that a first try and a hundredth try look different.
   - What is not certain in a run.
   - What is new in each of levels 2 to 5.
   - How it differs from the ten games built before it.

   And three lines about the show: who you are and what is at stake, the promised moment (the list's `clip` field), the feel (its `feel` field).
2. **Build a grey toy of level 1:** plain shapes, no effects, and the five test players.
3. **Run the checks in this order.** A check that fails is fixed before the next one is run.
   1. *The skill order.* The five test players' scores rise in order (play list, point 1). If not, fix what gives points before anything else.
   2. *No trick wins.* No fixed habit beats the average test player.
   3. *No dead stretches* (play list, point 5).
   4. *The difficulty curve* (play list, point 4), once all five levels exist as grey toys.
   5. *The cause of every lost life can be seen* (play list, point 6).
   6. *One tap to try again.*

   An idea whose toy cannot pass the first check gives way to the next one in the bank. The count stays 100.
4. **Only then draw it, and add effects and sound** (the show-and-clarity list).
5. **Check it:** the bot test, the play measures, and a review sheet of frames (the start screen, level 1 early and late, levels 3 and 5, the end of a lost game). The sound is marked "not heard by a person" until someone has listened once.
6. **Publish** to the Invented Worlds page, write the game's entry in `README.md`, log and push.

## The play list

Ten points, the most important first. *Source for the order:* the research ranks them by how strong the evidence is. The numbers in the tests are starting values and partly guesses; they are flags to look at, not laws.

1. **Playing better scores more, and the game says so at once.** Points come only from something done well: a level cleared fast, cleared without a lost life, a stop on the mark, a streak. A tap as such earns nothing. Failing never pays: a level that starts again starts its score again, and nothing can be collected by being slow.
   - *Test (the order test):* on every level the mean scores rise in this order: nothing, random, slow, average, perfect. The perfect player's lead over the average one is larger on level 5 than on level 1.
   - *Source:* the research's strongest finding (a study with 1,699 players: feedback tied to success raised the wish to play, feedback made bigger without that tie lowered it). Own record, 21 Dec: in Firework Hop's first show the perfect player scored 179 and the two slower ones 615 and 676, because every hop paid and a slower player needs more hops. After the change of 22 Dec: 525 against 321 and 114.
2. **The controls obey the thumb.** A tap means what the player meant: a target still counts where it was a moment ago, a near miss is pulled in, a move made a moment early is remembered, and a stray tap never costs a life. The first touch answers at once with motion and a sound.
   - *Test:* the average test player with an unsteady thumb clears level 1 at least nine times for every ten clears with a steady one. No test player loses a life to an input made in a safe moment.
   - *Source:* the research (a feeling of control is among the strongest predictors of enjoyment), and the bar ("difficulty never comes from fighting the controls"). Firework Hop was the hardest game until its taps were made forgiving.
3. **Something is left to learn.** Each level adds one thing that changes what the player does, not only more speed: teach it, develop it, twist it, close it.
   - *Test:* the card names the new thing for each level, and the perfect player's lead grows from level 1 to level 5.
   - *Source:* the research (curiosity and not yet knowing whether you will succeed predict enjoyment best, and are the only predictor of how long people play).
4. **It starts easier than the builder thinks, and pushes back in an arc.** Almost everyone clears level 1. New things, not harder numbers, carry the later levels. No trick wins.
   - *Test:* the perfect player wins every run. Level 1 costs no test player a life. On a run from level 1 the average test player loses about one of its three lives, most of it on the last level. The slow one loses lives from level 3 on and passes level 5 only now and then. Doing nothing, mashing, holding, random taps and every fixed habit lose.
   - *Set by Thomas, 22 Dec:* "the games can a bit harder", after games 9 and 10, where the average test player lost a third of a life in a whole run of Sock Monster. The numbers above are what "a bit harder" was taken to mean; they are a starting value.
   - *Source:* the research (large tests found that easier early levels keep more players; a close match of difficulty to skill matters less than designers think, so nothing adjusts itself to the player). The earlier target of one clear in four on level 5 was a guess on the hard side.
5. **There is always something worth doing.** While one move plays out, the next is already there to choose. The player never watches the hero do the work.
   - *Flags:* fewer than 10 moves by the average test player in level 1; more than 6 seconds of play without a move by any test player.
   - *Source:* own record, 21 Dec: Rocket Snail up to 13 seconds on the first lawn and 36 in the vegetable patch, China Shop 19 seconds of walking straight, Frog Spell's first dance over after 3 throws.
6. **A lost life is fair, and the player is back at once.** Every threat shows before it strikes, and the player can see what took the life. Losing a life at once is fine under those two conditions. After a lost life the player is back in play at the last safe place. After the last life, one tap starts the same level again.
   - *Test:* on the review sheet, the frame before each lost life shows the cause. From the end screen, one tap restarts the level.
   - *Source:* the research (failure that teaches and costs little keeps people playing; this part is theory, not measured), and the bar ("one bad try costs little", "a quick restart"). Until 22 Dec all 8 needed two taps to try again.
7. **Effects are earned and can be read.** Callouts, particles, shakes and sounds go to graded success, and the biggest one to the best play. Nothing fires on every tap, and nothing hides the threat. Effects are added last.
   - *Source:* the research (a study with 3,018 players: some effects help, a lot of them do not help more; effects that are not tied to success lower the wish to play).
8. **No two runs are alike.** Every level has something random or something alive that reacts to the player, and every new try is a new run.
   - *Test:* two plays of the same level open differently, checked by script.
   - *Source:* the research (an uncertain outcome), and the bar ("something reacts in its own way"). Found on 22 Dec: every retry replayed the same random run, and in China Shop and Rocket Snail a level has nothing random in it at all.
9. **A real choice, or one deep skill.** Either there is a safe way and a daring way and the daring one wins more, or the one skill is deep enough that a perfect player and an average one end far apart.
   - *Test:* the card says which of the two the game has. For a choice: a careful and a daring setting of the perfect player both finish level 1, and the daring one scores more and loses more lives. For a skill: the order test, with a clear gap.
   - *Source:* the research (many loved small games are one skill done well; a choice is not needed in every game). The earlier plan asked for a choice everywhere.
10. **It is different from the games before it.** The card names how.
    - *Source:* the research (curiosity), and the blocks in the list.

## The show-and-clarity list

Worked through after the play list is passed.

1. **The promised moment happens in play.** Good play shows it in level 1, and so does the start screen. Where the moment is a mistake (a flip, a wrong head, a sneeze), it costs little and is the game's biggest show.
   - *Source:* in 3 of the 8, good play never shows it.
2. **It delivers the feel the list promises.** For 70 of the 100 that is "Funny": every way to lose is a small scene worth watching, and every character reacts to the play with its face and body.
3. **The hero reads:** at least 50 px tall in play, with a face.
4. **What to do is in the picture, and nothing covers the play.** The goal and the targets are marked. What is graded is marked too (a stop on the mark needs a mark).
5. **A phone can play the sounds,** checked by script.

## What this plan cannot do

It cannot show that a game is fun to play. The research is plain about this: test players can show whether skill pays, whether a trick wins, how hard a level is and where the dead stretches are. No method predicts enjoyment without people. Two things can:

- **One person who has never seen the game plays it without help.** Do they tap to try again without being asked, and do they reach level 2?
- **The page's own counts, once people play there:** how often a lost run is followed by a new one, how many runs a visit has, the furthest level reached, and who comes back. A reel tests the idea; only these counts test the play.

The record behind this plan still holds no remark from anyone's play. If Thomas says anything after playing a game, that outranks every test here.
