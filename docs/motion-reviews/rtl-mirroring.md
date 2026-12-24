# Right-to-left mirroring motion review

Scope: commit `589daff` ("Fix right-to-left placement, mirror directional
icons, honour list box size"), against its parent `221415e`. Only the
motion-related parts were reviewed:

- Bootstrap's carousel: the slide transforms are multiplied by
  `--_inline-sign` (`-1` on `.carousel-item:dir(rtl)`), so in rtl the next
  slide enters from the left, as `bootstrap.rtl.css` has it. The prev/next
  chevrons swap their static `rotate` under `:dir(rtl)`.
- The tooltip in a tooltip anchor, `--fixed` snackbars and toolbars, and the
  dense toolbar's swatch bar: `inset-inline-start: 50%` becomes `left: 50%`.
  The existing `translate: -50%` is unchanged.
- Static `:dir(rtl)` translates on the badge in a badge anchor and on
  Bootstrap's `.translate-middle` / `-x`. A static `scale: -1 1` on the new
  `.{p}-icon--mirror` and on the date picker's `__arrows` icons.
- `test/motion.js` rule 4: `smallScale` now compares the magnitude of each
  scale factor.

A separate agent reviewed the change against `review-animations` `SKILL.md`
and `STANDARDS.md`, and `emil-design-eng` (skills at `ea0f5d8`), using the
exceptions table in `docs/motion.md`. It rebuilt `dist/` (`--stale`), read
the emitted rules, and ran three probe scripts in Chromium against every
built theme (Material, Neutral, Apple, Bootstrap, Carbon, Fluent 2):

1. The computed `scale`, `translate`, `transform`, `rotate`,
   `transition-property` and `animation-name` of every element above, in ltr
   and rtl. It also pressed an icon button, a filled button, a FAB and a date
   picker arrow in rtl, and listed the animations running after a live
   `dir` flip.
2. A walk of the CSSOM that lists every rule whose subject is an icon or an
   svg and sets `scale`, `transform`, `rotate`, a transition or an animation.
3. Bootstrap's carousel slide sequence (`-next`/`-prev`, reflow, then
   `-start`/`-end`), sampled at 50, 150, 300 and 700ms for both directions,
   both slide orders and both reduced-motion settings.

`node test/motion.js` passes on all six themes (exit 0; every finding is a
recorded exception). On a cold first run it also reported
`apple:speed:color-palette` and `bootstrap:speed:fab-menu`. The run after it
was clean. Neither component is touched by this commit (see Notes).

## Checks

- **Carousel direction (standards 1, 5).** In rtl the probe gives an exact
  mirror of ltr in every theme. Next: the new slide starts at -400px (left)
  and the current one leaves to +400px. Prev is the reverse. That matches
  `bootstrap.rtl.css`, and it matches the reading direction: in rtl, "next"
  lies at the inline end, so it arrives from the left. Each slide leaves the
  way the incoming one pushes it, so exit and entrance stay spatially
  coherent. Duration, easing and the property (`transform`) are unchanged.
  The per-theme durations (Material 500ms `long2` emphasized, Apple 317ms,
  Bootstrap 350ms, and so on) were already there before this commit and are
  out of scope.
- **The sign variable (performance, standard 7).** `--_inline-sign` is set
  once, statically, on `.carousel-item` itself. It is not set on a parent,
  and it is not updated per frame, so it is not the "CSS variable on a
  parent drives a child transform" recalc storm. In ltr the `calc(... * 1)`
  computes to the same matrix as before.
- **Carousel under reduced motion (standard 8).** In both directions the
  slide still jumps: `transform` is transitioned only under
  `no-preference`. The fade variant keeps its short opacity transition.
- **Chevron rotations.** They are static. `.carousel-control-*-icon` has
  `transition-property: none` in every theme, so swapping 135deg and -45deg
  under `:dir(rtl)` cannot animate.
- **`left: 50%` placements (standard 5).** None of the four elements
  transitions or animates `left`, `inset-*` or `translate`:
  - The anchored tooltip transitions `opacity, visibility` only. It has no
    directional or scaled entrance, so there is no origin to keep. It now
    sits centred over its trigger in rtl (before, it sat a full width off).
    The anchor-positioned tooltip is unchanged.
  - The fixed snackbar has `transition-property: none` and no animation.
  - The fixed toolbar transitions `background-color, color, box-shadow`.
  - The swatch bar transitions only its colour.

  The computed x is the same in ltr and rtl for the fixed elements, and
  mirrored for the tooltip. Nothing here enters from an edge, so "exits go
  back the way they came" does not apply. The change is placement only.
- **Badge and `.translate-middle`.** Both are static, with
  `transition-property: none` in every theme. The rtl translate puts the
  badge on the inline-end corner (computed `-50% -50%`).
- **`scale: -1 1` vs. icon motion (the risk named in the brief).**
  - The CSSOM walk finds no rule that sets `scale` or `transform` on an icon
    or svg, in any state, in any theme, so nothing overwrites the mirror.
  - `.{p}-icon` transitions only `font-variation-settings` (the fill axis),
    which is independent of `scale`.
  - The press feedback that exists (Neutral and Apple `.{p}-btn` at
    `scale: 0.97`) is on the button. It composes with the child's mirror:
    pressed in rtl, the icon still computes `-1 1`. Icon buttons, FABs and
    the date picker's arrow buttons do not scale on press.
  - The FAB menu's svg transitions `rotate`. That is a separate property
    from `scale`, so a mirrored svg there would still rotate correctly.
    Its "+" glyph is not directional anyway.
- **Would a direction or state change animate a flip?** No. None of the
  mirrored elements transitions `scale`, `transform` or `all`. A live
  `ltr` to `rtl` flip started no animation on any icon, badge, tooltip,
  snackbar or toolbar. A flip through `scale` 0 would read as the
  "appears from nothing" collapse that rule 4 exists to prevent, and it
  cannot happen here.
- **Test change: rule 4 by magnitude.** This is a correct refinement, not a
  weakening. Rule 4 is about an element appearing from (near) nothing, and
  the size of an element at `scale: -1 1` is full: it is a reflection.
  Under the old test, every rtl mirror would have to be logged as an
  "exception" to a rule it does not break. Run against the function itself:
  `0`, `0.5`, `-0.5 1`, `-0.89` are still caught, and `-1 1`, `scale(-1, 1)`,
  `scaleX(-1)`, `-90%`, `0.9` and the carousel `calc()` are not. The rule was
  not loosened for any existing value, because before this commit no
  negative factor shipped. The one thing it no longer catches, by accident,
  is an animated flip; see Notes.

## Verdict: Approve with notes

No feel-breaking regression and nothing to delete. The only new motion is
the carousel's rtl direction. It is an exact mirror of the ltr transition,
it matches Bootstrap's own rtl build, and it is dropped under reduced
motion. Every other change is static placement or a static reflection, on
elements that transition neither `scale` nor any position property, so
none of them can animate a flip or a jump. The `test/motion.js` change
fixes what rule 4 measures and keeps every real small-scale case.

## Notes

| Severity | Location | Rule | Finding | Fix |
|---|---|---|---|---|
| Low | `test/motion.js` `smallScale` | 4 | Because it now reads magnitude, a *flip animation* (`@keyframes { from { scale: -1 1 } }`, or `scale` transitioned between `-1` and `1` on an element) is no longer reported. That flip passes through `scale` 0 at the midpoint, which is the collapse rule 4 forbids. The old test caught only a literal start of `-1`, and caught it by accident. Nothing ships that does this today. | Optional: report a negative factor inside a `@keyframes` block, or on a selector whose element transitions `scale`/`transform`/`all`, as `R4` ("flips through zero"). Or assert that `.{p}-icon--mirror` and the date picker's arrow icons have no `scale`/`transform`/`all` in `transition-property`. |
| Low, pre-existing, adjacent | `src/compat/_bootstrap-helpers.scss:169` `.icon-link-hover:hover > svg` | 10 (cohesion), direction | The hover nudge is a physical `translate: space-1 0` (to the right) in either direction. In rtl the icon sits at the inline end (the left), so the nudge goes backward, toward the text. This commit invites authors to put `--mirror` on such an arrow, and then the arrow points left but nudges right. `bootstrap.rtl.css` appears to negate the nudge in rtl, but that was not checked against the 5.3 source for this review. This was not changed by the commit. | Multiply the nudge by the inline sign (`translate: calc(space-1 * var(--_inline-sign, 1)) 0`, with `m.inline-sign` on the svg), as the carousel now does. |
| Nit | `.carousel-item-next` / `-prev` | 1 | If `dir` changes while a slide is in flight (`-next`/`-prev` present, about 0.2 to 0.5s), the waiting slide's transform transitions across the carousel from +100% to -100%. It is off-screen behind `overflow: hidden` and a live direction change mid-slide is vanishingly rare. | None needed. |
| Note, unrelated to this commit | `test/motion.js` surface timing | 8 | A cold first run reported `apple:speed:color-palette` (exit 317ms vs. entrance 296ms) and `bootstrap:speed:fab-menu` (361 vs. 354ms), and the next run did not. The sampled timings are close enough that frame jitter under load flips the comparison. Neither component is in this diff. | Track separately if it recurs: compare against a tolerance, or the declared durations, rather than raw sampled settle times. |

## Follow-up

- **Rule 4 test gap:** fixed. `test/motion.js` now reports a reflection (a
  negative scale factor) in any `@keyframes`, and on a rule that also
  transitions `scale` or `transform`. `test/anatomy.js` asserts that every
  mirrored icon and arrow it checks transitions neither `scale`,
  `transform` nor `all`.
- **`.icon-link-hover` nudge in rtl:** fixed as suggested. The nudge is
  multiplied by the inline sign, so it moves toward the inline end in both
  directions (measured: +4px in ltr, -4px in rtl), as `bootstrap.rtl.css`
  reverses Bootstrap's `translate3d(.25em, 0, 0)`. The ltr nudge, its
  duration, easing and hover gating are unchanged.
- **Direction changed mid-slide:** left as is (hidden, very rare).
- **Flaky timings on a cold, loaded machine:** `test/run.js` runs the
  motion suite alone; the failures seen here came with five other test
  runs on the same machine.
