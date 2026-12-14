# Brief: gameplay-check adapter writer (cycle step 8, part 1)

You write the bot adapter for one toy in /home/claude/pixel-studio. You did not build it and you give no verdict on it:
you only make the bots able to play it. Do not read anything under `ideas/` and nothing about how anyone judged any game.

1. Read `tools/gameplay_check/README.md` (the spec) and `tools/gameplay_check/adapters/hearsay.js` (the reference).
2. Read your toy's `games/<folder>/game.js` and its `index.html`, and play a few rounds headless to understand it
   (`?mode=bot`, `window.__studio.step/setInput`, as the spec shows).
3. Decide and write at the top of the adapter, before your first full run: what one round is, what the escalation steps
   are, what the score is (always the game's own `status().score`), which option is risky and why, and the move kinds.
   If the game offers no risky option, mark nothing risky and say so.
4. Write `tools/gameplay_check/adapters/<adapter-name>.js` with all the bots the spec asks for. Use `decisions: 'poll'`
   only if your bot polls a choice that stays in force.
5. Test it: `python3 tools/gameplay_check/run.py <adapter-name> --rounds 30 --out /tmp/<adapter-name>-smoke.json`
   (for a toy in the tree, leave out `--root`; the adapter's page is `games/<folder>/index.html`). Check that no bot
   errors, the strong bot wins more than random, and moves are recorded. Fix your adapter until the smoke run is clean;
   never change the game.
6. Reply with: the adapter file path, your definitions (round, steps, score, risky option, move kinds), and anything in
   the game that the bots cannot see or do (a limit of the adapter, for the record).
