Part 1 (bots) for floor-thirteen: FAIL  (200 seeded rounds a bot, noise 0.125, 0 crashed)
  pass  skill_shows: mean scores strong 220, noisy 215.3, random 18.2 (strong/noisy 1.02, noisy/random 11.83); need >= 1.0 and >= 2.0, strictly rising
  pass  no_simple_plan_wins: noisy mean 215.3; calm 34.9, sameSide 33, sameRhythm 0, atOnce 34.9, alwaysWait 0
  pass  it_gets_harder: noisy lost 0.030 of rounds (need 0.0); failure rate earlier half 0.003, later half 0.005 (need later >= 1.0 x earlier); per step 0: 0/200, 1: 2/200, 2: 0/198, 3: 1/198, 4: 1/197, 5: 2/196, 6: 0/194
  pass  start_is_fair: noisy reached step 1 in 1.00 of rounds (need 0.5)
  pass  rounds_differ: move mix step 0 vs step 6: 1.00 (need 0.2); distinct openings in 10 seeded rounds: 10 (openings reported, not gated)
  warn  risk_pays: no decision with a risky option was recorded; mean score in survived rounds greedy 220 vs safe 220; survived greedy 1.00 vs safe 1.00
  FAIL  risk_choice_exists: no decision with a risky option was recorded: the adapter found no risk-or-reward choice in the game
  bots: strong mean 220 won 200 lost 0 timeout 0; calm mean 34.9 won 0 lost 200 timeout 0; sameSide mean 33 won 0 lost 200 timeout 0; sameRhythm mean 0 won 0 lost 200 timeout 0; atOnce mean 34.9 won 0 lost 200 timeout 0; alwaysWait mean 0 won 0 lost 200 timeout 0; greedy mean 220 won 200 lost 0 timeout 0; safe mean 220 won 200 lost 0 timeout 0; random mean 18.2 won 0 lost 200 timeout 0; noisy mean 215.3 won 194 lost 6 timeout 0
