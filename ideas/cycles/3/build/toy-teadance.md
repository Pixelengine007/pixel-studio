# Build: Tea Dance (toy-teadance)

Your game folder: `games/toy-teadance/` (a grey-box toy, cycle 3 of the idea loop).

## The pitch
- Name: Tea Dance
- One line: Pair partners at the village tea dance; every good pair leaves the floor.
- You do: Drag a waiting dancer onto a partner; matched pairs waltz, score, and go home.
- You decide: Pair two great dancers for a big score, or split them to lift weaker pairs and keep the floor full.
- It escalates: New dances get called: the tango needs tall-short pairs, the conga needs a line of five.
- Late vs early: Late, a widower arrives who only dances with someone who has danced already.
- Clip moment: A wallflower finally gets matched and the whole hall turns to watch them spin.
- Flavour from the card: the writer was a grandmother who knits; kind of play sort and match; twist: make the
  score cost something; source: board game mechanisms.

## The risk to design against first
One winning move (the skeptic passed it only conditionally): pair-the-best versus split-the-best must truly
trade off. Tune so each wins somewhere: a crowded floor makes greedy big pairs costly (waiting dancers sour
and storm out, which COSTS score), a thin floor makes splitting wasteful. The caller's dances must change
which pairings are legal often enough that no fixed policy survives a round.

## Fun-test structures (required; ideas/setup/fun-test/design.md)
- The score must be able to FALL and RECOVER: dancers who wait too long storm out and take points with them;
  a souring hall is a visible setback the player claws back by getting the right pairs up.
- Pressure must come from something that ACTS with its own variable timing: the caller changes the dance on
  an unpredictable clock; latecomers and the widower arrive and press. A plain countdown is not enough: when
  the player does nothing, when and how the round ends should differ by seed.

## Closest existing games (deep web check)
Matchmaker 3000 (itch jam: drag-pair with compatibility, dating theme), DynaDate, Paired Off. The leaving
floor, the great-vs-weak trade-off and the called dances are the rule gap. Do not copy their look or rules.

## Scope notes
- A TOY: plain readable shapes in the house pixel style (no grey boxes, no placeholder labels, no look rounds).
  One hall/screen, rounds of 60-90 seconds, the pitch's decision made again and again.
- Escalation steps must be real steps the api reports (status().step).
- Riskier play worth more when it comes off; rounds differ by seed (who waits, their traits, the call order).
- Clip all drawing to the playfield rectangle and check margins in your screenshots.
