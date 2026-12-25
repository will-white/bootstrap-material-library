# Motion

How motion works across the themes, the rules every theme follows, and the
recorded exceptions to them.

The rules come from Emil Kowalski's design-engineering skills
(<https://github.com/emilkowalski/skills>, read at commit `ea0f5d8`):
`emil-design-eng`, `animate`, `improve-animations`, `animation-performance`,
`apple-design` and `review-animations` with its `STANDARDS.md`. The
repository's `CLAUDE.md` restates them for anyone changing motion here.

## Where motion is decided

Components never name a curve or a duration. They declare *what* moves and
which **motion role** it plays, and optionally a **slot** name for that use:

```scss
@include m.motion(
  (background-color, color) "color",              // role only
  (border-radius) "press" "btn-shape"             // role + slot
);
```

| Role | Used for |
|---|---|
| `enter` | a surface arriving (dialog, sheet, menu, tooltip) |
| `exit` | a surface leaving; faster than `enter` |
| `move` | something travelling on screen (a switch handle, an indicator) |
| `press` | press feedback (scale, corner change) |
| `color` | colour, opacity and elevation changes |
| `loop` | indeterminate indicators (progress, loading, placeholders); its easing is `linear` by default, and slots that need a curve (a pulse, a morph) route their own |

The theme answers each with a duration and an easing (`base/_theme.scss`,
`motion()`): first the slot, if the theme routes it, then the role. Material
routes slots to M3's own tokens -- the button's corner morph and the switch
handle to the fast spatial spring, container movement to the default spatial
spring -- and every other theme answers with its `--<prefix>-motion-<role>-*`
variables.

Each theme's values, with their sources in its `_theme.scss`:

| Role | Neutral | Apple | Fluent 2 | Bootstrap | Carbon |
|---|---|---|---|---|---|
| `enter` | 200ms, strong ease-out | 370ms, critically damped spring (response 0.35s) | 200ms decelerateMid | 300ms ease-out (`$modal-transition`) | 150ms entrance-productive |
| `exit` | 150ms | 264ms, the same spring (response 0.25s) | 150ms easyEase (FadeSnappy) | 150ms ease-out | 110ms exit-productive |
| `move` | 200ms | 317ms, the same spring (response 0.3s) | 300ms decelerateMax | 350ms ease (`$transition-collapse`) | 240ms standard-productive |
| `press` | 160ms ease-out | 100ms ease-out | 100ms easyEase | 150ms ease-in-out | 70ms standard-productive |
| `color` | 150ms ease | 200ms ease | 100ms easyEase | 150ms ease-in-out | 110ms standard-productive |
| `loop` | 1.2s linear | 1s linear | 1.5s linear | 0.75s linear | 690ms linear |

Fluent 2's dialog scales from 0.85 over 250ms (decelerateMid in,
accelerateMin out; full-screen dialogs rise) and its menus and popovers fade and slide in over 400ms
with no exit; a select's listbox, which has no motion in Fluent, takes the
plain enter and exit roles. Bootstrap's tooltips and popovers fade on `$transition-fade`
both ways, its switch knob moves on `$form-switch-transition`, its floating
label on `$form-floating-transition` (100ms) and its chevrons on
`$accordion-icon-transition` (200ms); the radio dot fades and settles from 0.9 on the colour timing. Carbon's
modal drops 24px on the expressive curves over 240ms both ways, and its
toggle knob moves on fast-01 with the productive exit curve. Each set is
Material-style: it is the system's own, and every place it breaks a rule
below is an exception in the table at the end.

Apple routes its small and frequent surfaces -- tooltips, menus and
popovers, the FAB menu and the radio dot -- to a quicker spring: 264ms in
(response 0.25) and 211ms out (response 0.2). The segmented control's thumb
moves on the same 264ms spring in both directions. The switch thumb moves,
both ways, on Apple's own spring for it: the one WebKit draws iOS switches
with, "chosen for consistency with UIKit" -- response 0.3s at a damping
ratio of 0.75, a 2.8% overshoot -- over WebKit's 488ms (an exception below).

Apple's spring is the closed form of a damping-1.0 spring, x(t) = 1 - (1 +
wt) e^-wt, sampled into `linear()` and cut at 99% settled, from
`apple-design` (emilkowalski/skills @ `ea0f5d8`, after WWDC 2018 *Designing
Fluid Interfaces*). A critically damped spring starts from rest, so a
tapped menu is slower off the mark than an ease-out (about 4% opacity after
one frame); that is the physics apple-design asks for and is kept.
Where `linear()` is unsupported (Safari before 17.2), every Apple spring,
the switch's included, falls back to the iOS-like ease-out
`cubic-bezier(0.32, 0.72, 0, 1)` from `emil-design-eng` at the spring's own
duration, as Material's springs fall back to bezier stand-ins.

Under `prefers-reduced-motion: no-preference` every group transitions as
declared. Under `reduce`, `m.motion()` keeps only the calm properties
(colour, background, border and outline colour, fill, stroke, opacity,
box-shadow, visibility, `display`/`overlay`) on the `color` role's timing and
drops everything that moves. Motion-pattern utilities cross-fade instead of
travelling.

### Surfaces that open and close

Overlays (dialog, sheets, modal drawer and rail, menus, the FAB menu, the
colour palette, the select picker) use one mixin:

```scss
@include m.surface-motion("dialog", (opacity: hidden, translate: 0 space-3), $scrim: true);
```

It writes the hidden values on the closed state with the `<slot>-exit` timing
(the `exit` role), the rest values on the open state (`&[open]`, or
`&:popover-open`) with the enter timing and an `@starting-style` copy of the
hidden values, and `display`/`overlay` with `allow-discrete` so the exit
plays before the element leaves the top layer. The `::backdrop` scrim fades
with the surface. Under reduced motion the surface only fades.

Side-anchored surfaces slide from their inline-start or -end edge: the
`m.inline-sign` mixin sets `--_inline-sign` to -1 under `:dir(rtl)` so the
slide mirrors with the logical insets.

### Anchored surfaces fade in place

A popover placed by CSS anchor positioning with `position-try-fallbacks`
lands wherever the browser finds room: below its trigger or, flipped, above
it; start- or end-aligned; beside it, for a submenu. A fixed entrance
cannot follow that choice. The menu's 4px drop moved *toward* its trigger
whenever the menu opened above it, and the FAB menu's rise did the same
when it opened below the FAB (rules 5 and 8). CSS gives the surface no
way to know which side it is on:

- An anchored container query (`container-type: anchored` with
  `@container anchored(fallback: flip-block)`) is the only way to ask which
  fallback the browser took. It styles the surface's descendants and
  pseudo-elements, never the surface itself, so it cannot move the box. It
  is also Chromium-only: in Chromium 158 it matches; Firefox 155 and WebKit
  26.6 (Safari 26.6), which both place with anchor positioning, compute
  `container-type: anchored` as `normal`.
- An `@position-try` rule can set insets, margins, sizes, self-alignment
  and `position-area`, and nothing else. In all three engines it ignores
  `translate`, and it ignores custom properties.
- `transform-origin` takes no `anchor()` (`CSS.supports` is false in all
  three engines).
- A margin flips with the try tactic, but a transitioned margin is a
  layout animation (rule 7). It does not behave the same across engines
  either: Firefox animates a flipped margin, while Chromium and WebKit drop
  the transition once a fallback applies.

So every rule that anchors a surface with fallbacks includes
`m.enter-in-place`, which sets `--_enter-travel: 0`. The travel of
`menu.popover-entry` and the FAB menu's entrance is multiplied by
`m.$enter-travel`, so the surface only fades, both ways, on its own enter
and exit timing: it moves neither toward its trigger nor away from it. A
select's picker is always anchored by the UA (`position-try-order:
most-block-size` puts it on the side with the most room), so it takes
`popover-entry($travel: false)` and fades with no travel at all. Surfaces
that do not take fallbacks keep their travel: a menu the UA centres when
nothing anchors it, the dense toolbar's `<details>` choice menu (always
below the bar) and the drawers and sheets. Reduced motion was already a
fade.

| Surface | Placement and fallbacks | Entrance |
|---|---|---|
| Split-button menu | `block-end span-inline-start`; `flip-block`, `flip-inline`, both, `block-end span-all`, `block-start span-all` | fades in place (was: drop) |
| Submenu (`.{p}-menu--submenu`) | `inline-end span-block-end`; `flip-inline`, `flip-block` | fades in place (was: a drop across its item) |
| Dense toolbar menus and colour palette, and a split control's menu in the bar | `block-end span-inline-end` (`span-inline-start` past the spacer); `flip-block`, `flip-inline` | fades in place (was: drop) |
| FAB menu | `block-start span-inline-start`; `flip-block` | fades in place (was: rise) |
| Select picker (`::picker(select)`) | the UA's `self-end span-self-end` and its fallbacks | fades in place (was: drop) |
| Tooltips, plain and rich (`.{p}-tooltip-anchor` and `.{p}-tooltip--floating`) | `block-start`; `flip-block` | fade only (unchanged) |
| Menu, colour palette with no anchor | centred by the UA | drop (unchanged) |
| Bootstrap `.dropdown-menu`, `.tooltip`, `.popover` | positioned by Bootstrap's JavaScript (Popper) | none, or a fade (unchanged) |

This follows each system's own motion, which tracks the side the menu
lands on and has no fixed direction to keep. M3's menu surface scales from
the corner nearest its anchor, and material-components-web chooses that
corner from the measured placement (`@material/menu-surface`
`MDCMenuSurfaceFoundation.autoposition` → `setTransformOrigin`). Fluent 2
slides a menu in from its trigger's side: `@fluentui/react-positioning`
`getPlacementSlideDirections` sets `--fui-positioning-slide-direction-x/-y`
from the resolved placement, and `MenuSurfaceMotion` reads them with a `0px`
fallback, so a surface with no known placement only fades. Carbon's menus
and popovers have no entrance of their own, and Bootstrap's dropdowns have
none either. Fading in place drops M3's and Fluent's movement where CSS
cannot tell the surface which way to move. No value from either system
changes: the fade keeps each theme's `popover-fade` (or enter) and
`popover-exit` timing.

### Other behaviours

- **Tooltips** wait for `--<prefix>-tooltip-show-delay` (theme token
  `tooltip-show-delay`; Material 500ms) on pointer hover, and only on devices
  that hover. Keyboard focus (`:has(:focus-visible)`) shows them at once.
- **Keyboard-driven changes** are instant: state-layer focus rings and the
  time picker's dial hand under keyboard control use `m.keyboard-instant`.
- **The floating label** moves with `translate` and `scale` only; its font
  size and position stay put (theme constant `field-label-float-scale`).
- **Hover motion** uses `m.hover-motion`, gated on `(hover: hover) and
  (pointer: fine)`.
- **Translucency.** No component in the base blurs. A theme that adds a
  `backdrop-filter` (Apple, Fluent 2) must give the same selector a solid
  surface under `prefers-reduced-transparency: reduce` and
  `prefers-contrast: more`; the `motion` suite's `RT` check enforces it.

## Rules every theme follows

1. Every animation has a purpose: feedback, state, spatial continuity, or
   preventing a jarring change.
2. Nothing animates on keyboard shortcuts or on actions repeated 100+ times a
   day.
3. No `transition: all`.
4. Nothing enters from `scale(0)`; a scaled entrance starts at 0.9 or higher,
   with opacity.
5. Menus, popovers and tooltips that scale do so from their trigger; modals
   from the centre.
6. Anything triggered rapidly uses transitions, not keyframes.
7. Prefer `transform` and `opacity`; an animated layout property needs a
   recorded reason (below).
8. Exits return the way they came and are faster than entrances.
9. Hover motion sits inside `@media (hover: hover) and (pointer: fine)`.
10. Reduced motion keeps short opacity and colour changes and removes
    movement.

Values are the theme's: Neutral follows the skills' curves, durations and
0.97 press scale; Apple follows `apple-design` unless Apple's guidance says
otherwise; Material, Fluent 2, Bootstrap and Carbon follow their own specs.

## How it is checked

- `npm test` runs the `motion` suite (`test/motion.js`) on every theme's
  built CSS. It fails on rules 3, 4 and 9, on an animated layout property
  that is not in the table below, on movement with no reduced-motion
  handling, and on a backdrop blur with no solid fallback. In Chromium it
  opens and closes every overlay surface the theme ships (including
  Bootstrap's `.modal` and `.offcanvas`, the latter in RTL as well) and
  checks that the surface animates out before `display` flips, that the exit
  is faster than the entrance, and that a closed side surface rests beyond
  its own edge. It opens every anchored surface (the split-button menu, a
  submenu, the dense toolbar's menu, palette and split menu, the FAB menu,
  a rich tooltip and the select's picker) where each placement it can take
  is forced, the preferred one and each fallback, in left-to-right and
  right-to-left (`placement` findings). For each, it freezes the entrance at
  its first and last frames and the exit at its last, and fails if any
  edge moves toward the trigger on the way in or away from it on the way
  out, or if the surface moves across the trigger. It also checks the tooltip delay and keyboard reveal, the
  floating label's transforms, and that a dialog only fades under reduced
  motion.
- Each phase that touches motion ends with a `review-animations` pass on its
  diff, recorded in `docs/motion-reviews/phase-<n>.md`.
- The suite is strict: every finding is either fixed or an exception below.
  (`docs/motion-reviews/known-issues.md`, the migration backlog, was cleared
  and removed in phase 3; the suite still honours the file if it reappears.)

## Exceptions

A theme's own specification wins over a rule above, for that theme only.
Each exception names the rule, the theme, the component, the key the
`motion` suite reports (`{p}` stands for the theme's class prefix) and the
official source. "It looked better" is not a source. The Rule column gives
a rule's number, or `Values` where the exception is to a value the skills
recommend rather than to a rule (values are the theme's own; see above).

| Rule | Theme | Component | Key | Source |
|---|---|---|---|---|
| 5 | * | Anchored surfaces with position-try fallbacks: split-button menu, submenu, dense-toolbar menus, palette and split menu, FAB menu items, select picker | -- (not reported; `placement` cases in the `motion` suite check it) | CSS cannot tell a surface which fallback the browser chose (see "Anchored surfaces fade in place" above), so these fade in place instead of moving from the trigger. Fluent 2's react-menu falls back to a 0px slide when the placement is unknown (`@fluentui/react-positioning` getPlacementSlideDirections); Carbon menus and Bootstrap dropdowns have no entrance. |
| 4 | material | Progress, circular indeterminate pulse | `R4:@keyframes m3-progress-pulse` | M3 progress indicators, indeterminate (m3.material.io/components/progress-indicators/specs). A looping activity indicator, not an element entering. |
| 4 | material | Progress, linear indeterminate | `R4:@keyframes m3-progress-slide` | M3 progress indicators, linear indeterminate: the active bar grows and shrinks along the track (m3.material.io/components/progress-indicators/specs; material-components-web mdc-linear-progress scales its bars on X). |
| 4 | material | Progress, linear indeterminate | `R4:@keyframes m3-progress-slide-rtl` | M3 progress indicators, linear indeterminate: the active bar grows and shrinks along the track in right-to-left, mirrored (m3.material.io/components/progress-indicators/specs; material-components-web mdc-linear-progress scales its bars on X). |
| 4 | material | Motion patterns, fade and shared axis Z | `R4:@keyframes m3-fade-in` | M3 transition patterns: the fade pattern enters at 80% scale, shared axis Z from 80% (m3.material.io/styles/motion/transitions/transition-patterns). The Z pattern's 0.8 is set through `--_z-from` and is not seen by the suite; same source. |
| 4 | material | Radio (M3 and Bootstrap `.form-check-input`) | `R4:scale@input[type="radio"].{p}-radio::after` | M3 radio button: the selected dot grows from the centre (material-components-web mdc-radio `__inner-circle`: `transform: scale(0)` unchecked). Themes set the hidden scale and opacity (`radio-dot-hidden-scale` / `-opacity`). |
| 4 | material | Radio (Bootstrap compat) | `R4:scale@.form-check-input[type="radio"]::after` | As above. |
| 4 | material | Text field floating label | `R4:scale@.{p}-field:where(:not(.{p}-field--outlined)) .{p}-field__input:focus + .{p}-field__label` | Not an entrance: the label shrinks from body-large to body-small. material-components-web mdc-floating-label floats with `scale(0.75)`. |
| 4 | material | Text field floating label | `R4:scale@.{p}-field--outlined .{p}-field__input:focus + .{p}-field__label` | As above. |
| 4 | material | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:focus + label` | As above. |
| 4 | material | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:not(:placeholder-shown) + label` | As above. |
| 4 | material | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-select + label` | As above. |
| 7 | material | Switch handle size | `R7:inline-size@input[type="checkbox"].{p}-switch::before` | M3 switch: the handle is 16dp unselected, 24dp selected and 28dp pressed (m3.material.io/components/switch/specs). Its travel is on `translate`; only the size morph animates the box, and only in a theme whose handle changes size. |
| 7 | material | Switch handle size | `R7:block-size@input[type="checkbox"].{p}-switch::before` | As above. |
| 7 | material | Switch handle size (Bootstrap `.form-switch`) | `R7:inline-size@.form-switch .form-check-input::before` | As above. |
| 7 | material | Switch handle size (Bootstrap `.form-switch`) | `R7:block-size@.form-switch .form-check-input::before` | As above. |
| 7 | material | Slider handle | `R7:inline-size@input[type="range"].{p}-slider::-webkit-slider-thumb` | M3 slider: the 4dp handle narrows to 2dp while pressed (m3.material.io/components/sliders/specs). A UA thumb pseudo cannot be scaled on one axis without distorting it. |
| 7 | material | Slider handle (Bootstrap `.form-range`) | `R7:inline-size@.form-range::-webkit-slider-thumb` | As above. |
| 7 | material | Top app bar, medium and large | `R7:@keyframes m3-top-app-bar-collapse` | M3 top app bar: medium and large bars collapse to the small bar's height as the page scrolls (m3.material.io/components/top-app-bar/specs). Scroll-linked, not time-based, and off under reduced motion. |
| 4 | neutral | Text field floating label | `R4:scale@.{p}-field:where(:not(.{p}-field--outlined)) .{p}-field__input:focus + .{p}-field__label` | Reason: not an entrance. The label is on screen throughout and shrinks to sit above the value; STANDARDS' rule targets elements that appear ("nothing in the real world appears from nothing", review-animations/STANDARDS.md). Scaling, rather than animating `font-size`, keeps it on the compositor (rule 7). |
| 4 | neutral | Text field floating label | `R4:scale@.{p}-field--outlined .{p}-field__input:focus + .{p}-field__label` | As above. |
| 4 | neutral | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:focus + label` | As above. |
| 4 | neutral | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:not(:placeholder-shown) + label` | As above. |
| 4 | neutral | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-select + label` | As above. |
| 7 | neutral | Top app bar, medium and large | `R7:@keyframes ui-top-app-bar-collapse` | Reason: the bar gives its height back to the content as the page scrolls, which a transform cannot do (a scaled bar would leave the content where it was). A sticky bar with a negative `top` offset would collapse with no animated layout, but it hides the title row instead of shrinking it, and the medium and large anatomy keeps the title in the bar; revisit if a theme drops that anatomy. Scroll-linked, so it follows the user's input rather than playing on its own, and off under reduced motion. |
| 4 | apple | Text field floating label | `R4:scale@.{p}-field:where(:not(.{p}-field--outlined)) .{p}-field__input:focus + .{p}-field__label` | As for Neutral (the label is on screen throughout and shrinks to sit above the value; not an entrance). |
| 4 | apple | Text field floating label | `R4:scale@.{p}-field--outlined .{p}-field__input:focus + .{p}-field__label` | As above. |
| 4 | apple | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:focus + label` | As above. |
| 4 | apple | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:not(:placeholder-shown) + label` | As above. |
| 4 | apple | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-select + label` | As above. |
| 7 | apple | Top app bar, medium and large | `R7:@keyframes ui-top-app-bar-collapse` | HIG, Navigation bars: a large title collapses into the standard 44pt bar as the content scrolls (developer.apple.com/design/human-interface-guidelines/navigation-bars). Same reason as Neutral's row: the bar gives its height back to the content, which a transform cannot do. Scroll-linked and off under reduced motion. |
| Values | apple | Switch thumb (`.{p}-switch`, Bootstrap `.form-switch`) | (easing; not a suite key) | WebKit at `c2fa37280cb5`: `Source/WebCore/rendering/cocoa/RenderThemeCocoa.mm` `renderThemePaintSwitchThumb` moves the iOS switch thumb on `SpringSolver(1.0, 438.649, 31.416, 0.0)`, "Values chosen for consistency with UIKit" (response 0.3s, damping ratio 0.75), over `RenderThemeIOS.h` `switchAnimationVisuallyOnDuration()` 0.488s. apple-design defaults to damping 1.0 and keeps bounce for gestures with momentum, and the skills keep UI motion under 300ms; Apple's own spring overshoots 2.8% (0.6px of the 20px travel) and runs 488ms (within 1% of rest by 315ms), and is kept. Reduced motion drops the travel and keeps the colour change. |
| 4 | bootstrap | Text field floating label | `R4:scale@.{p}-field:where(:not(.{p}-field--outlined)) .{p}-field__input:focus + .{p}-field__label` | Bootstrap 5.3 `$form-floating-label-transform: scale(.85) translateY(-.5rem) translateX(.15rem)` (scss/_variables.scss); the label is on screen throughout and shrinks to sit above the value, not an entrance. |
| 4 | bootstrap | Text field floating label | `R4:scale@.{p}-field--outlined .{p}-field__input:focus + .{p}-field__label` | As above. |
| 4 | bootstrap | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:focus + label` | As above (Bootstrap's own component). |
| 4 | bootstrap | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:not(:placeholder-shown) + label` | As above. |
| 4 | bootstrap | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-select + label` | As above. |
| 7 | bootstrap | Top app bar, medium and large | `R7:@keyframes ui-top-app-bar-collapse` | Bootstrap has no collapsing app bar; same reason as Neutral's row (the bar gives its height back to the content, which a transform cannot do). Scroll-linked and off under reduced motion. |
| 4 | carbon | Text field floating label | `R4:scale@.{p}-field:where(:not(.{p}-field--outlined)) .{p}-field__input:focus + .{p}-field__label` | Carbon sets a field's label in label-01 (12px) over body-compact-01 (14px) text (@carbon/styles text-input; @carbon/type), so a floating label settles at 12/14 = 0.857. As for Neutral, the label is on screen throughout and shrinks to sit above the value; not an entrance. |
| 4 | carbon | Text field floating label | `R4:scale@.{p}-field--outlined .{p}-field__input:focus + .{p}-field__label` | As above. |
| 4 | carbon | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:focus + label` | As above. |
| 4 | carbon | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:not(:placeholder-shown) + label` | As above. |
| 4 | carbon | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-select + label` | As above. |
| 7 | carbon | Top app bar, medium and large | `R7:@keyframes ui-top-app-bar-collapse` | Carbon's UI shell header does not collapse; same reason as Neutral's row (the bar gives its height back to the content, which a transform cannot do). Scroll-linked and off under reduced motion. |
| 8 | carbon | Dialog (modal) | `speed:dialog` | @carbon/styles modal (scss/components/modal/_modal.scss): the container moves `translate3d(0, -24px, 0)` to `0` and fades in on `$duration-moderate-02 motion(entrance, expressive)` and leaves on the same `$duration-moderate-02` with `motion(exit, expressive)`. Carbon's exit is not shorter; its exit curve front-loads less of the move, and the suite measures the eased time. |
| 8 | carbon | Exits: dialog (expressive), menus, popovers, tooltips, sheets, drawers, FAB menu, the switch knob (productive) | (easing; not a suite key) | @carbon/motion: Carbon's exit curves `motion(exit, productive)` cubic-bezier(0.2, 0, 1, 0.9) and `motion(exit, expressive)` cubic-bezier(0.4, 0.14, 1, 1) accelerate (ease-in). @carbon/styles uses them for the modal (modal/_modal.scss, moderate-02 exit expressive) and the toggle knob (toggle/_toggle.scss `transform $duration-fast-01 motion(exit, productive)`); the theme's exit role carries the productive one for every other dismissal. STANDARDS prefers ease-out; Carbon's own curves are kept. |
| 4 | fluent | Text field floating label | `R4:scale@.{p}-field:where(:not(.{p}-field--outlined)) .{p}-field__input:focus + .{p}-field__label` | Fluent sets a field's label in caption1 (12px) over body1 (14px) text (@fluentui/react-field, react-input; @fluentui/tokens type ramp), so a floating label settles at 12/14 = 0.857. As for Neutral, the label is on screen throughout and shrinks to sit above the value; not an entrance. |
| 4 | fluent | Text field floating label | `R4:scale@.{p}-field--outlined .{p}-field__input:focus + .{p}-field__label` | As above. |
| 4 | fluent | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:focus + label` | As above. |
| 4 | fluent | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-control:not(:placeholder-shown) + label` | As above. |
| 4 | fluent | Bootstrap `.form-floating` label | `R4:scale@.form-floating > .form-select + label` | As above. |
| 4 | fluent | Dialog | `R4:scale@.{p}-dialog:not(.{p}-dialog--fullscreen)` | @fluentui/react-dialog `DialogSurfaceMotion`: `createPresenceComponentVariant(Scale, { outScale: 0.85, ... })`. The dialog grows from the centre (rule 5) from Fluent's own 0.85, with opacity (the `scale` dialog-enter anatomy, `dialog-enter-scale` 0.85). A full-screen dialog keeps the base's rise. |
| 4 | fluent | Dialog | `R4:scale@.{p}-dialog:not(.{p}-dialog--fullscreen)[open]` | As above (the `@starting-style` of the open state). |
| 7 | fluent | Top app bar, medium and large | `R7:@keyframes ui-top-app-bar-collapse` | Fluent has no collapsing app bar; same reason as Neutral's row (the bar gives its height back to the content, which a transform cannot do). Scroll-linked and off under reduced motion. |
| 8 | fluent | Dialog | `speed:dialog` | @fluentui/react-dialog `DialogSurfaceMotion`: `duration: durationGentle` (250ms) in on `curveDecelerateMid`, `exitDuration: durationGentle` out on `curveAccelerateMin`. Fluent's exit is not shorter. |
| 8 | fluent | Menu | `exit:menu` | @fluentui/react-menu `MenuSurfaceMotion`: fade and a 10px slide in, "There is no exit animation; the surface unmounts immediately" (`exit: []`). The menu leaves at once. |
| 8 | fluent | Colour palette (a popover) | `exit:color-palette` | @fluentui/react-popover `PopoverSurfaceMotion`: enter-only, `exit: []`. |
| 8 | fluent | Dialog exit easing | (easing; not a suite key) | @fluentui/react-dialog `DialogSurfaceMotion`: `exitEasing: curveAccelerateMin` cubic-bezier(0.8, 0, 0.78, 1), an accelerating (ease-in) exit. STANDARDS prefers ease-out; Fluent's own curve is kept for the dialog only. Every other exit takes the FadeSnappy curve (easyEase). Under reduced motion the menu, which has no exit at full motion, fades out on the colour timing like every surface. |
| 7 | * | Disclosure (`<details>`) | `R7:block-size@details.{p}-disclosure::details-content` | Reason: revealing content into the space it needs has no transform equivalent (a scaled box would distort its text and leave the following content in place); `interpolate-size: allow-keywords` animates to the content's auto height (CSS Values 5). The content also fades, which reduced motion keeps. |
| 7 | * | Bootstrap `.collapse` | `R7:height@.collapsing` | Bootstrap 5.3 animates the collapsing element's height between measured values set by its JavaScript (bootstrap/scss/_transitions.scss `.collapsing`, js/src/collapse.js). The compat layer keeps Bootstrap's API. |
| 7 | * | Bootstrap `.collapse-horizontal` | `R7:width@.collapsing.collapse-horizontal` | As above (`.collapsing.collapse-horizontal` animates width). |
| 7 | * | Bootstrap `.progress-bar` | `R7:inline-size@.progress-bar` | Bootstrap 5.3 transitions the bar's width as its value changes (bootstrap/scss/_progress.scss, `$progress-bar-transition`). |
