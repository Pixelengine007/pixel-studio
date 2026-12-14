# Defect review: toy-crocodile (cycle 1)

Defects found: 1 (D9)

- D9 (unreadable text, minor): the scale-1 lines are hard to read at phone size. Evidence: start.png, every frame, the dark hint box "DRAG TO WALK THE LINE TO THE VAN / BEFORE THE BELL" is thin dotted letters that read as marks (the gold line is legible, the white one barely); end.png, frames 11-20, the end panel's "3 OF 3 KIDS ON THE VAN" and "TAP TO TRY AGAIN" are the same thin 1x text beside the large readable headline and SCORE. game.js lines 477 and 493 draw these at scale 1 (the headline and score are larger).

Checked and not found:
- D1/D8/D10: the line of kids, the teacher and the dog keep their feet and shadows on the path in consecutive frames (start frames 0-92, mid frames 1520+, end frames); steps match the movement.
- D2/D4: ground, path, hedges and grass join cleanly; all pixels one size.
- D3: the chain passes at the open ends of the hedges, no visible barrier with no collision seen.
- D5: no debug art or test labels.
- D6: goal readable (kids to the van, bell bar, hint text).
- D7: not proven either way. The end sheet's "restart" frames (end.png rows 3-4) still show the ALL ABOARD panel unchanged, but game.js line 586 restarts on a tap after 1.2 s, so a restart costs one tap; the strip simply has no tap in its first 11 frames.
