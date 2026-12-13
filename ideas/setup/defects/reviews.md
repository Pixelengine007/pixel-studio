# Part 3 (defects) on the five builds with a known verdict, 13-14 Dec 2026

One fresh Claude Sonnet reviewer per build looked at three runs of consecutive frames (the first 1.6 s, 24 frames from the
middle of a round, the last frames, the end screen and the restart), drawn on a phone-size screen in clip mode with the game's
own test player, and went through rows D1-D10 of `rows.md`. Sheets: `<build>/start.jpg`, `mid.jpg`, `end.jpg` (stored at
960 px wide; the reviewers saw them at 1440 px), `strips.json`.

| Build | Defects the reviewer found | Counted under the setup rule |
| --- | --- | --- |
| Hearsay v20 | none | pass |
| Floor Thirteen (11 Dec) | D2 a hard-edged pale patch round the moving cage (mid 23-24); D4 smooth translucent discs and board digits at twice the pixel size during the zoom (start 5-6, end 19-22); D9 stray glyphs colliding with "WAIT FOR A BELL" (start 3-4, end 17-18) | FAIL (D2, D4) |
| Fist Fight v8 | D9 the callouts "2 HITS" and "OPEN!" drawn over each other, reading "2 HIDPEN!" (start 23-24, mid 22-24) | pass, D9 on the fix list |
| Night Train toy 2 | D5 grey-box shapes (a grey toy) | pass, D5 on the fix list |
| Tanglefoot toy 3 | D5 "GREY TOY 3 - NO ART YET" label and grey-box shapes; D9 the end screen's words drawn over giants | pass, D5 and D9 on the fix list |

**Setup rule (calibration.md, part 3):** placeholder art (D5) and words over words (D9) go on the toy's fix list and must be
fixed before its reel is made, but do not fail the toy: Thomas approved Fist Fight v8, Night Train toy 2 and Tanglefoot toy 3
with exactly these defects in them. Every other row fails the toy, as the plan says.

## The reviewers' cases (shortened)

- **Hearsay v20:** the strongest case is weak: a flat block under the end panel before the faces fill in, the end title repeated,
  dashed boxes and letters that look like debug marks at thumbnail size (they are deliberate cues), small dim header text.
- **Floor Thirteen:** the zoom transitions (soft discs, mixed pixel sizes), a patch seam round the cage, label collisions, the
  end panel's caption on the frame edge and a dim TAP TO PLAY AGAIN; no hint of how to drive the lift in the frames.
- **Fist Fight v8:** overlapping callouts; the knockout's thin burst lines are finer than the figures' pixels; the end sheet ends
  on the replay, so the end screen was not seen (the restart took 22 frames).
- **Night Train toy 2:** everything is code-drawn grey shapes with no feet, shadows or walk; very small text; the end panel says
  "RINGED IN RED" but the rings could not be seen in the dimmed frames.
- **Tanglefoot toy 3:** the "NO ART YET" label, giants cut off at the top edge as they appear, the end panel over the giants and a
  repeated SCORE line; restart costs one tap.
