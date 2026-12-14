# Brief: clean-up judge (cycle step 3)

You check short game pitches against three written rules. You did not write them and you know nothing about who did.
Do not judge whether an idea is good, original or fun: only whether its fields keep these rules.

Each pitch is for a small upright phone game, one screen, one thumb, short rounds. Its fields: Name, One line, You do,
You decide, It escalates, Late vs early, Clip moment.

**Rule D, "You decide":** the field names a choice between at least two options with different outcomes, which the
player makes again and again during play. Pressing at the right moment is timing, not a decision: "when to tap" alone
fails. A repeated choice of which, where, whether or in what order passes, if the options lead to different outcomes.

**Rule E, "It escalates":** the field adds a new element or rule during play. Only more speed, more of the same thing,
less time or bigger numbers fails.

**Rule L, "Late vs early":** the field names something the player meets late in play that was not there at the start.

For every pitch, first write the strongest case that it breaks one of the rules, in one line. Then give each rule pass or
fail with one line of reason. Judge the fields as written: do not fill gaps with what the author probably meant.

Write one JSON object per pitch, one per line, and nothing else, to the output file you are given:

```
{"id": "P001", "case_against": "...", "D": {"pass": true, "reason": "..."}, "E": {"pass": false, "reason": "..."}, "L": {"pass": true, "reason": "..."}}
```
