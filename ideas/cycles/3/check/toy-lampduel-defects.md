# toy-lampduel: defect review (strips start, mid, end; "frame N" counts left to right, top to bottom, 1-24)

- D1 Sliding: DEFECT. start frames 1-12, lower floor area: the small blue figure travels from lower left to under the lamp in one unchanged leg pose (no walk); its big wall shadow (upper area) likewise translates and grows with frozen legs.
- D2 Seams: CLEAR. The wall/ledge/floor join at mid-height and the side frame hold in all three strips; the hard-edged light rings and wall stripes read as intended.
- D3 Path vs collision: CLEAR. No walking into a barrier or stopping at empty space shows in these frames (walls and edges are never tested closely).
- D4 Mixed pixel sizes: CLEAR. Shadows, floor figures, rings and text appear to share one pixel grid.
- D5 Placeholder/debug art: DEFECT. All strips: an unlabelled purple/pink/white bar lies along the foot of the wall at the right, flickering between shades and reading as a debug meter (start frames 9-20, mid, end); thin dotted code-drawn circles sit over the figures (start 20-24, mid 14-24, end 1-12). (The flat stick shapes themselves are taken as grey-box style.)
- D6 Unclear goal: DEFECT. All strips: two health bars and a timer say "fight", but the instruction lines (top of the floor and bottom of screen) cannot be read in the frames, and nothing visual shows that you steer the small floor figure or how its distance to the lamp affects the big shadow. The enemy label reads "FCE" rather than "FOE" at this size.
- D7 Expensive retry: DEFECT (to confirm). end frame 13 shows "YOU WIN" with "TAP TO RETRY"; frames 14-24, which strips.json describes as including the 11 frames after the restart, still show the win panel (retry line gone), with timer 73 and the same health bars. No new round ever appears, so the restart looks as if it did nothing.
- D8 Floating objects/shadows: CLEAR, with one check needed. Floor figures keep their shadow blobs at the feet and wall shadows stand on the wall base. The hanging lamp has no cord in all of start and in alternate frames of mid (e.g. mid 2, 7, 9), so it floats or blinks; this may only be the strip's downscaling dropping a 1 px line.
- D9 Words over words/unreadable: DEFECT. All strips: the yellow floor lamp glow (two in end) sits on the "NEAR THE LAMP..." line; the small blue figure passes into the same line (start 9-24, mid, end); the hint lines, lamp label under the timer and the pale line in the win panel are garbled, with dark offset shadows filling the letters (partly the strip's downscale: check at full size).
- D10 Walk cycle speed: CLEAR. There is no walk cycle whose speed could be wrong (its absence is counted under D1).

Also seen, no row for it: the big blue shadow's punching arm and fist run off the right edge of the screen, so the hit end is out of view (start 20-23, mid 14-24).

Defects found: D1 (figures and shadows slide without a walk), D5 (debug-like bar and dotted circles), D6 (goal and controls not readable from the frames), D7 (no new round after restart, to confirm), D9 (lamp glow and figure over the hint text, text hard to read).
