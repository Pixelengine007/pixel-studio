# Start here: what every new Claude chat needs to carry on at Pixel Studio

Written on 5 Dec 2026 by the session that built The Night Train, at Thomas's request ("create a introduction so that every new chat can do the same as what you can"). `CLAUDE.md` is the rulebook. This file is the know-how: how the work is actually done, what Thomas means by what he says, and where everything is. Read both before you touch anything.

## 1. Thomas, and how to read him
- Thomas Veenstra owns the studio. He writes short messages, in Dutch or English, often late at night, usually one line. Reply in the language of his last message. Text inside the games stays English.
- He judges by playing, not by reading. Give him a link he can open on his phone, tell him what changed in plain words, and say what you did not check.
- **What his words turned out to mean** (each of these cost a wasted round):
  - "Improve" / "improve the gameplay" = make what is there smoother and find the errors. It does **not** mean add mechanics. He said so: "I mean make the present gameplay better, more smooth en find errors."
  - "Better art" = the drawings themselves (figures, objects), in the style he already chose. Light, motion and a new title screen around the same drawings do not count: "its still the same art".
  - "More of a close up so that the map feels bigger" = a camera that follows you through a larger-drawn world.
- **Since 5 Dec 2026: he approves an idea before you work it out.** New game idea or new mechanic: describe it in a few lines, ask, and build only after he says yes. Polish and bug fixes need no approval. (Before this rule I added a hiding rule, a tell and marks to The Night Train on my own reading of "improve the gameplay"; they are in the build and he has not judged them.)
- Be honest and specific. He asked "would you call this next level?" and the right answer was no. Never report a number you did not measure, and say how many runs it rests on.
- Keep `logs/taste-log.md` (his words, what they meant), `logs/decision-log.md` (what you decided and why), `logs/research-log.md` (sources).

## 2. Where things are
- **The art style:** `docs/visual-standard.md` says what our games look like and how the look is made, and the code in `games/night-train/pixel.js` is the living example. Read both before you draw. Ignore the "90 x 160, 16 colours" in the old Project description: that was the plan before Thomas chose the HD style.
- Repository: `Pixelengine007/pixel-studio` (GitHub), checked out at `/home/claude/pixel-studio` in a cloud session. Commit to `main`; push with `git -c push.negotiate=true push -q origin HEAD`.
- `games/night-train/` is the game in progress: `game.js` (rules, test players), `pixel.js` (everything drawn), `index.html`.
- `games/toy-train/` is the grey toy he approved by playing. `games/tanglefoot/` is the approved, parked rope-and-giants game. `games/night-ferry/pixel.js` is the look he calls ours.
- `shared/studio.js` is the small engine layer (input, seeded random numbers, sound, the hooks the tools use). `tools/` has `bot_test.py`, `bundle.py`, `record_clip.py`. `tools/dev/` has the helper scripts described in section 4.
- **The Night Train is published as one artifact page, private to Thomas.** Slug `ba5af06a-71f2-4118-8cff-eff415b3cca3`. He keeps it open beside the chat, so republish to this same slug; do not make a new page for each version.

## 3. The loop for every change (do all of it, every time)
1. Edit. Then `node --check` both files. (Twice a `// comment` pasted into the middle of a one-line statement swallowed the rest of the line. Put comments on their own line or at the true end of a line.)
2. `python3 tools/bot_test.py night-train --runs 8`: idle, spam, hold and random must lose; the intended player must be able to win. Publishing is only allowed after this passes.
3. If rules changed: `python3 tools/dev/players.py night-train intended,sit,sit0,naive 60 check`, and again with `OFF=500009` in front, so every win rate rests on 120 seatings. Twenty runs is not a measurement; I once reported 16/13/8 of 20 and the truth over 120 was 87/82/68.
4. If drawing changed: stage pictures with `python3 tools/dev/check.py 390 844 <prefix> <stage,stage>` (and `360 640`), then **look at them enlarged** (crop and resize with nearest-neighbour, 3 or 4 times). Most of my mistakes were only visible enlarged. Stages are listed at the top of `check.py`; add one when you need a moment it does not have.
5. `python3 tools/bundle.py night-train --site`, then `python3 tools/dev/site.py` (opens the bundle on three screen sizes and taps to start).
6. Publish: get the live version with the artifact tool's `get_artifact`, publish `dist/night-train-site/index.html` to the same slug with that `base_version`, then `list_files` and check the sha256 equals `sha256sum` of the file you tested.
7. Write the logs, commit, push. End commit messages with the attribution lines the session gives you.
8. Tell Thomas: what changed, what you measured, what you did not check (sound and a real phone are never checked: you cannot hear and you have no phone).

## 4. The helper scripts in `tools/dev/`
They have absolute paths to `/home/claude/pixel-studio` and write pictures to `/home/claude/shots/nt/` (create that folder).
- `check.py W H prefix [stages]`: the real play mode on a screen size, frozen at staged moments (light, dark, strobe, hold, lost, won, wc, front, search, rise, hid, wave, walk4 ...).
- `players.py game policy,policy runs [check]`: test players over spread-out seeds; with `check`, the rules are tested on every frame. Policies: `intended` (knows who is false), `sit` (learns from who moved), `sit0` (sits beside anyone), `naive` (never sits), `vest`, `still`, `camper`, `wc2`, and `wild` (random input, for hunting errors).
- `trace.py policy runs`: one line per run with the grab log; use it when a win rate surprises you.
- `cost.py`: milliseconds per drawn frame against Night Ferry and Tanglefoot. `live.py`: a mouse-driven run on a desktop window, with frames per second. `scen.py`: a scripted run with real drags (corner help, sitting hidden through a tunnel). `tap.py`: marking a passenger by tap. `site.py`: the bundle on three screens. `ed.py file patches.json`: exact-string patches that refuse to apply unless every string is found once.

## 5. The Night Train as it stands
- **Game:** survival horror, chapter one, one carriage. A painted strip along the top counts down to the next tunnel. In the light you search seven cases for the conductor's key (it is in the fifth you open) and unlock the door at the front. In a tunnel some passengers get up and go to where they last saw you; running is heard, walking softly is not; one that has you drains your nerve.
- **Added on 5 Dec without his approval, still to be judged by him:** in a tunnel you are hidden if you sit on a bench beside a real passenger away from where you were seen (one that comes close looks at you and costs nerve; beside a false one it has you); who gets up is the nearest false one plus others at random, at most three; real passengers breathe and blink while the false sit perfectly still; a tap on a passenger marks them.
- **Controls:** drag anywhere for a thumb stick (inner ring walks silently, outer runs), stand still to act, tap to mark. Keyboard: arrows, Shift to walk softly.
- **How it is drawn (`pixel.js`):** nothing is an image file. The carriage is drawn once into a world buffer 2.5 times the size of the rules' coordinates (`build`), the screen is a window on it that follows you, and people, luggage and lamps are drawn each frame back to front. Every pixel stores a colour ramp and a shade; the last pass turns that into colour: lamp pools in rings, cold moonlight through one side's windows, the dark hiding people by showing the floor behind them, a cold twin of every colour for what you see in a tunnel. Figures are built from `tube` (rounded shaded limbs), `head`, `face`. The strip along the top is `diorama`; the start screen is `titleArt`.
- **Art rules that bit me:** no dithering or speckle patterns of any kind; never enlarge pixels (redraw at the size you need); no canvas blend modes; one light direction (upper right); check every new sprite enlarged, lit and in the dark.
- **Known gaps:** passengers have only a front view; walls, windows, luggage and lamps have not had the detail pass the figures got; win rates for a person who uses the tell are unmeasured; final name, clip and chapter two are open.

## 6. What I cannot do, so say it when it matters
- I cannot hear the sound or hold a phone. I see the game as still pictures and through numbers from test players.
- The art is drawn by code I write and check by eye in enlargements. It is slower and less sure than a pixel artist's hand. A human artist or a licensed pack costs money, which only Thomas decides.
- Test players measure whether rules hold and how hard they are. They never measure fun; his play and, later, audience numbers do.

## 7. Waiting for Thomas
- **Floor Thirteen grey toy** (chosen 5 Dec 02:04 from three pitches; `games/toy-thirteen/`, artifact slug `3441c0ed-81ac-400f-94aa-ec0ab2d4215c`; republish to that slug). A night porter drives a hotel lift by hand (drag = lever, let go = brake, a floor to stop); the call board shows which floors rang, the corridor lamps who is really there; one caller rings from the dark. Review pass done 5 Dec 11:16 (taps, lever follow, teaching order; no rule changes). Helpers: `tools/dev/ft_wild.py policies runs offset` (test players and a wild thumb, rules checked every frame; `intended,naive,rough,wild 60 0`), `tools/dev/ft_check.py W H` (real touch on a phone size, 9 checks, pictures in `/home/claude/shots/ft/`). Bot test needs `--max-seconds 200`. Web check done: the premise exists on PC (The Ardmore: Last Shift; After Hours Elevator Operator), the hand-driven lift and the lamp tell do not.
- **Hearsay grey toy** (chosen 5 Dec 02:06 from sixteen ideas; built in `games/toy-hearsay/`, published as artifact slug `6dae79c1-5e6d-40bb-b4fd-e3796991e9e5`; republish to that slug). A village in winter; the thing takes whoever sleeps alone; you pair people into houses; feuds grow each night. Review pass done 5 Dec 11:16 on his "review and improve" (lanes, names, spread outsiders, hints; web check done). On his "build" (11:29) the knock rule went in: nobody alone → it knocks at the occupied house nearest the forest; an old pair (candle) keeps still, a new pair opens and loses one. His play decides. Bot test needs `--max-seconds 220`; helpers in `tools/dev/`: `hs_site.py` (bundle on three screens), `hs_live.py` (real taps on four screens), `hs_fuzz.py` (random taps, rules checked every frame), `hs_dist.py policies runs` (survivor counts per test player), `hs_phone.py` (phone-size pictures).
- His verdict on The Night Train as it is now (look, the smoother controls, and the rules added on 5 Dec).
- **Thin Ice, grey toy 1** (`games/toy-ice/`, artifact slug `240834a3-2b6a-4389-8e84-1affecbd7d48`): he rejected the sinking-ferry idea and picked Thin Ice from four ideas on 5 Dec. His verdict by play is open. Rules, numbers and what the test players showed are in the decision log of 5 Dec. Test it with `python3 tools/dev/ice.py <players> <runs>` (wait for it to finish before reading its output; 7 players x 60 lakes takes about three minutes), take pictures with `tools/dev/iceshot.py`, and check real touch input with `tools/dev/icelive.py`.
- The three ideas he did not pick that day: Lamplighter, The Long Shadow, The Furnace (one line each in the taste log).
- On the bench from earlier, marked by him: Station Six, Rot.
