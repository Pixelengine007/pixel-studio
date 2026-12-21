# Fun test, part 2: design

An automated test that scores a game's recorded bot play (a rounds file, see `data-format.md`) for the
measurable correlates of fun named in `research-notes.md`. Every threshold below comes from a general standard
in that literature. None was fitted to any game. This test is a screen, not a judge: it can show that a game
lacks a known ingredient of fun, but it cannot show that a game is fun.

## Shared definitions (used by every measure)

- **Rounds of bot B**: all objects in `results` with `bot == B`. If a bot has fewer than 30 rounds, every measure
  that names it is **unmeasurable**. An unmeasurable measure counts as **fail** and is reported as
  "unmeasurable", with the reason.
- **Duration of a round** `D`: the `frames` field if it is a number greater than 0. If not, use the `f` of the
  last timeline sample if that is greater than 0. If neither exists, the round has no duration and is left out
  of any measure that needs one. If more than half of a bot's rounds are left out, the measure is unmeasurable.
- **Timeline of a round**: the `timeline` samples sorted by `f`, keeping only samples where `f` and `score` are
  both finite numbers. A timeline is **usable** if it has at least 2 such samples. A round with an unusable
  timeline is left out of any measure that needs a timeline, under the same "more than half → unmeasurable" rule.
- **Score at fraction p** of a round, `S(p)`: let `F = p × D`. Take the last sample with `f ≤ F`. If no sample
  has `f ≤ F`, take the first sample. No interpolation.
- **Won**: `won === true`. Anything else (false, null, missing) counts as not won.
- **Standard deviation**: population standard deviation (divide by n). **Median**: for an even count, the mean
  of the two middle values.
- **CV(x)** (coefficient of variation) of a list x: `sd(x) / mean(|x|)`. If `mean(|x|) = 0`, CV = 0.

## The five measures

### M1. Suspense: can the result be called at half-time?

- **Construct**: suspense, meaning the outcome stays uncertain until late. Sources: Malone (1981), where
  challenge needs an uncertain goal; Iida et al. (2003), where games decided early are dull; flow, where the
  challenge is neither trivial nor hopeless.
- **Bot**: `noisy`.
- **Computation**:
  1. `w` = the share of noisy rounds won.
  2. **Gate**: if `w < 0.20` or `w > 0.85`, M1 **fails** ("result predictable before the round starts").
     This also covers the all-wins and all-losses cases.
  3. For every noisy round with a usable timeline and a duration, compute `h = S(0.5)`.
  4. Compute the AUC of `h` as a predictor of a win. Take every pair (one won round `a`, one lost round `b`).
     Score each pair 1 if `h_a > h_b`, 0.5 if `h_a = h_b`, and 0 if `h_a < h_b`. AUC is the mean over all
     pairs. Then set `AUC* = max(AUC, 1 − AUC)`, because a score that falls on the way to a win predicts just
     as well.
  5. If no pair exists after rounds were left out, M1 is unmeasurable.
- **Pass**: `0.20 ≤ w ≤ 0.85` **and** `AUC* ≤ 0.80`.
- **Justification**: given one won round and one lost round, someone looking only at the score at half-time
  should pick the winner no more than four times in five. If they can do better than that, the second half of a
  round is decided before it is played. The win-rate band is the flow condition: a decent player should
  neither nearly always win nor nearly always lose.

### M2. Seesaw: do fortunes turn within a round?

- **Construct**: seesaw and setbacks, meaning the state moves both ways and is not a steady, monotone climb.
  Source: Iida et al. (2003), which rewards balanced swings.
- **Bot**: `noisy`.
- **Computation**, for each noisy round with a usable timeline. Let the scores be `s_0 … s_n` in timeline
  order.
  1. `R = max(s) − min(s)`. If `R = 0`, the round has no swing.
  2. `h = 0.10 × R`.
  3. Scan the scores in order with these variables: `P` (running peak), starting at `s_0`; `inDraw`, starting
     false; `L` (low of the drawdown), starting at +∞. For each `s_i`:
     - if `inDraw` and `s_i ≥ L + h`, the round **has a swing**; stop.
     - `P = max(P, s_i)`.
     - if `s_i ≤ P − h`, set `inDraw = true` and `L = min(L, s_i)`.
     - else if `inDraw`, set `L = min(L, s_i)`.

     In words: the score falls at least a tenth of its range below an earlier peak, and later climbs back at
     least a tenth of its range from the low of that fall.
  4. `seesawShare` = (rounds with a swing) / (rounds with a usable timeline).
- **Pass**: `seesawShare ≥ 0.50`.
- **Justification**: a turn of fortune (a setback, then a recovery) should be part of the typical round, the
  median round, and not a rare exception. A round in which the score only accumulates reads as a chore (Iida).

### M3. Run-to-run diversity: is the next round a different round?

- **Construct**: behaviour diversity, meaning rounds that all last the same signal a predictable world.
  Sources: Yannakakis & Hallam, the S component (the standard deviation of game durations); Lazzaro's "easy
  fun" (novelty).
- **Bot**: `noisy`.
- **Computation**:
  1. `cvD` = CV of the durations of noisy rounds that have a duration.
  2. `cvS` = CV of the final `score` of noisy rounds where `score` is a finite number. If fewer than 30 rounds
     have one, set `cvS = 0`.
  3. `modeShare` = the largest number of noisy rounds that share exactly one duration value, divided by the
     number of rounds that have a duration.
- **Pass**: (`cvD ≥ 0.20` **or** `cvS ≥ 0.20`) **and** `modeShare ≤ 0.50`.
- **Justification**: when the same player retries, the next round should typically differ by at least a fifth
  in how long it lasts or how well it goes, which is enough to notice without a stopwatch. No more than half the
  rounds may end on the very same frame, because then the clock and not the play decides when the round ends.
  Either length or score may carry the variety, so a game with a fixed-length win still passes if its scores
  vary.

### M4. Active opposition: does the world come for an idle player?

- **Construct**: active opposition, meaning interesting opponents move and press the player, and passive or
  static opposition scores low. Source: Yannakakis & Hallam, aggression and spatial diversity. In this file
  format that becomes: when the player does nothing, *when* and *how* the round ends should vary, because
  something acts.
- **Bot**: `alwaysWait`. If it is absent, M4 is unmeasurable.
- **Computation**:
  1. `cvW` = CV of the durations of alwaysWait rounds.
  2. `clockShare` = the share of alwaysWait rounds with `timedOut === true`.
  3. The end category of each alwaysWait round is `"timeout"` if `timedOut === true`, else `"won"` if won,
     else `"lost@" + String(failedAt)` (so a null `failedAt` gives `"lost@null"`). `endModeShare` = the share of
     rounds in the most common category.
- **Pass**: `cvW ≥ 0.20` **and** `clockShare ≤ 0.50` **and** `endModeShare ≤ 0.90`.
- **Justification**: if something hunts an idle player, it catches them at different moments and sometimes in
  different ways (the same one-fifth standard as M3). An idle player who usually just runs out the clock is
  facing a timer and not an opponent. The 0.90 cap on the end category is deliberately loose, since one kind of
  threat is allowed; it fails only a world that always ends an idle player the same way.

### M5. Close calls: are wins narrow and losses near-misses?

- **Construct**: close calls, meaning appropriate challenge where close calls matter. Sources: Yannakakis &
  Hallam's challenge component (maximum against average playing time); Lazzaro's hard fun and fiero after a
  near failure.
- **Bots**: `noisy` and `strong`, paired by `seed`.
- **Computation**:
  1. **Near-miss losses.** `Dwin` = the median duration of noisy won rounds. If there are none, use strong won
     rounds. If there are none of those either, M5 **fails** ("hopeless").
     For each noisy lost round with a duration, compute `progress = min(1, D / Dwin)`.
     `nearShare` = (lost rounds with `progress ≥ 0.75`) / (lost rounds with a duration).
     If noisy has no lost rounds, M5 **fails** ("no losses, so no close calls").
  2. **Narrow wins.** Take the seeds where the strong round was won and a noisy round with the same seed
     exists. `flip` = the share of those seeds where the noisy round was **not** won. If there are no such
     seeds, M5 **fails**.
- **Pass**: `nearShare ≥ 0.30` **and** `flip ≥ 0.15`.
- **Justification**: if failure were spread evenly along the way, 25% of losses would land in the last quarter.
  Requiring 30% asks that losing more often than chance feels like "almost made it". And if roughly one slip in
  eight decisions turns at least one in seven winnable rounds into a loss, a win was not safe until it was won.
  Both together are what makes wins feel earned and losses feel unfair enough to retry.

## Verdict rule

The fun test **passes** when **M1 (Suspense) passes and at least three of M2–M5 pass**, so at least four of
five in total. Suspense is mandatory because it is the one construct every source agrees on: Malone's
uncertain challenge, Iida's late decidability, Yannakakis's appropriate challenge and the flow condition. A game
whose result can be called at half-time is not a game in their sense, however well it does elsewhere. One of the
other four may fail, because each one is a correlate and not a requirement, and some legitimate designs miss
exactly one by construction. A pure survival game whose score never falls fails M2, for example, and a pure
puzzle with no opponent fails M4. Missing two of them means the game lacks several independent ingredients
that the literature ties to interest, and that is the case the test exists to catch. The report always lists
every measure's value and pass or fail, and not only the verdict. An unmeasurable measure counts as a fail and is
named as such.

## What this test cannot see

The test reads only what bots do and what the score does, so it reaches at most Malone's *challenge* and part of
his *curiosity*. It is blind to his third factor, **fantasy**: who you are, what the world is and why it
matters. It is also blind to everything carried by the senses and the hand. That includes **theme** and story;
**feel in the hand**, meaning how a tap or drag responds, weight, timing and juice; **sound**; **look**; and
**humour**. It cannot see Koster's and Schmidhuber's *learning*, which this test deliberately leaves to part 1, or
whether the idea is fresh. A bot does not get bored, scared or delighted, so a game can pass all five measures
and still be dull to a person, and a game can fail one and still be loved for its world or its jokes. Also, none
of these thresholds has yet been checked against real players for this kind of game. Yannakakis's metric was
verified on predator/prey games, and the rest is theory. So a pass means "has the structure that fun games tend
to have", a fail means "is missing something that usually matters", and only people playing it can say whether
it is fun.
