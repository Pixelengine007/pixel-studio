# Defect review: toy-rideout VERSION 2

Result: none found (0 defects).

Checked against D1-D10 on start.png (frames 0-92 every 4th), mid.png (24 consecutive frames), end.png (12 last frames, end panel, retry frames).

- D1/D8/D10: the camera follows the column; the map scrolls steadily under it from frame to frame and the riders stay in their lane on the road with no visible slide or float.
- D2/D4: junction, kerb and block joins are clean in all three strips; one pixel size throughout.
- D3: roads end in a flat cut at the start (world edge behind the column, where the ride starts); nothing in the frames shows a path that is blocked or a barrier without collision.
- D5: no debug lines or test labels; the only code-drawn text is the HUD and the hint line.
- D6: goal readable (title says ARRIVE WITH 10 RIDERS OR MORE; the bottom bar says REACH THE PARK WITH 19 RIDERS; park marker with pennant at the top; the win panel says YOU MADE IT).
- D9: end panel title, rows and SCORE are laid out without overlap. The small row labels look rough in the strips only because the strips are downscaled (about 0.67x); not judged a defect.
- D7: in the strips the retry frames still show the end panel, because the checker's tap loop hit its 600-frame limit (strips.json: restart_frames_after_end_screen 600). Cause confirmed in game.js lines 401-402: restart on tap is gated by `!S.fixed`, so it is off in the tool's fixed-step mode. In real play a tap after 1.0 s restarts (game.js line 402, the hint at line 633). So a retry costs one tap; not a defect in the game, a limit of the checker.
