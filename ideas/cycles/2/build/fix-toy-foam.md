# One fix: toy-foam (plan rule 11: one fix aimed at the failed test, then the whole check again)

The toy passed parts 1 and 2 but FAILED part 3, the defect review (`../check/defects/toy-foam/review.md`), on two
failing rows, with two fix-list rows found besides. All picture, no rules.

**Failing rows (your fix must remove these):**
- **D2, seams:** straight dark cross lines (one vertical, one horizontal) run through the blue water inside every
  cleared hole and read as tile joins, not water; the foam band in mid-round has a ruler-straight hard lower edge
  across the whole width, reading as a layer boundary rather than foam; grey notch marks sit on the left border of
  the field like leftover join marks.
- **D4, mixed pixel sizes:** the foam speckle is drawn at about half the pixel size of the HUD and figures; the
  small bitmap text, the bold title and the score digits are at different pixel scales too. The house rule is one
  pixel size per frame (docs/visual-standard.md).

**Fix-list rows (fix them in the same visual pass, the setup rule wants them gone before any reel):**
- **D9, unreadable text:** the start-screen title and instruction lines blur into blobs; the IN POOL bar label is
  dark on dark; the end panel's third line is near-invisible and HAULED OUT / LOST are tiny and smeared. Use the
  house pixel font at a readable size, light on dark, nothing over other text.
- **D5, stray marks:** the grey tick marks on the left border and the thin dashed line along the bottom edge look
  like debug gauges; remove them or draw them as something real.

**Rules for the fix:** picture only. Do not change the rules, timings, scoring, controls, api shape or anything
the adapter reads (tools/gameplay_check/adapters/toy-foam.js stays untouched and must keep working). One pixel
grid throughout; no dithering; no canvas blend modes.

Measure before you hand back (the whole check re-runs afterwards; these are your own targets):
- Regenerate strips (`python3 tools/gameplay_check/defect_strips.py toy-foam --out /tmp/foamfix --seed 5`) and
  check every row yourself, enlarged: no cross lines in the water, a broken/organic foam edge, one pixel size,
  all text readable.
- `python3 tools/bot_test.py toy-foam --runs 8` still passes unchanged.
- `python3 tools/gameplay_check/run.py toy-foam --rounds 60 --out /tmp/foamfix.json` then `tests.py` on it:
  part 1 still passes.

Keep every change inside games/toy-foam/. Bump the VERSION comment at the top of game.js to 2 with one line on
what changed. Reply with: what you changed, and your measured results.
