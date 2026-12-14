# toy-crocodile, part 1 (calibrated tests, 200 seeded rounds a bot)

```
Part 1 (bots) for toy-crocodile: FAIL  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  FAIL  skill_shows: mean scores strong 884.3, noisy 851.3, random 855.5 (strong/noisy 1.04, noisy/random 1.00); need >= 1.0 and >= 2.0, strictly rising
  FAIL  no_simple_plan_wins: noisy mean 851.3; calm 157.0, sameSide 719.7, sameRhythm 1198.3, atOnce 160, alwaysWait 160
  pass  it_gets_harder: noisy lost 0.265 of rounds (need 0.0); failure rate earlier half 0.000, later half 0.133 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 0/200, 2: 0/200, 3: 53/200
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 3: 0.87 (need 0.2); distinct openings in 10 seeded rounds: 3 (openings reported, not gated)
  warn  risk_pays: mean score in survived rounds greedy 1189.6 vs safe 966.2; survived greedy 0.63 vs safe 0.60
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 884.3 won 155 lost 45 timeout 0; noisy mean 851.3 won 147 lost 53 timeout 0; calm mean 157.0 won 0 lost 200 timeout 0; sameSide mean 719.7 won 77 lost 123 timeout 0; sameRhythm mean 1198.3 won 0 lost 200 timeout 0; atOnce mean 160 won 0 lost 200 timeout 0; alwaysWait mean 160 won 0 lost 200 timeout 0; greedy mean 1043.8 won 126 lost 74 timeout 0; safe mean 799.5 won 120 lost 80 timeout 0; random mean 855.5 won 110 lost 90 timeout 0
```
