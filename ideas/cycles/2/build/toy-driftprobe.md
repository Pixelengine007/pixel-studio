# Build: Drift Probe (toy-driftprobe)

Your game folder: `games/toy-driftprobe/` (a grey-box toy, cycle 2 of the idea loop).

## The pitch
- Name: Drift Probe
- One line: After a blizzard, find sheep buried under snowdrifts by probing with your crook.
- You do: Walk the white field; tap to push your crook into the snow; dig where it hits wool.
- You decide: Probe deep drifts by the walls where sheep shelter, or yellow breath-holes that may just be hares.
- It escalates: Falling snow fills breath-holes; freed sheep wander back into drifts; a frozen stream cracks under your boots.
- Late vs early: Late, a ewe sheltering twins under her; dig carelessly and the bank collapses onto the lambs.
- Clip moment: The crook hits something soft, snow bursts, and a steaming sheep shoves out bleating.
- Flavour from the card: the writer was a shepherd; kind of play seeking; twist: reverse who chases whom.

## The risk to design against first
One winning move: probe the wall drifts first, then sweep the field in a pattern; chasing breath-holes is never
shown to beat the walls. Design against it: the two sources must trade off. Walls hold sheep only sometimes (and
walking there costs real time across the field, against a cold clock that drains a buried sheep's warmth);
breath-holes are certain information (something breathes there) but uncertain identity (sheep or hare), and
fresh holes pay fast while snow is filling them. A fixed wall-first route must lose to reading tonight's field.

## Closest existing games (deep web check)
Sense-then-dig jam games exist: Shovel Master (metal detector beeps near buried presents), Saint Bernard and
Mountain Rescue Training (dig people out after an avalanche), Snow Search (Minesweeper-style clues). None has
probing with a tool, the walls-vs-breath-holes decision, refilling holes or the collapse risk. Do not copy their
look or exact rules.

## Scope notes
- This is a TOY: plain readable shapes in the house pixel style are enough (no grey boxes or placeholder labels,
  but no look rounds either). One field/screen, rounds of about 60-90 seconds, the pitch's decision made again
  and again.
- The escalation steps must be real steps the api reports (status().step), because the gameplay check measures them.
- Make riskier play worth more score than safe play when it comes off, and make rounds differ by seed (where the
  sheep lie, where the holes open, which holes are hares).
