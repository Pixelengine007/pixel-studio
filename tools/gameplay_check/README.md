# The gameplay check, part 1: bots

Part 1 of "The gameplay check" in the idea-loop plan (Claude Project doc `claude/2026-12-13-idea-plan.md`). Bots play
hundreds of seeded rounds of a toy; six measured tests then try to make the toy fail. A pass means "passed the checks",
never "fun".

| File | What it is |
| --- | --- |
| `gc.js` | Shared, the same for every game: the list of bots, `GC.decide()` (how bots choose at a decision) and `GC.round()` (one seeded round). |
| `adapters/<name>.js` | One per game: what a player sees, what the bots do in that game, what a step, a score and a risky option are. |
| `run.py` | Opens the game in headless Chrome in bot mode and plays `--rounds` seeded rounds with every bot. Writes JSON. |
| `tests.py` | The six tests on that JSON, with the starred numbers from `ideas/check-settings.json`. |
| `build.py` | Exports an old build (a commit) with its own `shared/` and `vendor/`, to serve as the site root. |

```
python3 tools/gameplay_check/build.py hearsay-v20 b657fe6 hearsay        # -> /home/claude/check-builds/hearsay-v20
python3 tools/gameplay_check/run.py hearsay --root /home/claude/check-builds/hearsay-v20 --rounds 200
python3 tools/gameplay_check/tests.py /home/claude/gc-results/hearsay.json
```
For a toy in the current tree, leave out `--root`. Start with `--rounds 5 --workers 1` and look at a few rounds before
running 200.

## Writing an adapter

An adapter is a plain script, loaded into the game page after the game has registered its API. It sets
`window.GC_ADAPTER` and contains one line `const GAME_FOLDER = '<folder under games/>';` (run.py reads it).
`hearsay.js` is the reference.

```js
window.GC_ADAPTER = {
  name, maxFrames,            // a round that reaches maxFrames counts as timed out (not survived)
  reset(seed, ctx),           // start a fresh round of the game with this seed; return when it is in play
  view(),                     // what a player can see on the screen now: the ONLY thing bots may read
  input(view, ctx),           // this frame's input from the bot named ctx.bot: { down, x, y, left, right, ... } as the game reads it
  status(),                   // { over, won }
  score(),                    // the game's own score: window.__studio.api.status().score (summed if a round spans several of the game's rounds)
  step(),                     // the escalation step now, from 0; when the round is lost, the step the loss belongs to
  survived(status),           // optional: did the round survive (default: won)
  extra(),                    // optional: anything worth printing per round
  decisions,                  // optional: 'poll' when the bot looks again and again at a choice that stays in force (guard,
                              // punch, step): a decision then counts only when the options or the best of them change
};
```

**Bots** (the plan's list; `ctx.bot` names one). Bots may read only `view()`: what is drawn on the screen for the player,
never hidden identities, the random-number state or anything to come that the screen does not show.

| Bot | What it is |
| --- | --- |
| `strong` | Looks ahead and uses the core decision. The game's own intended test player may be used only if it reads nothing hidden. It looks again before every decision, so it can put a slip right. |
| `noisy` | The strong bot with a wrong move in 1 of 8 of its decisions (`ctx.noise`, set in setup); a slip is the next-best option. `GC.decide()` does this. |
| `calm` | The simplest plan a calm player would try: one sensible rule of thumb, no look-ahead. |
| `sameSide` | One trick: always the same side, direction or target. |
| `sameRhythm` | One trick: the same input at a fixed rhythm, whatever happens on screen. |
| `atOnce` | One trick: act at every first chance, never wait or read. |
| `alwaysWait` | One trick: never act, or wait as long as the game allows. |
| `greedy` | The strong bot, but it always takes the risky option. |
| `safe` | The strong bot, but it never takes the risky option. |
| `random` | A random option at every decision. |

**Decisions.** Wherever a bot chooses between options, call `GC.decide(ctx, options)` with
`options = [{ label: 'kind:detail', value, risky?, calm? }, ...]`: `value` is the strong bot's estimate (higher is
better), `risky` is `true` on the risky option(s) and `false` on the safe one(s) of a decision that has risk in it (leave
it out otherwise), `calm` is the calm bot's estimate if it differs. `decide` records the move. One-trick bots that do
not choose call `ctx.rec.move('kind:detail')` when they act, so their moves are recorded too.
A move's kind (before the `:`) is what the "Rounds differ" test compares: use a handful of kinds that say what sort of
move it is (e.g. `punch`, `guard`, `step-in`, `step-back`); the detail makes openings comparable (which target, where).

**Choose these before you run anything, write them at the top of the adapter with the reason, and do not change them
to get a verdict:**
- *Round*: one go as a player meets it, from start to win or loss (a week, a night, a run, a ladder of fights).
- *Escalation steps*: the stages the game's own rules escalate through as the round goes on (nights, waves, tunnels,
  fights, guests). If the rules have none, say so and use equal parts of the round's progress.
- *Score*: the game's own (`status().score`).
- *Risky option*: a choice the game offers whose reward is higher but which raises the chance of losing (running that is
  heard, luring several enemies at once for a combo). If the game offers none, mark nothing risky and say so: the
  "Risk choice exists" test then fails the toy, which is the right answer.

Never change the game's code. Reading a level from the address (as Fist Fight does) may be set with
`history.replaceState` before a reset. Keep the strong bot honest: if it plays worse than a careful person would, the
"Skill shows" test means nothing.

## The tests (tests.py), as calibrated in setup

The plan's six tests, with the changes setup made on the five builds with a known verdict (`ideas/calibration.md`). The
numbers live in `ideas/check-settings.json`.

| Test | The toy passes when | It catches | Gate |
| --- | --- | --- | --- |
| Skill shows | mean scores: strong above noisy, noisy at least 2 x random, strictly rising | No real decision | yes |
| No simple plan wins | calm and every one-trick bot score below the noisy bot (means) | "Too easy" | yes |
| It gets harder | the noisy bot's failure rate over the later half of the steps (steps reached by 20+ rounds) is above the earlier half, and above 0 | No escalation | yes |
| The start is fair | the noisy bot reaches step 1 in at least half its rounds | Too hard at the start | yes |
| Rounds differ | the strong bot's mix of move kinds at the last step differs from step 0's by a fifth; openings are reported | "The same after a while" | reported only |
| Risk pays | greedy's mean score in survived rounds is above safe's, and greedy survives fewer | No risk-or-reward choice | reported only |
| Risk choice exists | some decision offered a risky option | No risk-or-reward choice | yes |

The noisy bot slips at 1 in 8 decisions, and a slip is the next-best option (`gc.js`). In an adapter that polls a choice that
stays in force (`decisions: 'poll'`), a decision counts only when the situation changes.

## Parts 2-4

- **Part 2, first look:** `first_look.py GAME --out DIR` saves six frames (seconds 1, 2, 3, 4, 6, 8, the game's own test player).
  Five fresh contexts that can see images, each a different ordinary persona, get only the frames in a neutrally named folder and
  answer CONTROL / GOAL / AVOID. Write the right answers down before reading theirs. Passes at 4 of 5 naming control and goal.
- **Part 3, defects:** `defect_strips.py GAME --out DIR` saves runs of consecutive frames (start, middle, end and restart). A fresh
  reviewer goes through the rows in `ideas/setup/defects/rows.md`. Any defect fails, except placeholder art (D5) and words over
  words (D9), which go on the fix list and must be fixed before the reel.
- **Part 4, the case against:** a fresh judge follows `ideas/setup/gameplay-check/part4-brief.md`. Before a measure may fail the
  toy, run it on the stored rounds of every known-pass build (`ideas/setup/gameplay-check/results/*.json.gz`); a measure that
  would fail one of them is only a note.
