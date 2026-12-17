# Known motion issues (phases 1 and 2)

Motion problems that existed before the theming refactor, found by the
`motion` suite (`test/motion.js`) and the phase 1 `review-animations` pass.
They are listed so the suite can report them without failing while
phases 1 and 2 keep Material's rendering unchanged. **Phase 3 fixes every
one of them and deletes this file**, after which the suite is strict.

New problems introduced by the refactor are not listed here: they block.

The `neutral` rows are the Neutral pilot. They are the same base code as the
Material rows above them (the switch handle travels on `inset-inline-start`
and resizes on `inline-size`/`block-size` in every theme), not new motion.

| Key | Theme | Rule | What | Plan |
|---|---|---|---|---|
| `material:R4:@keyframes m3-progress-pulse` | material | R4 | keyframes scale from 0 | Radio dot enters from scale 0; progress pulse keyframes start at 0. |
| `material:R4:@keyframes m3-fade-in` | material | R4 | keyframes scale 0.8 | M3 fade / shared-axis Z patterns enter from 0.8 (`.m3-motion-fade`, and `.m3-motion-shared-z` via `--_z-from: 0.8`, which the suite cannot see). Found by the phase 1 review once R4 was tightened to < 0.9. Phase 3: cite M3's transition-patterns spec as an exception or raise to 0.9+. |
| `material:R4:@keyframes m3-progress-slide` | material | R4 | keyframes scale 0.4 | Indeterminate linear progress scales its bar on X; a looping indicator, not an entrance. Phase 3: record as an exception with the M3 progress-indicator spec, or move the check's scope to entrances. |
| `material:R7:height@.collapsing` | material | R7 | animates layout property height | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R7:width@.collapsing.collapse-horizontal` | material | R7 | animates layout property width | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R7:inline-size@.progress-bar` | material | R7 | animates layout property inline-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R4:scale@.form-check-input[type="radio"]::after` | material | R4 | scale: 0 | Radio dot enters from scale 0; progress pulse keyframes start at 0. |
| `material:R7:inset-inline-start@.form-switch .form-check-input::before` | material | R7 | animates layout property inset-inline-start | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R7:inline-size@.form-switch .form-check-input::before` | material | R7 | animates layout property inline-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R7:block-size@.form-switch .form-check-input::before` | material | R7 | animates layout property block-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R7:inline-size@.form-range::-webkit-slider-thumb` | material | R7 | animates layout property inline-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R3:transition-all@.form-floating > label` | material | R3 | transition: all | Phase 3 item 4: name the floating label's properties. |
| `material:R10:animation-m3-top-app-bar-scroll@.{p}-top-app-bar--sticky` | material | R10 | keyframes m3-top-app-bar-scroll move with no reduced-motion handling | Scroll-driven app-bar keyframes move with no reduced-motion handling. |
| `material:R10:animation-m3-top-app-bar-scroll@.{p}-top-app-bar--sticky.{p}-top-app-bar--medium` | material | R10 | keyframes m3-top-app-bar-scroll move with no reduced-motion handling | Scroll-driven app-bar keyframes move with no reduced-motion handling. |
| `material:R10:animation-m3-top-app-bar-collapse@.{p}-top-app-bar--sticky.{p}-top-app-bar--medium` | material | R10 | keyframes m3-top-app-bar-collapse move with no reduced-motion handling | Scroll-driven app-bar keyframes move with no reduced-motion handling. |
| `material:R10:animation-m3-top-app-bar-scroll@.{p}-top-app-bar--sticky.{p}-top-app-bar--large` | material | R10 | keyframes m3-top-app-bar-scroll move with no reduced-motion handling | Scroll-driven app-bar keyframes move with no reduced-motion handling. |
| `material:R10:animation-m3-top-app-bar-collapse@.{p}-top-app-bar--sticky.{p}-top-app-bar--large` | material | R10 | keyframes m3-top-app-bar-collapse move with no reduced-motion handling | Scroll-driven app-bar keyframes move with no reduced-motion handling. |
| `material:R4:scale@input[type="radio"].{p}-radio::after` | material | R4 | scale: 0 | Radio dot enters from scale 0; progress pulse keyframes start at 0. |
| `material:R7:inset-inline-start@input[type="checkbox"].{p}-switch::before` | material | R7 | animates layout property inset-inline-start | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R7:inline-size@input[type="checkbox"].{p}-switch::before` | material | R7 | animates layout property inline-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R7:block-size@input[type="checkbox"].{p}-switch::before` | material | R7 | animates layout property block-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R7:inline-size@input[type="range"].{p}-slider::-webkit-slider-thumb` | material | R7 | animates layout property inline-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R3:transition-all@.{p}-field__label` | material | R3 | transition: all | Phase 3 item 4: name the floating label's properties. |
| `material:R7:block-size@details.{p}-disclosure::details-content` | material | R7 | animates layout property block-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `material:R9:translate@.icon-link-hover:hover > svg` | material | R9 | :hover motion not gated behind (hover: hover) and (pointer: fine) | Hover motion gated on (hover: hover) only, not (pointer: fine). |
| `material:exit:dialog` | material | exit | dialog does not animate out (no change before display: none; gone after 326ms) | Phase 3 items 1-3: the surface has no exit; it vanishes when display flips. |
| `material:exit:bottom-sheet` | material | exit | bottom-sheet does not animate out (no change before display: none; gone after 427ms) | Phase 3 items 1-3: the surface has no exit; it vanishes when display flips. |
| `material:exit:side-sheet` | material | exit | side-sheet does not animate out (no change before display: none; gone after 411ms) | Phase 3 items 1-3: the surface has no exit; it vanishes when display flips. |
| `material:exit:modal-drawer` | material | exit | modal-drawer does not animate out (no change before display: none; gone after 0ms) | Phase 3 items 1-3: the surface has no exit; it vanishes when display flips. |
| `material:exit:menu` | material | exit | menu does not animate out (no change before display: none; gone after 0ms) | Phase 3 items 1-3: the surface has no exit; it vanishes when display flips. |
| `material:exit:fab-menu` | material | exit | fab-menu does not animate out (no change before display: none; gone after 0ms) | Phase 3 items 1-3: the surface has no exit; it vanishes when display flips. |
| `neutral:R7:inset-inline-start@input[type="checkbox"].{p}-switch::before` | neutral | R7 | animates layout property inset-inline-start | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `neutral:R7:inline-size@input[type="checkbox"].{p}-switch::before` | neutral | R7 | animates layout property inline-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |
| `neutral:R7:block-size@input[type="checkbox"].{p}-switch::before` | neutral | R7 | animates layout property block-size | Animated layout property; phase 3 moves it to transforms or records an exception with its source. |

## Review notes for phase 3 (not suite keys)

- Scales set through a custom property (`--_z-from: 0.8` on `.m3-motion-shared-z`) are invisible to R4; check the resolved value in phase 3.
- `m.motion()` and the legacy `m.transition()` drop colour and opacity transitions under reduced motion; rule 10 keeps them short. Emit the `color` role (and press dim) outside the gate.
- Neutral's switch handle never changes size: drop its `inline-size`/`block-size` transitions.
- Phase 2 review: closed/base states of two-way transitions are routed to `enter` (dialog, sheet, modal drawer and rail, FAB menu, Bootstrap `.modal` / `.offcanvas`); phase 3 splits them into enter (open state) and exit (base state) slots. The radio dot's toggle and the floating label's movement should leave the `enter` / `color` roles (`move`).
- Neutral needs a `loop` role (linear) before it builds progress or loading indicators.
