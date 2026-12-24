# Apple spring stand-ins motion review

Scope: commit `14b3eae`, motion part only
(`src/base/_values.scss`, `src/themes/apple/_theme.scss`, `docs/motion.md`).
The text-field changes in that commit change a selector, not motion; the only
motion-doc change they cause is the renamed R4 exception keys, which keep the
same rule and source.

- The base can now take an easing role as `(spring: <linear()>, stand-in:
  <cubic-bezier>)`. It declares the stand-in on `:root` and re-declares the
  spring under `@supports (transition-timing-function: linear(0, 1))`
  (`src/base/_values.scss:48-62`, `:193-208`).
- Apple's `motion-enter-easing`, `-exit-easing`, `-move-easing` and
  `-switch-easing` become springs with the stand-in
  `cubic-bezier(0.32, 0.72, 0, 1)`, the "iOS-like drawer curve (from Ionic
  Framework)" in `emil-design-eng` and STANDARDS' `--ease-drawer`
  (`src/themes/apple/_theme.scss:335-359`). Durations are unchanged.
- `docs/motion.md:77-80` replaces "falls back to `ease`" with the stand-in.

Only browsers without `linear()` (Safari before 17.2) see the change. Before
it they dropped the declaration and ran every spring on `ease`.

An agent that did not write the change reviewed it against
`review-animations` `SKILL.md` and `STANDARDS.md`, `emil-design-eng` and the
CSS-only parts of `apple-design` (skills at `ea0f5d8`), using the exceptions
table in `docs/motion.md`. It ran `node scripts/build.js --stale`, read the
emitted rules in `dist/apple.css`, `apple.min.css`, `apple.core.css` and
`apple.tokens.json`, and sampled both curves numerically.
`node test/motion.js` passes on all six themes (Apple: 10 findings, all
recorded exceptions, 0 others).

## What ships

`dist/apple.css`:

- `:root` (lines 330-338): the four easing roles are
  `cubic-bezier(0.32, 0.72, 0, 1)`.
- `@supports (transition-timing-function: linear(0, 1)) { :root { ... } }`
  (lines 398-405) re-declares the four as the `linear()` springs. Same
  specificity, later in source, so a browser with `linear()` gets the spring.
- No later block (dark, high contrast, `light-dark()` tiers) re-declares a
  motion role, so nothing puts the stand-in back over the spring. The
  stand-in appears exactly 4 times and only in the Apple builds; the
  minified and core builds keep the same order.
- `apple.tokens.json` exports the stand-in as a `cubicBezier` token.

## Checks

- **Purpose, frequency, properties, origin (standards 1, 2, 5, 7).**
  Unchanged: no transition gains or loses a property, a trigger or a
  transform. Only the curve in the fallback branch changes.
- **Easing (3).** The stand-in is a strong custom ease-out from STANDARDS'
  own list, not `ease-in` and not a weak built-in. It replaces `ease`, which
  STANDARDS reserves for hover and colour. For entering, exiting and small
  surfaces this is the curve STANDARDS asks for. For `move` (on-screen
  movement) STANDARDS' table says ease-in-out, but the stand-in stands in for
  a critically damped spring, which is itself ease-out shaped and is what
  apple-design asks for on movement; matching the spring's shape is right.
- **Fit to the spring.** Time to reach a share of the travel, spring
  (`linear()`) against stand-in at the same duration:

  | Role (duration) | 50% | 90% | 99% | After one 16.7ms frame |
  |---|---|---|---|---|
  | enter (370ms) | 94 / 60ms | 218 / 136ms | 357 / 267ms | 4% / 11% |
  | move (317ms) | 81 / 51ms | 187 / 117ms | 306 / 229ms | 5% / 13% |
  | exit, small in (264ms) | 67 / 43ms | 155 / 97ms | 255 / 191ms | 7% / 16% |
  | small out (211ms) | 54 / 34ms | 124 / 78ms | 204 / 152ms | 10% / 20% |
  | switch (488ms) | 71 / 79ms | 135 / 179ms | see below | 7% / 8% |
  | `ease` before, switch (488ms) | | 304ms | | |

  For the critically damped spring the stand-in is front-loaded more: it
  reaches 90% about 60% of the way through the spring's time. It is a little
  snappier than the spring, never slower, and much faster than the `ease`
  it replaces. The largest gap between the two curves is 0.29 of progress at
  23% of the duration; at those durations that reads as "a bit quicker off
  the mark", not as a different motion.
- **Durations (4).** Unchanged and recorded as the theme's own
  (`_theme.scss` comments; apple-design response 0.25-0.4). Enter at 370ms
  is used by sheets, dialogs and drawers, inside STANDARDS' 200-500ms for
  those. With the stand-in, the visible part of every motion ends well
  inside 300ms (90% by 78-136ms for all but the switch), and the tail is a
  sub-pixel settle. No new duration finding.
- **Switch (488ms).** The stand-in has no overshoot (the spring's 2.8%, an
  approved `Values` exception, is not reproduced) and reaches 90% at 179ms
  against the spring's 135ms; 99% (0.2px of the 20px travel) at 352ms. That
  is 45ms behind the spring at 90% but 125ms ahead of the `ease` it replaces,
  which was the previous review's Low finding. The tail past ~200ms is under
  1px. See note 1.
- **Interruptibility (6).** Still transitions; a cubic-bezier retargets from
  the current value exactly as `linear()` did. Nothing becomes a keyframe.
- **Enter vs exit (repo rule 8).** Exits keep their shorter durations
  (264/211ms against 370/264ms) and the same curve family; exits remain
  faster than entrances in the fallback.
- **Reduced motion (8).** Unchanged. `m.motion()` drops the movement under
  `reduce`, whichever curve the role holds; the colour transitions use
  `motion-color-easing` (`ease`), which this change does not touch.
- **Performance.** No property change. The roles are set once on `:root`,
  not per frame.
- **Docs.** `docs/motion.md:77-80` now matches the build. The renamed R4
  keys keep rule, theme and source; `test/motion.js` matches them (0
  unrecorded findings).

## Verdict: Approve with notes

No feel-breaking regression, nothing to delete, and the browsers it affects
get a strong ease-out at each spring's own duration instead of `ease`. The
fallback is never slower than the spring, except the switch's 45ms at 90%,
and every role is faster than before.

## Notes

| Severity | Location | Rule | Finding | Fix |
|---|---|---|---|---|
| Low | `src/themes/apple/_theme.scss:339,359` | 4 (duration), 10 (cohesion) | The switch's stand-in runs the spring's 488ms. With the bezier, 488ms is the curve's real length rather than a sampled settle: 90% at 179ms, then a ~300ms sub-pixel tail. Not visible as slowness, but it is the one role where the stand-in lags the spring, and a re-toggle during the tail reverses over a full 488ms. | Optional: leave it (the tail is <1px and only Safari < 17.2 sees it), or give the switch its own stand-in curve such as STANDARDS' `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)` (90% at 177ms, a shorter tail), at the same duration. Not required. |
| Note | `test/motion.js` | Coverage | The suite runs in a browser with `linear()`, so it measures the springs, never the stand-ins; `test/sources.js` checks the spring. Nothing tests that the fallback branch is ease-out or that it stays before the `@supports` block. | Optional: a static check that each `(spring, stand-in)` role's stand-in is a cubic-bezier with y1 ≥ x1 (not ease-in), and that the `@supports` block follows the `:root` declaration. |
| Note | `src/themes/apple/_theme.scss:339` | Easing (3) | One stand-in serves enter, exit, move and switch. Correct for the critically damped spring (both are ease-out shaped); recorded so `move` using an ease-out rather than STANDARDS' ease-in-out is not re-raised: it stands in for an Apple spring. | None. |

## Follow-up

- **Switch stand-in runs the full 488ms (Low):** left as is. The stand-in
  only reaches Safari before 17.2. It is still well ahead of the `ease`
  those browsers had before (90% at 179ms rather than 304ms), and one curve
  for every Apple spring keeps the fallback simple to reason about.
- **The stand-in path was untested:** fixed. `test/static.js` now checks
  every built theme: each custom property set to a `linear()` spring must
  first be set, outside `@supports`, to a cubic-bezier that is not ease-in.
  A negative test (the switch's stand-in removed from `dist/apple.css`)
  fails as it should.
- **`move` uses an ease-out stand-in:** intended, as recorded.
