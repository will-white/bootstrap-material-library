# Apple switch spring motion review

Scope: merge commit `6828cfa` (`work/apple2`), against its first parent
`5aeb0ec`. The motion-relevant parts:

- Apple's `switch-handle` slot moves from the theme's quicker critically
  damped spring (`motion-small-enter-duration` 264ms, `motion-move-easing`)
  to `motion-switch-duration` 488ms and `motion-switch-easing`. The easing is
  a 20-step `linear()` sampling of WebKit's `thumbMoveSpring`,
  `SpringSolver(1.0, 438.649, 31.416)` (response 0.3s, damping ratio 0.75),
  over `switchAnimationVisuallyOnDuration()` 0.488s (WebKit `c2fa37280cb5`).
- A new `docs/motion.md` exceptions row for the overshoot and the 488ms
  duration, and prose saying the switch thumb now has its own spring.
- `test/sources.js` recomputes the curve and duration from
  `test/fixtures/apple/sources.json`.

A separate agent reviewed the change against `review-animations` `SKILL.md`
and `STANDARDS.md`, and the CSS-only parts of `apple-design` (skills at
`ea0f5d8`), using the exceptions table in `docs/motion.md`. It rebuilt
`dist/`, read the emitted rules in `dist/apple.css`, and re-solved the
spring on its own. `test/motion.js` passes on all six themes (Apple: 10
findings, all recorded exceptions, no others). `test/sources.js` passes
(Apple: 177 values).

## What ships

`input[type=checkbox].ui-switch::before` and
`.form-switch .form-check-input::before` (`dist/apple.css` around lines
5094 and 11598):

- `no-preference`: `transition-property: background-color, translate` on
  `motion-color` (200ms) and `motion-switch` (488ms, the `linear()` spring).
- `reduce`: `background-color` only. The thumb jumps and the colour still
  changes.
- The travel is `translate` from the `--_travel` set on the input. It is
  composited and needs no layout.

## Checks

- **Purpose and frequency (standards 1, 2).** A switch's thumb shows a
  state change, and the travel ties the new state to where the user
  clicked. Toggling is an occasional, deliberate action, not a 100+/day
  shortcut, so it gets standard motion.
- **Interruptibility (6).** It is a transition, so a re-toggle mid-flight
  retargets from the thumb's current position. CSS drops the velocity, as it
  did with the old spring. Re-toggling during the overshoot reads an output
  progress of 1 or more, so the reversing-shortening factor clamps to 1 and
  the reverse runs the full 488ms from where the thumb is. No jump.
- **Duration (4).** 488ms is past the 300ms budget on paper, but it does not
  feel slow. 488ms is WebKit's visual-completion time for this spring, and
  the visible motion finishes much sooner. Re-solving the spring gives:

  | Point | New spring | Old spring (response 0.25, damping 1) |
  |---|---|---|
  | 90% of travel | 134ms | 155ms |
  | Peak overshoot | 227ms (2.84%, 0.57px) | none |
  | Within 0.4px | 274ms | |
  | Within 1% (0.2px) | 315ms | |
  | At 488ms | 0.07% off, a 0.013px snap to 1 | |

  The thumb arrives sooner than it did. The last ~200ms is a sub-pixel
  settle, and that is not perceived as duration. Cutting the curve at 315ms
  (the 1% point) would add a 0.2px snap at the end and gain nothing. The
  declared duration is correct for a curve sampled to settle, and it matches
  the source.
- **Sampling resolution.** At 20 steps of 24.4ms, the largest error between
  the polyline and the true curve is 0.022 of travel (0.43px). That is in
  the first segment, where the spring starts from rest and the chord is a
  little ahead of it. Around the peak the sampled maximum is 1.0280 against
  a true 1.0284 (0.007px). Every sample matches the closed form to four
  places. That is enough for a 2.8% overshoot on a 20px travel. More steps
  would change nothing you can see.
- **Easing (3).** This is a spring and not `ease-in`. It reaches 10% in one
  24ms sample and 90% at 134ms.
- **Overshoot.** apple-design (§ "Damping ratio"; defaults table) keeps
  overshoot for gestures that carry momentum, and a tap does not. But the
  repo's "Values" rule lets Apple's own guidance win over the skill. This is
  Apple's own value: WebKit draws iOS switches with it, "chosen for
  consistency with UIKit". apple-design's own table also gives damping 0.8
  to drawers and sheets, which need no flick, so Apple does ship
  sub-critical springs on non-momentum UI. At 0.57px the overshoot is a
  settle you feel, not a bounce you see. It fits the iOS switch's
  personality (standard 10).
- **Enter vs exit (8, repo rule 8).** A switch has no entrance or exit: it
  moves between two resting states. The same spring both ways is what
  WebKit does and what standard 9 expects for a click, which is not a
  press-and-hold.
- **Performance (7).** It animates `translate` and the thumb's
  `background-color`. No layout properties, and no parent variable driving
  a child transform during the motion: `--_travel` changes once per toggle,
  not per frame.
- **Reduced motion (8, repo rule 10).** The travel is dropped and the
  colour change is kept.
- **Exception row.** It is justified: it names the source down to file,
  symbol and commit, states both deviations (overshoot, duration) and the
  reasons, and is backed by a fixture that `test/sources.js` checks. The
  fixture's values were not fetched again from WebKit for this review. The
  curve does match the fixture's spring exactly.

## Verdict: Approve with notes

No feel-breaking regression, nothing to delete, and the visible motion is
faster than before. The overshoot and the declared 488ms are Apple's
own values, and the new exception records them with sources.

## Notes

| Severity | Location | Rule | Finding | Fix |
|---|---|---|---|---|
| Nit | `docs/motion.md:204` | Exceptions table format | Every other row's Rule column is a rule number (4, 7, 8). This one says `Values`, which points at the "Values are the theme's" paragraph rather than a numbered rule. It is correct but unique. | Either say so in the table intro ("`Values` rows depart from the skills' values, not a numbered rule"), or leave it. |
| Low, pre-existing pattern | `dist/apple.css` `--ui-motion-switch-easing` | 4 (duration), fallback | Apple has no `@supports (transition-timing-function: linear(0, 1))` stand-in (only Material does; the README fallback table describes Material). Without `linear()` (Safari < 17.2) the declaration falls back to `ease`, so the thumb runs a plain 488ms `ease`. That is noticeably slower than the 264ms it fell back to before. | Optional: give the switch a cubic-bezier stand-in over a shorter duration in Apple's fallback, or accept it as documented in `docs/motion.md` ("falls back to `ease`"). |
| Nit, pre-existing | `dist/apple.css` `.ui-switch::after` `--_handle-x` | 10 (cohesion) | The hover halo (4% on fine pointers; focus is 0% in Apple) is a radial gradient at `--_handle-x`, which is not registered, so it jumps to the new side while the thumb travels. With the thumb at 90% by 134ms this is barely visible, but the halo now leads for a little longer in the tail. | None needed for this change. |
| Note, pre-existing, all themes | switch | 2 (keyboard) | Space on a focused switch animates the thumb. This is a single state change, not a repeated shortcut, and iOS and macOS animate it too, so it is not a finding. Recorded so it is not re-raised. | None. |

## Follow-up

- **Rule column nit:** fixed. The intro to the exceptions table now explains
  that `Values` marks an exception to a recommended value rather than to a
  numbered rule.
- **Fallback for browsers without `linear()`:** fixed for every Apple spring,
  not just the switch. The base can now emit a role as a spring with a
  stand-in. The stand-in, `cubic-bezier(0.32, 0.72, 0, 1)` (the iOS-like
  curve in `emil-design-eng`), is declared on `:root`, and the `linear()`
  spring replaces it under
  `@supports (transition-timing-function: linear(0, 1))`, as Material's
  springs do. Browsers without `linear()` now get an ease-out at each
  spring's duration instead of `ease`. The DTCG export (`apple.tokens.json`)
  carries the stand-in as a valid `cubicBezier`, which also fixes the old
  export, a `cubicBezier` token whose value was a `linear()` string.
  `test/sources.js` still checks the spring itself.
- **Halo jumps ahead of the thumb:** left as is. The halo is the switch's
  `::after`, which is also its 48px hit area, so making it travel would
  move the hit area too. It is pre-existing and barely visible.
- **Space on a focused switch:** no change needed.
