# toy-rideout, part 1 (calibrated tests, 200 seeded rounds a bot)

```
Part 1 (bots) for toy-rideout: FAIL  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  FAIL  skill_shows: mean scores strong 172.1, noisy 88.1, random 57 (strong/noisy 1.95, noisy/random 1.55); need >= 1.0 and >= 2.0, strictly rising
  FAIL  no_simple_plan_wins: noisy mean 88.1; calm 78.6, sameSide 55.5, sameRhythm 53.9, atOnce 125.9, alwaysWait 53.4
  pass  it_gets_harder: noisy lost 0.760 of rounds (need 0.0); failure rate earlier half 0.005, later half 0.284 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 2/200, 2: 10/198, 3: 45/188, 4: 95/143
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 4: 0.51 (need 0.2); distinct openings in 10 seeded rounds: 3 (openings reported, not gated)
  warn  risk_pays: mean score in survived rounds greedy None vs safe 196.0; survived greedy 0.00 vs safe 0.81
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 172.1 won 163 lost 37 timeout 0; noisy mean 88.1 won 48 lost 152 timeout 0; calm mean 78.6 won 36 lost 164 timeout 0; sameSide mean 55.5 won 0 lost 200 timeout 0; sameRhythm mean 53.9 won 1 lost 199 timeout 0; atOnce mean 125.9 won 115 lost 85 timeout 0; alwaysWait mean 53.4 won 0 lost 200 timeout 0; greedy mean 53.4 won 0 lost 200 timeout 0; safe mean 172.1 won 163 lost 37 timeout 0; random mean 57 won 0 lost 200 timeout 0
```
