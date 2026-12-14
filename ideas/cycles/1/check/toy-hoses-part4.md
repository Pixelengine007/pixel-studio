# toy-hoses, part 4 (the case against)

Rules read (top comment of games/toy-hoses/game.js): race your sister to fill a paddling pool; both hoses run off one tap; tap a hose to stand on it, that hose stops and the other gushes; a loose nozzle whips and wastes most of its water, so every stand costs you.
Inputs: part 1 PASS (noisy bot lost 1 of 200), part 2 5 of 5 named control and goal, part 3 one defect D9 (small text at phone size), rounds file /home/claude/gc-results/cycle1/toy-hoses.json (2000 rounds, 200 a bot).
Extra fact from the adapter's author (used as a cause): the strong bots never get bucked off because they re-tap the hose they stand on every 3 s, resetting the 4 s buck timer; the trivial sameSide bot (stand on her hose forever) scored 581.6 against the noisy bot's 604.4.

## Written BEFORE any measure was computed

Case: a player stops after round one because the round asks for nothing: the same plan wins every time, the player cannot lose, and there are long stretches with nothing to do.

Cause 1: standing on her hose and doing nothing else wins, so there is no skill to learn and nothing to improve at.
- Measure 1: share of sameSide rounds won (won true), 200 rounds.
- Threshold: confirms if >= 0.50. Standard: a plan that needs no decisions should not win even half the rounds; a game where it does is solved by the first thing anyone tries.

Cause 2: a player who plays sensibly but errs now and then (noisy bot, one wrong move in 8) practically cannot lose, so nothing is at stake.
- Measure 2: share of noisy rounds lost (won false, not timed out), 200 rounds.
- Threshold: confirms if < 0.05. Standard: fewer than 1 loss in 20 rounds for a player who makes mistakes means no felt tension.

Cause 3: the hands are idle for long stretches (the strong bot taps once and waits), so attention drifts to another app.
- Measure 3: for the strong bot, the longest gap between two consecutive inputs in a round (from the start, between moves, and from the last move to the round's end), then the median over its 200 rounds.
- Threshold: confirms if the median is > 20 s. Standard: on a phone, 20 s without a touch is where attention is lost.

Rule: PART 4 fails only if at least one measure confirms its cause. Per the setup calibration rule, each measure is also run on the stored rounds of fistfight-v8, nighttrain-toy2, tanglefoot-toy3 (Thomas-approved); a measure that would also fail one of them is a note and cannot fail this toy.
Note: those stored files keep only the first 12 moves of non-strong/greedy/safe bots, so measure 3 uses the strong bot (moves kept whole); measures 1 and 2 use no moves.

## Values (script /tmp/p4_hoses.py, python3 -I; thresholds unchanged)

| Measure | toy-hoses | threshold | confirms? | fistfight-v8 | nighttrain-toy2 | tanglefoot-toy3 | would fail an approved build? |
|---|---|---|---|---|---|---|---|
| 1 sameSide win share | 0.990 (198/200) | >= 0.50 | YES | 0.000 | 0.000 | 0.000 | no, so it stands |
| 2 noisy loss share | 0.005 (1/200) | < 0.05 | would, but NOTE only | 1.000 | 0.035 | 0.005 | yes (nighttrain 0.035, tanglefoot 0.005), so it cannot fail this toy |
| 3 strong median longest input gap | 47.6 s | > 20 s | YES | 1.7 s | 7.0 s | 6.8 s | no, so it stands |

Reading: measure 1 is the damning one: standing on her hose forever wins 99% of rounds (581.6 vs noisy 604.4), so there is nothing to learn. Measure 3: in a roughly 107 s round the strong bot's inputs are about 7 per round (stand, a few re-taps that only keep the buck timer reset, return), leaving a median longest idle stretch of 47.6 s; the re-tap trick the adapter's author names means the one skilled act is a chore every 3 s that changes nothing visible, not a decision. Measure 2 is only a note: the noisy bot almost never loses (0.5%), but two approved builds are as forgiving, so it is not held against this toy.

PART 4: FAIL (measures 1 and 3 confirm their causes)
