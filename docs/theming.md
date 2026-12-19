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
| **Theme** | `src/themes/<name>/_theme.scss` (+ `components/_<component>.scss` per component in Material) | Values for the roles, component values, and the theme's feedback and motion choices |
| **Theme structure** | `src/themes/<name>/_structure.scss` (optional) | Anatomy that variables cannot express |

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
| `class-names` | Material only: M3's names for the neutral utilities (`bg-primary` for `bg-accent`) |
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
to on hover -- are read with `m.choice(name)` and emitted as-is.

Design-system flourishes are constants too, and a theme that does not give
them gets a plainer form of the same component rather than Material's:

| Constant / token | Material | Without it |
|---|---|---|
| `loading-indicator-shapes` (clip-path polygons) | M3 Expressive morph: square, flower, circle, clover | a turning ring with an open quarter |
| `progress-slide-scales` / `progress-slide-segment` | full bar on a translate + scaleX loop (0.4, 0.6, 0.4) | a segment of the given fraction that only translates |
| `progress-pulse-from-scale` | 0 (Bootstrap `.spinner-grow`) | the theme's own start (Neutral 0.9) |
| `progress-wave-amplitude` (token) | wavy linear and circular variants | `--wavy` renders flat |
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

A theme may also define roles of its own for its structure file or its
motion slots (Apple's `color-control-thumb`, Fluent 2's
`color-stroke-accessible` and `motion-dialog-*`); they are emitted like any
other value.

### Theme structure

A theme whose anatomy differs from the base's adds `_structure.scss` with an
`all` mixin and hands it to the build:

```scss
@include build.all(
  meta.get-mixin("emit", "values"),
  meta.get-mixin("all", "structure")
);
```

Its rules land in `@layer components` after the base rules, and read only
roles and component tokens, so the cascade rules still hold.
`test/anatomy.js` checks the geometry structure files add. Apple's:

- **Alerts**: basic dialogs centre their title and message; the actions run
  edge to edge under a hairline, split by hairlines, and stack from three.
  The alert settles from scale 1.1 with a fade (modals grow from the centre).
- **Segmented control**: equal-width segments on a gray track; for
  single-select groups of up to 8 a thumb slides (`translate`, the `move`
  role) behind the checked segment, positioned with `:has()`. It jumps when
  the arrow keys move the selection, disappears in forced colours (the
  selected segment outlines itself) and, without `:has()`, the selected
  segment paints itself.
- **Inset grouped lists**: rounded cells, no padding around the rows,
  separators inset to the text.

Fluent 2's: outlined fields draw Fluent's layered stroke (a light border
with a darker accessible bottom edge, which turns into the 2px brand
underline on focus), and the dialog scales up from 0.85 instead of rising.
Carbon's: the outlined field draws Carbon's single field, a filled box with
one bottom border. Bootstrap needs none.

A new theme can start from Neutral's component values
(`src/themes/neutral/_components.scss`): every size the base leaves `null`
has a compact answer there on a 4px grid.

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
  tiers.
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

## Migration

**From m3x before the split.** Nothing changes. `@use "m3x/src"`,
`dist/m3x.css`, the `.m3-*` and Bootstrap class names, every `--md-*` and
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
   `@use "m3x/src/themes/neutral" with ($prefix: "m3")`). Bootstrap's class
   names (`.btn`, `.form-control`, ...) are the same in every theme.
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

**Writing your own theme.** Copy `src/themes/neutral/` (values in
`_theme.scss`, component sizes in `_components.scss`), set every role, and
register it in `scripts/build.js` and `test/lib/themes.js`; `npm test` then
runs every suite on it. Add `_structure.scss` only for anatomy a value
cannot express, and record any motion your design system specifies against
the rules as an exception in `docs/motion.md`.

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
  sizes, reboot's `<mark>` padding and `<small>` size, component dimensions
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
