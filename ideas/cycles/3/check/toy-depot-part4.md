# Part 4 (case against) for toy-depot (Night Depot, v2)

## Written before computing anything

Disclosure: before writing this I had the task's summary (bot wins and means, fun-test M1-M5) and had seen the rounds
file's structure; my first read of game.js also ran past the top comment into the first 120 lines (noise and whistle code).

Case: a player stops after the first round because...
1. C1 Settled early: the night is decided long before dawn, so the last stretch is waiting on the clock.
   Measure M1: in the noisy bot's won rounds, the median share of the round left after the moment from which penned stays
   at 5 (the quota) or more to the end (timeline, 1 sample a second).
   Threshold: confirmed if > 0.33 (standard: more than a third of a round played with the result already settled).
2. C2 Unexplained loss: a new player loses mostly to sleeping houses waking, a rule no first-look viewer understood.
   Measure M2: among lost rounds of the noisy and calm bots together, the share whose extra.reason is houses waking.
   Threshold: confirmed if > 0.50 (standard: most losses come from a rule the player was not seen to understand).
3. C3 Empty choice: rushing never pays, so there is nothing to gamble on differently in a second round.
   Measure M3: share of seeds where greedy scores strictly higher than safe on the same seed.
   Threshold: confirmed if < 0.10 (standard: an option that is the better one less than 1 time in 10 is not a choice).

## Computed (python3 -I over toy-depot-rounds-v2.json, 200 rounds a bot)
- M1 = 0.445 (median over 152 won noisy rounds; middle half 0.23-0.62; about 37 s of 84). Threshold > 0.33. Confirmed: YES.
- M2 = 0.471 (81 of 172 lost noisy + calm rounds are THE TOWN WOKE UP). Threshold > 0.50. Confirmed: NO (close).
- M3 = 0.105 (greedy scores higher than safe on 21 of 200 seeds, 9 ties). Threshold < 0.10. Confirmed: NO (by 2 seeds).

## How much the confirmed cause holds (context, not part of the verdict; nothing above was changed)
- M1 looks only at won rounds, so "settled" is hindsight. Of 177 noisy rounds that reached 5 penned, 25 (14%) still lost
  (22 to the town waking). After the settle moment a won round gains 1.4 more trams on average and holds a median 59% of its
  moves. So the player is not idle and the win is not safe: the measure is met, "waiting on the clock" is overstated.
- M1 was not run on the known passes (Fist Fight v8, Night Train toy 2, Tanglefoot toy 3): their stored rounds have no
  timeline and I saw no quota. So the setup rule in part4-against-known.md (a measure may fail a toy only if it fails no
  approved build) can be neither met nor broken by this measure. Whether an untestable measure may fail a toy is the
  caller's call; under the brief as written it does.

## The facts I was asked to probe
- Part 1 pass, substance or scoring: the skill gap is real in wins, which the house-point scoring does not touch: strong
  155 wins, sameRhythm 70, calm 76, sameSide 32, random 25, atOnce 17. Same seed: strong alone wins 100 times against
  sameRhythm alone 15. The score ratio itself is scoring-sensitive; I did not recompute the 1.78 / 2.29.
- Rush: greedy wins 61 against safe 155 (safe alone wins 103 seeds, greedy alone 5). On the 52 seeds both win, greedy
  scores 659 against 763 and pens 5.3 trams against 6.7. But greedy rushes in 82% of its moves, so this shows that rushing
  all the time is bad, not that a well-timed rush never pays. No bot tests that.
- Town waking: it is also 36 of the strong bot's 45 losses. With no first-look viewer understanding noise, this is a real
  risk although M2 did not confirm.
- rounds_differ 0.09 and fun-test M3/M4: not tested by these measures.

Limits: thresholds were chosen after seeing the task's summary of results (see the disclosure above).

PART 4: FAIL (C1 confirmed)

---
# Ruling (loop runner, 22 Dec)
Part 4 does NOT fail the toy. The setup rule (ideas/setup/gameplay-check/part4-against-known.md) says a measure
may fail a toy only if it fails no approved build; C1 cannot be tested on the approved builds (their stored
rounds carry no timeline and no pen quota), so under the written rule it may not be used to fail. C1 also
judges with hindsight (14% of its "settled" rounds still lost; a median 59% of moves come after the point it
calls settled). C2 (0.471 vs >0.50) and C3 (0.105 vs <0.10) did not confirm even with thresholds set after
seeing the data (disclosed by the judge). Residue for the shelf entry and future fix work: late-night slack on
won rounds, the town-waking rule that no first-look viewer understood, and a rush that never pays as any bot
plays it.
