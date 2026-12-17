# Phase 3 motion review

Review: `review-animations` (emilkowalski/skills @ `ea0f5d8`, `SKILL.md` +
`STANDARDS.md`), run by a separate agent on `git diff d648bb5`, with the
exceptions table in `docs/motion.md`. Three rounds.

| Round | Verdict | Findings | Resolution |
|---|---|---|---|
| 1 | **Block** | Tooltip: with the pointer resting on the anchor, keyboard focus inherited the hover rule's 500ms delay (same specificity, delay never reset). | `revealed-by-keyboard`: no delay and no fade on `:has(:focus-visible)` and the `:focus-within` fallback. `test/motion.js` now tabs with the pointer away and over the anchor (fresh document per case: after `blur()` the focus starting point stays put). |
| 1 | Should-fix | Keyboard reveal still faded over short4 (rule 2). | Same fix: `m.keyboard-instant`. |
| 1 | Should-fix (pre-existing) | Bootstrap `.offcanvas` snapped under reduced motion while its backdrop faded. | Reduced-motion opacity fade on the closed and open states; motion suite checks it fades without moving. |
| 1 | Nit | `keyboard-instant` comment claimed toggles flipped with Space are instant; it reaches the host element only. | Comment reworded. |
| 1 | Nit (deferred) | Under reduced motion the exit fade is not faster than the entrance (both use the `color` role). | Follow-up: opacity-only, and Material's exit and colour durations are both short4. Revisit when a theme's colour timing exceeds its exit. |
| 2 | **Block** | The new reduced-motion `opacity: 0` reached the inline offcanvas in an expanded navbar (links invisible). Pre-existing: the reset cleared `transform` but the panel uses `translate`, pushing it off-screen. | The `.navbar-expand{-bp} .offcanvas` reset sets `opacity` full and `translate: none`; the suite checks an expanded navbar's offcanvas is visible and on screen in both motion settings. |
| 3 | **Approve** | -- | -- |

The reviewer verified each fix in Chromium against the rebuilt CSS. Approved
exceptions were not re-reported.
