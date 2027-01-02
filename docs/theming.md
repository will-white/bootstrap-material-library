# Theming

m3x is a design-neutral base -- layout, anatomy, states, accessibility --
themed at build time. Material is one theme among six; it is the one whose
public API (`.m3-*`, `--md-*`, `--m3-*`, the Sass config and mixins) the
library has always had, and it builds to the same CSS it did before the
split.

> The themes are unofficial interpretations of public design guidance. They
> are not affiliated with or endorsed by Google, Apple, Microsoft, the
> Bootstrap team or IBM, and they bundle no proprietary fonts, icons or logos.

## The layers

| Layer | Lives in | Contains |
|---|---|---|
| **Base** | `src/base/`, `src/components/`, `src/compat/`, `src/utilities/`, `src/_mixins.scss`, `src/_build.scss` | Layout, anatomy, states, accessibility, and the neutral roles it reads |
| **Theme** | `src/themes/<name>/_theme.scss` (+ `components/_<component>.scss` per component in Material) | Values for the roles, component values, the theme's feedback and motion choices, and which anatomy variant each component draws |

`test/static.js` keeps the base honest: no `--md-*` names, raw colours,
lengths, durations, curves or font stacks, and no branch on a theme's name.

## How a theme supplies values

A theme is a Sass map handed to `src/base/_theme.scss` before anything else
loads it. The base asks it questions; it never knows which theme answers.

```scss
// in a component
background-color: #{t.role("color-accent")};
```

| Theme | `t.role("color-accent")` compiles to |
|---|---|
| Material | `var(--md-sys-color-primary)` |
| Neutral (and every non-Material theme) | `var(--ui-color-accent)` |

Component tokens keep the shape they always had -- the token, with its
default as the fallback at the point of use:

```css
/* Material */
background-color: var(--m3-btn-container-color, var(--md-sys-color-primary));
/* Neutral, same component source */
background-color: var(--ui-btn-container-color, var(--ui-color-accent));
```

Because the default is resolved on the component, re-pointing a role on any
ancestor reaches every component inside it, in every theme
(`test/cascade.js`).

### The theme map

| Key | Meaning |
|---|---|
| `name` | the theme's name |
| `resolve` | Material only: a function from a neutral role to M3's token for it |
| `values` | role -> value. Emitted as `--<prefix>-<role>` at `:root` by `base/_values.scss`; a value may be `(light: a, dark: b, light-high: c, dark-high: d)` |
| `slots` | API variables read with a fallback but never declared at `:root` (`container-color`, `select-tint-color`) |
| `components` | component token -> default, overriding the base default; also the build-time constants read with `t.constant()` |
| `motion` | motion role or component slot -> `(duration-role easing-role)` |
| `color-value` | optional function `(role, scheme) -> colour` for build-time colours (Bootstrap's `--bs-*-rgb` triplets); without it the value comes from `values` |
| `emit` | optional mixins the build includes: `utilities` (Material: the shape library) |
| `lists` | `type-scales`, `status-colors`: what the utilities generate |
| `features` | build-time capabilities that are not one value (`motion-patterns`) |

### Component defaults

Each component keeps a `$tokens` map of its defaults. A default is one of:

- a role reference, `t.ref("color-accent")` -- every theme answers it;
- `null` -- no neutral derivation exists (a switch's track size), so each
  theme supplies it in its `components` map, or the build fails naming the
  token;
- for optional feedback (a corner morph on press, a hover lift, a handle
  that grows while pressed), `null` means *off*: the rules that would use it
  are not emitted at all, so a theme without that feedback ships none of its
  CSS. `m.provided($tokens, name)` asks whether a theme turned it on.

A **constant** is a value the base uses directly in a rule rather than
through a variable (the docked date picker's width, the expanded rail's
minimum and maximum, the motion patterns' travel and scales):
`t.constant("rail-expanded-min-width")`. Themes give constants in the same
`components` map; there is no base default.

Theme choices that are not public API -- the elevation a filled button lifts
to on hover -- are read with `m.choice(name)` and emitted as-is. A theme that
makes no choice gets the base's own rule, and ships nothing extra:

| Choice | Effect | Used by |
|---|---|---|
| `btn-label-align` | the button's label alignment (`start`), instead of centred | Carbon |
| `btn-padding-inline-end` | room kept at a label button's end for a trailing icon; a group member (`.<p>-button-group`, `.btn-group`) and, in the compact window class, a button next to a field or another button in the markup pad both ends alike | Carbon (64px) |
| `btn-text-padding-inline` | the text button's inline padding, instead of `space-3` | Carbon |
| `btn-min-inline-size`, `btn-min-inline-size-<size>` | a minimum width for label buttons (`.<p>-btn`, a size rung, Bootstrap's `.btn`; `-xs` also `.btn-sm`), the label centred in it, instead of none. Icon buttons, FABs, segmented buttons, group members (`.<p>-button-group`, `.btn-group`), a split button's halves and a dense toolbar's buttons keep their own width | Fluent 2 (96px; `-xs` 64px) |
| `btn-selected-container-color`, `btn-selected-label-color` | the fill and label a selected button or icon button takes, whatever its variant, instead of the theme's shape morph or selection tint alone. A theme with neither must name them, or a toggle looks the same on and off (`test/variants.js`) | Carbon (`$layer-selected-inverse`), Fluent 2 (`$colorBrandBackgroundSelected`) |
| `btn-shape-<size>` | a size rung's corner (`xs`, `small`, `medium`, `large`, `xl`), instead of `btn-shape` | Fluent 2 (`-xs` `radius-xs`, `-medium` `radius-lg`) |
| `btn-label-typescale-<size>` | a size rung's label type scale, instead of `label-large` (`xs`, `small`) or the rung's own (`medium` `title-medium`, `large` `headline-small`, `xl` `headline-large`) | Fluent 2 (`-xs` `label-medium`) |
| `badge-label-typescale` | the numbered badge's type scale, on its own line height, instead of `label-small` on a line of 1 | Fluent 2 (`label-medium`) |
| `badge-label-weight` | the numbered badge label's weight, instead of its type scale's | Fluent 2 (600) |
| `menu-shortcut-active-color` | a menu item's shortcut text while the item is hovered or pressed | Fluent 2 (`$colorNeutralForeground3Hover`) |
| `alert-typescale`, `alert-title-typescale` | an alert's text and title type scales, instead of `body-medium` and `title-small` | Carbon (`body-large`); Bootstrap (title `title-medium`) |
| `alert-keeps-accent` | links and buttons in a status alert keep the page's accent, instead of taking the status's content colour. For a theme whose accent reads on every `alert-<status>-container-color` | Carbon, Fluent 2 |
| `breadcrumb-typescale`, `breadcrumb-current-weight` | a breadcrumb's type scale, instead of `label-large`, and its current level's weight | Fluent 2 (`body-medium`, 600) |
| `pagination-current-weight` | the current page's weight, instead of `label-large`'s | Carbon (600) |
| `state-layer-color` | the colour a hover or press tints a control with, instead of its content colour | Carbon (gray 50), Fluent 2 (text) |
| `checkbox-outline-width`, `radio-outline-width`, `switch-outline-width` | the control's outline (the switch's track border), instead of `stroke-thick` | Fluent 2 (`stroke-hairline`) |
| `chip-outline-width` | the chip's outline, instead of a hairline (`0px` draws a tag) | Carbon |
| `chip-container-color` | a resting fill for assist and filter chips, instead of none | Carbon |
| `chip-label-typescale` | the chip label's type scale, instead of `label-large` | Carbon (`label-medium`) |
| `surface-accent-step` | `true` where accent text misses 4.5:1 on the two furthest surface steps: `.<p>-surface-high` and `-highest` then start from the accent's hover colour, and so does a striped row | Carbon, Fluent 2 |
| `tabs-tab-min-width`, `date-picker-modal-cell-size`, `date-picker-arrow-gap` | a minimum width for a tab, a larger day cell in a modal date picker, and a gap between its arrows | Apple (44pt targets; 10px) |
| `surface-accent-shade` | how much of the text colour the accent takes on those two steps, for a theme whose accent has no hover colour of its own to start from | Apple (12%) |
| `btn-selected-accent-shade` | how much of the text colour the label of a selected outlined or text button takes, where the accent on its own tint misses 4.5:1 | Apple (40%), Bootstrap (45%) |
| `table-row-selected-translucent` | `true` where the selected row's fill lets the surface under it show, so what it holds keeps that surface's colours | Bootstrap |
| `table-row-selected-inverts` | `true` where the selected row's fill turns from pale to deep above the standard contrast level; links and controls in it then take the row's text colour | Material |
| `alert-<status>-on-surface-step` | `true` where a status alert's container is a surface step, so a coloured surface re-points it | Fluent 2 (`info`) |
| `scheme-restates-colors` | `true` where a `[data-theme]` element states every colour again, and so leaves a coloured surface around it | Material |
| `<slot>-elevation` | the level (0-5) a surface takes on the theme's ramp, instead of the base's: `card`, `card-hover`, `menu` (menus, the select's picker, `.dropdown-menu`), `tooltip-rich` (`.popover`), `snackbar`, `dialog` (`.modal-content`), `sheet`, `drawer-modal`, `rail-modal`, `search-panel`, `color-palette`, `date-picker`, `time-picker` | Fluent 2 (cards 2, hovered 3, menus and popovers 4, dialogs and overlays 5); Carbon (`dialog` and `card-hover` 0) |
| `table-typescale`, `table-header-typescale` | a table's type scale (`.<p>-table`), and its header's and footer's, instead of `body-medium` and `title-small` | Carbon (`label-large`, its body-compact-01), Fluent 2 and Bootstrap (header `body-medium`) |
| `table-header-weight` | the table header's and footer's weight, instead of its type scale's | Bootstrap (700) |
| `table-stripe-order` | which rows `.<p>-table--striped` fills, instead of the even ones | Bootstrap (`odd`, `$table-striped-order`) |
| `surface-outline-color` | floating surfaces (menus, dialogs, rich tooltips, pickers, sheets, modal drawers and rails) draw a hairline of this colour at rest, instead of none; under forced colours every raised surface draws one in `CanvasText` whatever the theme | Bootstrap (`$border-color-translucent`, as `color-border-subtle`) |

### Charts

`.<p>-chart` ([docs/components/chart.md](components/chart.md)) registers a
readout for each of its tokens, and a registered property's initial value has
to be known at build time. So a chart token in a theme's `components` map is
one of these forms, not a `var()`:

| Form | Example |
|---|---|
| a role by name | `"chart-tooltip-content-color": "color-text"` |
| a role at an opacity, a percentage or the name of an opacity role | `"chart-grid-color": ("color-text" 20%)` |
| a colour per scheme, with the variants a role takes | `"chart-categorical-1": (light: #0088ff, dark: #0091ff, light-high: #1e6ef4, dark-high: #5cb8ff)` |
| a colour, a length or a number | `"chart-line-width": fn.rem(4)` |

A theme supplies `chart-categorical-1` to `-8`, `chart-block-size`,
`chart-marker-size` and `chart-swatch-size`; a theme built on Neutral inherits
them. The steps of a published ramp go in `chart-sequential-1` to `-7` and
`chart-diverging-1` to `-7`, as Carbon's do. Two more keys are for a theme
that answers roles through `resolve` instead of `values` (Material):
`chart-static` lists the build-time value of each size role, and
`chart-contrast` names the contrast level the build is made at.

`test/chart.js` holds the palette to its gates. Keep a published palette as
published and list what it misses in that suite's `SOURCED`, with the source.

### Field states

A disabled field draws its own container, indicator or outline, value and
label from component tokens, so a design system that keeps one of them as
enabled says so in its `components` map. Hover belongs to a field that can
be edited: a disabled or `readonly` input gives none, in every theme.

| Token | Base default | Themes |
|---|---|---|
| `field-disabled-container-color` | text at `disabled-container-opacity` | Material 4%; Carbon `$field`; Bootstrap `$input-disabled-bg`; Fluent 2 transparent |
| `field-disabled-outlined-container-color` | transparent | Bootstrap `$input-disabled-bg` |
| `field-disabled-indicator-color` | text at `disabled-content-opacity` | Carbon `$border-strong` (kept); Bootstrap the enabled border; Fluent 2 `$colorNeutralStrokeDisabled` |
| `field-disabled-outline-color` | text at `disabled-container-opacity` | Bootstrap the enabled border; Fluent 2 `$colorNeutralStrokeDisabled` |
| `field-disabled-content-color`, `field-disabled-label-color` | text at `disabled-content-opacity` | Bootstrap the enabled value, `$gray-600` label; Fluent 2 `$colorNeutralForegroundDisabled` |
| `select-disabled-indicator-color` | -- (the field's) | Carbon transparent |
| `field-read-only-container-color`, `field-read-only-indicator-color` | -- (off: a read-only input looks enabled) | Carbon transparent over `$border-subtle` |
| `field-invalid-outline-width` | -- (off: the indicator alone turns the error colour) | Carbon 2px, inset |

A floated label is the resting one scaled by `field-label-float-scale`, its
letter-spacing with it. A theme whose small text is tracked differently sets
`field-label-float-tracking` (that tracking divided by the scale), as Apple
and Carbon do. A theme whose error colour does not reach 4.5:1 on a filled
field's container names one that does for the label,
`field-label-error-color`, as Bootstrap does.

### Field heights

`field-height` is the height of every single-line control -- `.form-control`,
`.form-select`, `.<p>-select`, `.<p>-datetime`, an outlined field -- whatever
its padding and line height add up to: the browser centres the value in it.
A filled field and a bare filled control take `field-filled-height`, so the
value clears the room a label takes: the floated label's `body-small` line and
the value's `body-large` line are centred in it as one block. Density shrinks
it no further than those two lines and `space-1` above and below. Textareas and list boxes grow with their
content from the same minimum. Give `field-padding-block` as
`(field-height - line height - borders) / 2` all the same: a select draws
its value from the top of its content box, so a padding that leaves less
room than the line sets it low.

Design-system flourishes are constants too, and a theme that does not give
them gets a plainer form of the same component rather than Material's:

| Constant / token | Material | Without it |
|---|---|---|
| `loading-indicator-shapes` (clip-path polygons) | M3 Expressive morph: square, flower, circle, clover | a turning ring with an open quarter |
| `progress-slide-scales` / `progress-slide-segment` | full bar on a translate + scaleX loop (0.4, 0.6, 0.4) | a segment of the given fraction that only translates |
| `progress-pulse-from-scale` | 0 (Bootstrap `.spinner-grow`) | the theme's own start (Neutral 0.9) |
| `progress-wave-amplitude` (token) | wavy linear and circular variants | `.<p>-progress--wavy` and `.<p>-progress-circle--wavy` render flat |
| `slider-thumb-width-pressed` (token) | the 4dp handle narrows to 2dp | no width change |
| `slider-thumb-round` | not given: a bar handle | given (Neutral and every theme built on its components): the handle is clipped to a circle, so the active-fill shadow cannot paint its box corners |

Colour palette swatches (`$color-palette` in `src/_config.scss`) may name a
role as a quoted string (`"color-accent"`); the active theme resolves it, so
the "theme" group follows whichever theme is built.

### Optional roles

Feedback beyond the state layer is opted into by defining a role; a theme
that leaves it out ships none of its CSS (`t.has-role`):

| Role | Effect | Defined by |
|---|---|---|
| `press-scale` | buttons shrink while pressed (motion allowed only) | Neutral, Apple (0.97) |
| `press-dim-opacity` | controls dim while pressed | -- |
| `material-blur`, `material-opacity` | bars (top app bar, navigation bar, bottom app bar) and menus become a translucent material: `m.material($color)` paints the surface at `material-opacity` with `backdrop-filter: material-blur`, solid under `prefers-reduced-transparency: reduce`, `prefers-contrast: more`, `[data-contrast="high"]` and without `backdrop-filter`; `m.material-color()` keeps later colour changes (a scrolled bar) translucent | Apple; Fluent 2 (Acrylic, approximated) |
| `focus-ring-inner-color`, `focus-ring-inner-width` | the focus ring gains a contrasting line just inside it (an inset `box-shadow`, inside the ring when its offset is negative), so it reads on a fill of its own colour | Carbon (`$focus-inset` / `$background`, 1px) |
| `accent-hover-color`, `accent-pressed-color` | a hovered or pressed control re-points `color-accent` to these, so an accent fill takes the design system's own hover and pressed colour instead of a tint of its label (see "State contrast") | Carbon, Fluent 2, Bootstrap, Neutral; Apple (the accent itself: no state step) |
| `inverse-accent-hover-color`, `inverse-accent-pressed-color` | the same for `color-inverse-accent` (a snackbar's action), with the accent states | the same |

The ring is `focus-ring-color` on the page. A component or scope whose
surface is not the page's -- an inverse snackbar, a vibrant toolbar, a
coloured surface, a tinted Bootstrap alert -- re-points it for what it holds with
`m.surface-focus-ring($content, $container)`: the ring takes the surface's
content colour and the inner line its container colour, so a ring never
sits in the colour it is drawn on. A component that draws its own ring
calls `m.focus-ring-color()` and `m.focus-ring-inner` to follow both.
Under forced colours a control whose indicator is a shadow or a border
colour (a text field) draws `m.forced-colors-focus-ring` instead, outside
its border.

A theme may also define roles of its own for its motion slots (Apple's `color-control-thumb`, Fluent 2's
`color-stroke-accessible` and `motion-dialog-*`); they are emitted like any
other value.

### State contrast

A hover or press paints the state layer: the control's content colour (or a
theme's `state-layer-color` choice) at `state-hover-opacity` /
`press-tint-opacity` over its container. Over an accent fill that tints the
fill toward its own label, and an accent label toward a lighter surface, so
a pair that meets 4.5:1 at rest can drop under it. `test/feedback.js` hovers
and presses every control in the fixture in every theme and scheme and
measures each label against what is painted behind it.

A theme that defines `accent-hover-color` and `accent-pressed-color` opts
into accent states (`m.hover-opacity`, `m.pressed-opacity` in
`src/_mixins.scss`): the hovered or pressed control re-points `color-accent`
to those steps, so accent text and borders darken (light) or lighten (dark)
with the surface, and an accent fill (`m.accent-fill`: filled buttons and
icon buttons, a selected button-group member, a selected date) takes the
step as its colour with no tint on top -- the published hover and pressed
fills where the design system has them (Carbon `$button-primary-hover` /
`-active`, Fluent 2 `colorBrandBackgroundHover` / `Pressed`, Bootstrap's
`button-variant` 15% / 20% shade). Surfaces and tones that re-point the accent derive
their steps with `m.accent-state-roles($accent, $toward)`. The Material
build defines neither role and ships the CSS it shipped before.

Deviations, where a theme's own specification asks for less:

| Theme | What | Contrast | Source |
|---|---|---|---|
| Material | accent labels on coloured surfaces, a tonal button in medium contrast, a filled button on the inverse surface, while hovered or pressed | from 4.3:1 (at least 3:1, `stateFloor` in `test/lib/themes.js`) | M3 state layers: content colour at 8% hover, 10% press over the container (m3.material.io/foundations/interaction/states/state-layers); M3 holds its role pairs to 4.5:1 at rest only |
| Bootstrap | the off switch's knob on its track | 1.8:1 light, 2.3:1 dark (the border 1.3:1 / 1.9:1 on the page) | `$form-switch-color` rgba($black, .25) / `$form-switch-color-dark` rgba($white, .25) on `$form-check-input-bg`, inside `$form-check-input-border` (Bootstrap 5.3 `_variables.scss`, `_variables-dark.scss`) |
| Apple | the off switch's white thumb on its track (light) | 1.3:1 (the AA outline keeps the track 3.3:1 on the page) | WebKit RenderThemeCocoa.mm: a white thumb on a light grey off track (systemGray5 here, `src/themes/apple/_components.scss`), the thumb's edge drawn by its shadow |

### Anatomy variants

Where design systems draw a component differently -- not in its values, in
its shape -- the base implements each shape as a named variant, and the theme
picks one in its map's `anatomy` key. The component asks once
(`t.anatomy(slot, default, variants)`) and every selector that draws that
component follows the answer, so a choice reaches the field classes, the
select, the date input and Bootstrap's own markup alike. `field-*` slots
draw labelled fields, whose label floats inside the wrapper; `control-*`
slots draw bare controls, which need no room for a label. Nothing is patched on
after the base rules, so no rule is emitted only to be undone, and an unknown
variant name fails the build.

| Slot | Variants (default first) | Draws | Chosen by |
|---|---|---|---|
| `field-filled` | `filled`, `outlined`, `layered` | `.<p>-field--filled` | -- |
| `field-outlined` | `outlined`, `filled`, `layered` | `.<p>-field--outlined` | Fluent 2 `layered`; Carbon `filled` |
| `control` | `underlined`, `filled`, `outlined`, `layered` | Bootstrap's bare `.form-control` (inside `.form-floating` it keeps the filled field's bottom space) | Neutral, Apple, Bootstrap `outlined`; Fluent 2 `layered`; Carbon `underlined` |
| `control-outlined` | `outlined`, `filled`, `layered`, `underlined` | `.<p>-select`, `.<p>-datetime`, `.form-select` | Fluent 2 `layered`; Carbon `underlined` |
| `control-filled` | `underlined`, `filled`, `outlined`, `layered` | `.<p>-select--filled`, `.<p>-datetime--filled` | Carbon `underlined` |
| `dialog-enter` | `rise`, `scale` | how a dialog enters (full-screen dialogs always rise) | Apple (1.1), Fluent 2 (0.85) `scale`, from `dialog-enter-scale` |
| `dialog` | `standard`, `alert` | basic dialogs | Apple `alert` |
| `segmented` | `outlined`, `track` | segmented buttons | Apple `track` |
| `list` | `standard`, `inset-grouped` | lists | Apple `inset-grouped` |
| `breadcrumb-separator` | `chevron`, `slash` | the mark between two levels | Bootstrap, Carbon `slash` |
| `pagination` | `spaced`, `joined` | separate pages, or outlined ones sharing their borders | Bootstrap `joined` |

- **`filled`**: a container fill with a bottom indicator; the label floats
  inside the top of a taller field (`field-filled-height`). Carbon draws
  every labelled field this way, its one text-input style
  (`border-block-end: 1px solid $border-strong`).
- **`outlined`**: a full outline; the label floats onto it through a notch.
  Bootstrap's `.form-control` is this box in every system but M3.
- **`underlined`**: the filled container and bottom border with the value
  centred, for bare controls only: the default for a bare filled control
  (Material's `.form-control`, every theme's `--filled` select and date
  input), and Carbon's select, date input and `.form-control`.
- **`layered`**: Fluent 2's input. The outline's bottom edge is the darker
  accessible stroke, and focus turns it into the 2px brand underline.
- **`scale`**: the dialog grows about its centre from `dialog-enter-scale`
  and fades, with no rise.
- **`alert`**: centred title and message; the actions run edge to edge under
  a hairline, split by hairlines, and stack from three (Apple HIG, Alerts).
- **`track`**: equal-width segments on a gray track; for single-select
  groups of up to 8 a thumb slides (`translate`, the `move` role) behind the
  checked segment, positioned with `:has()`. It jumps when the arrow keys
  move the selection, disappears in forced colours (the selected segment
  outlines itself) and, without `:has()`, the selected segment paints itself.
- **`inset-grouped`**: rounded cells, no padding around the rows, separators
  inset to the text.

`test/anatomy.js` checks the geometry the variants add: the thumb under the
checked segment, the alert's actions edge to edge. A design system whose
anatomy none of these covers gets a new variant in the component, not an
override in the theme.

A new theme can start from Neutral's component values
(`src/themes/neutral/_components.scss`): every size the base leaves `null`
has a compact answer there on a 4px grid. Apple, Fluent 2, Bootstrap and
Carbon inherit them through `neutral.extend(...)`, which fills in Neutral's
`slots`, `anatomy` and `components` for whatever the theme map leaves out,
so each theme lists only its own differences. Role `values` are never
inherited: a theme declares every role it answers, so an opt-in feedback
role such as `press-scale` stays off unless the theme names it (Apple does;
Fluent 2, Bootstrap and Carbon do not). A theme that wants one of Neutral's
role groups merges it explicitly, as they do with `neutral.$layout`.

### Motion roles and slots

The base never names a duration or curve. It asks for a **role** -- `enter`,
`exit`, `move`, `press`, `color`, or `loop` for indeterminate indicators --
and optionally a **slot** naming the use:

```scss
@include m.motion((background-color, color) "color", (border-radius) "press");
transition-duration: #{m.duration("enter", "dialog")};
```

A theme answers a slot if it wants that use to differ from its role, and
otherwise the role answers. Material maps every slot to the M3 token the
component used before the split:

| Slot | Role | Material |
|---|---|---|
| `dialog`, `modal-drawer` | enter | medium2, emphasized decelerate |
| `sheet` | enter | medium4, emphasized decelerate |
| `fab-menu` | enter | short4, emphasized decelerate |
| `popover-fade` / `popover-move` | enter | fast effects / default spatial spring (menu, select, colour palette) |
| `dialog-exit`, `sheet-exit`, `modal-drawer-exit` | exit | short4, emphasized accelerate |
| `fab-menu-exit` | exit | short3, emphasized accelerate |
| `popover-exit` | exit | fast effects spring |
| `tooltip` / `tooltip-exit` | enter / exit | short4, standard / short2, standard accelerate |
| `radio-dot` | move | short3, emphasized decelerate |
| `field-label` | move | short3, standard (the label's translate and scale) |
| `slider-thumb` | press | short4, standard |
| `dial-hand` | move | short4, standard (time picker) |
| `icon-turn` | move | fast spatial spring (chevrons) |
| `switch-handle` | move | fast spatial spring |
| `progress-*`, `loading-*`, `bs-placeholder-*`, `bs-progress-stripes` | loop | extra-long2/4 on standard or linear |
| `pattern`, `pattern-out`, `pattern-fade`, `pattern-fade-out`, `view-transition` | enter / exit / move | M3 transition patterns |
| `bs-fade`, `bs-collapse`, `bs-modal`, `bs-offcanvas`, `bs-carousel`, `bs-carousel-fade`, `bs-icon-link`, `bs-progress` | color / move / enter | Bootstrap compat timings |
| `bs-modal-exit`, `bs-offcanvas-exit` | exit | short3 / short4, emphasized accelerate |
| `spring-<name>` | move | each M3 Expressive spring (the public `m.transition($spring-properties)` and `m.spring-transition()` mixins) |

Material also answers the roles themselves: `enter` medium2 emphasized
decelerate, `exit` short4 emphasized accelerate, `loop` extra-long4 linear.
Without a slot or role answer, a theme's role reads
`motion-<role>-duration` / `motion-<role>-easing`.

Constants added for motion: `field-label-float-scale` (Material 0.75),
`radio-dot-hidden-scale` / `radio-dot-hidden-opacity` (Material 0 / 1), and
the component token `tooltip-show-delay` (Material 500ms; `null` shows at
once). `docs/motion.md` has the
rules every theme's values follow.

## Settings, not themes

Scheme, contrast and density are settings, and work the same way in every
theme:

- **Scheme**: `[data-theme="light" | "dark"]` on any element, or the OS
  preference. `[data-theme]` always means the colour scheme, never the design
  theme. Non-Material themes emit their colour roles as `light-dark()` pairs
  with a static light/dark fallback for older browsers, mirroring Material's
  tiers. On a subtree (and with Bootstrap's `[data-bs-theme]`), everything
  inside paints as it does on a page in that scheme: the element takes the
  page's surface, text colour and accent (`base.scheme-scopes`, in the
  tokens layer), Material restates its `<color>`-registered roles there so
  they resolve against the subtree's scheme, and a contrast level asked for
  above it still applies. `fn.scheme-scopes()` is the selector list every
  such rule is emitted for; `test/cascade.js` compares each fixture element
  with the page in that scheme.
- **Print**: paper is light. Under `@media print` the root and every scheme
  scope take `color-scheme: light`, and the schemed roles `light-dark()`
  cannot carry print their light values (`base.scheme-switch`,
  `base/_values.scss`); a theme needs nothing for it. See
  [Printing](printing.md).
- **Contrast**: `prefers-contrast: more`, or `[data-contrast="standard" |
  "medium" | "high"]` on any subtree. A theme gives `-high` variants for the
  roles that move; `medium` uses `-medium` variants where given.
- **Density**: `--<prefix>-density` (0 to -3); control heights subtract
  `density * density-step`.

## Building

```bash
npm run build            # every theme
npm run build -- neutral # one theme
```

| Theme | Entry | Output | Prefix |
|---|---|---|---|
| Material | `src/index.scss` | `dist/m3x.css` (also `dist/material.css`) | `m3` / `md` |
| Neutral | `src/themes/neutral/index.scss` | `dist/neutral.css` | `ui` |
| Apple | `src/themes/apple/index.scss` | `dist/apple.css` | `ui` |
| Fluent 2 | `src/themes/fluent/index.scss` | `dist/fluent.css` | `ui` |
| Bootstrap | `src/themes/bootstrap/index.scss` | `dist/bootstrap.css` | `ui` |
| Carbon | `src/themes/carbon/index.scss` | `dist/carbon.css` | `ui` |

Each build also writes `.min.css`, source maps and a W3C design-token
export (`dist/<name>.tokens.json`; Material's is `dist/m3x.tokens.json`).
Both CSS files go through `scripts/optimize.js`, which regroups Sass's
output (merged rules and conditional blocks, shared declarations in one
rule) only where the cascade cannot tell, and keeps the expanded and the
minified file the same stylesheet rule for rule.

Each theme also has an entry with the Bootstrap layer,
`src/themes/<name>/compat.scss`, which forwards `index.scss` with
`$enable-bootstrap-compat: true`. It builds to `dist/<name>.compat.css`
(Material: `dist/m3x.compat.css`): the same theme plus the
`bootstrap-compat` layer, the `--bs-*` variables, the Bootstrap utility API
and the helpers. `test/core.js` checks that the library's own components
paint the same in both. A new theme needs the same two-line `compat.scss`.

### Visual baselines

`test/visual.js` keeps a pixel snapshot of every theme, light and dark: the
component sections of the theme demo (`demo/catalog.html`, laid out as
`demo/themes.html` shows them), one PNG per section in
`test/fixtures/visual/<theme>/<scheme>/<section>.png`. Any changed pixel
fails it, and the failure names the section and catalog items that moved and
writes the actual and diff images to `test/.visual-out/`.

So a change to a theme's values that is meant to show is a re-record, in the
same commit, with the reason in the commit message (`CLAUDE.md`: an
expectation changes only when the change is intended):

```bash
node test/visual.js --record fluent  # the themes you changed
npm run visual:record                # every theme (needed after a browser change)
```

Look at the diff images before re-recording; an unexpected section or theme
in the failure is the regression the suite is there to catch. The baselines
are Linux renders in the Chrome recorded in `test/fixtures/visual/manifest.json`
(the one CI downloads), with the fonts CI installs. A run in another browser
reports the version mismatch instead of pixel differences.

## Building only some components

Every entry -- `m3x/src` (`pkg:m3x`), each theme's `index.scss` and its
`compat.scss` -- takes `$components`, the components to build:

```scss
@use "pkg:m3x/themes/carbon" with ($prefix: "acme", $components: ("button", "text-field", "checkbox"));
@use "pkg:m3x/themes/neutral/compat" with ($components: ("button"));
@use "pkg:m3x" with ($components: ("dialog", "card"));
```

The default is every component, and that build is byte-identical to the one
without the setting (`test/components.js` compares it, through the build's
optimizer, to `dist/`).

**The catalog.** `src/_catalog.scss` is the one list: every component, in
the order the build emits it, with the components it depends on. The
config's default (`catalog.names()`), the build, the Bootstrap layer and
the tests all read it. A component's dependencies are the components whose
classes its own markup uses for one of its parts, and they are added with
theirs:

| Component | Pulls in |
|---|---|
| `button`, `icon-button`, `fab`, `segmented-button`, `chip`, `tabs`, `text-field`, `search`, `navigation-bar`, `navigation-drawer` | `icon` |
| `dialog` | `button`, `icon` |
| `navigation-rail` | `icon`, `icon-button`, `fab` |
| `top-app-bar` | `icon-button` |
| `bottom-app-bar` | `icon-button`, `fab` |
| `toolbar` | `button`, `icon-button`, `menu` |
| `button-group` | `button`, `icon-button` |
| `alert` | `icon`, `icon-button` |
| `split-button` | `button`, `menu` |
| `fab-menu` | `fab` |
| `date-picker` | `button`, `icon-button`, `dialog`, `text-field` |
| `time-picker` | `button`, `dialog` |
| `layout` | `navigation-bar`, `navigation-rail`, `navigation-drawer` |
| `badge`, `progress`, `snackbar`, `tooltip`, `card`, `carousel`, `divider`, `list`, `sheet`, `checkbox`, `radio`, `switch`, `menu`, `slider`, `datetime`, `select`, `loading-indicator`, `color-palette`, `icon`, `disclosure`, `breadcrumb`, `pagination`, `chart`, `table`, `skeleton` | nothing |

Content a component can hold is not a dependency: a badge on an icon button,
the button a tooltip or menu is anchored to, a FAB, split button, color
palette or select in a toolbar, an icon button in a text field's trailing
slot, a switch in a list item. Name those yourself. Components that reuse another's
*mixins* (a select drawn with the text field's and the menu's rules) need
nothing: the mixins are included into their own selectors. The hidden
input of a toggle, `.<prefix>-toggle-input` before a `label.<prefix>-btn` or
`label.<prefix>-icon-btn`, comes with `button`, `icon-button` and
`button-group`.

`test/components.js` proves the table. For every component in every theme
it builds that component alone (and in Neutral with the
Bootstrap layer too) and paints the component's own markup -- every
specimen of it in `test/fixtures/sink.html` and `demo/catalog.html` -- in
Chromium, light and dark, checking each element's computed styles, its
`::before` and `::after` included, against the full build. A part drawn by
a component the table does not pull in paints differently and fails the
suite. `test/lib/specimens.js` says which component draws which class
(`OWN`) and lists the content each component can hold (`HOLDS`), which is
cut out of the specimens before they are painted; an entry no specimen
needs fails too, so the list stays the set of decisions actually made.

An unknown name fails the build:

```
Error: m3x: unknown component "buton" in $components. Valid names: button, icon-button, fab, ...
```

**What always emits.** The shared foundations are not components: the
`@layer` order statement (identical in every build), the theme's tokens
(Material: the tonal palettes, contrast tiers, type, shape and motion
scales), the element base, the utility classes and the motion patterns. The
state layer, focus ring, touch target and elevation are mixins each
component includes into its own rules, so they come with the component.

**Bootstrap's own variables.** The compat layer maps each `--bs-*` colour and
radius to a shared role. A theme that wants another role for one names it in
its `components` map under `bs-<variable>`: `"bs-emphasis-color":
"color-emphasis"`, `"bs-border-radius": "radius-md"`. The value is a role
name, since the `-rgb` triplets need its build-time colour. Surfaces and tones keep
the shared roles, the only ones they re-point.

**The Bootstrap layer.** With `$enable-bootstrap-compat` on, the re-skin
follows the selection wherever a Bootstrap component renders through one of
the library's:

| Bootstrap | Emits with |
|---|---|
| `.btn` and its variants, `.btn-check` | `button` |
| `.btn-group`, `.btn-group-vertical`, `.btn-toolbar` | `button-group` or `split-button` |
| split dropdown (`.dropdown-toggle-split`) | `split-button` |
| `.badge` | `badge` |
| `.card`, `.card-group`, `.card-img-overlay`, `.text-bg-*` on a `.card` | `card` |
| `.list-group`, `-numbered`, `-horizontal(-*)` | `list` |
| `.dropdown-menu` and the dropdown wrappers | `menu` |
| `.nav`, `.nav-item`, `.nav-link` | `tabs` or `top-app-bar` (a navbar's `.navbar-nav` is a `.nav` of `.nav-link`s) |
| `.nav-tabs`, `.nav-pills`, `.nav-underline`, `.tab-content` | `tabs` |
| `.navbar` | `top-app-bar` |
| `.modal` | `dialog` |
| `.offcanvas`, the responsive `.offcanvas-sm` ... `-xxl` | `sheet` |
| `.tooltip`, `.popover` | `tooltip` |
| `.progress`, `.progress-stacked`, `.spinner-*` | `progress` |
| `.toast`, `.text-bg-*` on a `.toast` | `snackbar` |
| `.form-control` and its sizes | `text-field` |
| `.form-select` and its sizes | `select` |
| `.input-group`, `.form-floating` | `text-field` or `select` |
| `.form-check`, its label, inline and reverse, and its validation colours | `checkbox`, `radio` or `switch` |
| `.form-check-input[type="checkbox"]` | `checkbox` or `switch` (a Bootstrap switch is a checkbox) |
| `.form-check-input[type="radio"]` | `radio` |
| `.form-switch` | `switch` |
| `.form-range` | `slider` |
| `.carousel` | `carousel` |
| a dense `.<p>-toolbar`'s `.form-select` | its compact look with `toolbar`; the control itself with `select` |

A Bootstrap component pulls in what its own markup always uses: a
`.modal-footer`'s `.btn`s come with `dialog` (which needs `button`), a
`.btn-group`'s with `button-group`, a split dropdown's toggle and menu with
`split-button`, a navbar's `.nav-link`s with `top-app-bar`. Markup that is
optional in Bootstrap's own documentation is content, as above, and its
component must be selected too:

| Bootstrap markup | Select as well |
|---|---|
| a dropdown's `.btn` toggle (`.dropdown-toggle` on a `.btn`) | `button` (the caret comes with `menu`) |
| a `.btn` in an `.input-group` | `button` |
| a navbar's `.offcanvas`, `.dropdown-menu` | `sheet`, `menu` |
| a `.card`'s `.list-group`, `.nav-tabs` header | `list`, `tabs` |
| a `.form-select` in a dense `.<p>-toolbar` | `select` (the control's own states, such as its focus indicator) |

Everything else in the Bootstrap layer emits in full whatever the
selection: the `--bs-*` variables, reboot parity for classed elements,
`.fade`/`.collapse`, `.btn-close` (alerts, modals, toasts and offcanvas all
use it), the Bootstrap-only components (alerts, breadcrumb, accordion,
pagination, placeholders, tables with their variants, `.table-active` and
`.caption-top`), `.text-bg-*`, `.form-label`, `.form-text`, validation
feedback and tooltips, the grid, the utility API and the helpers. A small
build leaves the layer out; `$enable-bootstrap-grid`, `-utilities` and `-helpers` trim a
build that keeps it.

**Adding a component** means an entry in `src/_catalog.scss` (with its
dependencies), its partial in `src/components/` with a `classes` mixin, and
an `@use` of that partial in `src/_build.scss`, its class blocks in `OWN`
(`test/lib/specimens.js`) and its markup in `test/fixtures/sink.html`.
`test/components.js` fails on a partial the catalog does not list, a
component with no specimen, or a class no component in `OWN` draws, and
builds every component alone in every theme, failing on a Sass error, a
custom property read without a fallback that the single-component build
does not declare, or a specimen that paints differently from the full
build.

## Migration

**From m3x 1.x.** `dist/<name>.css` and `@use "m3x/src"` no longer carry the
Bootstrap layer: a page with Bootstrap markup loads `dist/<name>.compat.css`,
or `themes/<name>/compat` in Sass. The `.core` files and entries are gone,
since that is what the plain names now are. The renamed and removed classes
are in the [changelog](../CHANGELOG.md).

**From m3x before the split.** The `.m3-*` class names, every `--md-*` and
`--m3-*` token, the Sass config (`$prefix`, `$enable-*`, `$seed`, ...) and the
public mixins are where they were, and the Material build's computed styles
match the pre-split baseline (`test/equivalence.js`) apart from the recorded
motion improvements (`docs/motion-reviews/phase-3.md`). Material Theme
Builder exports still theme it with no adapter. Two paths moved inside the
package: M3's token modules and shape library now live in
`src/themes/material/` (`m3x/src` still forwards the shape library as
`material-*`).

**From Material to another theme.**

1. Load the theme's stylesheet (`dist/<name>.css`) or `@use
   "m3x/src/themes/<name>"` instead of `dist/m3x.css` / `m3x/src`.
2. Rename the class prefix: `.m3-btn` becomes `.ui-btn` (or configure
   `$prefix: "m3"` on the theme's module to keep your markup:
   `@use "m3x/src/themes/neutral" with ($prefix: "m3")`). In the builds with
   the Bootstrap layer its class names (`.btn`, `.form-control`, ...) are the
   same in every theme.
3. Component tokens keep their names under the prefix:
   `--m3-btn-height` becomes `--ui-btn-height`.
4. Material's system tokens do not exist outside Material. Re-point the
   theme's roles instead: `--md-sys-color-primary` becomes
   `--ui-color-accent`, `--md-sys-color-surface-container-low` becomes
   `--ui-color-surface-low`, `--md-sys-shape-corner-medium` becomes
   `--ui-radius-md`, and so on (each theme's `_theme.scss` lists its roles;
   `dist/<name>.tokens.json` exports them). Seed-based colour (`--md-seed`)
   and M3's scheme variants are Material features.
5. `[data-theme]`, `[data-contrast]` and the density role work the same way
   (see *Settings, not themes*).

**Writing your own theme.**

```bash
node scripts/new-theme.js acme "Acme"
```

This writes `src/themes/acme/` (`_theme.scss`, `_components.scss`,
`_select.scss`, `index.scss`, `compat.scss`), a theme built on Neutral that
compiles at once with a copy of Neutral's values, and registers it in
`scripts/build.js` and `test/lib/themes.js` (add `unofficial: true` there
for an interpretation of someone else's design system). Then set every role
in `_theme.scss` with its source, list only the component values that
differ in `_components.scss`, pick anatomy variants in the `anatomy` map (add
a variant to the component for a shape the base lacks), and record any
motion your design system specifies against the rules as an exception in
`docs/motion.md`. `npm test` runs every suite on the new theme, and
`test/checklist.js` names whatever it still lacks: a Sources header, the
demo option and THEMES entry, the README entries, a mention in
`docs/motion.md`, the light and dark screenshots (`node
scripts/screenshots.js`) and its builds in `dist/`.

## Decisions

- **Material resolves roles to M3's tokens instead of emitting `--ui-*`
  aliases.** An alias such as `--ui-color-accent: var(--md-sys-color-primary)`
  at `:root` would freeze the cascade (rule 1), and Material Theme Builder
  exports must keep theming Material with no adapter. Resolving at build time
  keeps the Material build's CSS text the same as before the split, which is
  also the strongest check that the refactor changed nothing.
- **Optional feedback is emitted only where a theme opts in.** Emitting a
  neutral `scale: 1` on every `:active` would have created stacking contexts
  in Material and changed its computed styles; leaving the rule out keeps
  Material identical and keeps other themes' CSS small.
- **Non-Material themes use one prefix (`ui`) for classes, component tokens
  and roles.** `$prefix` remains configurable. The demo rewrites the class
  prefix when it switches between Material and the others.
- **Bootstrap's own values are config, not theme.** The `.fs-*`/heading
  sizes, reboot's `<mark>` and `<kbd>` padding and `<small>` size, component dimensions
  (`--bs-modal-width` ...) and the monospace stack are Bootstrap's API, the
  same in every theme. They live in `src/_config.scss`
  (`$bootstrap-font-sizes`, `$bootstrap-dimensions`, ...) next to the grid
  breakpoints that were already there.
- **M3's token modules and shape library live in `src/themes/material/`**
  (`tokens/`, `_shape-library.scss`). The public Sass API is unchanged:
  `m3x/src` still forwards the shape library as `material-*`.
- **The Sass `m.transition()` and `m.spring-transition()` mixins stay** (public
  API). Their springs are `spring-<name>` motion slots: Material maps each to
  its M3 spring; a theme without springs moves on its `move` role.
- **Role names are by purpose, not by design system**, but keep an M3-shaped
  granularity where components need it (`color-secondary-container`,
  `radius-lg-increased`) so Material can map one role to exactly one M3 token.
