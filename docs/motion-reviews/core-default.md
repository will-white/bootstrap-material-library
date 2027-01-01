# Core by default motion review

Scope: `git diff origin/main...HEAD -- src` at `e872a8f`. The parts that
touch motion:

- New components: table, alert, breadcrumb, pagination and skeleton, and the
  surface and tone utilities.
- State rules now match `aria-current`, `aria-selected`, `aria-pressed` and
  `aria-disabled` in place of Bootstrap's `.active` and `.disabled`.
- `m.pressed`, `m.when-disabled` and `m.disabled-as` (`src/_mixins.scss`): a
  press that shows in shape, size or opacity leaves disabled controls out.
- Checkbox, radio, field and time picker error looks on `:user-invalid` and
  `aria-invalid="true"`.
- Bootstrap-only rules moved to `src/compat/`; token islands replaced by
  surfaces. The opt-in `.{p}-theme-transition` class is unchanged.

An agent that did not write the change reviewed it against
`review-animations` `SKILL.md` and `STANDARDS.md` (skills at `ea0f5d8`),
using the exceptions table in `docs/motion.md`. It built `origin/main`
outside the repository and compared every transition, animation, keyframe,
motion token and `:active` rule in the two builds, for all six themes, core
and with the Bootstrap layer. It then held Space on 20 native controls and 3
Bootstrap ones, disabled and enabled, in Chromium.
`node test/motion.js` passes on all six themes: every finding is a recorded
exception, 0 others.

## What ships

- No keyframe is added, removed or changed. No motion duration or easing
  changes.
- Two new transitions: `.{p}-breadcrumb__link` and `.{p}-pagination__page`,
  `background-color, color` on the `color` role (100-200ms by theme). Both
  are instant under `:focus-visible`.
- Every press rule on the button, icon button, split button, toolbar dropdown
  and date picker menu goes from `:active` to
  `:active:where(:not(:disabled, [aria-disabled=true]))`; in the Bootstrap
  layer, to `:active:where(:not(:disabled, .disabled))`. The values and the
  specificity are the same.
- The table, alert and skeleton have no transition or animation.

## Checks

- **Purpose and frequency (standards 1, 2).** The breadcrumb and pagination
  fades are hover and press feedback, colour only. The table's row hover,
  its sort button's tint and the change of sort chevron are instant, which
  suits something repeated down a table and driven from the keyboard. The
  alert is part of the page, not an overlay, and has no entrance. The
  skeleton is still: a sweep would run for as long as the reader waits, in
  every placeholder, and say nothing the shape does not.
- **Easing and duration (3, 4).** The new transitions take the theme's
  `color` role, 200ms at most. No `ease-in`.
- **Origin and physicality (5).** Nothing new enters or scales. The `rotate`
  and `translate` on the chevrons, the breadcrumb separator and the chip's
  larger target are static placement.
- **Interruptibility (6).** Both additions are transitions. No keyframes.
- **Properties (7).** Named, and colour only. No `transition: all`, no new
  layout property.
- **Exits and timing (9).** No new surface opens or closes. Press timing is
  unchanged.
- **Hover (8).** Nothing new moves on hover. The new hover rules change only
  colour or an underline, so they use `m.hover` / `m.hover-selector`
  (`(hover: hover)`), the library's rule for colour; `m.hover-motion` adds
  `(pointer: fine)` for movement.
- **Reduced motion (8).** The two new transitions keep their colour fade
  under `reduce`. The press scale stays inside `no-preference`.
- **Disabled controls.** With Space held, no disabled button, icon button,
  FAB, chip, tab, list or menu item, page, day, snackbar action, FAB menu
  item or split-button half changes, in any theme; the enabled ones still
  press. In the Bootstrap layer `.btn.disabled` and `.btn-close.disabled`
  hold still too. The navigation bar item is the exception: see the first
  finding.
- **ARIA states and errors.** The selectors change, not the motion: current,
  selected and invalid controls change colour on the transitions they
  already had.
- **Cohesion (10).** Pagination and breadcrumb match the list, chip and tab
  colour fades.

## Verdict: Approve with notes

No feel-breaking regression, no motion that should be deleted, and nothing
that meets a Block condition. The first finding is a colour tint, not
movement, but it breaks the branch's own promise that a disabled control
does not answer a press, and should be fixed before merge.

## Findings

| Severity | Location | Rule | Finding | Fix |
|---|---|---|---|---|
| Medium | `src/components/_navigation-bar.scss:121` (and the adaptive navigation, through `src/components/_layout.scss:210`) | 1, 2 (purpose, keyboard) | `&:active #{$icon}` is not guarded. The disabled rule clears `--_state-opacity` on the item, but the icon's pill has its own. Space held on a `<button>` item with `aria-disabled="true"` fades a 10-20% press tint in on the pill (all themes but Apple). | `@include m.pressed { #{$icon} { @include m.pressed-opacity; } }`. Checked on a copy of the Neutral and Material builds: the disabled item holds still, the enabled one still presses. |
| Low | `test/aria.js:227` | Coverage | `disabled-press` has no navigation bar item, tab or pagination page, so it does not see the finding above. | Add the three, the first with its `__icon`, and the unguarded rule to `test/fixtures/mutants.json`. |
| Low, pre-existing | `src/components/_navigation-bar.scss:167` | 2 (keyboard) | Space on an enabled `<button>` item fades the pill's tint in 100-200ms, where a focused button or page is instant. The pill has its own transition, so the item's focus state does not reach it. | Optional: `&:focus-visible #{$icon} { @include m.keyboard-instant; }`. |
| Nit | `src/components/_pagination.scss:151` | Consistency | Writes out the disabled selectors instead of `m.when-disabled`. The output is the same. | Use the mixin. |

## Follow-up

All four are closed on this branch:

- The navigation bar's press rule, and the rail's, take `m.pressed`, so a
  disabled item holds still.
- `test/aria.js` holds Space on a navigation bar, rail, drawer and adaptive
  navigation item, a tab and a pagination page. `test/fixtures/mutants.json`
  plants faults in values only, so the unguarded selector cannot be listed
  there; the suite was seen to fail on it instead.
- The pill is instant while its item has keyboard focus.
- Pagination uses `m.when-disabled`.

The later commits on the branch change colours on coloured surfaces and
nothing that moves.
