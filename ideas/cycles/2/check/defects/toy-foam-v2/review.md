# Review: toy-foam v2 (seed 5, intended policy, round won)

**Result: 1 defect (D9). Rows D1-D8 and D10 pass on the frames; D7 could not be fully confirmed (see its paragraph).**

**D1 Objects slide over the ground.** Pass. In the mid strip the foam bands fragment and shrink in place with no lateral drift. In the end strip the bubble trail at the left holds its place while the open-water patch at bottom right grows with a head in it. The tiny lifeguard figure and the foam level stay put. Nothing walks, so there is nothing to slide.

**D2 Seams or separator lines.** Pass. The cream checker deck, the white coping, the dark outline and the pool join cleanly in all 72 frames. The checker is regular with no gaps. The faint grid-like noise in the white foam field is texture and not a seam.

**D3 Art that suggests a path the collision blocks.** Pass. Nothing in the frames shows a visible barrier with no effect, or a path that is blocked. Foam is opened by a swipe and the pool edge is a plain frame. The small orange tab on the pool's left edge in the mid and end strips is unlabelled. It is probably the jet lane marker (the code has `jet.lane`) and does no harm.

**D4 Mixed pixel sizes.** Pass. The HUD font, the foam, the heads, the bubbles and the lifeguard all sit on one pixel grid. The faint foam speckle is a single scale.

**D5 Placeholder or debug art.** Pass. I saw no debug lines or test labels. The unlabelled left-edge tab above is the only unexplained mark.

**D6 Unclear goal.** Pass, with a weakness. "SWIPE TO BLOW FOAM / TAP A HEAD TO HAUL IT" and the counters IN POOL / LOST 0/2 state the goal at the start. The swimmers are hidden under the white foam until it is cleared. At the start, "IN POOL 5" shows over an empty white field, and no head is visible in the first 92 frames. The goal is readable from the text alone, but not from the picture.

**D7 Expensive retry.** Not confirmed either way. The end panel says "TAP TO TRY AGAIN", so a retry is one tap. The code allows it once the end screen is older than 0.9 s (`endT > 0.9`). The strip's last 12 frames, taken "after the restart", still show the end panel with score 1320 and IN POOL 0. This is because the policy had not tapped yet, or because those 11 frames cover under 0.2 s. They cannot show how fast the restart is.

**D8 Floating objects or shadows off the feet.** Pass. The lifeguard stands on the chair. The queue of small figures above the pool in the mid and end strips stands on the deck edge in a line. Heads sit inside the open water. The bubbles are meant to float.

**D9 Words over words, unreadable text.** DEFECT. The end panel headline reads "ALL ACCOUNTED FOR!" while the lines under it read "HAULED OUT 9 OF 10 / LOST 1" and the HUD shows "LOST 1/2". The headline contradicts the numbers beneath it. The player sees "all accounted for" next to a lost swimmer. This is the won-with-losses case. The text is otherwise legible: light letters on dark label blocks, no overlap. The HUD labels over the checker are readable. The end panel covers the foam field behind it, and the score, IN POOL and LOST counters stay visible above it.

**D10 Animation cycling too fast or too slow.** Pass. The foam opening and closing is smooth across consecutive frames. The breath bar moves steadily. The bubble drift is slow, and nothing cycles abnormally.
