# toy-rideout VERSION 2, part 1 (calibrated tests, 200 seeded rounds a bot)

```
Part 1 (bots) for toy-rideout: PASS  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  pass  skill_shows: mean scores strong 192.6, noisy 134.9, random 62.5 (strong/noisy 1.43, noisy/random 2.16); need >= 1.0 and >= 2.0, strictly rising
  pass  no_simple_plan_wins: noisy mean 134.9; calm 122.5, sameSide 55.3, sameRhythm 63.7, atOnce 84.6, alwaysWait 66
  pass  it_gets_harder: noisy lost 0.430 of rounds (need 0.0); failure rate earlier half 0.000, later half 0.147 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 0/200, 2: 0/200, 3: 14/200, 4: 72/186
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 4: 0.52 (need 0.2); distinct openings in 10 seeded rounds: 3 (openings reported, not gated)
  warn  risk_pays: mean score in survived rounds greedy 172.7 vs safe 200.2; survived greedy 0.16 vs safe 0.94
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 192.6 won 188 lost 12 timeout 0; noisy mean 134.9 won 114 lost 86 timeout 0; calm mean 122.5 won 125 lost 75 timeout 0; sameSide mean 55.3 won 0 lost 200 timeout 0; sameRhythm mean 63.7 won 5 lost 195 timeout 0; atOnce mean 84.6 won 16 lost 184 timeout 0; alwaysWait mean 66 won 9 lost 191 timeout 0; greedy mean 89.9 won 32 lost 168 timeout 0; safe mean 192.6 won 188 lost 12 timeout 0; random mean 62.5 won 1 lost 199 timeout 0
```
