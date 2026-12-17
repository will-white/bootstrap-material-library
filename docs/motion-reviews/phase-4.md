# Phase 4 motion review (Neutral)

Review: `review-animations` (emilkowalski/skills @ `ea0f5d8`, `SKILL.md` +
`STANDARDS.md`), run by a separate agent on the Phase 4 working tree (the
Neutral theme on every component, plus the base changes it needed), with the
exceptions table in `docs/motion.md`. Two rounds.

| Round | Verdict | Findings | Resolution |
|---|---|---|---|
| 1 | **Block** | Neutral's indeterminate progress segment entered from the left in right-to-left pages (one translate loop for both directions). | `-progress-slide-rtl` keyframes for both forms (Neutral's segment and Material's scale loop, with `transform-origin: right`), applied under `:dir(rtl)` inside the reduced-motion gate; the wavy variant flips too. `test/motion.js` checks that the bar starts beyond the inline-start edge and ends beyond the inline-end edge, in ltr and rtl, for every theme. The Material mirror is an R4 exception beside the existing row (same M3 source). |
| 1 | Should-fix | Radio dot used one role for both directions, so unchecking was not faster than checking. | Enter role on check (slot `radio-dot`), exit role on uncheck (slot `radio-dot-exit`). Material routes both to its existing values; its computed styles are unchanged (equivalence suite). |
| 1 | Should-fix | Neutral's split button morphed its inner corners on press, against "minimal motion". | Neutral's active inner shapes equal the rest shapes. |
| 1 | Should-fix | Spinner and loading indicator turned at different rates. | Both loop at 1.2s. |
| 1 | Should-fix | Bootstrap icon-link's hover nudge used the move role. | Colour role (slot `bs-icon-link` kept); still hover-gated. |
| 2 | **Approve** | -- | -- |

Round 2 notes (non-blocking): the edge check looked only at the loop's start
(now both ends); the split button's `border-radius` transition remains in
Neutral with nothing to animate (harmless).

## Deferred suggestions

Suggestion-level, not feel-breaking; to revisit in a later phase:

- Tooltip: grow from the trigger (scale from 0.9+ with the origin at the
  anchor) rather than fade in place.
- Menu: when the menu flips above its anchor, enter from below so it still
  grows from the trigger.
- Reduced motion: indeterminate indicators could stop entirely instead of
  showing a static fallback that some themes still pulse in opacity.
- Top app bar: the R7 row now records why the negative-offset sticky
  alternative was not taken.

The reviewer verified each fix in Chromium against the rebuilt CSS. Approved
exceptions were not re-reported.
