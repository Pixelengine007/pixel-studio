# Build: Lamp Duel (toy-lampduel)

Your game folder: `games/toy-lampduel/` (a grey-box toy, cycle 3 of the idea loop; the cycle's wildcard).

## The pitch
- Name: Lamp Duel
- One line: Two shadows fight on a wall; whoever stands nearer the lamp casts the giant.
- You do: Drag your fighter toward or away from the hanging lamp; your shadow strikes when you release.
- You decide: Step close for a huge, slow shadow that hits hard, or back off for a small, quick, hard-to-hit one.
- It escalates: The lamp starts swinging, then a second lamp lights, giving each fighter two shadows.
- Late vs early: Late rounds add a moth circling the lamp, throwing a third shadow that hits both sides.
- Clip moment: A tiny shadow ducks under a giant's punch, steps into the light and towers over it.
- Flavour from the card: the writer was a librarian; kind of play fight and duel; twist: let one rule change
  during play; source: old and forgotten games; premise impossible.

## The risk to design against first
The skeptic FAILED this pitch on one winning move: small-and-quick may simply dominate. Design against it
FIRST: the giant stance must reliably win somewhere. For example: the wall is finite, so a giant can corner a
quick shadow (nowhere left to dodge); a giant's hit breaks guard and shoves; a quick strike that whiffs leaves
you open to the giant's reach; and reach itself scales, so at long range only the giant can touch at all.
Both stances must beat each other somewhere, measurably (your extra test players should show a close-stance
policy and a far-stance policy each winning on some seeds), or the toy dies in part 1/part 4.

## Fun-test structures (required; ideas/setup/fun-test/design.md)
- Health swings both ways by nature of a duel: keep it that way (no one-hit stocks).
- The opponent acts on its own timing, and the swinging lamp moves the sweet spot on ITS clock, not the
  player's. When the player does nothing, when and how the duel ends should differ by seed.

## Closest existing games (deep web check)
Shadowcast (GMTK 2024: distance-to-light scaling as a PUZZLE), Shadow Boxer (puppet theme, light tints stats),
Shadow Fencer Theatre, Silhouette Showdown. No duel with the lamp-distance size/speed/power trade-off was
found. Do not copy their look or rules.

## Scope notes
- A TOY: plain readable shapes in the house pixel style (no grey boxes, no placeholder labels, no look rounds).
  One wall/screen, fights of 30-90 seconds, the stance decision made again and again. Opponent is a bot.
- Escalation steps must be real steps the api reports (status().step): fixed lamp -> swinging -> second lamp
  (-> moth if it fits the budget).
- Riskier play worth more when it comes off; fights differ by seed (lamp phase, opponent temperament).
- Clip all drawing to the playfield rectangle and check margins in your screenshots.
