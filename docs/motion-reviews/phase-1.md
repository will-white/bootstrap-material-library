# Phase 1 motion review: pilot (button, switch, Neutral pilot)

Method: `review-animations` with its `STANDARDS.md` (emilkowalski/skills at
`ea0f5d8`), run on the phase 1 diff by an agent that did not write it, given
the exceptions table in `docs/motion.md` and the phase 1 known-issues rule.

## Round 1: Block

| # | Status | Finding | Resolution |
|---|---|---|---|
| 1 | New, blocking | The Neutral build emitted Material's motion-pattern utilities (`.ui-motion-*`, view-transition rules) reading `--md-sys-motion-*`, which Neutral never defines, so every pattern jumped to its end state. | Motion patterns are now a theme feature (`t.feature("motion-patterns")`), declared only by Material until phase 2 routes them through the enter/exit roles. `dist/neutral.css` has no `--md-*` references. |
| 2 | New, blocking (part of 1) | Neutral's `ui-fade-in` and shared-axis Z entered from `scale: 0.8`, below the 0.9 floor. | Gone with #1. |
| 3 | New, minor | The 0.97 press scale snapped on under `prefers-reduced-motion: reduce`. | The `:active { scale }` rule now sits inside `prefers-reduced-motion: no-preference`; the dim (opacity) stays outside. |
| 4 | Pre-existing | Material `m3-fade-in` and `.m3-motion-shared-z` enter from 0.8. The suite's R4 only caught `scale(0)`. | R4 now flags any literal scale below 0.9. That also surfaced `m3-progress-slide` (0.4, indeterminate progress). Both logged in `known-issues.md` for phase 3. |

Checked and passing in round 1: Neutral press (0.97, 160ms
`cubic-bezier(0.23, 1, 0.32, 1)`, `scale` property), colour changes (150ms
`ease`), Neutral switch handle (200ms `cubic-bezier(0.77, 0, 0.175, 1)`,
interruptible), Material-only behaviour (corner morph, hover lift, handle
growth) absent from Neutral, `m.motion()` names every property and emits only
inside `prefers-reduced-motion: no-preference`, Material output unchanged.

Notes carried to phase 3: Neutral's switch handle never changes size, so its
`inline-size`/`block-size` transitions can be dropped; feel-check the track
colour (150ms) against the handle (200ms).

## Round 2: Approve

Same method, same reviewer, on the fixes above. Material unchanged; Neutral
has no `--md-*` references, keyframes or motion-pattern utilities; the motion
suite reports 34 findings, all logged.

| # | Status | Finding | Plan |
|---|---|---|---|
| 1–3 | Fixed | As above. | — |
| 4 | Logged | `m3-fade-in` (0.8), `m3-progress-slide` (0.4). | Phase 3: raise or record with M3 source. |
| 5 | Open, non-blocking | The suite cannot see scales set through a variable (`--_z-from: 0.8` on `.m3-motion-shared-z`). | Phase 3: check the resolved value when the pattern moves onto theme roles. |
| 6 | Open, non-blocking | `m.motion()` gates every group, `color` included, behind `no-preference`, so reduced motion makes colour and opacity changes instant rather than short (Material's legacy `m.transition` does the same). | Phase 3: emit the `color` role and press dim outside the reduced-motion gate. |

**Verdict: Approve.**
