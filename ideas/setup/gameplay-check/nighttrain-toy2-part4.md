# Part 4 (the case against) for nighttrain-toy2

## Causes, measures, thresholds (written before computing)
1. Round too short to matter: the round is over before it builds anything. Measure: median round length in seconds (frames/60) of the strong bot's rounds. Confirms if < 15 s (a round under 15 s is a flick, not a play).
2. No tension: the player is never in danger, so nothing is at stake. Measure: share of the noisy bot's rounds that were won with zero grabs (extra.grabs == 0). Confirms if >= 90% (a game where nine rounds in ten pass without any threat is a chore).
3. Round two is round one: the same plan works every time. Measure: share of the strong bot's rounds whose full move-label sequence equals the most common sequence. Confirms if >= 50% (if half of all rounds are identical, a replay shows nothing new).

## Results
1. Median strong round: 31.4 s (threshold < 15 s). Not confirmed.
2. Noisy rounds won with zero grabs: 73.5% of 200 (threshold >= 90%). Not confirmed.
3. Most common strong move sequence: 1.5% of 200 rounds (threshold >= 50%). Not confirmed.

PART 4: PASS
