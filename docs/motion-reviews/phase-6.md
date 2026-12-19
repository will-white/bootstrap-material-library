# Phase 6 motion review (Bootstrap, Carbon, Fluent 2)

Review: `review-animations` (emilkowalski/skills @ `ea0f5d8`, `SKILL.md` +
`STANDARDS.md`), with `emil-design-eng`, `animate` and
`animation-performance`, run by a separate agent on the three themes and
the base changes they needed (diff `6dc2c88..7e2be35`), with the exceptions
table in `docs/motion.md`. The reviewer checked claims against the
official packages (Bootstrap 5.3.8 scss, @carbon/styles and @carbon/motion,
@fluentui/react-* motion sources) and measured behaviour in Chromium. Two
rounds.

| Round | Verdict | Findings | Resolution |
|---|---|---|---|
| 1 | **Block** | Bootstrap: the floating label moved on the `move` role (350ms ease), on keyboard focus; Bootstrap's `$form-floating-transition` is 100ms ease-in-out. | A `field-label` slot at 100ms ease-in-out. |
| 1 | **Block** | Fluent 2: the shared exit role was `curveAccelerateMid` (1,0,1,1), so tooltips, the radio dot, the FAB menu, sheets and drawers held still and then cut; the exception row named only the dialog and menus. | The exit role is FadeSnappy's 150ms easyEase; only the dialog keeps `curveAccelerateMin`, and the row says so. |
| 1 | Should-fix | Bootstrap: the radio dot animated 300ms on arrow-key selection (`$form-check-transition: null`); chevrons turned in 350ms (`$accordion-icon-transition` is 200ms); exits moved surfaces on linear. | Radio dot on the colour timing; an `icon-turn` slot at 200ms ease-in-out; exits ease out (150ms). |
| 1 | Should-fix | Fluent 2: a select's listbox took the menu's 400ms entrance with no source; Acrylic blur was 30px on bars that collapse (R7). | A `picker` slot family (falls back to `popover` in every other theme; Material, Neutral and Apple output byte-identical) on the enter/exit roles; blur 20px. |
| 1 | Nit | Carbon's exit-easing row said "and dismissals". | Lists its components. |
| 2 | **Approve** | Nits: the doc said the Bootstrap radio dot "only cross-fades" (it also settles from 0.9); Bootstrap's menu drop outlasted its 150ms fade; Bootstrap's dialog backdrop enters in 300ms. | Wording fixed. The menu's 4px drop stays on the enter role (300ms ease-out, the eased tail of a fade that is done at 150ms): routing it to 150ms made the entrance no slower than the 150ms exit, which the suite rejects (rule 8). The backdrop is left on the modal's `$modal-transition` timing. |

Every new exception row (Bootstrap, Carbon and Fluent 2: R4 floating
labels, R7 top app bar, Carbon and Fluent `speed:dialog`, Fluent R4 dialog
0.85, `exit:menu`, `exit:color-palette`, the exit-easing rows) was checked
against its source and the built CSS, and holds.

## Follow-ups

- Fluent's menus slide 10px (MenuSurfaceMotion `distance = 10`); the base
  drops them by `space-1`. A theme token for the distance would close it.
- Fluent's dialog scrim uses the dialog's curves; Fluent's backdrop is
  FadeRelaxed (easyEase).
- Apple and Fluent 2 bars carry a backdrop blur while the top app bar
  collapses (R7): record it on a mid-range phone and drop the blur during
  the collapse if it drops frames.
