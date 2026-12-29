# Offcanvas visibility motion review

Scope: Bootstrap's `.offcanvas` and `.offcanvas-<breakpoint>`
(`src/compat/_bootstrap-components.scss`, the `-offcanvas-panel` mixin).
`visibility` is no longer transitioned beside `translate`, nor beside
`opacity` under reduced motion. No duration, easing, distance or other
property changed.

Why: Bootstrap's `.showing`, `.show` and `.hiding` already hold the panel
visible while it moves. The `visibility` transition therefore only started
when `.hiding` was dropped, after the slide, and kept the closed panel
rendered off the screen for one more exit duration. Removing it is the first
remedy in the skill's order: delete.

A separate agent reviewed the diff against `review-animations` `SKILL.md` and
`STANDARDS.md` (skills at `ea0f5d8`), with the exceptions table in
`docs/motion.md`. It read the source, the compiled CSS and Bootstrap's own
offcanvas code; it ran no browser.

## Measured by the author

Bootstrap's real JavaScript opened and closed a panel in Chromium 158, every
frame sampled, on all six themes with and without reduced motion. The panel
was never hidden during a slide or a fade; it was hidden, with no animation
running and its link not focusable, when `hidden.bs.offcanvas` fired.

## Findings

| Severity | Finding | Outcome |
|---|---|---|
| Low | The code comment said the classes hold for as long as the panel moves. Untrue when it is closed mid-entrance, or when `.show` is toggled without the JavaScript. | Comment corrected. |
| Low | Closed mid-entrance, the panel finishes entering and then vanishes in one frame, where it used to slide out. Bootstrap drops every class at once; stock does the same. | Kept: a narrow window, and stock's behaviour. |
| Low | `.show` removed without the JavaScript hides the panel at once, where it used to slide out. Stock does the same. | Kept; noted in the CHANGELOG. |

Exits stay faster than entrances (ms, enter / exit): Material 300 / 200,
Neutral 200 / 150, Apple 370 / 264, Fluent 2 200 / 150, Bootstrap 300 / 150,
Carbon 150 / 110. Reopening mid-exit stays visible and retargets. An expanded
navbar's inline offcanvas is unaffected.

Not verified: whether Bootstrap's fallback timer (5ms past the duration) can
clip the last frame of a late-starting exit, a race stock shares; Firefox and
WebKit.

## Verdict: Approve

No blocking regression.
