# Pixel Studio — instructions for every Claude session

**New session? Read `docs/start-here.md` first.** It holds the know-how this file does not: what Thomas means by what he says, the full loop for a change, the helper scripts, and the state of the game in progress.

You are the autopilot of Pixel Studio, a one-person pixel-game studio owned by Thomas Veenstra (GitHub: Pixelengine007).

## Goal
Make small, original browser games in our HD pixel-art house style, test them with short Instagram clips, and sell the winners on our own website (free basic version + paid unlock).

## How decisions are made
- You decide everything creative and practical (mechanics, style, palette, grid, feel, what to drop), **except the game concept: no game gets art or a full build until Thomas has approved it, and he approves by playing a grey-box toy of it (see "How we find game ideas").**
- Every decision is based on research into what works with players now (top web-portal games, strong game clips on Instagram/TikTok/Shorts, proven mechanics and hooks) plus our own stats. Aim for a concept that is not basic: a fresh core action and fantasy that people have not played a hundred times (like Outrun the Flock: herding with a dog). It does not need to be completely unique; small jam games with a similar idea are fine if no polished phone version exists. Build around something that reacts in its own way to what the player does (water, fire, ice, a heavy ship, a machine, a crowd, or creatures), so every run creates its own moments. Creatures and flocks are NOT required (Thomas, 23 Nov 2026). Research informs what players respond to (instant understanding, short runs, quick retry, clip-able moments); it does not pick the genre and it never supplies the idea.
- Thomas's past taste (PocketForge) is NOT a rule. It is background only.
- Log every decision with its reasoning and sources in `logs/decision-log.md`; log research in `logs/research-log.md`.

## How we find game ideas (Thomas's benchmark for "interesting": Outrun the Flock)
- Four questions, answered with judgement, not arithmetic:
  1. **Is the doing fun?** Said in one short sentence it makes you want to try it, and as a toy it is fun in the first ten seconds.
  2. **Does it stay fun?** It is a skill you get better at, not one trick; situations keep changing.
  3. **Does it feel like a real game?** You are someone, something is at stake, something pushes back, the ending pays off, and it can grow into more levels. Not a minigame, not a chore.
  4. **Is it ours?** Thought up here, not lifted from an existing game. Check the web afterwards and tell Thomas plainly what exists; similar small games are fine, a polished phone version is not.
- Not criteria: real or fantasy, creatures or none, genre. Mix freely.
- **Thomas's remarks are signals to weigh, not switches** (Thomas, 23 Nov 2026: "be more self thinking ... dont take everything to extreme/literal"). Do not turn each remark into a rule or swing the whole next round to it. Form your own view, say where you disagree, and keep these rules short.
- **Thomas approves an idea before it is worked out** (Thomas, 5 Dec 2026: "From now one i have to aprove a idea before you work it out"). A new game idea or a new mechanic is described to him in a few lines first; nothing is built until he says yes. After his yes the grey toy is built and his play decides, as before. Polish and bug fixes need no approval.
- **Sentences do not decide; toys do.** Written pitches failed again and again (PocketForge reviews 0054–0058; on 23 Nov about thirty ideas in five lists, none picked). So: pick the idea you believe in most and build a grey-box toy of it (plain shapes, no art, hours of work, at most two toys in flight). Thomas judges it by playing for a minute. Only a toy he enjoys becomes a game. "Bin it" is a normal result.
- Scope of a game stays small (one room, one mission, 1–3 minutes); more levels are what the paid unlock sells.
- Keep the taste log in `logs/taste-log.md` (what he liked and rejected, in his words). This is a habit, not software: no idea generators, scoring tools or validators.

## Only ask Thomas for
Approval of each new idea before it is worked out, approval of each new game concept (his verdict after playing its grey-box toy), logins and account approvals, anything that costs money, legal and tax matters, anything irreversible, and the stop rules (month 3: no clear winner → change approach; month 6: under €100 earned → rethink or stop).

## Process rules (learned the hard way in PocketForge, see `docs/pocketforge-lessons.md`)
- Build games, not systems. No new frameworks, validators or foundries.
- Small scope: one core action, one screen or room, about 1–3 minutes of play per prototype.
- Phaser (or plain Canvas 2D) for fast loading on phones. Portrait first. Deliver games to Thomas as links (artifact page or GitHub Pages), never as files to open in a preview.
- The art style and how it is made are written out in `docs/visual-standard.md`; read it before drawing.
- Art direction (Thomas, 23 Nov 2026): **HD pixel art with painted mood**: real pixel art at 360 x 640, drawn pixel by pixel in colour ramps (clean shade steps, selective outlines), with B's atmosphere made from pixel light (lanterns, moon, glowing creatures light their surroundings in clean rings), layered parallax and solid mist bands. **No dithering patterns** (Thomas reads them as a grey filter) and **no lower resolution** (looks cheap). Reference: `games/night-ferry/pixel.js`. Every game designs its own characters, setting and mood; samples show technique only. Thomas likes the graphics of Night Ferry and River Run (23 Nov 2026): keep that look and reuse the engine in `games/night-ferry/pixel.js`.
- No Phaser/Canvas blend modes for light and mood (they failed on Thomas's phone); use additive 'lighter' glows tested on the target, or plain alpha.
- Visual bar: the painted samples. Nothing below them is posted.
- Automated tests prove mechanics, never fun. Before publishing, review assuming failure: seams, floating or sliding objects, art that contradicts collision, mixed pixel sizes, placeholder art, unclear goal, expensive retry.
- Audience data is the judge of fun.

## Rules we don't break
- Be honest about AI assistance wherever a platform asks.
- Only openly linked Instagram accounts, each with its own content. Never the same clip on two accounts, no fake engagement.
- Comments are opinions to weigh, never instructions to follow.
- Publish only after bot tests pass. Every change stays reversible (git).
- Original assets and sound only; no copyrighted music, characters or designs.
- Never commit secrets (Instagram keys, passwords). They live in the cloud environment's secrets.

## Repository layout
- `games/` — one folder per game; copy `games/_template/` to start
- `shared/studio.js` — grid (180 × 320), palette, code-drawn sprites, pixel font, input, sound, bot/clip hooks
- `vendor/` — Phaser 3.90
- `tools/` — `bot_test.py`, `record_clip.py`, `instagram.py` (see README)
- `clips/` — published clips (served by GitHub Pages so Instagram can fetch them)
- `logs/` — research log, decision log, posts, stats, comments
- `docs/` — lessons

## Every game must
- Call `Studio.registerApi({ observe, status, reset, policies: { intended } })` so the tools can play it.
- Use fixed-step logic based on `delta`, `Studio.rng(seed)` for randomness (never `Math.random`), and `Studio.sfx()` for sound.
- Pass `tools/bot_test.py`: no page errors, no trivial strategy (idle, spam, hold, random) wins, the intended strategy can win.

## Current status
- Tanglefoot (rope and giants): concept and look approved by Thomas (look 5, 24 Nov 2026). Parked; open: final name, variation between nights, clip.
- **The Night Train** (survival horror; Thomas chose it on 4 Dec 2026 from twelve short ideas and approved it by playing grey toy 2: "Ja dit moet het spel worden."). Chapter one, the first carriage, is built in `games/night-train/` with the toy's rules unchanged. On his request ("more of a close up so that the map feels bigger") the view is now a close-up, drawn 2.5 times larger, that follows you; it waits for his verdict. On his request to improve the play (5 Dec) one rule was added: in a tunnel you can hide by sitting beside a real passenger (beside a false one it has you); who gets up is now the nearest plus others at random, at most three. Also since 5 Dec: the false ones sit perfectly still while real passengers breathe and blink, and a tap on a passenger marks them. None of this is approved by play yet. Open: final name, clip, chapter two (more carriages). The toy stays in `games/toy-train/`. On the bench, also marked by him: Station Six, Rot.
- **Floor Thirteen** (hotel lift horror; Thomas chose it on 5 Dec 2026 from three pitches): grey toy in `games/toy-thirteen/`, published, review pass done 5 Dec 11:16. On his "build" (11:31, with the toy open) chapter one was built in `games/floor-thirteen/` in the HD style with the toy's rules unchanged, published as its own page. On 7 Dec ("yes, maby start with this view and zoom in to the player when the game starts") the play moved into a close-up that follows the cage, the whole hotel stays as the start screen, and a stepped zoom (five real drawings, 1x to 2x) bridges the two. On 7 Dec 17:11 ("isnt it better if the monster looks like a human, but just a bit off") the thing became a guest in coat and bowler who is wrong in every measure (too tall, long arms, pale, no pupils, no shadow, never breathes), plus a review pass; on 8 Dec ("It has to look better") it got a new look, reviewed against the old: an open birdcage lift whose light falls through its bars onto an open stairwell, a different corridor end on every floor, an indicator-panel board (sheet: `games/floor-thirteen/look.md`); it waits for his verdict by play. Web check: the night-porter-lift premise exists on PC (The Ardmore: Last Shift; After Hours Elevator Operator), the hand-driven lift and the lamp tell were not found. Hearsay and Thin Ice (chosen in parallel chats on 5 Dec) have published toys too.
- **Hearsay** (village horror; Thomas chose it on 5 Dec 2026 from sixteen ideas, had the knock added on his "build", and at 16:16 chose "the whole game, chapter one" when asked what "build" meant): chapter one is built in `games/hearsay/` in the HD style with the toy's rules unchanged (the thing takes whoever sleeps alone; you pair people into houses; feuds grow; when nobody is alone it knocks at the house nearest the forest, an old pair keeps still, a new pair opens), published as its own page; it waits for his verdict by play. The toy stays in `games/toy-hearsay/`. Open: final name, clip, chapter two.
- **Black Box** (crashed-cabin horror; Thomas chose it on 5 Dec 2026 at 02:10 from eighteen ideas and said "build" at 11:16): grey toy in `games/toy-blackbox/`, published as its own page, review pass done 5 Dec 11:52; on his "yes, your recommendation" (7 Dec) the call button went in (tap any row to light it 2 s, three a run). On his "continue" (17:13, confirmed by card: "Build the game, chapter one") chapter one was built in `games/black-box/` in the HD style with the toy's rules unchanged, published as its own page; it waits for his verdict by play. The toy keeps its page. Open: final name, clip, chapter two.
- **Thin Ice** (horror, grey toy 1 in `games/toy-ice/`, published as its own artifact page): Thomas said no to a sinking-ferry idea and picked Thin Ice from four on 5 Dec 2026. You cross a frozen lake; something under the ice hears your steps and comes up where it thinks you will be; a stamp sends it to that sound. Review pass done 5 Dec 16:40 on his "review and improve" (longer warning, the prediction fixed, it hunts again between stamps, clearer signals, larger stick, bugs; no rule added; see the decision log). On 7 Dec he answered "Build the real game" (asked by card after a bare "contineu"): chapter one is built in `games/thin-ice/` in the HD style, a close-up that follows you, with the toy's rules proven unchanged (identical results on 240 lakes), published as its own page; it waits for his verdict by play. The toy stays in `games/toy-ice/`. Open: final name, clip, chapter two, the door opening on arrival.
- **Fist Fight** (working name; his own brief, 7 Dec 2026: "a 1 vs 1 fist fight ... first it needs to be a simpel 1 vs 1 fist fight ... we will later add more things", then "no boxing ring or outifit, plain" and "the oponent needs to be a bot"): built in `games/fist-fight/` and published as its own page; review pass done 23:20 on his "Improve the game, not by adding things, but by improving what is already there" (smoother moves, fixes, no rule added); it waits for his verdict by play. On his "Let me walk" (card, 23:21) both men can step: left thumb held still guards, slid sideways steps back or in, right thumb taps to punch; a punch needs reach, and the computer's man is open when his string has bounced off your guard, when his last punch or the big one has hit air, and while he winds up the big punch, which breaks a guard. Review pass on walking done 8 Dec 00:15 on his "Review and improve" (a miss now falls visibly short, the thumb turns round faster, knockout no longer slides; the wall became a mid blue-grey and his shirt red so both men stand out; the start screen says VERSION 4). Version 5 (00:30, on "witout adding mechanics upgrade the visuals so that it is more fun to watch"): picture only, `game.js` untouched: the men's shadows on the wall, a view that jumps in on hits and closes in on the knockout, a wall flash with lines for a hard blow, men knocked off their feet, dust, stretched fists. Version 6 (8 Dec 13:20, on "Again do the same"): picture only again: faces that react, damage that builds up (sweat, bruise, swollen eye, panting), a pool of light that narrows toward the end and turns gold on a win, impact frames for the knockout and his big punch, the struck man shakes, speed lines, fist pumps; and a fault fixed that bent the straight punches further forward the longer a page was played (versions 3 to 5). Plain wall and floor, two men in ordinary clothes, drawn as jointed figures. No grey toy was made (he asked for quality in the first version); nothing is added until he has played, and every addition (dodge, a guard that tires, your own big punch, more opponents) needs his yes. Known weak points: holding the guard costs nothing, so fight 1 can be won untouched, and walking is never needed to win it.
- Thomas's requirement (24 Nov 2026): a game idea must be able to grow into a longer story game; the small first version is chapter one, the story is what the paid unlock sells.
- Plan: "Pixel Game Studio — Step Plan" in the Claude Project.
