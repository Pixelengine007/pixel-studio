# What published research says is measurable about fun (notes for the test designer)

These notes hold only theory from the literature. They name no studio game and no number from any studio build.

1. **Malone (1981), "What makes computer games fun?"** Three factors: **challenge** (a goal whose attainment is
   UNCERTAIN), **curiosity** (wanting to know what happens next), **fantasy**. Challenge requires uncertain
   outcome: if the player can tell early how the round ends, challenge is gone.

2. **Yannakakis & Hallam (2005-2007)**, a *human-verified* quantitative "interest" metric for predator/prey
   games (verified: their metric's ranking of opponent behaviours agreed with real players' stated preferences).
   Its three components, all computed from recorded play:
   - **Appropriate challenge**, from the difference between maximum and average playing time over a set of
     games: neither too easy nor too hard, and close calls matter.
   - **Behaviour diversity**, from the STANDARD DEVIATION of game durations over a set of games: when rounds
     all last the same, the opponent is predictable and interest is low.
   - **Spatial diversity / aggression** of the opponents: interesting opponents MOVE and PRESS the player
     (entropy of opponent cell visits); passive or static opposition scores low.

3. **Iida et al. (2003)**, entertainment metric for board games ("game refinement theory"): entertainment is
   high when the OUTCOME STAYS UNCERTAIN until late in the game (seesaw games); games decided early are dull.
   The metric family rewards late decidability and balanced swings.

4. **Csikszentmihalyi, flow** (via Malone/Yannakakis): engagement needs challenge roughly matched to skill,
   neither trivial nor hopeless, with immediate feedback.

5. **Koster, "A Theory of Fun" (2004); Schmidhuber (1991-2010)**: fun is the feeling of LEARNING under
   practice; a game with one trick stops being fun when the trick is learned. (The studio's existing part 1
   already measures skill gap and plan diversity, so a new test should focus on the constructs above.)

6. **Lazzaro's four fun keys** (2004): "hard fun" (challenge, close calls, fiero after near-failure) is the
   cluster the above measures capture; "easy fun" (novelty) maps to run-to-run diversity.

Summary of constructs a recorded-play test can target, each grounded above:
- **Suspense**: the outcome (final result) must not be predictable early in the round. (Malone, Iida)
- **Seesaw / setbacks**: state should move both ways; monotone, steady accumulation reads as a chore. (Iida)
- **Run-to-run diversity**: duration and course of rounds should vary across seeds. (Yannakakis S)
- **Active opposition**: pressure should come from something that acts, not only from a clock running out;
  when the player does nothing, WHEN and HOW the round ends should vary, because an agent hunts them.
  (Yannakakis aggression/spatial diversity)
- **Close calls**: wins should often be narrow, losses often near-misses. (Yannakakis challenge, Lazzaro)
