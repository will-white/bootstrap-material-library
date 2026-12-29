# Static backdrop nudge motion review

Scope: `.modal-static` (`src/compat/_bootstrap-components.scss`), the class
Bootstrap's JavaScript adds for a moment when a click on the backdrop, or
Escape, is refused (`data-bs-backdrop="static"`, `data-bs-keyboard="false"`).
The dialog scales to 1.02 and back. `scale` joins `translate` in the
`.modal.fade` dialog's transitions, on the theme's `press` role. The distance
is Bootstrap's (`$modal-scale-transform`, `scss/_variables.scss`).

Purpose: feedback. The interface heard the user and is declining. It is rare.

A separate agent reviewed the diff against `review-animations` `SKILL.md` and
`STANDARDS.md` (skills at `ea0f5d8`), with the exceptions table in
`docs/motion.md`. It read the source and Bootstrap's `modal.js`; it ran no
browser.

## Measured by the author

Chromium 158, Bootstrap's own JavaScript, a click on the backdrop, every frame
sampled (ms):

| Theme | Up | Down | Peak |
|---|---|---|---|
| Material | 117 | 517, the spring's tail | 1.0219 |
| Neutral | 134 | 150 | 1.02 |
| Apple | 84 | 100 | 1.02 |
| Bootstrap | 133 | 150 | 1.02 |
| Carbon | 68 | 66 | 1.02 |
| Fluent 2 | 84 | 83 | 1.02 |

Under reduced motion, and on a `.modal` without `.fade`, nothing scales.

## Findings

| Severity | Finding | Outcome |
|---|---|---|
| Low | The code comment named only the click, and only the end of the swell. Escape triggers it too, and Bootstrap's timer can end it first (Material's 360ms spring against a 305ms timer, at about 1.0198, so nothing jumps). | Comment corrected. |
| Low | Escape is a keyboard action, which the skill says never to animate. | Kept: CSS cannot tell the two paths apart, and this is a rare refusal, not a repeated shortcut. `apple-switch-spring.md` made the same call for Space on a switch. |
| Low | Reduced motion has no substitute cue. | Kept: movement is all there is to it, and no state changes. |
| Low | A click during the entrance can end Bootstrap's wait for the entrance early, so `shown.bs.modal` fires a little soon. | Kept: a narrow window. |

`scale` and `translate` are transitions, so a repeat retargets. The entrance's
and exit's waits are unchanged. No other class added in the same change moves:
hovered link offsets and underlines change at once.

## Verdict: Approve

No feel-breaking regression.
