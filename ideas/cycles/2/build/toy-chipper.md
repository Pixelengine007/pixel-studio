# Build: Chipper Tangle (toy-chipper)

Your game folder: `games/toy-chipper/` (a grey-box toy, cycle 2 of the idea loop).

## The pitch
- Name: Chipper Tangle
- One line: Pick-up sticks, but the stick you pull drags every branch hooked to it.
- You do: Tap a branch in the brash pile to drag it into the chipper before the truck leaves.
- You decide: Feed a hooked tangle at once to save fuel, or free branches one by one to avoid jams.
- It escalates: Thorny brash arrives that hooks to everything it touches, merging small branches into big clumps.
- Late vs early: Late piles hide a stray glove or a hedgehog that must be lifted out first.
- Clip moment: One pull, and half the pile slithers into the chipper in a roaring spray of chips.
- Flavour from the card: the writer was a tree surgeon; kind of play shape-shift and merge; twist: make the score
  cost something; source: one rule changed in a classic game.

## The risk to design against first
One winning move: always pulling the largest tangle clears the most per tap; the pitch never says what a jam
costs. Design against it: a jam must be a real, visible, readable cost — the chipper stalls while the truck clock
runs, or spits the clump back in a worse tangle — and whether a clump jams must be readable from the pile (its
size against the chipper's mouth, thorny links that stretch). Then bulk feeding is a gamble whose odds the player
reads, single-feeding is slow but sure, and each pile makes one or the other right in places.

## Closest existing games (deep web check)
Pick-up Sticks apps (remove sticks WITHOUT disturbing the pile — here disturbing is the lever you exploit), a
toddler wood-chipper toy (Wood Chipper Truck), rope untanglers (Tangle Master), physics stick clearers (Dead
Sticks). The inversion plus the bulk-vs-single trade-off at a chipper was not found. Do not copy their look or
exact rules.

## Scope notes
- This is a TOY: plain readable shapes in the house pixel style are enough (no grey boxes or placeholder labels,
  but no look rounds either). One yard/screen, rounds of about 60-90 seconds, the pitch's decision made again
  and again.
- The escalation steps must be real steps the api reports (status().step), because the gameplay check measures them.
- Make riskier play worth more score than safe play when it comes off, and make rounds differ by seed (how the
  pile is hooked, where the glove and the hedgehog hide).
