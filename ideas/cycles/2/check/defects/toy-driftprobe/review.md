# Defect review: toy-driftprobe (round won, seed 5, intended policy)

Result: 3 defects: D2 (art spills past the wall), D9 (end panel text hard to read, see-through panel), D3 (stream reads as a barrier but is crossed; minor). D1, D4, D5, D6, D7, D8, D10 not found (D7 and D10 only partly checkable from these strips).

D1 (objects slide): not found. In the start and mid strips the shepherd either stands with the crook swinging (probing) or moves a step per strip frame in one direction; no sheep or fox position changes without a matching action. Frames are 4 apart in the start strip, so a fine foot cycle cannot be judged.

D2 (seams): found. In the enlarged frames the light-blue stream band and some snow patches continue past the dark stone wall at the left edge of the playfield and show as light slivers in the dark margin (left of the wall, level with the stream at about y 410 and at a snow patch near y 580 in the 2x crop). The right side ends cleanly at the wall. Ground, wall and the top/bottom rails otherwise join without gaps.

D3 (art vs collision): minor. The pale blue stream band across the field has rocks and ice lines and reads as a barrier. In the end strip a sheep walks along and over it and the shepherd stands beyond it, so it is walkable. Snow drifts (the mounds the shepherd stands in) are walkable by design (wading), and the walls are drawn as walls, so those agree. No invisible block was visible.

D4 (mixed pixel sizes): not found. Terrain, shepherd, sheep, fold and text sit on one grid; flakes are single pixels of the same grid. The 3x title text of the end panel is a clean multiple of the 1x text.

D5 (placeholder or debug art): not found. No debug lines, boxes or test labels. The end panel is a flat dark box with a thin green border, plain but not a placeholder label.

D6 (goal): readable. The strip at the top says THE FLOCK IS BURIED - PROBE THE SNOW, the bottom line says TAP SNOW TO PROBE, the fold (fenced brown yard) is bottom right, and the bar at the top has SAVED n/7 with threshold ticks. The 7 is not explained in the frames, but the counter next to the fold makes it inferable.

D7 (retry cost): cannot be fully confirmed. The end panel says TAP TO TRY AGAIN (blinking, hidden half the time), and the code restarts on one tap after 0.9 s. In the 11 frames after the restart the panel is still shown with no prompt, because the test harness runs with fixed mode (tap restart disabled in code), so the strip does not show the restart. Nothing in the frames suggests a costly retry.

D8 (floating objects, shadows): not found. The shepherd, sheep and holes have small contact shadows or sit in the snow; the sheep walking over the stream keeps its position on the band.

D9 (words over words, unreadable text): found. The end panel is semi-transparent: the stream band and two dark sheep show through the stat rows (the FROZEN and BURIED AGAIN rows sit over them). The 1x stat labels (SHEEP SAVED, LAMBS SAVED, FROZEN, BURIED AGAIN) are about 7 px glyphs and several letters are ambiguous in the enlarged frames (the last label looks like "ELPIEC PEFIN" and its value touches the label). The bottom hint line and the banner at the top are also tiny 1x text. The panel's SCORE reads 1687 in the HUD, and is hard to confirm in the panel itself for the same reason. Title and HUD counters are readable.

D10 (animation speed): not judgeable beyond the crook swing. In the mid strip the crook angle changes between frames at a steady rate while the shepherd stands still, which fits a probe action; walking frames are too far apart (4 frames) to compare cycle speed with the movement.
