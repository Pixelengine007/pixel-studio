Part 1 (bots) for toy-train: PASS  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  pass  skill_shows: mean scores strong 158.7, noisy 155.6, random 62.5 (strong/noisy 1.02, noisy/random 2.49); need >= 1.0 and >= 2.0, strictly rising
  pass  no_simple_plan_wins: noisy mean 155.6; calm 140.1, sameSide 19.6, sameRhythm 0, atOnce 89.2, alwaysWait 0
  pass  it_gets_harder: noisy lost 0.035 of rounds (need 0.0); failure rate earlier half 0.000, later half 0.027 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 7/200, 2: 0/63
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 2: 0.52 (need 0.2); distinct openings in 10 seeded rounds: 10 (openings reported, not gated)
  warn  risk_pays: mean score in survived rounds greedy 159.0 vs safe 159.9; survived greedy 0.99 vs safe 0.99
  pass  risk_choice_exists: a decision with a risky option was recorded
  bots: strong mean 158.7 won 198 lost 2 timeout 0; calm mean 140.1 won 165 lost 35 timeout 0; sameSide mean 19.6 won 0 lost 198 timeout 2; sameRhythm mean 0 won 0 lost 200 timeout 0; atOnce mean 89.2 won 95 lost 105 timeout 0; alwaysWait mean 0 won 0 lost 200 timeout 0; greedy mean 158.4 won 199 lost 1 timeout 0; safe mean 158.7 won 198 lost 2 timeout 0; random mean 62.5 won 52 lost 148 timeout 0; noisy mean 155.6 won 193 lost 7 timeout 0
