# Build: Crocodile Line (toy-crocodile)

Your game folder: `games/toy-crocodile/` (a grey-box toy, cycle 1 of the idea loop).

## The pitch
- Name: Crocodile Line
- One line: Lead a hand-holding line of schoolkids across the park to the van; the tail whips.
- You do: Drag the teacher at the front; the chain follows, stretching on straights and whipping wide on turns.
- You decide: Each turn: cut it tight and the tail whips into benches and ponds, or swing wide and kids wander off.
- It escalates: A loose dog the kids swerve from; a puddle; one kid sits down and the whole line swings round him.
- Late vs early: Late, another school's line crosses yours, hands swap, and you can arrive with the wrong kids.
- Clip moment: The last three kids whip round a lamppost in a full circle, still holding hands, giggling.
- Flavour from the card: the writer was an ice-cream van driver; kind of play swing, pull and stretch; twist: swap who controls what.

## The risk to design against first
One winning move: if wandering off is toothless, swinging wide on every turn always works. Design against it: wide turns cost real time (strayed kids must be re-collected one by one) against a van that leaves at a bell, so tight-and-risky saves the day when you are late.

## Closest existing game (web check)
Children Overseer (https://outersoda.itch.io/children-overseer): There you walk freely and click kids to leash them; ours is one continuous chain steered from the front, where turn radius and tail whip are the decisions, with line-swapping late. Do not copy its look or exact rules.

## Scope notes
- This is a TOY: plain readable shapes in the house pixel style are enough (no grey boxes or placeholder labels, but no
  look rounds either). One room/screen, rounds of about 60-90 seconds, the pitch's decision made again and again.
- The escalation steps must be real steps the api reports (status().step), because the gameplay check measures them.
- Make riskier play worth more score than safe play when it comes off, and make rounds differ by seed.
