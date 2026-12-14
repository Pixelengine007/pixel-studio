# Defect review: toy-foam (seed 5, intended policy, won)

Result: 4 defects, rows D2, D4, D5 (borderline), D9. D7 could not be judged from the strips (see below).

D1 (objects slide over the ground): not found. The swimmers on the pool edge and the lifeguard stay put; the rescued swimmer figure under the bar is the same in all end frames. The foam clears in smooth steps with the blue hole growing under it, nothing glides over a surface it should not.

D2 (seams or separator lines): found. The blue water inside every hole carries straight dark cross lines (a vertical and a horizontal seam, tile-grid style) in the start and end frames; they cut across the open water and read as joins between pieces, not as water. In the mid strip the foam band has a ruler-straight hard lower edge across the full width, with a clean flat field below it, which looks like a layer boundary rather than foam. Grey notches on the left edge of the play field also look like leftover join marks.

D3 (art vs collision): nothing to judge against a blocked path; no walls or seats are shown. The foam/water edge and the swimmers' lane do not visibly contradict each other. Not found.

D4 (mixed pixel sizes): found. The foam is drawn in tiny sub-pixel speckle (roughly half the size of the HUD pixels), the water holes and the lifeguard are chunky, and the bitmap font lines differ in pixel size from the bold title and the score digits. At least three pixel scales are in one frame.

D5 (placeholder or debug art): borderline. The grey tick marks on the left border of the field and the thin dashed line along the bottom edge look like debug or gauge marks with no meaning. Nothing labelled as test text was seen. Counted as a defect on the strict reading.

D6 (unclear goal): not found as a failure. The title strip says "blow the foam aside / tap a hand: haul it out", swimmers waiting on the edge, the lifeguard, "LOST 0/2" and the 12/13 bar. The goal can be read, though only if the small text can be read (see D9).

D7 (expensive retry): cannot be confirmed. The end strip holds 12 last play frames and then 12 frames of the end screen, all showing the panel "TAP TO TRY AGAIN"; no frames after a restart appear in the end strip, although strips.json says they should. The panel itself asks for one tap, which is cheap. Not marked as a defect, but the restart is unverified from the pictures.

D8 (floating objects or shadows off the feet): not found. Swimmers stand on the pool edge and the lifeguard stands on the tower; the small rescued figure under the bar stands on the floor strip. The bubbles are meant to float.

D9 (words over words, unreadable text): found. On the start screen the title, the two instruction lines and the bottom hint line are dark outlined letters that blur into blobs at this size and are hard or impossible to read ("SOAP FOAM", "SLIDE: BLOW THE FOAM ASIDE", "TAP A HAND: HAUL IT OUT"). The bar label (12/13) is dark text over a dark bar and cannot be read. On the end panel the third small line ("FROM LEVEL 5"-type line) is dark text on the dark panel and is almost invisible, and "HAULED OUT 9 OF 13" and "LOST 1" are tiny and smeared. The HUD ("IN POOL", "LOST 1/2") is also tiny and smeared.

D10 (animation speed vs movement): not found. The foam spreads and the hole grows at a pace that matches the blowing; the swimmer's walk to the edge in the end frames shows no cycling too fast or slow.
