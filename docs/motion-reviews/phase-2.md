# Phase 2 motion review: full split

Method: `review-animations` with `STANDARDS.md` (emilkowalski/skills at
`ea0f5d8`), on the phase 2 diff, by an agent that did not write it.

Phase 2 replaced every hard-coded M3 duration, easing and spring in the base
with a motion role and slot; Material maps each slot to the token it used
before. Emitted CSS is unchanged for Material and the Neutral pilot
(whitespace-normalized byte comparison); the motion suite reports only logged
known issues.

| # | Status | Finding | Resolution |
|---|---|---|---|
| 1 | New, non-blocking | Bootstrap `.modal` dialog and `.offcanvas` base states use the `enter` role, so a future theme would close them at enter timing. | Phase 3 (enter/exit split), logged. |
| 2 | Pre-existing | Same for dialog, sheet, modal drawer/rail, FAB menu. | Phase 3 items 1–3 (`material:exit:*`). |
| 3 | New, non-blocking | Radio dot toggle on `enter`. | Phase 3, with the scale-0 fix. |
| 4 | New, non-blocking | Floating label movement on `color`. | Phase 3 item 4. |
| 5 | New, non-blocking | Legacy `*-effects` springs fell back to `move` in themes without springs. | Fixed: `-spring-role()` sends effects springs to `color` (no output change). |
| 6 | New, non-blocking | `loop` missing from `docs/motion.md`; Neutral has no loop role. | Fixed in docs (`loop` easing linear by default); Neutral loop role in phase 4. |

**Verdict: Approve.**
