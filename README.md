# m3x

**Material 3 (Material You) as a pure CSS/Sass design system, built on modern CSS
primitives, with a complete Bootstrap 5.3 interop surface.** Material is the
default of six build-time [themes](#themes); Neutral, Apple, Fluent 2,
Bootstrap and Carbon build from the same components.

- One implementation, two vocabularies: every component is authored once as Sass
  mixins; `.m3-*` classes and Bootstrap's class names are emitted from the *same*
  mixins. `.btn.btn-primary` and `.m3-btn.m3-btn--filled` render identically.
- Zero runtime JavaScript. Theming, dark mode, states, and every component are
  pure CSS on semantic HTML (`<button>`, `<input>`, `<dialog>`, `<label>`).
  Your existing `bootstrap.bundle.js` keeps working through the state-class
  contract (`.show`, `.collapsing`, `.active`, ...).
- Everything is a custom property. Colors, lengths, radii, borders, focus rings,
  spacing, durations, easings, z-indices, and opacities all resolve through a
  four-tier token chain -- retheme anything at `:root`, per region, or per
  instance without touching a selector.
- Self-sufficient for Bootstrap apps. Components, the grid, the full utility
  API, helpers, and reboot-level element defaults all ship from m3x, so a
  Bootstrap 5.3 codebase needs **nothing from `bootstrap.css`** -- only its
  JS, if you still want Bootstrap-driven behavior.
- Modern CSS with a fallback for every feature. Scheme variants, contrast
  levels, spring easings, scroll-driven app bars, customizable selects,
  animated disclosures and adaptive layouts each tier up behind `@supports`
  or a media query, and every gate has a documented "without it" (see
  [Browser support](#browser-support)).

---

## Contents

- [Quick start](#quick-start)
- [Themes](#themes)
- [Components](#components): [Actions](#actions) · [Communication](#communication) · [Containment](#containment) · [Navigation](#navigation) · [Selection](#selection) · [Text inputs](#text-inputs) · [Icon and disclosure](#icon-and-disclosure) · [Utility classes](#utility-classes)
- Theming: [Color engine](#color-engine-oklch-tonal-palettes-from-one-seed) · [The four-tier variable architecture](#the-four-tier-variable-architecture) · [How to override](#how-to-override-in-recommended-order)
- Foundations: [Typography](#typography) · [Elevation](#elevation) · [Motion and shape](#motion-and-shape-m3-expressive) · [Motion patterns](#motion-patterns) · [Shape](#shape) · [Icons](#icons-material-symbols) · [State system](#state-system)
- [Spec conformance](#spec-conformance)
- [Bootstrap interop](#bootstrap-interop)
- [The cascade-layer contract](#the-cascade-layer-contract)
- [Browser support](#browser-support)
- [Accessibility floor](#accessibility-floor)
- [Printing](#printing)
- [Sass API](#sass-api): [Build](#build) · [Tests](#tests) · [Token export](#token-export)
- [Notes on the built artifacts](#notes-on-the-built-artifacts)
- Elsewhere: [docs/theming.md](docs/theming.md) (how themes work, migrating, writing your own), [docs/motion.md](docs/motion.md) (motion rules and exceptions), [CHANGELOG.md](CHANGELOG.md)

---

## Quick start

**1. Install.**

```bash
npm install m3x
```

The built stylesheets (`dist/`) ship in the npm package and are not kept in
the repository: `npm install m3x` gets them, and in a clone `npm install`
builds them (the `prepare` script; `npm run build` rebuilds, `npm test`
rebuilds whatever is out of date before testing).

**2. Load one theme.** Each theme is one stylesheet. Material keeps M3's own
class and token names; the other five share the `ui` prefix.

| Theme | Stylesheet | Classes | Sass entry |
|---|---|---|---|
| Material 3 | `m3x/m3x.css` | `.m3-*`, `--md-*`, `--m3-*` | `pkg:m3x` |
| Neutral | `m3x/neutral.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/neutral` |
| Apple | `m3x/apple.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/apple` |
| Fluent 2 | `m3x/fluent.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/fluent` |
| Bootstrap | `m3x/bootstrap.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/bootstrap` |
| Carbon | `m3x/carbon.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/carbon` |

Each also comes minified (`m3x/carbon.min.css`) and as a smaller core build
without the Bootstrap layer (`m3x/carbon.core.css`; see [Themes](#themes)).
With a bundler, import it; without one, link the file:

```css
@import url("m3x/m3x.css");
```

```html
<link rel="stylesheet" href="node_modules/m3x/dist/m3x.css">
```

**3. Write markup.** Components are classes on semantic HTML, and nothing
needs JavaScript:

```html
<main style="display: grid; gap: 16px; max-width: 28rem; padding: 24px">
  <h1 class="m3-headline-medium">Account</h1>
  <label class="m3-field m3-field--outlined">
    <input class="m3-field__input" placeholder=" "
           aria-labelledby="name-label" aria-describedby="name-help">
    <span class="m3-field__label" id="name-label">Display name</span>
    <span class="m3-field__supporting" id="name-help">Shown on your profile</span>
  </label>
  <label class="m3-body-medium" style="display: flex; gap: 12px; align-items: center">
    <input class="m3-switch" type="checkbox" role="switch" checked> Email me updates
  </label>
  <div style="display: flex; gap: 8px">
    <button class="m3-btn m3-btn--filled" type="button">Save</button>
    <button class="m3-btn m3-btn--outlined" type="button">Cancel</button>
  </div>
</main>
```

In the other themes the same page is `.ui-headline-medium`, `.ui-field`,
`.ui-switch`, `.ui-btn` and so on: replace `m3-` with `ui-`. Bootstrap 5.3
markup works in every theme's full build as it is (`.btn.btn-primary`,
`.form-control`, `.form-check-input`, the grid and the utilities; see
[Bootstrap interop](#bootstrap-interop)).

**4. Scheme, contrast and density** are attributes and one property, the
same in every theme, on the root or on any element:

```html
<html data-theme="dark" data-contrast="high">  <!-- light | dark; standard | medium | high -->
<section style="--m3-sys-density: -2">        <!-- 0 to -3; --ui-density in the other themes -->
```

Without `data-theme` the page follows the operating system's scheme, and
without `data-contrast` its contrast preference.

**5. Configure at build time (optional).** Through Sass's Node package
importer (`--pkg-importer=node` on the command line,
`new NodePackageImporter()` in the API):

```scss
@use "pkg:m3x" with ($seed: #00695c);  // Material from your own brand colour
```

```scss
@use "pkg:m3x/themes/carbon" with ($prefix: "acme", $components: ("button", "text-field"));
```

The options are under [Sass API](#sass-api).

**6. Look around.** In a clone, `npm install`, serve the repository root
statically and open:

```bash
#   demo/catalog.html   every component, every foundation, every modern-CSS
#                       gate -- with live @supports badges reporting what your
#                       browser does with each one
#   demo/index.html     the same library as a working settings app, in both
#                       vocabularies side by side
#   demo/adaptive.html  the navigation bar / rail / drawer switch, the
#                       collapsing large app bar, and a list-detail layout
#   demo/themes.html    every component in each of the six themes, with
#                       scheme, contrast and density switches
```

This README describes the Material build's names (`.m3-*`, `--md-*`,
`--m3-*`); the other themes follow it with their own prefix and their own
roles ([docs/theming.md](docs/theming.md#migration)).

---

## Themes

m3x is a design-neutral base themed at build time. Material 3 is the
default and keeps the whole API this README describes; five more themes
build from the same components:

| Theme | Build | Look |
|---|---|---|
| Material 3 | `dist/m3x.css` | M3 Expressive: tonal colour from a seed, shape morphs, spring motion |
| Neutral | `dist/neutral.css` | an original, quiet design: thin borders, little shadow, minimal motion |
| Apple | `dist/apple.css` | system font, translucent bars and menus, alerts, sliding segmented control, inset grouped lists, critically damped springs |
| Fluent 2 | `dist/fluent.css` | Fluent UI web tokens, layered input strokes, Acrylic menus and bars, black/white focus ring |
| Bootstrap | `dist/bootstrap.css` | Bootstrap 5.3's own values (checked against the `bootstrap` package) |
| Carbon | `dist/carbon.css` | IBM Carbon v11: square corners, 32/40/48px controls, bottom-border fields, productive motion |

> The Apple, Fluent 2, Bootstrap and Carbon themes are **unofficial**
> interpretations of public design guidance. They are not affiliated with or
> endorsed by Apple, Microsoft, the Bootstrap team or IBM, and they bundle no
> proprietary fonts, icons or logos (SF Pro, Segoe UI and IBM Plex are only
> named in font stacks). Each theme's sources are listed at the top of its
> `src/themes/<name>/_theme.scss`; approximations are marked `~` there and in
> its `_components.scss`.

```bash
npm run build              # all six
npm run build -- carbon    # one
```

From the package, each theme is one import. CSS:

```css
@import url("m3x/carbon.css");        /* or carbon.min.css; m3x/m3x.css is Material */
```

or Sass, configured through Sass's Node package importer
(`--pkg-importer=node` on the command line, `new NodePackageImporter()` in
the API):

```scss
@use "pkg:m3x/themes/carbon" with ($prefix: "acme");
@use "pkg:m3x" with ($seed: #00695c);  // Material, as before
```

`m3x/themes/<name>` resolves to the built CSS for bundlers and to the
theme's Sass entry under the `sass` condition. Token exports are at
`m3x/<name>.tokens.json` (Material's is `m3x/m3x.tokens.json`).

Non-Material themes use the `ui` prefix (`.ui-btn`, `--ui-color-accent`);
Bootstrap class names work in every theme. Scheme (`[data-theme]`),
contrast (`[data-contrast]`) and density are settings that work the same in
all six.

Every theme also ships a **core** build without the Bootstrap layer --
no `--bs-*` variables, no `.btn`/`.form-control`, grid, utility API or
helpers -- for projects that use only the library's own classes:
`dist/<name>.core.css` (`dist/m3x.core.css` for Material), from
`src/themes/<name>/core.scss`, also reachable as `m3x/themes/<name>/core`.
Everything else, settings and Sass configuration included, is the same.

The files in `dist/` are Sass's output passed through `scripts/optimize.js`,
which regroups it without changing what it does: rules with the same
selector or the same declarations merge, a condition's scattered blocks
gather into one (dozens of `@media (prefers-reduced-motion: ...)` blocks
per layer become a few), and declarations several rules share move into one
rule over all their selectors -- each only where nothing it passes on the
way could compete with it in the cascade (the file's header gives the
rules; `test/optimize.js` holds the result to Sass's output, every
longhand of every element). That takes 7.5-10% off Sass's minified output
and 1-2% off gzipped. Sizes, minified and gzipped:

| Theme | `.min.css` | gzip | `.core.min.css` | gzip |
|---|---|---|---|---|
| Material | 826 KB | 96 KB | 522 KB | 61 KB |
| Neutral | 660 KB | 75 KB | 375 KB | 41 KB |
| Apple | 678 KB | 77 KB | 391 KB | 43 KB |
| Fluent 2 | 669 KB | 76 KB | 381 KB | 42 KB |
| Bootstrap | 663 KB | 75 KB | 378 KB | 41 KB |
| Carbon | 674 KB | 76 KB | 382 KB | 41 KB |

**Building only the components you use.** `$components` names them; the
build adds what they depend on (a dialog's buttons, a split button's or a
toolbar's menus, the icon class) and always keeps the shared foundations -- the `@layer`
statement, the theme's tokens, the element base and the utility classes:

```scss
@use "pkg:m3x/themes/carbon" with ($prefix: "acme", $components: ("button", "text-field", "checkbox"));
@use "pkg:m3x/themes/carbon/core" with ($components: ("button"));  // smallest: no Bootstrap layer
@use "pkg:m3x" with ($components: ("button", "card"));             // Material
```

The default is every component, and builds exactly the files in `dist/`. An
unknown name fails the build with the list of valid ones
(`src/_catalog.scss` holds the list and each component's dependencies). With
the Bootstrap layer on, Bootstrap's components follow the selection where
they render through one of the library's (`.btn` with `"button"`, `.modal`
with `"dialog"`, `.form-check-input[type="radio"]` with `"radio"`); the
`--bs-*` variables, grid, utility API, helpers and the Bootstrap-only
components (alerts, tables, pagination, ...) emit in full, so the smallest
builds use the core entry. A button-only build, minified and gzipped as
Sass compiles it in your own build (without the optimizer):

| Theme | `$components: ("button")` | gzip | core | gzip |
|---|---|---|---|---|
| Material | 359 KB | 48 KB | 189 KB | 28 KB |
| Neutral | 223 KB | 28 KB | 64 KB | 9 KB |
| Apple | 225 KB | 28 KB | 65 KB | 9 KB |
| Fluent 2 | 224 KB | 28 KB | 65 KB | 9 KB |
| Bootstrap | 226 KB | 28 KB | 67 KB | 9 KB |
| Carbon | 226 KB | 28 KB | 65 KB | 9 KB |

Material's floor is its token tiers -- tonal palettes, three contrast levels,
the type, shape and motion scales -- plus the shape library;
`$enable-shape-library: false` takes its core button build to 161 KB. See
[docs/theming.md](docs/theming.md#building-only-some-components).

[docs/theming.md](docs/theming.md) covers the structure (base, theme,
anatomy variants), how a theme supplies values, migration from Material to
another theme, and writing your own (`node scripts/new-theme.js <name>`
scaffolds one); [docs/motion.md](docs/motion.md) covers
the motion rules and each theme's recorded exceptions.

---

## Components

Every component is pure CSS on semantic HTML. Where M3 specifies behaviour
that needs JavaScript, m3x resolves it to a native element or a CSS
equivalent, and the component's section says what is left to you.

A few entries are marked **m3x extension**. Those are *not* M3 components:
they are pieces this library adds because a CSS-first Bootstrap-interop
library needs them, and nothing in M3's catalog covers them. They are built
from M3's tokens and follow its state and shape system, but do not go looking
for them in the spec.

Every component below has the same parts: a one-line summary, a table of
its **classes**, its **tokens**, its **Bootstrap** counterpart and **what is
yours** (what CSS cannot do and your markup or script must), then a minimal
markup example and any anatomy notes. Classes are written in Material's
prefix; in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`. Each
component's full token list, with defaults, is the comment block at the top
of its partial in `src/components/`; [Button variable API](#button-variable-api-the-canonical-example)
reproduces the button's. `demo/catalog.html` shows every class live.

| Group | Components |
|---|---|
| [Actions](#actions) | [Button](#button) · [Icon button](#icon-button) · [Button group](#button-group) · [Split button](#split-button) · [FAB](#fab) · [FAB menu](#fab-menu) · [Segmented button](#segmented-button) |
| [Communication](#communication) | [Badge](#badge) · [Progress](#progress) · [Loading indicator](#loading-indicator) · [Snackbar](#snackbar) · [Tooltip](#tooltip) |
| [Containment](#containment) | [Card](#card) · [Carousel](#carousel) · [Dialog](#dialog) · [Divider](#divider) · [List](#list) · [Sheet](#sheet) |
| [Navigation](#navigation) | [Navigation bar](#navigation-bar) · [Navigation rail](#navigation-rail) · [Navigation drawer](#navigation-drawer) · [Adaptive layout](#adaptive-layout) · [Tabs](#tabs) · [Top app bar](#top-app-bar) · [Bottom app bar](#bottom-app-bar) · [Toolbar](#toolbar) |
| [Selection](#selection) | [Checkbox, radio, switch](#checkbox-radio-switch) · [Chip](#chip) · [Menu](#menu) · [Slider](#slider) · [Date picker](#date-picker) · [Time picker](#time-picker) · [Color palette](#color-palette) |
| [Text inputs](#text-inputs) | [Text field](#text-field) · [Select](#select) · [Date/time inputs](#datetime-inputs) · [Search](#search) |
| [Icon and disclosure](#icon-and-disclosure) | [Icon](#icon) · [Disclosure](#disclosure) |
| [Utility classes](#utility-classes) | typescale, colour, elevation, shape, islands, motion patterns |

### Actions

#### Button

M3 Expressive's common button: five colour variants, five sizes, and a
corner that morphs on press and selection.

| | |
|---|---|
| Classes | `.m3-btn` + `--filled` / `--tonal` (alias `--filled-tonal`) / `--elevated` / `--outlined` / `--text`; sizes `--xs` / `--small` / `--medium` / `--large` / `--xl`; `--square`; `.m3-btn-check` (a hidden checkbox or radio before a `label.m3-btn`, the toggle); `.m3-btn-group` (a plain connected row) |
| Tokens | `--m3-btn-*` (`src/components/_button.scss`; the table under [Button variable API](#button-variable-api-the-canonical-example)) |
| Bootstrap | `.btn`, `.btn-*`, `.btn-outline-*`, `.btn-sm` / `.btn-lg`, `.btn-check`: `primary` renders filled, `secondary` tonal, the others re-point the filled colours |
| Yours | nothing: toggles are `aria-pressed` or a checked `.m3-btn-check` |

```html
<button class="m3-btn m3-btn--filled" type="button">Save</button>
<button class="m3-btn m3-btn--outlined m3-btn--medium" type="button">
  <span class="m3-icon" aria-hidden="true">add</span>New
</button>
<button class="m3-btn m3-btn--tonal" type="button" aria-pressed="true">Starred</button>
```

The size ramp and the shape morphs are under
[Spec conformance](#spec-conformance) and
[Motion and shape](#motion-and-shape-m3-expressive).

#### Icon button

| | |
|---|---|
| Classes | `.m3-icon-btn` (standard) + `--filled` / `--tonal` / `--outlined`; sizes `--xs` / `--small` / `--medium` / `--large` / `--xl`; `--square`; `.m3-btn-check` before a `label.m3-icon-btn` |
| Tokens | `--m3-icon-btn-*` (`src/components/_icon-button.scss`) |
| Bootstrap | `.btn-close` renders as an icon button with a CSS-drawn cross |
| Yours | an `aria-label`; `aria-pressed` for a toggle (the corner morphs and the icon fills) |

```html
<button class="m3-icon-btn" type="button" aria-label="Favourite" aria-pressed="false">
  <span class="m3-icon" aria-hidden="true">favorite</span>
</button>
<button class="m3-icon-btn m3-icon-btn--tonal m3-icon-btn--small" type="button" aria-label="Edit">
  <span class="m3-icon" aria-hidden="true">edit</span>
</button>
```

#### Button group

| | |
|---|---|
| Classes | `.m3-button-group` + `--connected`; sizes `--xs` / `--small` / `--medium` / `--large` / `--xl`; members are `.m3-btn`, `.m3-icon-btn`, or `.m3-btn-check` inputs before `label`s |
| Tokens | `--m3-button-group-*` (`src/components/_button-group.scss`) |
| Bootstrap | `.btn-group` renders as a connected group (the checked member takes the primary colour), `.btn-group-vertical` stacks, `.btn-check` |
| Yours | a name for the group (`aria-label`, or a `<legend>`); a selected member is `aria-pressed`, `.active` or a checked `.m3-btn-check` |

In a connected group an icon button's 48dp hit area keeps its block-axis
overhang but stops at the seam.

```html
<fieldset class="m3-button-group m3-button-group--connected" aria-label="Alignment">
  <input class="m3-btn-check" type="radio" name="align" id="align-left" checked>
  <label class="m3-btn m3-btn--outlined" for="align-left">Left</label>
  <input class="m3-btn-check" type="radio" name="align" id="align-center">
  <label class="m3-btn m3-btn--outlined" for="align-center">Center</label>
</fieldset>
```

#### Split button

| | |
|---|---|
| Classes | `.m3-split-button` + `--tonal` / `--outlined` / `--elevated`; sizes `--xs` / `--small` / `--medium` / `--large` / `--xl`; `__action` and `__toggle` (each on a `.m3-btn`); `__option` (a radio in a menu item) and `__label` (one per option, in the action) |
| Tokens | `--m3-split-button-*` (`src/components/_split-button.scss`) |
| Bootstrap | a `.btn-group` holding a `.btn` and a `.dropdown-toggle-split` renders as the split button; Bootstrap's `aria-expanded` on the toggle drives the open morph |
| Yours | what the action does; the menu opens through `popovertarget` |

```html
<div class="m3-split-button m3-split-button--tonal">
  <button class="m3-btn m3-split-button__action" type="button">Save</button>
  <button class="m3-btn m3-split-button__toggle" type="button"
          popovertarget="save-menu" aria-label="More save options"></button>
  <div class="m3-menu" id="save-menu" popover>
    <button class="m3-menu__item" type="button">Save as draft</button>
    <button class="m3-menu__item" type="button">Save and close</button>
  </div>
</div>
```

The two halves are independently enabled buttons on one pill, with M3's
paddings, seam corners and a 48dp trailing half. While the menu is open (or
the toggle carries `aria-expanded="true"`) the toggle morphs to a circle
with a pressed state layer and its chevron flips.

To let the menu choose what the action does, make the menu items `<label>`s
around `.m3-split-button__option` radios and put one
`.m3-split-button__label` span per option in the action: the checked
option's label shows (the first while none is checked).

#### FAB

| | |
|---|---|
| Classes | `.m3-fab` + `--small` / `--medium` / `--large`; colours `--primary` / `--secondary` / `--tertiary` / `--surface`; `--extended` with a `__label`; `--fixed` (pinned to the viewport's end corner) |
| Tokens | `--m3-fab-*` (`src/components/_fab.scss`) |
| Bootstrap | none |
| Yours | an `aria-label` on an icon-only FAB |

```html
<button class="m3-fab" type="button" aria-label="Compose">
  <span class="m3-icon" aria-hidden="true">edit</span>
</button>
<button class="m3-fab m3-fab--extended m3-fab--tertiary" type="button">
  <span class="m3-icon" aria-hidden="true">add</span>
  <span class="m3-fab__label">New message</span>
</button>
```

#### FAB menu

| | |
|---|---|
| Classes | `.m3-fab-menu` with `__fab` (on a `.m3-fab`), `__items` (a `[popover]`), `__item`, `__label` |
| Tokens | `--m3-fab-menu-*` (`src/components/_fab-menu.scss`) |
| Bootstrap | none |
| Yours | nothing: the FAB is the `popovertarget` of the items (the popover gives it `aria-expanded`) and flips to its open look through `:has()`; anchored above the FAB where anchor positioning exists. The items are plain buttons, not `role="menu"`: a menu role promises arrow-key focus management that needs script |

```html
<div class="m3-fab-menu">
  <button class="m3-fab m3-fab-menu__fab" type="button" popovertarget="new-menu" aria-label="New">
    <span class="m3-icon" aria-hidden="true">add</span>
  </button>
  <div class="m3-fab-menu__items" id="new-menu" popover>
    <button class="m3-fab-menu__item" type="button">
      <span class="m3-icon" aria-hidden="true">mail</span>
      <span class="m3-fab-menu__label">Message</span>
    </button>
    <button class="m3-fab-menu__item" type="button">
      <span class="m3-fab-menu__label">Upload</span>
    </button>
  </div>
</div>
```

#### Segmented button

| | |
|---|---|
| Classes | `.m3-segmented` with `__segment`, `__input`, `__label`; `__text` (optional: the label's text, ellipsized) |
| Tokens | `--m3-segmented-*` (`src/components/_segmented-button.scss`) |
| Bootstrap | none |
| Yours | a name for the group (`aria-label`, or a `<legend>`): radios make a single choice, checkboxes a multiple one; the selected segment shows the check |

```html
<fieldset class="m3-segmented" aria-label="View">
  <label class="m3-segmented__segment">
    <input class="m3-segmented__input" type="radio" name="view" checked>
    <span class="m3-segmented__label">Day</span>
  </label>
  <label class="m3-segmented__segment">
    <input class="m3-segmented__input" type="radio" name="view">
    <span class="m3-segmented__label">Week</span>
  </label>
</fieldset>
```

**Long labels.** A group never grows wider than its box: segments shrink, and
a label that no longer fits is cut at its segment's edge rather than drawn
over the next one. Wrap the text in `.m3-segmented__text` to end it in an
ellipsis instead, as M3, Apple's segmented control and Carbon's content
switcher do (`<span class="m3-segmented__label"><span
class="m3-segmented__text">Week</span></span>`); the accessible name keeps
the whole label.

### Communication

#### Badge

| | |
|---|---|
| Classes | `.m3-badge` + `--dot`; `.m3-badge-anchor` (a wrapper you put around what the badge marks) |
| Tokens | `--m3-badge-*` (`src/components/_badge.scss`) |
| Bootstrap | `.badge`; `.text-bg-*` re-points the badge tokens |
| Yours | the count, in the marked control's name too (`aria-label="Inbox, 3 new"`): the badge itself is `aria-hidden`, or a screen reader reads a bare "3" after the control |

```html
<span class="m3-badge-anchor">
  <button class="m3-icon-btn" type="button" aria-label="Inbox, 3 new">
    <span class="m3-icon" aria-hidden="true">inbox</span>
  </button>
  <span class="m3-badge" aria-hidden="true">3</span>
</span>
```

#### Progress

| | |
|---|---|
| Classes | `.m3-progress` with `__bar`, + `--indeterminate` / `--wavy`; `.m3-progress-circle` + `--wavy`; `.m3-spinner` |
| Tokens | `--m3-progress-*`, the value as `--m3-progress-value` (0 to 100) (`src/components/_progress.scss`) |
| Bootstrap | `.progress` / `.progress-bar` keep Bootstrap's 1rem bar and its centred label (`--m3-progress-bootstrap-*`); `.progress-stacked`; `.spinner-border` / `.spinner-grow` |
| Yours | an accessible name, and the value on both `--m3-progress-value` and `aria-valuenow` (an indeterminate bar states none) |

```html
<div class="m3-progress" role="progressbar" aria-label="Upload" aria-valuenow="60"
     style="--m3-progress-value: 60">
  <div class="m3-progress__bar"></div>
</div>
<div class="m3-progress m3-progress--indeterminate" role="progressbar" aria-label="Loading">
  <div class="m3-progress__bar"></div>
</div>
<div class="m3-progress-circle m3-progress-circle--wavy" role="progressbar"
     aria-label="Sync" aria-valuenow="60" style="--m3-progress-value: 60"></div>
```

#### Loading indicator

| | |
|---|---|
| Classes | `.m3-loading-indicator` + `--contained` / `--small` / `--large` |
| Tokens | `--m3-loading-indicator-*` (`src/components/_loading-indicator.scss`) |
| Bootstrap | none |
| Yours | an accessible name |

```html
<div class="m3-loading-indicator m3-loading-indicator--contained" role="progressbar" aria-label="Loading"></div>
```

The shapes it morphs through are polygons computed at build time and drawn
with `clip-path`; under reduced motion it stands still.

#### Snackbar

| | |
|---|---|
| Classes | `.m3-snackbar` + `--fixed`; `__text`, `__action`, `__close`, `__slot` (your own content) |
| Tokens | `--m3-snackbar-*` (`src/components/_snackbar.scss`) |
| Bootstrap | `.toast` renders on the inverse surface; `.text-bg-*` fills it |
| Yours | showing and hiding it, and when; keep the `role="status"` element in the page and put the message into it, since a live region added along with its text is often not announced (`role="alert"` for one that needs attention) |

```html
<div class="m3-snackbar" role="status">
  <div class="m3-snackbar__text">Photo saved</div>
  <button class="m3-snackbar__action" type="button">Undo</button>
  <button class="m3-snackbar__close" type="button" aria-label="Dismiss"></button>
</div>
```

#### Tooltip

| | |
|---|---|
| Classes | `.m3-tooltip` + `--rich` (with `__title`) / `--floating`; `.m3-tooltip-anchor` (a wrapper around the trigger) |
| Tokens | `--m3-tooltip-*`, including `--m3-tooltip-show-delay` (`src/components/_tooltip.scss`) |
| Bootstrap | `.tooltip`, `.popover` (as a rich tooltip; arrows are dropped, M3 has none) |
| Yours | `aria-describedby` on the trigger, naming the tooltip (APG Tooltip); it shows on hover after the delay and at once on keyboard focus |

```html
<span class="m3-tooltip-anchor">
  <button class="m3-btn m3-btn--text" type="button" aria-describedby="save-tip">Save</button>
  <span class="m3-tooltip" role="tooltip" id="save-tip">Saves the draft</span>
</span>
```

Positioning uses anchor positioning behind `@supports`; without it the
tooltip is hidden rather than misplaced.

### Containment

#### Card

| | |
|---|---|
| Classes | `.m3-card` (elevated) + `--elevated` / `--filled` / `--outlined` / `--interactive`; `__media`, `__slot` (your content), `__actions` |
| Tokens | `--m3-card-*` (`src/components/_card.scss`) |
| Bootstrap | `.card` and its parts render as an outlined card; `.card-body` is the slot; `.card-group`, `.card-img-overlay` |
| Yours | nothing |

```html
<article class="m3-card m3-card--outlined">
  <div class="m3-card__slot">
    <h3 class="m3-title-medium">Storage</h3>
    <p class="m3-body-medium">12 GB of 15 GB used.</p>
  </div>
  <div class="m3-card__actions">
    <button class="m3-btn m3-btn--text" type="button">Manage</button>
  </div>
</article>
```

The slot is a donut scope: the card's chrome typography stops at its edge,
so the typography of your content inside is yours. A whole-card link is
`<a class="m3-card m3-card--interactive">`; buttons inside an interactive
card keep their own hover and press, and the card's does not fire under
them.

#### Carousel

| | |
|---|---|
| Classes | `.m3-carousel` + `--multi-browse` / `--hero` / `--uncontained`; `__item`; `__indicators` with `__indicator`s |
| Tokens | `--m3-carousel-*` (`src/components/_carousel.scss`) |
| Bootstrap | `.carousel` (its own markup, driven by Bootstrap's JS) |
| Yours | `tabindex="0"` on the track; its name (APG Carousel: a `region` with `aria-roledescription="carousel"`, each item a `group` "slide"); autoplay, if you want it, with a pause button |

```html
<div class="m3-carousel" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Photos">
  <div class="m3-carousel__item" role="group" aria-roledescription="slide" aria-label="1 of 2"><img src="a.jpg" alt="Harbour at dusk"></div>
  <div class="m3-carousel__item" role="group" aria-roledescription="slide" aria-label="2 of 2"><img src="b.jpg" alt="Market stalls"></div>
</div>
```

M3 has four carousel layouts. Three of them are layout, and all three are
here as one class on the track — the item markup never changes.

| Class | Layout | Item width |
|---|---|---|
| `.m3-carousel` | one large item, snapped to the centre | `--m3-carousel-item-width` (75%) |
| `--multi-browse` | large, medium and small visible at once | 60% / 35% / `clamp(40px, 12%, 56px)`, cycling |
| `--hero` | one large centred item, a small one either side | the track less a small item and a gap on each side |
| `--uncontained` | uniform items running off the edge | `--m3-carousel-uncontained-width` (40%) |

The fourth, full-screen, is one item filling the viewport and scrolling
vertically — a page layout rather than a component variant.

Put `tabindex="0"` on the track. A scroll container is not in the tab order by
default, so without it the arrow-key scrolling the browser already implements
is unreachable and a keyboard user never sees past the first item; CSS cannot
add an attribute for you. For the same reason the scrollbar is hidden only
under `(pointer: coarse)`, where dragging is native — a horizontal scroller
that hides its bar is inert to a mouse, since a vertical wheel does not scroll
it and nothing on screen says it scrolls at all. Everywhere else the track
keeps a thin bar tinted `--m3-carousel-scrollbar-color`.

Multi-browse comes out of one declaration: `grid-auto-columns` takes a track
*list* that repeats, so `large medium small` gives the whole strip its
rhythm however many items it holds. The small item is clamped between M3's
published `MinSmallItemSize` (40dp) and `MaxSmallItemSize` (56dp).

**What is not here.** In M3 the item sizes *morph* as you scroll — a small
item grows into the large slot as it reaches the centre. That is a per-frame
function of scroll offset; these four are the resting arrangement each layout
settles into, which is what actually distinguishes them.

#### Dialog

| | |
|---|---|
| Classes | `.m3-dialog` (on `<dialog>`) + `--fullscreen` / `--static` (an in-flow surface, for documentation pages); `__icon` (hero icon), `__title`, `__content`, `__actions` |
| Tokens | `--m3-dialog-*` (`src/components/_dialog.scss`) |
| Bootstrap | `.modal` and its parts (opened by Bootstrap's JS; `.show` / `.fade` honoured) |
| Yours | `showModal()` and `close()`; `aria-labelledby` naming the title (APG Dialog) |

```html
<dialog class="m3-dialog" id="discard" aria-labelledby="discard-title">
  <span class="m3-dialog__icon"><span class="m3-icon" aria-hidden="true">delete</span></span>
  <h2 class="m3-dialog__title" id="discard-title">Discard draft?</h2>
  <div class="m3-dialog__content">The message will be deleted.</div>
  <div class="m3-dialog__actions">
    <button class="m3-btn m3-btn--text" type="button">Cancel</button>
    <button class="m3-btn m3-btn--text" type="button">Discard</button>
  </div>
</dialog>
```

A hero icon centres the headline with it, through `:has()`; without one the
headline stays start-aligned.

A dialog longer than the screen keeps its title and actions in view and
scrolls `__content` between them, when the parts are the dialog's own
children as above. With the parts wrapped in another element (a `<form>`
around all of them), on a screen under 22.5em tall, or without `:has()`, the
whole dialog scrolls instead.

#### Divider

| | |
|---|---|
| Classes | `.m3-divider` + `--inset` / `--middle` / `--vertical` |
| Tokens | `--m3-divider-*` (`src/components/_divider.scss`) |
| Bootstrap | none (`.vr` is a helper) |
| Yours | nothing |

```html
<hr class="m3-divider">
<hr class="m3-divider m3-divider--inset">
```

#### List

| | |
|---|---|
| Classes | `.m3-list` + `--dividers` / `--inset`; `__subheader`; `.m3-list-item` + `--two-line` / `--three-line` / `--interactive`; `__leading` (+ `--avatar` / `--image` / `--video`), `__body` with `__overline` / `__headline` / `__supporting`, `__trailing` (+ `--meta`), `__slot` (your content) |
| Tokens | `--m3-list-*`, `--m3-list-item-*` (`src/components/_list.scss`) |
| Bootstrap | `.list-group`, `-numbered`, `-horizontal(-*)`; `.active` is the selected state |
| Yours | nothing; trailing controls (a checkbox, a switch) are the other components, selected separately in a `$components` build. `--interactive` goes on an `<a>` or `<button>` item (in a `<div class="m3-list">`, since a `<ul>` holds only `<li>`s), never on a row nothing can focus |

```html
<ul class="m3-list m3-list--dividers">
  <li class="m3-list__subheader">Recent</li>
  <li class="m3-list-item m3-list-item--two-line">
    <span class="m3-list-item__leading m3-list-item__leading--avatar">A</span>
    <span class="m3-list-item__body">
      <span class="m3-list-item__headline">Ada Lovelace</span>
      <span class="m3-list-item__supporting">Notes on the engine</span>
    </span>
    <span class="m3-list-item__trailing m3-list-item__trailing--meta">2h</span>
  </li>
</ul>
```

#### Sheet

| | |
|---|---|
| Classes | `.m3-sheet--bottom` and `.m3-sheet--side` (modal, on `<dialog>`), `.m3-sheet--side-standard` (in flow, on `<aside>`); `__handle`, `__slot` (your content) |
| Tokens | `--m3-sheet-*` (`src/components/_sheet.scss`) |
| Bootstrap | `.offcanvas` and the responsive `.offcanvas-sm` ... `-xxl` |
| Yours | `showModal()` and `close()` for the modal sheets; `aria-labelledby` naming the title |

```html
<dialog class="m3-sheet--bottom" aria-labelledby="share-title">
  <div class="m3-sheet__handle"></div>
  <div class="m3-sheet__slot">
    <h2 class="m3-title-large" id="share-title">Share</h2>
    <p class="m3-body-medium">Choose who can see this.</p>
  </div>
</dialog>
```

### Navigation

#### Navigation bar

| | |
|---|---|
| Classes | `.m3-nav-bar` + `--fixed`; `__item`, `__icon`, `__label` (optional: the label, ellipsized) |
| Tokens | `--m3-nav-bar-*` (`src/components/_navigation-bar.scss`) |
| Bootstrap | none |
| Yours | `aria-current="page"` on the active destination (its icon fills) |

```html
<nav class="m3-nav-bar" aria-label="Primary">
  <a class="m3-nav-bar__item" href="/" aria-current="page">
    <span class="m3-nav-bar__icon"><span class="m3-icon" aria-hidden="true">home</span></span>Home
  </a>
  <a class="m3-nav-bar__item" href="/search">
    <span class="m3-nav-bar__icon"><span class="m3-icon" aria-hidden="true">search</span></span>Search
  </a>
</nav>
```

**Long labels.** A destination never takes more than its share of the bar,
so five long labels on a phone stay apart: a bare label is cut at its
destination's edge. Wrap it in `.m3-nav-bar__label` to keep it on one line
ending in an ellipsis, as M3 (Android's `NavigationBarView`: `labelMaxLines`
1, `ellipsize` end) and an iOS tab bar draw it:
`<span class="m3-nav-bar__label">Benachrichtigungen</span>`. The rail takes
the same `.m3-rail__label`.

#### Navigation rail

| | |
|---|---|
| Classes | `.m3-rail` + `--expanded` / `--modal` (on `<dialog>`) / `--fixed`; `__header`, `__item`, `__icon`, `__label` (optional: the label, ellipsized, as the navigation bar's) |
| Tokens | `--m3-rail-*`, among them `--m3-rail-expanded-width` and `--m3-rail-expanded-item-height` (`src/components/_navigation-rail.scss`) |
| Bootstrap | none |
| Yours | `aria-current` on the active destination; `showModal()` for the modal rail. The rail is a `<nav>` (a modal one holds a `<nav>`), not an `<aside>`: an `<aside>` is a complementary landmark, and a screen reader's list of navigation regions would not find it |

M3 Expressive's rail has three forms and an optional header, and the markup
is the same for all of them — only the class on the container changes, so a
rail can swap form at a breakpoint without touching its HTML.

| | Class | Width | Item |
|---|---|---|---|
| Collapsed | `.m3-rail` | 96px | label under its icon on a 56×32 pill |
| Expanded | `.m3-rail--expanded` | 220–360px | label beside its icon on a 56px indicator spanning the row |
| Modal | `.m3-rail--modal` on a `<dialog>` | as expanded | as expanded, over a scrim |

**Header.** `.m3-rail__header` is M3's leading slot: a menu button, a FAB, or
both, above the destinations with M3's `HeaderSpaceMinimum` (40px) between
them.

```html
<nav class="m3-rail m3-rail--expanded" aria-label="Primary">
  <div class="m3-rail__header">
    <button class="m3-icon-btn" type="button" aria-label="Menu"><span class="m3-icon" aria-hidden="true">menu</span></button>
    <button class="m3-fab m3-fab--small" type="button" aria-label="Compose"><span class="m3-icon" aria-hidden="true">edit</span></button>
  </div>
  <a class="m3-rail__item" href="/" aria-current="page">
    <span class="m3-rail__icon"><span class="m3-icon" aria-hidden="true">inbox</span></span>Inbox
  </a>
  <a class="m3-rail__item" href="/starred"><span class="m3-rail__icon"><span class="m3-icon" aria-hidden="true">star</span></span>Starred</a>
</nav>
```

**Vertical rhythm.** M3 hangs the collapsed rail from the top: 44px of top
space (`TopSpace`) with nothing below it, 4px between destinations
(`ItemVerticalSpace`), and 64px minimum per destination (`ContainerHeight`).
The expanded rail closes that gap to zero — its rows are each their own 56px
indicator, so a gap between them would read as a break in a list rather than
spacing. The active label is `secondary` (`ItemActiveLabelText`), not
`on-surface`.

**What moves when it expands.** In the collapsed rail the active indicator is
the pill around the icon; in the expanded rail M3's horizontal item is one
56px row carrying icon and label together, so the indicator moves onto the
item and the icon goes back to being a plain 24px glyph box. Both read the
same state-layer opacity, which lives on the item, so hover, focus and press
tint whichever box is currently the indicator.

`--m3-rail-expanded-width` is clamped to M3's published 220px minimum and
360px maximum, so re-pointing it moves the width *inside* the spec rather
than past it.

**Modal.** `.m3-rail--modal` goes on a native `<dialog>` and is opened with
`showModal()` from your own code — the same contract `.m3-drawer--modal` has.
M3 gives it its own container role (`surface-container`), level 2 and a large
trailing corner, and it slides in over a scrim under
`prefers-reduced-motion: no-preference`.

#### Navigation drawer

| | |
|---|---|
| Classes | `.m3-drawer` + `--modal` (on `<dialog>`); `__headline`, `__item`, `__badge` |
| Tokens | `--m3-drawer-*` (`src/components/_navigation-drawer.scss`) |
| Bootstrap | none (a navbar's `.offcanvas` is a [sheet](#sheet)) |
| Yours | `aria-current="page"` on the active destination (`.active` paints the same but is not announced); `showModal()` for the modal drawer. The drawer is a `<nav>`, as the rail |

```html
<nav class="m3-drawer" aria-labelledby="mail-nav">
  <h2 class="m3-drawer__headline" id="mail-nav">Mail</h2>
  <a class="m3-drawer__item" href="#inbox" aria-current="page">Inbox <span class="m3-drawer__badge">24</span></a>
  <a class="m3-drawer__item" href="#sent">Sent</a>
</nav>
```

#### Adaptive layout

| | |
|---|---|
| Classes | `.m3-adaptive-layout` with `.m3-adaptive-nav` (`__item`, `__icon`, `__label`); `.m3-pane-layout` + `--list-detail` / `--supporting-pane` / `--feed`, `.m3-pane`; `.m3-only-<size>` / `.m3-hide-<size>` for `compact`, `medium`, `expanded`, `large`, `extra-large` |
| Tokens | `--m3-layout-*`, `--m3-pane-*` (`src/components/_layout.scss`); the size classes are `$window-size-classes` |
| Bootstrap | none (the grid is separate) |
| Yours | which pane a compact window shows |

The navigation is a bar in a compact window, a rail from medium and a drawer
from large, by viewport media queries at M3's window size classes.

```html
<div class="m3-adaptive-layout">
  <nav class="m3-adaptive-nav" aria-label="Primary">
    <a class="m3-adaptive-nav__item" href="#inbox" aria-current="page">
      <span class="m3-adaptive-nav__icon"><span class="m3-icon" aria-hidden="true">inbox</span></span>
      <span class="m3-adaptive-nav__label">Inbox</span>
    </a>
  </nav>
  <main class="m3-pane-layout m3-pane-layout--list-detail">
    <section class="m3-pane">List</section>
    <section class="m3-pane m3-hide-compact">Detail</section>
  </main>
</div>
```

`demo/adaptive.html` shows the switch, the collapsing large app bar and a
list-detail layout.

#### Tabs

| | |
|---|---|
| Classes | `.m3-tabs` + `--secondary` / `--fixed` (equal-width tabs); `__tab`; `__input` (a radio before each tab label) |
| Tokens | `--m3-tabs-*` (`src/components/_tabs.scss`) |
| Bootstrap | `.nav-tabs`, `.nav-pills`, `.nav-underline`, `.tab-content` |
| Yours | switching the panes and the APG keyboard (arrow keys between tabs, the selected tab the one tab stop), or use the radio form and `:has()`, which needs neither |

```html
<div class="m3-tabs" role="tablist" aria-label="Messages">
  <button class="m3-tabs__tab" type="button" role="tab" id="tab-mail" aria-selected="true"
          aria-controls="panel-mail">Mail <span class="m3-badge">24</span></button>
  <button class="m3-tabs__tab" type="button" role="tab" id="tab-chat" aria-selected="false"
          aria-controls="panel-chat" tabindex="-1">Chat</button>
</div>
<div role="tabpanel" id="panel-mail" aria-labelledby="tab-mail" tabindex="0">…</div>
<div role="tabpanel" id="panel-chat" aria-labelledby="tab-chat" tabindex="0" hidden>…</div>
```

The active tab is `aria-selected="true"`, `.active`, or the label after a
checked `.m3-tabs__input`; only `aria-selected` and the checked radio are
announced, so `.active` alone draws a selection a screen reader does not
hear. A `.m3-badge` or `.m3-badge-anchor` inside a tab
sits in the tab's own row.

#### Top app bar

| | |
|---|---|
| Classes | `.m3-top-app-bar` (small) + `--center` / `--medium` / `--large`; `--sticky`; `--scrolled` (the tint, as a class); `__title` |
| Tokens | `--m3-top-app-bar-*` (`src/components/_top-app-bar.scss`) |
| Bootstrap | `.navbar` and its parts; the toggler icon is CSS-drawn |
| Yours | `--scrolled` where scroll-driven animations are unsupported; mark a back arrow `.m3-icon--mirror` |

```html
<header class="m3-top-app-bar m3-top-app-bar--sticky">
  <button class="m3-icon-btn" type="button" aria-label="Back"><span class="m3-icon m3-icon--mirror" aria-hidden="true">arrow_back</span></button>
  <h1 class="m3-top-app-bar__title">Settings</h1>
</header>
```

A sticky bar tints when the page scrolls under it, and a sticky medium or
large bar collapses to the small height, both through scroll-driven
animations.

#### Bottom app bar

| | |
|---|---|
| Classes | `.m3-bottom-app-bar` + `--fixed`; `__trailing` (the FAB's slot) |
| Tokens | `--m3-bottom-app-bar-*` (`src/components/_bottom-app-bar.scss`) |
| Bootstrap | none |
| Yours | nothing |

```html
<footer class="m3-bottom-app-bar">
  <button class="m3-icon-btn" type="button" aria-label="Archive"><span class="m3-icon" aria-hidden="true">archive</span></button>
  <div class="m3-bottom-app-bar__trailing">
    <button class="m3-fab" type="button" aria-label="New"><span class="m3-icon" aria-hidden="true">add</span></button>
  </div>
</footer>
```

#### Toolbar

| | |
|---|---|
| Classes | `.m3-toolbar` + `--floating` / `--docked` / `--standard` / `--vibrant` / `--vertical` / `--fixed`; `--dense` (the editor bar) with `__group` (+ `--priority-low` / `--priority-medium`), `__dropdown`, `__choice` (+ `__option` / `__label`), `__select`, `__stepper` + `__stepper-input`, `__color` + `__swatch`, `__spacer`, `__more` |
| Tokens | `--m3-toolbar-*`, `--m3-toolbar-dense-*` (`src/components/_toolbar.scss`) |
| Bootstrap | `.btn-toolbar` stays a wrapping flex row; Bootstrap's groups, selects and buttons inside a dense bar compact through its tokens |
| Yours | what the overflow menu lists; a name (`aria-label`); and, for `role="toolbar"`, the APG keyboard: one tab stop, arrow keys between controls. Without that script every control is its own tab stop, which works, but `role="group"` then describes it better |

```html
<div class="m3-toolbar m3-toolbar--floating" role="toolbar" aria-label="Format">
  <button class="m3-icon-btn" type="button" aria-label="Bold"><span class="m3-icon" aria-hidden="true">format_bold</span></button>
  <button class="m3-icon-btn" type="button" aria-label="Italic"><span class="m3-icon" aria-hidden="true">format_italic</span></button>
  <button class="m3-fab m3-fab--small" type="button" aria-label="Add"><span class="m3-icon" aria-hidden="true">add</span></button>
</div>
```

##### Dense toolbar (editor bar)

`.m3-toolbar--dense` is the formatting-bar shape of a slide or document
editor: one 40px pill, 28px controls two pixels apart, hairlines between
groups, compact native selects and popover menus, a stepper, color swatches,
and an overflow button. It is not an M3 component of its own; it is the M3
toolbar at maximum density, so the bar pins `--m3-sys-density` to `0` inside
itself and re-points the tokens every control reads:

- `--m3-sys-target-size` becomes the control size. Two pixels apart, a 48dp hit
  area would sit over the neighbors and take their clicks; desktop editor bars
  are the one place M3 accepts the smaller target.
- `--m3-icon-btn-*` and `--m3-btn-*` sizes, icon sizes, and shapes become the
  dense tokens (`--m3-toolbar-dense-control-size` 28px, `-icon-size` 20px,
  `-control-shape` corner-extra-small), so `.m3-icon-btn`, `.m3-btn`,
  `.m3-btn-check` and Bootstrap's `.btn`, `.btn-group`, `.btn-check`,
  `.dropdown-toggle` compact with no extra classes. Bootstrap's `.form-select`
  inside the bar takes the `.m3-toolbar__select` look (compat layer).
- Toggled controls (`aria-pressed="true"`, or a checked `.m3-btn-check` before
  its `label.m3-icon-btn`) get the `--m3-toolbar-dense-selected-*` rectangle
  (secondary-container by default) through the icon button's
  `--m3-icon-btn-selected-container-color` token.

```html
<div class="m3-toolbar m3-toolbar--dense" role="toolbar" aria-label="Format">
  <div class="m3-toolbar__group">
    <button class="m3-icon-btn" type="button" aria-label="Undo"><span class="m3-icon" aria-hidden="true">undo</span></button>
    <button class="m3-icon-btn" type="button" aria-label="Redo"><span class="m3-icon" aria-hidden="true">redo</span></button>
  </div>
  <div class="m3-toolbar__group m3-toolbar__group--priority-low">
    <select class="m3-toolbar__select" aria-label="Font"><option>Arial</option></select>
    <div class="m3-toolbar__stepper" role="group" aria-label="Font size">
      <button class="m3-icon-btn" type="button" aria-label="Decrease"><span class="m3-icon" aria-hidden="true">remove</span></button>
      <input class="m3-toolbar__stepper-input" type="number" value="11" aria-label="Font size">
      <button class="m3-icon-btn" type="button" aria-label="Increase"><span class="m3-icon" aria-hidden="true">add</span></button>
    </div>
  </div>
  <span class="m3-toolbar__spacer"></span>
  <button class="m3-icon-btn m3-toolbar__more" type="button" aria-label="More"><span class="m3-icon" aria-hidden="true">more_vert</span></button>
</div>
```

Sub-elements: `__group` (adjacent groups draw the hairline themselves),
`__dropdown` (a text button with a trailing chevron; make it the
`popovertarget` of a following `.m3-menu[popover]` and the chevron flips while
the menu is open, or drive `aria-expanded`), `__select` on a native `<select>`,
`__stepper` around two icon buttons and a `__stepper-input`, `__swatch` on an
icon button (the color bar under the icon reads `--m3-toolbar-swatch-color`
set on the element), `__spacer`, and `__more`. A `.m3-split-button` inside
the bar compacts through its own tokens into the list-button shape of an
editor bar: an icon-button leading half that applies the action (a toggle
when it carries `aria-pressed`) and a 14px trailing sliver that opens the
style menu, both uncontained like the bar's icon buttons, with the menu
hanging under the whole control. A `.m3-menu[popover]` invoked from inside the bar hangs below its
invoker, start-aligned, where anchor positioning exists. Select chevrons
(`.m3-toolbar__select`, `.m3-select`, `.form-select`) point up while the native picker
is showing, in browsers with `:open`.

**Choices.** `.m3-toolbar__choice` wraps a `__dropdown` and a `.m3-menu` whose items are
`<label>`s around `__option` radios; the checked option's `__label` span shows
in the dropdown (the first while none is checked), the same zero-JS mechanism
as the split button's option pattern. Two forms:

- `<div class="m3-toolbar__choice">` with a `popovertarget` dropdown and a
  `.m3-menu[popover]`: the Popover API opens it, the chevron flips through
  `:has(+ .m3-menu:popover-open)`, and anchor positioning hangs it under the
  dropdown (a centered popover where anchor positioning is missing).
- `<details class="m3-toolbar__choice">` with a `<summary class="m3-toolbar__dropdown">`
  and a plain `.m3-menu`: the disclosure opens and closes it, `[open]` flips
  the chevron, and the menu drops below it as an absolutely positioned box.
  This form needs only `<details>` and `:has()`, so it behaves the same in
  Firefox, Safari and Chromium; give sibling choices the same `name` so
  opening one closes the others. Menus past the `__spacer` align to the end.

A native `.m3-toolbar__select` keeps the operating-system picker and the best keyboard
and touch behavior, but its chevron can only flip through `:open`, which
Chromium has and Firefox and Safari do not yet. Pick the `<details>` choice
when the flip matters everywhere.

**Colors.** `.m3-toolbar__color` wraps a `__swatch` button (its `popovertarget`) and a
`.m3-color-palette` popover. The bar under the icon follows the checked
swatch: the palette's `__theme` and `__standard` groups are painted by
position from the `$color-palette` Sass map, and the same map emits one
`:has()` rule per color on the wrapper, so the markup carries no colors. A
`.m3-color-palette__swatch--none` swatch clears the bar; the `__custom` swatch is a native
color input that shows its own value but cannot reach the bar without script.
Picking a swatch leaves the popover open until light dismiss, because labels
are not popover invokers.

Priority collapse is CSS-only: the bar is a container-query context, groups
marked `.m3-toolbar__group--priority-low` hide below the `"low"` width and
`__group--priority-medium` below `"medium"`, and `__more` shows once the first
tier is hidden. The widths are Sass config (`$toolbar-dense-collapse`, default
68rem / 56rem, sized for a full formatting bar; tune them to your content),
since container queries cannot read custom properties. The overflow menu's
contents are yours to author.

### Selection

#### Checkbox, radio, switch

| | |
|---|---|
| Classes | `.m3-checkbox`, `.m3-radio`, `.m3-switch`, each on its native `<input>` |
| Tokens | `--m3-checkbox-*`, `--m3-radio-*`, `--m3-switch-*` (`src/components/_checkbox.scss`, `_radio.scss`, `_switch.scss`), among them the state-layer colours `--m3-{radio,switch}-state-layer-color` and `--m3-{radio,switch}-selected-state-layer-color`, and `--m3-switch-pressed-handle-size` |
| Bootstrap | `.form-check` / `.form-check-input` (checkbox and radio), `.form-switch` |
| Yours | `indeterminate`, which only script can set; `role="switch"` on a switch, which is announced as a checkbox without it |

```html
<label><input type="checkbox" class="m3-checkbox" checked> Remember me</label>
<label><input type="radio" class="m3-radio" name="plan" checked> Monthly</label>
<label><input type="checkbox" role="switch" class="m3-switch" checked> Wi-Fi</label>
```

#### Chip

| | |
|---|---|
| Classes | `.m3-chip` + `--assist` / `--suggestion` / `--filter` / `--input` / `--elevated`; `__avatar`, `__input` (the checkbox of a filter or input chip), `__label`, `__remove`, `__text` (optional: the label's text, ellipsized) |
| Tokens | `--m3-chip-*` (`src/components/_chip.scss`) |
| Bootstrap | none |
| Yours | what the remove button does, and its name (`aria-label="Remove Ada"`; an input chip's checkbox is named by its label span through `aria-labelledby`, or it would take in the button's name) |

```html
<button class="m3-chip m3-chip--assist" type="button">Add to calendar</button>
<label class="m3-chip m3-chip--filter">
  <input class="m3-chip__input" type="checkbox" checked>
  <span class="m3-chip__label">Unread</span>
</label>
<label class="m3-chip m3-chip--input">
  <input class="m3-chip__input" type="checkbox" aria-labelledby="chip-ada">
  <span class="m3-chip__label" id="chip-ada">Ada</span>
  <button class="m3-chip__remove" type="button" aria-label="Remove Ada"></button>
</label>
```

A chip is one line and never wider than its box (M3: Android's `Chip` does
not support multi-line text, Material Web ellipsizes its label; Carbon's tag
truncates): a label that does not fit is cut at the chip's edge, or ends in
an ellipsis inside `.m3-chip__text`
(`<button class="m3-chip m3-chip--assist" type="button"><span class="m3-chip__text">Add to calendar</span></button>`).

#### Menu

| | |
|---|---|
| Classes | `.m3-menu` (on a `[popover]`) + `--static` (in flow) / `--submenu`; `__header`, `__item` (+ `--submenu`), `__shortcut` |
| Tokens | `--m3-menu-*` (`src/components/_menu.scss`) |
| Bootstrap | `.dropdown-menu`, `.dropdown-item` and the dropdown wrappers (opened by Bootstrap's JS) |
| Yours | nothing for a plain menu (`popovertarget` opens it); the anchor name of a cascading one |

```html
<button class="m3-btn m3-btn--text" type="button" popovertarget="account-menu">Account</button>
<div class="m3-menu" id="account-menu" popover>
  <span class="m3-menu__header">Signed in as Ada</span>
  <button class="m3-menu__item" type="button">Profile <span class="m3-menu__shortcut">Ctrl P</span></button>
  <a class="m3-menu__item" href="/sign-out">Sign out</a>
</div>
```

Positioning uses the Popover API and anchor positioning; without them the
menu is hidden gracefully or opens centred.

**Cascading menus** are the Popover API's, not a script's: the parent item is
the `popovertarget` of a nested `.m3-menu`. CSS cannot pair an anchor with
its positioned element on its own, so the anchor name is yours on both ends —
and without anchor positioning the child opens centred, which is a placement
rather than a break.

```html
<button class="m3-menu__item m3-menu__item--submenu"
        popovertarget="share" style="anchor-name: --share-anchor">
  Share <span class="m3-menu__shortcut">Ctrl S</span>
</button>
<div class="m3-menu m3-menu--submenu" id="share" popover
     style="--m3-menu-anchor: --share-anchor">…</div>
```

#### Slider

| | |
|---|---|
| Classes | `.m3-slider` (on `input[type="range"]`) + `--ticks` / `--centered`; `__label` (the value indicator, an `<output>`); `.m3-slider-field` (a wrapper) + `--range` / `--vertical` / `--label-persistent` |
| Tokens | `--m3-slider-*`; the handle's place as `--m3-slider-value`, `--m3-slider-start`, `--m3-slider-end`; the value indicator's `--m3-slider-label-{container-color,color,gap,padding-block,padding-inline,shape}` (`src/components/_slider.scss`) |
| Bootstrap | `.form-range` |
| Yours | for the value indicator, centred and range forms: the value as a percentage, and the label's text |

The slider follows the current M3 spec -- a 16px track, a bar handle and a
stop indicator -- and fills its active track with CSS alone in every
engine. The plain `.m3-slider` is one handle on a horizontal track, and
needs no JavaScript at all. M3's other three forms — a value indicator, a centered
track, a two-handle range — all need to know *where the handle is*, and CSS
cannot read an input's value. So they take a percentage, exactly as
`.m3-progress` already takes `--m3-progress-value`:

```html
<div class="m3-slider-field" style="--m3-slider-value: 40">
  <input type="range" class="m3-slider" min="0" max="100" value="40" aria-label="Volume">
  <output class="m3-slider__label">40</output>
</div>
```

```js
slider.addEventListener('input', (e) => {
  field.style.setProperty('--m3-slider-value', e.target.value);
  label.textContent = e.target.value;
});
```

**Value indicator.** `.m3-slider__label` is M3's value indicator: an
`inverse-surface` pill in `label-large`, centred on the handle and sitting
12dp above the track (M3's `ValueIndicatorActiveBottomSpace`). It appears
while the handle is being moved — pressed or keyboard-focused — and the field
reserves its row so a slider never jumps or overlaps what sits above it. Add
`.m3-slider-field--label-persistent` to keep it visible.

**Centered.** `.m3-slider--centered` fills from the track's midpoint out to
the handle in whichever direction it sits, for a value with a natural zero
(balance, an EQ band, an exposure trim), and moves the stop indicator to that
origin. Reads `--m3-slider-value`.

**Range.** `.m3-slider-field--range` is M3's two-handle slider. CSS has no
two-thumb range input, so it is two overlapping inputs in one grid cell: the
first draws the track and the band between `--m3-slider-start` and
`--m3-slider-end`, the second contributes only its handle. Both handles are
draggable — the inputs pass pointer events through to them — at the cost of
click-to-jump on the track, which would otherwise always land on whichever
input happens to be on top. Give each handle its own `<output>` with its own
inline `--m3-slider-value` and both labels track their handles.

```html
<div class="m3-slider-field m3-slider-field--range"
     style="--m3-slider-start: 20; --m3-slider-end: 70">
  <input type="range" class="m3-slider" value="20" aria-label="Minimum">
  <input type="range" class="m3-slider" value="70" aria-label="Maximum">
</div>
```

**Vertical.** `.m3-slider-field--vertical` is M3 Expressive's vertical
slider, `--m3-slider-length` tall (240px by default), minimum at the bottom
in LTR and RTL alike. It **rotates the laid-out slider** rather than
re-deriving its geometry for `writing-mode: vertical-*`: every part of the
horizontal drawing — the track's gap padding, the handle's `clip-path`, the
mask's rounded caps, the fill shadow's reach — is expressed along one axis,
the vendor pseudo-elements do not agree about which way their own boxes turn,
and rotating means the browser is still driving a plain horizontal range
input, so dragging, keyboard steps and the value all behave. The value
indicator is horizontal-only.

```html
<div class="m3-slider-field m3-slider-field--vertical" style="--m3-slider-length: 10rem">
  <input type="range" class="m3-slider" value="40" aria-label="Level">
</div>
```

#### Date picker

| | |
|---|---|
| Classes | `.m3-date-picker` + `--docked` / `--modal` (inside a `.m3-dialog`) / `--range`; `__header`, `__headline`, `__supporting`, `__input`, `__nav` with `__menu` and `__arrows`, `__grid` with `__weekday`s and `__day`s (+ `--today` / `--selected` / `--outside` / `--range` / `--range-start` / `--range-end`, or `[aria-current="date"]`, `[aria-pressed]` (or `[aria-selected]` in a scripted grid) and `:disabled`), `__years` with `__year`s (+ `--today` or `[aria-current="date"]`; `[aria-pressed]` selects), `__actions` |
| Tokens | `--m3-date-picker-*` (`src/components/_date-picker.scss`) |
| Bootstrap | none |
| Yours | the calendar's contents: month navigation, selection and which view is showing are your script's or a form's. The month is a group of toggle buttons (`aria-pressed` on the selected day, `aria-current="date"` on today, each day's full date as its `aria-label`), not an ARIA grid, which promises arrow-key navigation only a script can keep |

```html
<div class="m3-date-picker" role="group" aria-label="Choose date">
  <div class="m3-date-picker__nav">
    <button class="m3-date-picker__menu" type="button" aria-expanded="false">August 2026</button>
    <span class="m3-date-picker__arrows">
      <button class="m3-icon-btn" type="button" aria-label="Previous month"><span class="m3-icon" aria-hidden="true">chevron_left</span></button>
      <button class="m3-icon-btn" type="button" aria-label="Next month"><span class="m3-icon" aria-hidden="true">chevron_right</span></button>
    </span>
  </div>
  <div class="m3-date-picker__grid" role="group" aria-label="August 2026">
    <span class="m3-date-picker__weekday" aria-hidden="true">S</span>
    <!-- ...seven weekdays, then the days... -->
    <button class="m3-date-picker__day m3-date-picker__day--outside" type="button" tabindex="-1" aria-label="July 26">26</button>
    <button class="m3-date-picker__day m3-date-picker__day--today" type="button" aria-current="date" aria-label="August 17">17</button>
    <button class="m3-date-picker__day" type="button" aria-pressed="true" aria-label="August 20">20</button>
  </div>
  <div class="m3-date-picker__actions">
    <button class="m3-btn m3-btn--text" type="button">Cancel</button>
    <button class="m3-btn m3-btn--text" type="button">OK</button>
  </div>
</div>
```

The previous/next arrows are mirrored by the component in right-to-left.
**The year view** (`.m3-date-picker__years` of `__year` buttons) is the
same surface with the calendar swapped for a scrolling three-column grid of
years. Which view is showing is yours — CSS has no notion of which year the
calendar is on.

#### Time picker

| | |
|---|---|
| Classes | `.m3-time-picker` + `--modal`; `__label`, `__fields` with `__field`s (+ `--selected`) holding an `__input` and a `__hint`, `__separator`, `__period` with `__period-option`s (`__period-input` + `__period-label`), `__dial` with `__dial-hand` and `__dial-number`s, `__actions` |
| Tokens | `--m3-time-picker-*` (`src/components/_time-picker.scss`) |
| Bootstrap | none |
| Yours | switching between the input and dial modes; dragging the hand (the dial is click-to-select) |

```html
<div class="m3-time-picker" role="group" aria-label="Select time">
  <span class="m3-time-picker__label">Select time</span>
  <div class="m3-time-picker__fields">
    <label class="m3-time-picker__field">
      <input class="m3-time-picker__input" inputmode="numeric" value="07" aria-label="Hour">
      <span class="m3-time-picker__hint">Hour</span>
    </label>
    <span class="m3-time-picker__separator" aria-hidden="true">:</span>
    <label class="m3-time-picker__field">
      <input class="m3-time-picker__input" inputmode="numeric" value="30" aria-label="Minute">
      <span class="m3-time-picker__hint">Minute</span>
    </label>
    <fieldset class="m3-time-picker__period" aria-label="Period">
      <label class="m3-time-picker__period-option">
        <input class="m3-time-picker__period-input" type="radio" name="period" checked>
        <span class="m3-time-picker__period-label">AM</span>
      </label>
      <label class="m3-time-picker__period-option">
        <input class="m3-time-picker__period-input" type="radio" name="period">
        <span class="m3-time-picker__period-label">PM</span>
      </label>
    </fieldset>
  </div>
</div>
```

**The dial** is twelve real radio inputs laid out on a circle
with CSS trigonometry, so picking an hour is a click on a form control and a
plain `<form>` still submits it. The numbers' order in the markup *is* their
position on the face — the first is one o'clock — so nothing carries an angle
in the HTML, and the hand follows the checked radio through `:has()`.

```html
<div class="m3-time-picker__dial" role="radiogroup" aria-label="Hour">
  <span class="m3-time-picker__dial-hand"></span>
  <label class="m3-time-picker__dial-number">
    <input type="radio" name="hour" value="1"><span>1</span>
  </label>
  <!-- twelve of them, in order -->
</div>
```

`sin()` and `cos()` arrived after this library's `@layer` support floor and
without them every number would stack on the dial's centre, so the whole face
is behind `@supports` rather than degraded. What the CSS dial does **not** do
is M3's drag: you click a number rather than sweeping the hand round to it.
Dragging is a pointer-tracking problem, not a styling one.

#### Color palette

**m3x extension.** The swatch picker the [dense toolbar](#dense-toolbar-editor-bar)
needs; M3 has no such component.

| | |
|---|---|
| Classes | `.m3-color-palette` (on a `[popover]`) with `__label`s, `__theme` / `__standard` / `__grid` groups of `__swatch` labels (each around a hidden radio; + `--none`), and `__custom` (around a native colour input) |
| Tokens | `--m3-color-palette-*` (`src/components/_color-palette.scss`); the swatch colours are `$color-palette`, by position |
| Bootstrap | none |
| Yours | carrying the custom input's value anywhere (script) |

The markup is under *Colors* in the [dense toolbar](#dense-toolbar-editor-bar)
section and in the partial's header.

### Text inputs

#### Text field

| | |
|---|---|
| Classes | `.m3-field` + `--filled` / `--outlined`, and `--leading-icon` / `--trailing-icon` / `--prefix` / `--suffix` (below); `__input`, `__label`, `__supporting`, `__counter`, `__leading`, `__trailing`, `__prefix`, `__suffix` |
| Tokens | `--m3-field-*` (`src/components/_text-field.scss`) |
| Bootstrap | `.form-control` (filled) and its sizes, `.form-floating` (the same markup shape: input, then label), `.input-group`; `.is-invalid` / `.was-validated` |
| Yours | the counter's number; a long affix's width; `aria-labelledby` and `aria-describedby` on the input when the field carries supporting text, a counter or a button (a wrapping `<label>` names the input with all of its text) |

Beyond the input, the label and the supporting text, M3's text field has a
leading icon, a trailing icon, a prefix, a suffix and a character counter.
All five are optional, and all five are elements you add:

```html
<label class="m3-field m3-field--outlined m3-field--leading-icon m3-field--trailing-icon">
  <input class="m3-field__input" placeholder=" " maxlength="50"
         aria-labelledby="q-label" aria-describedby="q-help q-count">
  <span class="m3-field__label" id="q-label">Search</span>
  <span class="m3-field__leading"><span class="m3-icon" aria-hidden="true">search</span></span>
  <span class="m3-field__trailing">
    <button class="m3-icon-btn" type="button" aria-label="Clear">
      <span class="m3-icon" aria-hidden="true">close</span>
    </button>
  </span>
  <span class="m3-field__supporting" id="q-help">Supporting text</span>
  <span class="m3-field__counter" id="q-count">0/50</span>
</label>
```

The input keeps drawing its own container — that is what lets Bootstrap's
bare `.form-control` inherit the whole look — so the slots are positioned
into it rather than laid out beside it, and the space they take is reserved
by growing the input's padding.

**Geometry.** M3 sets a leading icon 12dp in from the container edge and
starts the text 16dp after it, so the text starts at 52dp
(`--m3-field-icon-slot`); the slot itself is a 48dp touch target flush with
the edge, which is the same geometry as Android's 48dp icon view plus its 4dp
margin. That 52dp *replaces* the 16dp a plain field uses rather than adding
to it. A prefix or suffix then reserves `--m3-field-affix-size` inside
whatever the icon left, so a field can carry both.

**Reserving the space.** Two mechanisms set the same values:

| | |
|---|---|
| `.m3-field--leading-icon` / `--trailing-icon` / `--prefix` / `--suffix` modifiers | work at the library's `@layer` support floor |
| one `:has()` rule per slot | does it automatically above the floor |

So the modifier is only required for Firefox < 121 and Chrome < 105; write it
if you support those, leave it off if you don't. Setting both is harmless —
they set the same value.

**An affix's width is a token, not its content width.** Nothing in CSS can
hand an absolutely positioned element's width to a sibling's padding, and the
input has to stay the container for the Bootstrap surface to work.
`--m3-field-affix-size` defaults to 24px, which fits one glyph (`$`, `@`,
`#`); re-point it for a longer one:

```css
.url-field { --m3-field-affix-size: 5.5rem; }  /* "https://" */
```

**Error state** reaches the trailing icon and the counter as well as the
label and supporting text, through the same selectors as everything else
(`:user-invalid`, `.is-invalid`, `.was-validated :invalid`, and
`aria-invalid="true"`, so a validating script that tells assistive tech the
field is invalid draws it as invalid too).

**The counter's number is yours.** CSS cannot count characters; the element
is styled and placed at the end of the supporting row, and your script (or
your server) writes the text into it.

#### Select

| | |
|---|---|
| Classes | `.m3-select` (on a native `<select>`, outlined) + `--filled` |
| Tokens | `--m3-select-*` (`src/components/_select.scss`) |
| Bootstrap | `.form-select` and its sizes |
| Yours | nothing |

```html
<select class="m3-select" aria-label="Sort by">
  <option>Newest</option>
  <option>Oldest</option>
</select>
```

Under `appearance: base-select` the picker is an M3 menu (also for
`.form-select` and the dense toolbar's select); elsewhere it is the native
option list. The chevron is CSS either way.

#### Date/time inputs

| | |
|---|---|
| Classes | `.m3-datetime` (on a native `type="date"`, `"time"`, `"datetime-local"`, `"month"` or `"week"` input, outlined) + `--filled` |
| Tokens | `--m3-datetime-*` (`src/components/_datetime.scss`) |
| Bootstrap | `.form-control` on the same inputs |
| Yours | nothing; the popup calendar or clock is the browser's |

```html
<input type="date" class="m3-datetime" aria-label="Start date">
```

#### Search

| | |
|---|---|
| Classes | `.m3-search` with `__input`, `__leading`, `__trailing`, `__panel` (suggestions, shown while the search has focus or as a `[popover]`) |
| Tokens | `--m3-search-*` (`src/components/_search.scss`) |
| Bootstrap | none |
| Yours | the suggestions |

```html
<form class="m3-search" role="search">
  <span class="m3-search__leading"><span class="m3-icon" aria-hidden="true">search</span></span>
  <input type="search" class="m3-search__input" placeholder="Search settings" aria-label="Search settings">
  <button class="m3-search__trailing" type="reset" aria-label="Clear"><span class="m3-icon" aria-hidden="true">close</span></button>
</form>
```

The leading and trailing slots are the text field's 48px box, nudged 4px so
the icon reads at M3's 16px.

### Icon and disclosure

#### Icon

| | |
|---|---|
| Classes | `.m3-icon` + `--filled` / `--mirror` |
| Tokens | `--m3-icon-*` (`--m3-icon-font`, `-fill`, `-weight`, `-grade`, `-optical-size`; `src/components/_icon.scss`) |
| Bootstrap | none |
| Yours | loading the icon font |

[Icons](#icons-material-symbols) covers the font, sizing, fill and
direction.

#### Disclosure

**m3x extension.** M3 has no disclosure component; this is a native
`<details>` dressed in M3's tokens.

| | |
|---|---|
| Classes | `.m3-disclosure` on `<details>` |
| Tokens | `--m3-disclosure-*` (`src/components/_disclosure.scss`) |
| Bootstrap | none; `.accordion` is styled natively from tokens and keeps Bootstrap's own markup and JS |
| Yours | nothing; a shared `name` makes a group exclusive |

```html
<details class="m3-disclosure" name="faq">
  <summary>Shipping</summary>
  <p>Orders leave within two working days.</p>
</details>
```

It opens and closes with an animated `::details-content` where supported,
and instantly, like a bare `<details>`, elsewhere.

### Utility classes

Not components, and in every build whatever `$components` selects:

| Classes | What |
|---|---|
| `.m3-{display,headline,title,body,label}-{large,medium,small}` and `.m3-{display,headline,title,body,label}-{large,medium,small}-emphasized` | the fifteen typescale styles and their emphasized cuts ([Typography](#typography)) |
| `.m3-bg-<role>`, `.m3-text-<role>` | a colour role as background (with its `on-` partner as text) or as text: `primary`, `secondary`, `tertiary`, `error`, their `-container`s, `on-primary`, the surfaces (`surface`, `surface-dim`, `surface-bright`, `surface-container-lowest` ... `-highest`, `inverse-surface`), `on-surface`, `on-surface-variant`, `outline`, `inverse-primary`, and the extended `success` / `warning` / `info` |
| `.m3-elevation-{0,1,2,3,4,5}`, `.m3-surface-tint-{0,1,2,3,4,5}` | the two elevation channels ([Elevation](#elevation)) |
| `.m3-shape-<slot>` | a slot of the shape scale as `border-radius`: `none`, `extra-small`, `small`, `medium`, `large`, `extra-large`, `full` ([Shape](#shape)) |
| `.m3-shape-<name>` | the 35 shapes of the shape library, as `clip-path` ([The shape library](#the-shape-library)) |
| `.m3-island--inverse`, `--primary`, `--tertiary` | token islands: a region whose roles are re-pointed ([Where a default lives](#where-a-default-lives-and-why-it-matters)) |
| `.m3-motion-{fade-through,shared-x,shared-y,shared-z,fade}` and `.m3-motion-{fade-through,shared-x,shared-y,shared-z,fade}-out`; `.m3-motion--reverse`; `.m3-container-transform`; `.m3-view-transition`, `.m3-view-transition-{fade-through,shared-x}` | the transition patterns ([Motion patterns](#motion-patterns)) |
| `.m3-theme-transition` | interpolated scheme and seed changes ([Theme transitions](#theme-transitions)) |

The other themes name the colour utilities after their own roles:
`.ui-bg-accent`, `.ui-bg-accent-container`, `.ui-bg-on-accent`,
`.ui-bg-danger`, `.ui-bg-danger-container`, `.ui-bg-surface-low` /
`-lowest` / `-high` / `-highest`, `.ui-text-accent`, `.ui-text-danger`,
`.ui-text-inverse-accent`, `.ui-text-text`, `.ui-text-text-muted`,
`.ui-text-border`; and their shape scale as
`.ui-radius-{none,xs,sm,md,lg,xl,full}`.

---

## Color engine: OKLCH tonal palettes from one seed

M3 schemes derive from tonal palettes. Google's reference implementation uses
**HCT**; m3x **approximates HCT with OKLCH**. HCT tone equals CIELAB L\*, so
tone *T*'s OKLCH lightness is computed exactly at build time as the OKLCH `l`
channel of `lab(T 0 0)`. Results are **visually close but not bit-identical**
to `material-color-utilities` output: OKLCH hue lines and gamut mapping differ
slightly from HCT's. Chroma is capped per tone at build time so every static
value stays inside sRGB.

Five palettes derive from the seed (`$seed: #6750a4` by default) by the rules
of the configured **scheme variant** (below; the default `tonal-spot` caps
`primary` at chroma 0.17, `secondary` ~0.05, `tertiary` at hue +60deg ~0.08,
`neutral` ~0.012, `neutral-variant` ~0.025), plus a fixed `error` palette,
**extended** `success` / `warning` / `info` palettes (`--md-extended-color-*`)
for Bootstrap parity, and any **custom colors** you configure. Role tones
follow the current M3 table (`on-*-container` is tone 30 in light schemes).

### Scheme variants

`$scheme` selects one of M3's nine variants; each is a per-palette rule
(chroma cap, fixed chroma, or a multiple of the seed's chroma, plus a hue
shift) that the runtime relative-color tier reproduces exactly:

| `$scheme` | Character |
|---|---|
| `tonal-spot` (default) | M3's default: muted accents, near-neutral surfaces |
| `vibrant` | maximal primary chroma, secondary/tertiary shifted 15/30deg |
| `expressive` | primary rotated 240deg, bright secondary and tertiary |
| `neutral` | barely tinted, near-grayscale |
| `monochrome` | zero chroma everywhere |
| `fidelity` / `content` | palettes keep the seed's chroma (for imagery-derived seeds; tertiary +180 / +60deg) |
| `rainbow` | saturated primary, gray neutrals |
| `fruit-salad` | primary and secondary rotated -50deg |

### Contrast levels

Every role carries M3's **contrast curve** (its target ratio at standard,
medium and high contrast against the background it reads on). The build
resolves the medium and high tones with the reference algorithm from
`material-color-utilities` (a role keeps its tone while it meets the target,
otherwise moves away from its background until it does; accents and their
containers keep at least ten tones apart; background roles avoid tones 50-59),
so a level switch is a pure `var()` re-pointing at runtime:

```css
@media (prefers-contrast: more) { /* every role at high contrast, automatically */ }
```

```html
<html data-contrast="high">     <!-- force a level: standard | medium | high -->
<section data-contrast="medium"> <!-- or on any subtree -->
```

`$contrast` bakes a level into the base tokens (and the `--bs-*-rgb`
triplets); the other levels stay available at runtime. The tone tables are
integer palette steps, so the extra steps a level needs are emitted in every
palette tier, and `npm test` asserts the resulting ratios in both modes.

### Custom colors

`$custom-colors: ("brand": #ff6f00)` adds a harmonized palette (hue rotated
toward the seed by up to 15deg, M3's blend) with the full role set --
`--md-extended-color-brand`, `-on-brand`, `-brand-container`,
`-on-brand-container` -- contrast-curved like an accent, plus `.m3-bg-brand`,
`.m3-bg-brand-container` and `.m3-text-brand` utilities (the same utilities
exist for `success` / `warning` / `info`).

**Runtime retheming** (behind the relative-color gate): every palette step is
re-derived from `--md-seed`, so one line rethemes the entire app -- both
vocabularies, every component:

```css
:root { --md-seed: oklch(0.55 0.15 250); }   /* or any CSS color */
```

Dark mode is `color-scheme` all the way down: every `--md-sys-color-*` role is
defined once with `light-dark()`; forcing a theme is just:

```css
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"]  { color-scheme: dark; }
```

`[data-bs-theme]` is aliased to the same mechanism, so existing Bootstrap theme
togglers keep working. Either attribute works on any element, not only the
root: a `[data-theme="dark"]` section of a light page paints exactly as a dark
page does -- its own surface, text colour and accent included -- and a
`[data-contrast]` level above it still applies. (The roles are registered
`<color>`, which resolves `light-dark()` where a role is declared, so the
roles are restated on every forcing element as well as on `:root`.) Elevation container fills come from the
surface-container roles (current M3), never tonal-overlay hacks; shadows derive
from the `shadow` role via `color-mix()`.

### Theme transitions

Because color tokens are registered via `@property` as `<color>`, changing
`--md-seed` or toggling `[data-theme]` produces **smoothly interpolated theme
transitions** on elements that transition their color-consuming properties.
Opt in globally (respects `prefers-reduced-motion`):

```html
<html class="m3-theme-transition" ...>
```

---

## The four-tier variable architecture

Every value in the library flows through this chain, and each tier is
readable from the name alone:

1. **Reference tokens** -- `--md-ref-palette-*`: raw palette steps.
2. **System tokens** -- `--md-sys-*`: M3's semantic roles (color, typescale,
   shape, elevation, motion, state opacities), plus `--md-extended-color-*`
   for the library's added palettes. These carry **M3's own token names**, so
   Material Theme Builder output, a Figma token export and Material Web
   components all theme m3x with no adapter.
2b. **Library globals** -- `--m3-sys-*`: values M3 publishes no token set for,
   so they are m3x's own system tier: the spacing scale `--m3-sys-space-1..8`
   (4/8/12/16/24/32/48/64px), `--m3-sys-density` (0 to -3) and
   `--m3-sys-density-step`, `--m3-sys-stroke-*`, `--m3-sys-z-*`,
   `--m3-sys-opacity-*`, `--m3-sys-icon-size`, `--m3-sys-target-size`,
   `--m3-sys-selection-layer-size`, `--m3-sys-chevron-size` and
   `--m3-sys-elevation-level`. One of them, `--m3-sys-container-color`, is
   deliberately not declared at `:root`: it names the surface a component is
   sitting on, container components (card, dialog, sheet, menu, toolbar, the
   app bars, the nav surfaces, the pickers) set it to their own background,
   and anything that has to paint a hole in itself reads it with the page
   surface as the fallback. The slider's gap around its handle is the case
   that needs it -- painting the page surface there put a wrong-coloured notch
   on every slider that sat on anything else.
3. **Component tokens** -- `--m3-btn-*`, `--m3-card-*`, `--m3-field-*`, ...:
   the public API of each component, each defaulting to a system token.
   **The Bootstrap re-skin consumes these same tier-3 tokens**, so retheming
   a component rethemes both vocabularies.
4. **Private per-instance variables** -- `--_container`, `--_content`,
   `--_state-opacity`: set inside component rules. Variants and states
   re-point these and nothing else. Underscore prefix = not API.

### Where a default lives, and why it matters

A component token's default is emitted **as the fallback of the `var()` that
reads it**, never as a `:root` declaration:

```css
.m3-btn { background-color: var(--m3-btn-container-color, var(--md-sys-color-primary)); }
```

CSS substitutes a `var()` where the declaration it sits in applies. A `:root`
declaration would therefore freeze the whole chain at the root: re-pointing
`--md-sys-color-primary` on a subtree would move the role, but not the button
token that reads it, and the button would keep the page-level colour. With the
default at the point of use the substitution happens on the component itself,
so **every tier above cascades into it** -- and an override of the token on
any ancestor still wins, because a fallback only applies when the token is
unset. Precedence, nearest first:

```css
.card    { --m3-btn-container-color: teal; }  /* 1. the component token wins */
.section { --md-sys-color-primary: teal; }    /* 2. then the system role     */
:root    { --md-seed: teal; }                 /* 3. then the seed            */
```

This is what makes `.m3-island--*`, a `[data-contrast]` subtree and a plain
`--md-sys-color-*` re-point on any wrapper reach the components inside them
rather than only the inherited text. `test/cascade.js` holds it. (Token
islands are an **m3x extension**, not an M3 component: M3 describes theming a
region, and the islands are a set of ready-made ones.)

The same rule applies one tier out. The `--bs-*` colour aliases are re-emitted
on every context that re-points a role -- the islands and `[data-contrast]` --
so Bootstrap's colour utilities follow an island exactly as the M3 vocabulary
does; only the `--bs-*-rgb` triplets cannot, since a raw channel list is not a
`var()` reference. And an island that re-points an accent role re-points that
role's `on-` partner in the same breath: `.m3-island--inverse` moves
`--md-sys-color-primary` to `inverse-primary`, so it moves
`--md-sys-color-on-primary` too, or a filled control inside it keeps a label
mixed for an accent it no longer has.

Each partial keeps its defaults in one `$tokens` map and reads them through a
`v()` function, so a default has a single source however many places read it,
and `dist/m3x.tokens.json` collects them back out of the compiled fallbacks.

### Reading a token name

The prefix and the segment after it say which tier a token belongs to, so a
name is enough to know whether you are touching M3's vocabulary, the library's
globals, or one component:

| Name | Tier | Owner |
|---|---|---|
| `--md-ref-palette-primary40` | reference | M3 |
| `--md-sys-color-primary` | system role | M3 |
| `--m3-sys-space-4` | library global | m3x |
| `--m3-icon-weight` | component | the icon |
| `--m3-icon-btn-size` | component | the icon button |

Before the split the last three shared one namespace: `--m3-icon-size` (a
global) sat beside `--m3-icon-weight` (the icon component) and
`--m3-icon-btn-size` (a different component) with nothing in the name to tell
them apart, and the token export could not group them either. The pre-1.0
global names are still emitted while `$legacy-global-aliases` is on, and the
current token reads the old one, so a project that set `--m3-space-4` on
`:root` keeps working. On part of a page only the new name reaches the
components inside it (the alias resolves once, at `:root`), so set
`--m3-sys-space-4` there and in new code.

Both prefixes are build-time settings. `$prefix` renames the library's own
tiers and its classes; `$sys-prefix` renames the M3 tier, which you only need
if a host application already defines `--md-sys-*` with different values:

```scss
@use "m3x/src" with ($sys-prefix: "acme", $prefix: "ax");
// --acme-sys-color-primary, --ax-sys-space-4, --ax-btn-height, .ax-btn
```

Keep `$sys-prefix` at its default unless you have that collision -- `md` is
M3's own namespace, and it is what Material Theme Builder, a Figma token
export and Material Web components all speak.

Components consume only tiers 3-4 (plus the shared state/focus/motion machinery
in the library's mixins); tier-3 defaults reference tier 2; tier 2 references
tier 1. Tiers chain **by declaration**, never by nested
`var(a, var(b, var(c)))` fallback pyramids (banned: undebuggable, and they hide
the tier structure).

### The composability payoff

```css
.brand-cta { --m3-btn-container-color: var(--md-sys-color-tertiary); }
```

recolors every button inside `.brand-cta` -- **including `.btn` Bootstrap
buttons** -- with no selector wars. Works per instance via `style=""`, per
region via any ancestor, or globally via `:root`. Every height-based
interactive control participates in density:
`height: calc(var(--m3-btn-height) + var(--m3-sys-density) * 4px)`.
(Selection-control glyphs -- checkbox, radio, switch, slider thumb -- are
fixed-size per the M3 spec; their >=48px touch targets stay constant.)

### Button variable API (the canonical example)

Every component partial opens with a comment block documenting its public
variable API; this table is the button's, and the pattern holds for all
components.

| Token | Default | Notes |
|---|---|---|
| `--m3-btn-height` | 40px (2.5rem) | participates in density |
| `--m3-btn-height-xs` | 32px | `.m3-btn--xs` |
| `--m3-btn-height-medium` | 56px | `.m3-btn--medium` |
| `--m3-btn-height-large` | 96px | `.m3-btn--large` |
| `--m3-btn-height-xl` | 136px | `.m3-btn--xl` |
| `--m3-btn-height-small` | 40px | `.m3-btn--small` (M3's small rung — the default height, named) |
| `--m3-btn-height-bootstrap-small` | 32px | `.btn-sm` (Bootstrap's ramp) |
| `--m3-btn-height-bootstrap-large` | 48px | `.btn-lg` (Bootstrap's ramp) |
| `--m3-btn-padding-inline` | `--m3-sys-space-4` (16px) | |
| `--m3-btn-padding-inline-xs` | `--m3-sys-space-3` (12px) | |
| `--m3-btn-padding-inline-medium` | `--m3-sys-space-5` (24px) | |
| `--m3-btn-padding-inline-large` | `--m3-sys-space-7` (48px) | |
| `--m3-btn-padding-inline-xl` | 64px | |
| `--m3-btn-icon-gap` | `--m3-sys-space-2` | |
| `--m3-btn-icon-size` | 20px | leading icon slot |
| `--m3-btn-shape` | `corner-full` | resolved to half the height for the morph |
| `--m3-btn-outline-width` | `--m3-sys-stroke-hairline` | outlined variant |
| `--m3-btn-container-color` | `primary` | filled container |
| `--m3-btn-label-color` | `on-primary` | filled label |
| `--m3-btn-tonal-container-color` | `secondary-container` | |
| `--m3-btn-tonal-label-color` | `on-secondary-container` | |
| `--m3-btn-elevated-container-color` | `surface-container-low` | |
| `--m3-btn-elevated-label-color` | `primary` | |
| `--m3-btn-outlined-label-color` | `primary` | |
| `--m3-btn-outlined-outline-color` | `outline` | |
| `--m3-btn-text-label-color` | `primary` | |

---

## How to override (in recommended order)

1. **Retheme globally**: set `--md-seed` (relative-color browsers) or any
   system token: `:root { --md-sys-color-primary: oklch(0.5 0.1 150); }`.
1b. **Retheme a region**: the same system tokens on any ancestor. Component
   defaults resolve on the component, so a role, a surface, a shape or a
   library global re-pointed on a wrapper reaches everything inside it --
   `.hero { --md-sys-color-primary: oklch(0.5 0.1 150); }` retints the buttons,
   chips and cards in that region, and nests.
2. **Component tokens** per type, per region, or per instance:
   `.sidebar { --m3-card-shape: var(--md-sys-shape-corner-none); }` or
   `<button style="--m3-btn-height: 3rem">`. These beat any system token
   re-pointed above them, at any depth.
3. **`@layer overrides { ... }`** -- the disciplined path for layered setups.
4. **Unlayered CSS always wins** -- your plain stylesheet already outranks
   every m3x layer; no config needed.
5. **Sass `with (...)`** -- `@use "m3x/src" with ($seed: #00695c, $prefix: "md",
   $components: ("button", "card", "text-field"));` for build-time control.
6. **Your `var(--bs-primary)` still works** -- the compat layer redefines every
   `--bs-*` variable on top of M3 tokens, and it lives in a later layer than
   real Bootstrap, so legacy reads resolve to the M3 scheme automatically.

---

## Typography

M3's typescale is fifteen styles across five roles -- `display`, `headline`,
`title`, `body`, `label`, each in `-large` / `-medium` / `-small`. Every one
is five tokens (`-font`, `-size`, `-line-height`, `-weight`, `-tracking`) and
one utility class:

```html
<h1 class="m3-display-small">Inbox</h1>
<p class="m3-body-medium">Twelve unread</p>
```

Sizes and line heights are converted to `rem` at build time, so a page that
sets a root font size scales the whole grid. The font stack is never bundled
or fetched: `--md-ref-typeface-plain` is Roboto if the system has it and
`system-ui` otherwise.

### The emphasized scale

M3 Expressive adds an **emphasized** cut of all fifteen styles: the same
style at the same size and line height, set heavier and re-tracked, for
headlines, selected items and anywhere a focal point is wanted. Styles that
were Regular go to Medium (500); the styles that were already Medium
(`title-medium`, `title-small` and every `label`) go to Bold (700).

```html
<h2 class="m3-headline-medium-emphasized">This month</h2>
<span class="m3-label-large-emphasized">Selected</span>
```

| Role | Baseline weight | Emphasized weight | Emphasized tracking |
|---|---|---|---|
| `display-large` / `-medium` / `-small` | 400 | 500 | normal |
| `headline-large` / `-medium` / `-small` | 400 | 500 | normal |
| `title-large` | 400 | 500 | normal |
| `title-medium` | 500 | 700 | 0.15px |
| `title-small` | 500 | 700 | 0.1px |
| `body-large` | 400 | 500 | 0.15px |
| `body-medium` | 400 | 500 | 0.25px |
| `body-small` | 400 | 500 | 0.4px |
| `label-large` | 500 | 700 | 0.1px |
| `label-medium` / `-small` | 500 | 700 | 0.5px |

Only weight and tracking are the emphasized style's own. Its `-font`,
`-size` and `-line-height` tokens *read* the baseline style's tokens rather
than repeating their values, so re-pointing one moves both:

```css
:root {
  /* Both .m3-display-large and .m3-display-large-emphasized follow. */
  --md-sys-typescale-display-large-size: 3rem;
}
```

An emphasized style is only a heavier cut of one style, not a sixteenth
style, and the alias keeps that true. `test/spec.js` asserts all fifteen
weights and trackings, and that each emphasized style's font, size and line
height come back identical to its baseline.

Reaching for the emphasized cut needs a variable font or the matching static
weights installed; with only one weight available the browser synthesises
the difference, which is legible but not the designed cut.

---

## Elevation

M3 raises a surface on two independent channels, and m3x ships both.

**Shadow.** `--md-sys-elevation-0` through `-5` are the six key/ambient shadow
pairs, each mixed from `--md-sys-color-shadow` at M3's 30% and 15% opacities.
Cards, menus, dialogs and FABs read them; `.m3-elevation-0`...`-5` and
`m3.elevation($level)` apply them directly. `--m3-sys-elevation-level` is a
registered `<integer>` so a component's own level can be animated.

**Tonal.** M3's other channel, and the only consumer of the
`--md-sys-color-surface-tint` role: a surface at level N is the tint
composited over `surface` at an opacity that grows with the level. Compose
computes it as `(4.5 · ln(dp + 1) + 2)%`, and M3's five levels are 1, 3, 6, 8
and 12dp, which is where these come from:

| Level | dp | Tint opacity | Token |
|---|---|---|---|
| 0 | 0 | — (plain `surface`) | |
| 1 | 1 | 5.12% | `--m3-sys-elevation-tint-1` |
| 2 | 3 | 8.24% | `--m3-sys-elevation-tint-2` |
| 3 | 6 | 10.76% | `--m3-sys-elevation-tint-3` |
| 4 | 8 | 11.89% | `--m3-sys-elevation-tint-4` |
| 5 | 12 | 13.54% | `--m3-sys-elevation-tint-5` |

```html
<div class="m3-surface-tint-2">tint only</div>
<div class="m3-elevation-2">shadow only</div>
<div class="m3-elevation-3 m3-surface-tint-3">both</div>
```

The classes stay separate because the channels are: neither one touches the
other's property, so a surface can be raised with a shadow, a tint, or both.
`m3.surface-tint($level)` is the mixin form. The base composited under the
tint is a read-site fallback, so a subtree sitting on a container role can
re-point it once and every tinted surface inside follows:

```css
.sheet { --m3-sys-surface-tint-base: var(--md-sys-color-surface-container-low); }
```

**m3x's own components use the shadow channel and the surface-container
roles, never the tint.** That is current M3: the container roles
(`surface-container-lowest` ... `-highest`) replaced tonal elevation as the
way a component's fill conveys its level, and mixing both would double the
signal. But `surface-tint` is a real role in M3's baseline scheme, and a role
whose one job is never done is a gap, not a simplification — so the channel
exists, documented, for consumers who want it or who need to match a Compose
or Flutter surface. `test/spec.js` asserts the five opacities and the rendered
composite at every level.

**Forced colours.** Windows High Contrast and other forced-colour modes drop
box-shadow and repaint fills to `Canvas`, which would leave a card, menu,
dialog, tooltip, snackbar or picker with no edge at all. Every raised surface
draws a hairline in `CanvasText` there (`m3.surface-outline()`), in every
theme.

**Other themes.** Each theme answers elevation -- and the dark mode where a
shadow on a near-black page does not show -- the way its design system does:
Fluent 2 with its own shadow per component (`$shadow4` cards, `$shadow16`
menus and popovers, `$shadow8` toasts, `$shadow64` dialogs) and doubled
alphas in dark; Carbon with layer colours and one drop shadow for floating
layers (`$shadow` .3 in white, .8 in g100), modals and tiles flat; Bootstrap
with `$box-shadow-sm`, `$box-shadow` and `$box-shadow-lg` (`.shadow-sm`,
`.shadow`, `.shadow-lg`) and the translucent border on dropdowns, modals and
popovers; Apple with lighter elevated backgrounds; Neutral with a hairline
ring and a soft shadow. `test/elevation.js` measures every raised surface
against its page in each theme, light and dark, and under forced colours.

---

## Motion and shape (M3 Expressive)

**Springs.** `--md-sys-motion-spring-{fast,default,slow}-{spatial,effects}`
(+ `-duration`) are the six physics specs of `$motion-scheme` (`expressive`,
the default, or `standard`), each resolved at build time into a CSS `linear()`
curve sampled from the damped-oscillator solution, with the settle time as its
duration. The tokens default to cubic-bezier stand-ins and upgrade under
`@supports (transition-timing-function: linear(0, 1))`. Chevrons, switch
handles, menu entry and the shape morphs ride them; build your own with
`m3.spring-transition((rotate, translate), "fast-spatial")` or the
`$spring-properties` argument of `m3.transition()`.

**Shape morphs.** Buttons and icon buttons take a squarer shape while pressed
(`--m3-btn-shape-pressed`, per size) and when selected (`aria-pressed="true"`
or a checked `.m3-btn-check`: `--m3-btn-shape-selected`); square toggles go
round instead. Connected button groups and the dense toolbar keep their own
geometry. Icon-button tokens mirror these (`--m3-icon-btn-shape-*`). The pill
itself is animatable: `corner-full` is 9999px, which renders as a pill but
cannot interpolate (a spring from 9999px to 8px shows nothing until its last
frames, and its overshoot clamps to square corners), so every morphing control
resolves its shape tokens against half its own height (`min()` with a private
`--_pill-radius`) and the spring runs between real radii, 20px to 8px on a
40px button. A smaller shape token passes through unchanged.

**Pointer gating.** Every hover state in the library sits behind
`@media (hover: hover)`, so a tap on a touch screen never leaves a control
stuck in its hover look. Bootstrap's explicit hover utilities
(`.link-*-hover`, `.table-hover`, `.icon-link-hover`) keep stock semantics.

---

## Motion patterns

The components transition their own properties. M3's **transition patterns**
are the layer above that: how one piece of UI *replaces* another. All four
are here, as classes.

| Pattern | Class | Use it for | Timing |
|---|---|---|---|
| Fade through | `.m3-motion-fade-through` | unrelated content | 300ms; out fades, then in fades while growing from 92% |
| Shared axis | `.m3-motion-shared-x` / `-y` / `-z` | a spatial or hierarchical relationship | 300ms; both travel one axis while cross-fading |
| Fade | `.m3-motion-fade` | something arriving *on top* (a menu, a dialog) | 150ms in from 80%, faster out |
| Container transform | `.m3-container-transform` | one container becoming another | the View Transition API, dressed in M3's motion |

Each has an `-out` twin for the element that is leaving
(`.m3-motion-fade-through-out`, `.m3-motion-shared-x-out`, …), and the shared
axes take `.m3-motion--reverse` so a back navigation runs the way it came.

```html
<section class="m3-motion-shared-x">…</section>                       <!-- forward -->
<section class="m3-motion-shared-x m3-motion--reverse">…</section>    <!-- back -->
<section class="m3-motion-shared-x-out">…</section>                   <!-- leaving -->
```

Put the `-out` class on the outgoing element and remove it from the DOM on
`animationend`.

**One animation, both halves.** Material Motion's cross-fade is a 90ms / 210ms
split: the outgoing element is *gone* before the incoming one starts, so they
never both sit at half opacity. Rather than two animations and a delay, each
pattern is one animation whose keyframes put that split at 30% of the
timeline — so re-pointing `--md-sys-motion-duration-medium2` moves both halves
together and they stay in step. Durations and easings are M3 tokens
throughout; the shared axes' 30px travel is
`--m3-sys-motion-axis-distance`.

Because one animation carries both the fade and the travel, the **transform is
pinned at the split too**: every keyframe holding opacity also holds its
translate or scale. Otherwise the transform interpolates across the whole
timeline while the element is only visible for part of it, and the easing
decides how much of the journey you actually see — on the outgoing half,
`emphasized-accelerate` leaves ~95% of the travel until after the element has
faded out, and a shared axis renders as a plain fade. Pinning spends the whole
distance inside the window where the element can be seen.

`--m3-sys-motion-axis-distance` is spatial, not timing. M3's 30dp is a
phone-scale default; on a wide surface 30px reads as a twitch, so re-point it
on the container the way you would any other token.

That is also how you slow one down. At M3's specified 300ms the patterns are a
few frames apart and hard to tell from one another — which matters when you are
choosing between them, or showing a colleague why fade through is not a fade.
Re-point the duration tokens on any ancestor and every pattern inside it
retimes, ratio intact:

```css
.slow-motion {
  --md-sys-motion-duration-medium2: 1200ms;  /* fade through, shared axis */
  --md-sys-motion-duration-short3: 600ms;    /* fade, in */
  --md-sys-motion-duration-short1: 200ms;    /* fade, out */
}
```

The catalog's transition-pattern demo is exactly this, wired to a segmented
control, and it opens at ⅛× for that reason. Two things there are the demo's
own rather than the library's, both teaching aids: its slowed settings insert a
pause between the halves so they read as two events (M3 specifies no such
pause, and its 1× setting runs without one), and it widens the axis distance
for a 700px-wide stage.

**Container transform** is the one pattern the web already has a mechanism
for, so m3x drives that rather than reimplementing the morph:

```html
<a class="m3-container-transform" style="--m3-sys-view-transition-name: card-7">…</a>
```

A transition name must be unique per element and CSS cannot generate one, so
the class takes it two ways: `--m3-sys-view-transition-name` if the element
sets it (set it *on the element* — it inherits, and two participants sharing
a name is not a transition), and otherwise `view-transition-name: auto`, which
derives one from the element's `id`. Where neither is supported the
declaration is dropped and the element simply doesn't participate.

Put `.m3-view-transition` on `<html>` to run the default root transition on
M3's emphasized easing, or `.m3-view-transition-fade-through` /
`-shared-x` to run a named pattern across it. Cross-*document* transitions
also need `@view-transition { navigation: auto; }`, which changes how
navigation behaves — that's yours to opt into, not the library's.

**Reduced motion.** Every pattern sits inside
`prefers-reduced-motion: no-preference`, keyframes included, so under reduced
motion the element is simply there. `test/spec.js` asserts exactly that, and
`test/morph.js` samples the frames on a page without it.

---

## Shape

M3 does not give each component a radius. It gives the system a set of named
**slots** and assigns every container to one — a card is `medium`, a dialog is
`extra-large`, a button is `full` — so theming shape means re-pointing a
**slot**, and every container sitting on it follows. That is the same
arrangement as Compose's
[`Shapes`](https://developer.android.com/develop/ui/compose/designsystems/material3)
object, whose `extraSmall`…`extraLarge` properties every component reads.

```css
/* Every container on the `medium` slot squares off: cards, small FABs,
   rich tooltips, the search panel, a pressed medium button. Nothing else
   moves. Works on :root or on any ancestor. */
.compact-zone { --md-sys-shape-corner-medium: 4px; }
```

### The slots

| Slot | m3x | M3 |
| --- | --- | --- |
| `none` | 0 | 0 |
| `extra-small` | 4px | 4dp |
| `small` | 8px | 8dp |
| `medium` | 12px | 12dp |
| `large` | 16px | 16dp |
| `large-increased` | 20px | 20dp (Expressive) |
| `extra-large` | 28px | 28dp |
| `extra-large-increased` | 32px | 32dp (Expressive) |
| `extra-extra-large` | 48px | 48dp (Expressive) |
| `full` | 9999px | 50% |

### The assignment

Which container sits on which slot. `test/shape.js` asserts every row against
what a browser computes, so a component cannot drift off its slot silently.

| Slot | Containers |
| --- | --- |
| `extra-small` | menu, snackbar, plain tooltip, colour palette, filled field (top corners), split-button seam, dense-toolbar control |
| `small` | chip, disclosure summary, time-picker field and period, pressed button, connected-group inner corner |
| `medium` | **card**, small FAB, rich tooltip, search panel, selected button, pressed medium button |
| `large` | **FAB**, navigation drawer (trailing corners), docked toolbar (top corners), date picker, pane, pressed large button |
| `extra-large` | **dialog**, bottom sheet (top corners), carousel item, large FAB, time picker, selected large button |
| `full` | **button**, icon button, badge, segmented button, search bar, toolbar, FAB menu item, date-picker day, loading indicator |

Each container also exposes its own token (`--m3-card-shape`,
`--m3-dialog-shape`, …) whose *default* is its slot, so you can move one
container off the shared slot without touching the slot itself. Precedence is
nearest-first: the container's own token, then the slot, then the scale.

```css
.m3-card { --m3-card-shape: var(--md-sys-shape-corner-large); }  /* just cards */
```

The morph targets are slot assignments too: a pressed button takes `small`, a
selected one `medium`, and each size rung shifts both up the scale
(`--m3-btn-shape-pressed-medium` → `medium`, `-large` → `large`). So flattening
the whole scale flattens the morph with it — see the emphasis channel below.

### The shape library

M3 Expressive publishes a second, unrelated shape system: **35 named
decorative shapes** — cookie, clover, burst, flower, pixel-circle, heart —
for avatars, media frames, badges and empty states. The scale rounds a
container's *corners*; the library replaces its *outline*.

```html
<img class="m3-shape-cookie-9" src="avatar.jpg" alt="Ada" width="64" height="64">
<div class="m3-shape-heart" style="width: 48px; height: 48px; background: var(--md-sys-color-primary)"></div>
```

```scss
.avatar { @include m3.material-shape("clover-4"); }
```

| | |
|---|---|
| circle, square, slanted, arch, fan, arrow, semi-circle, oval, pill | triangle, diamond, clam-shell, pentagon, gem |
| sunny, very-sunny, cookie-4/6/7/9/12 | ghostish, clover-4, clover-8 |
| burst, soft-burst, boom, soft-boom | flower, puffy, puffy-diamond |
| pixel-circle, pixel-triangle | bun, heart |

**How they get here.** M3 defines these as *rounded polygons* — a vertex list
plus a per-vertex corner radius — in androidx's `MaterialShapes.kt`, not as
paths. `scripts/shapes.js` is a port of that: it builds each shape's vertex
list exactly as Compose does, rounds every corner with the arc its radius
asks for, walks the outline at a constant arc length, and writes 56 samples
out as percentages. `npm run shapes` regenerates
`src/themes/material/_shape-library.scss`,
and `npm run build` runs it first.

Percentages, not `path()`: `clip-path: path()` takes absolute user units, so
a shape written that way would not scale with the box it clips. `polygon()`
scales, works everywhere `clip-path` does, and at 56 samples a rounded corner
is indistinguishable from its arc at UI sizes.

**One thing is not ported.** `CornerRounding` has a *smoothing* parameter that
blends the ends of each arc further along its edges; nine of the 35 ask for
it. Without it those corners are plain circular arcs rather than M3's
slightly softer transition — visible under magnification, not at UI sizes.
The alternative was leaving nine shapes out.

The library is the largest single block of CSS m3x emits (~26KB minified,
about 3% of the bundle). `$enable-shape-library: false` drops the lot.

`.m3-shape-<name>` (the library, a `clip-path`) and `.m3-shape-<slot>` (the
scale, a `border-radius`) share a prefix because M3 calls both of them shape.
The slot names — `none`, `extra-small`, `small`, `medium`, `large`,
`extra-large`, `full` — are all distinct from the 35 shape names, so nothing
collides.

### Corner family (`rounded` / `cut`)

M3's second shape axis: the slot says how *big* a corner is, the corner family
says how it is *drawn*. Material's spec has two,
[`rounded` and `cut`](https://github.com/material-components/material-components-android/blob/master/docs/theming/Shape.md)
(Android exposes them as `shapeCornerFamily`, with per-corner overrides). CSS
now has the property for it, so `--m3-sys-corner-shape` carries the
[`corner-shape`](https://drafts.csswg.org/css-borders-4/#corner-shaping)
keyword and the box-ownership rule applies it to every piece of chrome — which
also means a host stylesheet cannot re-cut the library's corners.

```css
:root { --m3-sys-corner-shape: bevel; }   /* M3's cut family */
.callout { --m3-sys-corner-shape: bevel; } /* or on one subtree */
```

`round` is the rounded family, `bevel` the cut one; CSS also offers `notch`,
`scoop` and `squircle`, which are not M3 values. The declaration sits behind
`@supports (corner-shape: bevel)`, and since the radii are the same radii, an
unsupported browser simply draws M3's rounded corners — the fallback needs no
second code path.

Controls that are round **by identity** rather than by corner treatment — a
radio, a switch handle, a spinner, a progress circle, a badge dot, an avatar,
a palette swatch, a carousel dot, the loading indicator, the slider — pin
themselves to `round` and take their radius from `--m3-sys-shape-pill`, which
the scale does not reach. Squaring those does not restyle them, it breaks them:
a square radio is indistinguishable from a checkbox, so single choice stops
reading as single choice. A bevel on a radius that is half the box would turn
a circle into a diamond for the same reason.

### The emphasis channel

**An m3x extension, not an M3 token set.** M3 publishes no colour channel for
this; the three tokens below are the library's own answer to a problem M3's
shape system creates when a project flattens the scale, and they are unset by
default so a stock build is exactly M3.

Corner geometry and interaction feedback come out of the same budget. M3
signals a press and a selection by *morphing* the corner — a 40px pill's 20px
radius drops to 8px pressed and settles at 12px selected — so the signal is
the *difference between two radii*. Flatten the scale and it is gone: a square
button cannot press squarer, and a selected one is indistinguishable from an
unselected one. `test/shape.js` asserts exactly that, so the problem is
documented rather than latent.

Three tokens move the signal to colour instead. All are **unset** by default,
so every read site falls back to the M3 value and the default build is
unchanged:

| Token | Default (unset) | Suggested |
| --- | --- | --- |
| `--m3-sys-emphasis-pressed-state-layer-opacity` | M3's pressed 10% | 16% |
| `--m3-sys-emphasis-selected-state-layer-opacity` | `state-none` (0%) | 12% |
| `--m3-sys-emphasis-selected-container-color` | the control's own content colour | any colour to tint toward |

```css
/* squared off, and still legible */
.brutalist {
  --md-sys-shape-corner-medium: 0px;
  --md-sys-shape-corner-full: 0px;
  --m3-sys-emphasis-pressed-state-layer-opacity: 16%;
  --m3-sys-emphasis-selected-state-layer-opacity: 12%;
}
```

The selected half is a persistent tint composited *under* the interaction
state layer, so hover, focus and press still read on a control already
carrying it. It tints toward the *content* colour rather than swapping the
container role, because that colour already contrasts with whatever container
the variant has: one rule works on `primary` and on `transparent` alike, and
it cannot lose a specificity fight with a variant modifier the way a container
swap would. The channel applies where shape *was* the signal — `.m3-btn`,
`.m3-icon-btn` and the split button's action; components that already swap a
container on selection (chips, segmented buttons, tabs, nav destinations, the
dense toolbar's toggles) are colour-forward already and are left alone.

---

## Icons (Material Symbols)

`.m3-icon` is the contract for Google's Material Symbols variable fonts:
`<span class="m3-icon" aria-hidden="true">favorite</span>`, the glyph named
by its ligature. The library bundles no icon font. Load one yourself, subset
to the names you use and with `display=block`, so nothing paints until the
glyphs are there:

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=favorite,home,send&display=block">
```

`icon_names` is alphabetical and comma-separated; the unsubsetted font is
about 4 MB, a handful of icons under 10 KB, which is the difference between
icons that are simply there and icons that pop in seconds after the page.
Rounded and Sharp work the same way with `--m3-icon-font: "Material Symbols
Rounded"`.

- **Sizing.** An icon is a `1em` square at its `font-size`. Every component
  that sizes an `svg` child (`.m3-btn`, `.m3-icon-btn`, `.m3-fab`, the
  navigation items, the FAB menu) sizes `> .m3-icon` identically and sets
  the `opsz` axis to the rendered pixel size: button icons at the axis
  minimum of 20, XL icon buttons at 40, a large FAB at 36.
- **Fill on select.** `--m3-icon-fill` is a registered `<number>` that
  selected controls set to 1 (`aria-pressed`, a checked `.m3-btn-check`,
  `aria-current` navigation, active tabs, selected chips and segments); the
  FILL axis interpolates over the short standard transition, so an outlined
  symbol fills in place. `.m3-icon--filled` sets it directly.
- **Weight, grade, optical size.** `--m3-icon-weight` (100 to 700),
  `--m3-icon-grade` (-25 to 200) and `--m3-icon-optical-size` (20 to 48) are
  the other axes, all inherited, all settable per island or per icon.
- **Missing font.** A symbol is text, so without its font it would render
  as a word clipped to the icon box. `.m3-icon` therefore lists an embedded
  blank face after `--m3-icon-font`: 332 bytes of woff2 in which a-z, 0-9,
  underscore and space map to an empty, zero-advance glyph. While the font
  loads `font-display: block` keeps the text invisible, after the block
  period the blank face takes over, and a font that never arrives leaves an
  empty box rather than "notif". `$icon-blank-fallback: false` drops the
  face when the font is guaranteed.
- **Color.** An icon has no color of its own; it is the `currentColor` of
  the control around it.
- **Direction.** A symbol is drawn one way and keeps it in right-to-left
  text. Mark a directional one -- back and forward arrows, a chevron that
  leads on, undo and redo -- with `.m3-icon--mirror`, and it is flipped on
  the inline axis under `:dir(rtl)` (Material's bidirectionality guidance:
  icons that show direction mirror, icons that depict a real object do
  not). The modifier works on an inline `<svg>` too:
  `<span class="m3-icon m3-icon--mirror">arrow_back</span>`. The date
  picker's previous/next arrows are mirrored by the component; a list's
  trailing chevron and a top app bar's back button are yours to mark.

---

## State system

No hardcoded rgba state colors exist anywhere. M3 state layers and disabled
treatments are expressed exclusively as `color-mix()` **in sRGB** (matching
M3's alpha compositing; `oklab`/`oklch` interpolation is reserved for
decorative gradients):

```css
background-color: color-mix(in srgb, var(--_state-color) var(--_state-opacity), var(--_container));
```

State-layer opacities are tokens (hover 8%, focus 10%, pressed 10%, dragged
16%); disabled content is `on-surface` at 38%, containers at 12%. Focus is
`:focus-visible` everywhere: a 3px indicator with 2px offset, both tokenized
(`--md-sys-state-focus-indicator-*`), drawn around the component's shape.

Selection controls follow the spec's own geometry rather than the generic
pattern: checkbox and radio paint a 40dp circular state layer inside the 48dp
touch target (on-surface unselected, primary selected, the two swapping when
pressed) and their focus indicator is the ring 2dp outside that circle, not a
box around the glyph; the switch paints its 40dp layer centered on the handle,
which grows to 28dp while pressed; a selected segmented button shows the check
icon. Check marks (checkbox, filter chip, segmented button) are drawn at the
Material Symbols glyph proportions and optically centered.

---

## Spec conformance

The token tiers carry M3's published values: the full typescale (baseline and
emphasized), the five elevation shadow pairs and the tonal-elevation tint
opacities, the shape scale from `none` through
`extra-extra-large` (48px) plus `full`, state-layer and disabled opacities,
the easing curves and duration ramp, the Expressive spring physics, and the
color-role tone assignments in light and dark. `test/spec.js` asserts them
against what a browser computes, so a value cannot drift without a test
edit.

Components follow M3 Expressive where the two generations differ. The size
ramp is the clearest case: `.m3-btn`, `.m3-icon-btn` and `.m3-split-button`
all carry the same five rungs.

| Size | Height | Inline padding | Icon | Label |
|---|---|---|---|---|
| `--xs` | 32px | 12px | 20px | label-large |
| (default) | 40px | 16px | 20px | label-large |
| `--medium` | 56px | 24px | 24px | title-medium |
| `--large` | 96px | 48px | 32px | headline-small |
| `--xl` | 136px | 64px | 40px | headline-large |

Two deliberate departures, both in service of the Bootstrap surface rather
than in disagreement with M3:

- **Bootstrap's size ramp is kept alongside M3's.** `.btn-sm` (32px) and
  `.btn-lg` (48px) render at Bootstrap's metrics, not M3's, so re-skinning an
  existing Bootstrap page does not re-flow it. They read
  `--m3-btn-height-bootstrap-small` / `-bootstrap-large`, tokens of their own,
  so Bootstrap's ramp and M3's never share a rung. M3's own ramp is the table
  above.

  `--small` on any of the three button families is M3's 40px rung, not
  Bootstrap's 32px. It carries the same metrics as the default — M3's default
  button *is* the small one — but the rung needs a name, or `--xs` and
  `--small` render identically and the ramp reads as four sizes, not five.
- **Spacing and the other globals are library extensions.** M3 publishes no
  token set for spacing, density, stroke widths or z-index, so those are
  m3x's own, under `--m3-sys-*` rather than mixed in with the per-component
  tier.

Where a component's anatomy needs an element M3 draws but HTML does not
provide, it is drawn with a pseudo-element rather than asked of the consumer:
the linear progress track and its stop indicator, the filter chip's leading
check, the tab active indicator, and the selection controls' state layers all
come for free from the documented markup.

Where M3 has revised a value and the older one is still widely seen in the
wild, m3x follows the current spec and keeps the value in a token, so a
project that wants the older look overrides one line:

| Component | Current M3 | Token to re-point |
|---|---|---|
| Linear / circular progress track | `secondary-container` (m3x shipped `surface-container-highest`) | `--m3-progress-track-color` |
| Progress active-to-track gap | 4px linear, 6deg circular | `--m3-progress-gap`, `--m3-progress-circle-gap` |
| List subheader | `on-surface-variant` | `--m3-list-subheader-color` |
| List leading video frame | 114x64 (16:9) | `--m3-list-item-video-width` / `-height` |
| Rich tooltip padding | 16px | `--m3-tooltip-rich-padding` |
| Collapsed navigation rail | 96px (80px pre-Expressive) | `--m3-rail-width` |
| Rail vertical rhythm | 44px above the first destination and 0 below, 4px between them, 64px per destination | `--m3-rail-top-space`, `--m3-rail-item-gap`, `--m3-rail-item-height` |
| Rail active label | `secondary` (m3x shipped `on-surface`) | `--m3-rail-active-label-color` |

The progress gap closes on its own at value 0 and on indeterminate tracks,
so the ring and the bar stay unbroken where there is no active indicator to
gap from.

---

## Bootstrap interop

Enabled by default (`$enable-bootstrap-compat`, `$enable-bootstrap-reskin`).
Three pieces:

- **Variable remap (9a).** `var(--bs-primary)`, `--bs-body-bg`,
  `--bs-border-radius`, `--bs-box-shadow`, the `-bg-subtle`/`-border-subtle`/
  `-text-emphasis` families, and friends all resolve to M3 tokens. The
  `--bs-*-rgb` triplets are the **one** place scheme values are duplicated
  (light on `:root`, dark under `[data-theme="dark"]`/`[data-bs-theme="dark"]`
  and a `prefers-color-scheme` block), because `light-dark()` returns a color,
  not a channel list.
- **Theme colours keep their colour in both schemes**, as Bootstrap 5.3's
  do: `.bg-*` backgrounds, and `--bs-light` / `--bs-dark` with everything
  drawn from them (`.btn-light`, `.text-bg-dark`, their triplets), hold the
  theme's light-scheme colour in the dark scheme too, so
  `<nav class="navbar bg-dark" data-bs-theme="dark">` is a dark bar on a
  light page and on a dark one, and `data-bs-theme` picks the text on it.
  The deprecated `.navbar-dark` is the same switch as
  `.navbar[data-bs-theme="dark"]` (and `.navbar-light` the light one), and
  `.dropdown-menu-dark` as `data-bs-theme="dark"` on the menu. An
  accent `.bg-*` is a coloured surface: muted text and the focus ring on it
  take its text colour. Text and border utilities (`.text-primary`) follow
  the scheme, so they stay readable on its surface.
- **Component re-skin (9b).** Every Bootstrap 5.3 component renders in M3
  visuals from the same mixins as the `.m3-*` classes (see the table below).
  The re-skin styles Bootstrap's existing class + state contract and never
  alters markup expectations.
- **Grid (on by default, `$enable-bootstrap-grid`).** Containers
  (`.container`, `-fluid`, `-{sm..xxl}`), the `.row`/`.col-*` flex grid with
  the `--bs-gutter-x/y` contract, `.row-cols-*`, offsets, orders, `.g-*`
  gutters, and the CSS-grid opt-in (`.grid`, `.g-col-*`, `.g-start-*`), all
  responsive across `$grid-breakpoints` (576/768/992/1200/1400px) and driven
  by the spacing scale. Emitted in the `bootstrap-compat` layer.
- **Utility API (on by default, `$enable-bootstrap-utilities`).** The full
  Bootstrap 5.3 utility set generated from tokens: spacing, gap, display
  (incl. print), flex, float, object-fit, order, and text-alignment with
  responsive variants; plus align, opacity, overflow, shadow, focus-ring,
  position, border, sizing, font, text, color, link, background,
  interaction, rounded, visibility, and z-index utilities. Emitted in the
  `utilities` layer so they beat every component layer. Two deliberate
  differences from Bootstrap: no `!important` unless importance parity is on (utilities beat all library
  layers but never your own unlayered CSS -- that is the layer contract),
  and the `--bs-text-opacity`/`--bs-bg-opacity`/`--bs-border-opacity`/
  `--bs-link-opacity` contracts are honored through `color-mix()` instead of
  `rgba(var(--bs-*-rgb))`.
- **Helpers + content classes (on by default, `$enable-bootstrap-helpers`).**
  `.visually-hidden(-focusable)`, `.stretched-link`, `.ratio-*`,
  `.fixed-*`/`.sticky-*`, `.vstack`/`.hstack`, `.vr`, `.clearfix`,
  `.icon-link`, and the type/content classes (`.lead`, `.display-*`,
  `.blockquote(-footer)`, `.mark`, `.small`, `.initialism`,
  `.list-unstyled`/`.list-inline`, `.img-fluid`/`.img-thumbnail`,
  `.figure*`). Reboot-level element defaults (lists, `blockquote`, `mark`,
  `sub`/`sup`, `abbr`, `kbd`, `pre`, `fieldset`/`legend`, `[hidden]`) live in
  the `base` layer.

Together these cover what a typical Bootstrap app consumes from
`bootstrap.css`; the components table below lists what still needs
Bootstrap's *JavaScript*. Sizes are in the *Themes* table: turn off the
grid, utilities, or helpers flags to trim a build, or use a theme's core
build (`dist/<name>.core.css`), which leaves the whole Bootstrap layer out.

### Running alongside real Bootstrap (optional)

You do not need `bootstrap.css` at all. If you keep it during a migration
(for example for a Bootstrap plugin's own styles), import it into the
reserved layer so every m3x layer beats it:

```css
@layer reset, bootstrap, tokens, bootstrap-compat, base, components, utilities, overrides;
@import url("bootstrap.min.css") layer(bootstrap);
@import url("m3x.css");
```

Everything m3x defines beats the `bootstrap` layer, and because every
component owns its resting box (see *Box ownership*), a Bootstrap theme in
that layer cannot leak spacing, borders, typography or effects into
components. Stock Bootstrap's own `!important` declarations (its utilities,
helpers and responsive navbar/offcanvas rules) are `var(--bs-*)`-driven almost
without exception, and m3x defines those variables, so they compute to M3
values too. The exceptions are covered by **importance parity**: the handful
with literal values (`.text-bg-*` forces `#fff`/`#000` text, `.link-*:hover`
a shaded hex), and the colour utilities stock drives through
`RGBA(var(--bs-*-rgb))` -- a raw channel list cannot be a `var()` reference,
so those triplets are build-time literals that stay on the page palette inside
a token island or a `[data-contrast]` subtree, where `--bs-primary` itself
re-resolves and m3x's own utilities follow:

```scss
@use "m3x/src" with ($enable-bootstrap-important-parity: true);
```

This re-emits exactly those declarations, with m3x's values and `!important`,
into the `reset` layer. `reset` is the only layer ordered before `bootstrap`,
and among important declarations the *earlier* layer wins, so m3x's values
prevail -- and consumers face precisely the importance they already faced
with stock Bootstrap, nothing more. Off (the default), m3x ships no
`!important` beyond `[hidden]`.

With the flag on, the parity audit -- every component, re-skinned class,
utility and helper in the audit page, light and dark scheme -- computes
identically with and without `bootstrap.css` in the reserved layer: 0
differing declarations. Off, the differences are the `.text-bg-*` text colors
and, inside an island or a forced-contrast subtree, stock's triplet-driven
colour utilities. (Bootstrap's `--bs-*-rgb` triplets are build-time sRGB
renderings of the OKLCH tokens; where a stock important utility reads one on
an unre-pointed page, the color can differ from the token by up to 5/255 per
channel in the dark scheme, below visual threshold.)

Two details make the "with or without" invariant hold:

- Bootstrap's reboot applies to every element, while m3x's `base` layer only
  styles *unclassed* ones (so it can never beat a compat component). The
  compat layer therefore opens with zero-specificity reboot rules for
  **classed** elements (`:where(p[class]) { margin-block: 0 1rem }`, link
  color on classed anchors, heading sizes, ...), which every component rule
  overrides -- exactly the cascade a page sees with stock Bootstrap present.
- The utility API follows Bootstrap's contract where stock forces a literal:
  `.fs-*` uses Bootstrap's fluid sizes, `.float-*` is physical, `.z-*` is
  numeric, helpers own every property stock sets on the same class.

What can still reach a component is a host's **own** `!important` in the
`bootstrap` layer (or unlayered). Strip importance from that theme at build
time (`bootstrap.css` itself stays untouched), extend the parity block, or
isolate with Shadow DOM. Blanket `!important` inside m3x would not help:
`bootstrap` precedes every m3x layer, so a theme's important declaration
beats an m3x important declaration regardless, while m3x's would beat every
normal declaration you write.

### Migration zones

Re-skin a legacy page region by region instead of all at once:

```scss
@use "m3x/src" with ($bootstrap-reskin-scope: "[data-m3]");
```

```html
<section data-m3>  <!-- Bootstrap markup here renders in M3 -->
```

The 9b re-skin is wrapped in `@scope ([data-m3])`; outside those zones, legacy
Bootstrap CSS (in the `bootstrap` layer) keeps rendering. Note the variable
remap (9a) stays global by design so `var(--bs-*)` reads are consistent.

### Interop table

"JS needed" means Bootstrap's own `bootstrap.bundle.js` (or your replacement)
still drives *behavior*; visuals never need it. Components marked "native"
have an M3 counterpart that needs no JS at all.

| Bootstrap component | M3 counterpart | JS needed for behavior? | Migration note |
|---|---|---|---|
| `.accordion` (+ `.collapse`/`.collapsing`) | -- (styled natively from tokens) | Yes (collapse) | Or migrate to `<details>`/native patterns at your own pace |
| `.alert` | -- (container-role styling) | No (dismiss needs JS) | `alert-*` maps to `*-container` roles |
| `.badge` | `.m3-badge` | No | `.text-bg-*` re-points the badge tokens |
| `.breadcrumb` | -- (styled natively) | No | `--bs-breadcrumb-divider` still respected |
| `.btn`, `.btn-*`, `.btn-outline-*` | `.m3-btn` + variants | No | `primary`->filled, `secondary`->tonal, others re-point filled |
| `.btn-group`, `.btn-check` | `.m3-button-group--connected`, `.m3-btn-check` | No | horizontal groups render as connected button groups (checked member = primary); `.btn-group-vertical` stacks |
| `.btn-close` | `.m3-icon-btn` (CSS-drawn cross) | No | |
| `.card` + parts | `.m3-card--outlined` + parts | No | `.card-body` acts as the donut slot |
| `.carousel` | `.m3-carousel` (scroll-snap) | Yes (autoplay/controls) | M3 counterpart needs no JS at all. `.carousel-dark` (dark controls, for light slides) puts the carousel in the light scheme |
| `.dropdown-menu`/`.dropdown-item` | `.m3-menu`/`.m3-menu__item` | Yes (open/position) | M3 menu uses the Popover API, no JS. `.dropdown-menu-dark` is the theme's own menu in its dark scheme, as `data-bs-theme="dark"` on it is |
| `.btn-group` > `.btn` + `.dropdown-toggle-split` | `.m3-split-button` | Yes (dropdown) | the pair renders as the M3 split button; Bootstrap's `aria-expanded` on the toggle drives the open morph |
| `.list-group` | `.m3-list`/`.m3-list-item` | No | `.active` maps to the selected state |
| `.modal` + parts | `.m3-dialog` on `<dialog>` | Yes (open/close) | native `<dialog>.showModal()` replaces it in one line |
| `.navbar` + `.navbar-toggler` | `.m3-top-app-bar` | Yes (collapse toggling) | toggler icon is CSS-drawn |
| `.nav-tabs` / `.nav-pills` | `.m3-tabs` / pills | Yes (pane switching) | M3 tabs also work on real radio inputs, no JS |
| `.offcanvas` | `.m3-sheet--bottom/--side` on `<dialog>` | Yes | native dialog variant needs no JS |
| `.pagination` (+ `-sm` / `-lg`) | -- (state-layered page links) | No | sizes in `--bs-pagination-size`, `-size-sm` and `-size-lg` |
| `.placeholder` (+ glow/wave) | -- (styled natively) | No | sizes (`.placeholder-lg` etc.) intentionally not shipped |
| `.popover` | `.m3-tooltip--rich` | Yes (trigger/position) | arrows are dropped (M3 has none) |
| `.tooltip` | `.m3-tooltip` | Yes (trigger/position) | CSS-only anchor pattern available |
| `.progress`/`.progress-bar` | `.m3-progress` | No | not the same box: `.progress` keeps Bootstrap's 1rem bar and its centred label (`--m3-progress-bootstrap-*`), `.m3-progress` is M3's 4px indicator with the stop dot and gap. Colour and shape are M3's in both. Inline `width` and `--m3-progress-value` both work |
| `.spinner-border`/`.spinner-grow` | `.m3-spinner` | No | |
| `.toast` | `.m3-snackbar` | Yes (show/hide timing) | |
| `.table` + variants | -- (styled natively) | No | striped/hover ride the state-layer opacities |
| `.form-control` | `.m3-field` (filled) | No | |
| `.form-select` | `.m3-select` | No | |
| `.form-check` / `.form-switch` | `.m3-checkbox`/`.m3-radio`/`.m3-switch` | No | |
| `.form-range` | `.m3-slider` | No | |
| `.input-group` (+ `-sm` / `-lg`) | -- (field-aware joining) | No | the field sets the height; a button stretches to it |
| `.form-floating` | `.m3-field` floating label | No | identical markup shape (input then label); the anatomy slots are m3x-only |
| validation (`.is-invalid`/`.was-validated`) | `:user-invalid` | No | **pixel-identical error treatment by construction** |

| grid (`.container`, `.row`, `.col-*`, `.g-*`, `.grid`) | -- (token-driven, same contract) | No | responsive across `$grid-breakpoints` |
| utilities (`.d-*`, `.m-*`, `.text-*`, `.bg-*`, `.rounded-*`, ...) | -- (generated from tokens) | No | no `!important`; opacity contracts via `color-mix()` |
| helpers (`.visually-hidden`, `.stretched-link`, `.ratio`, `.sticky-top`, ...) | -- | No | in the `utilities` layer |
| `.text-black-50`, `.text-white-50` | -- | No | not shipped: a fixed colour that no theme or scheme can re-point. Use `.text-body-secondary`, or `.text-body` with `.text-opacity-50` |
| content (`.lead`, `.display-*`, `.h1`-`.h6`, `.blockquote`, `.img-fluid`, ...) | typescale utilities | No | |
| `.btn-toolbar` | `.m3-toolbar` / `.m3-toolbar--dense` | No | `.btn-toolbar` stays a wrapping flex row; drop Bootstrap groups, selects, and buttons into a dense m3x bar and they compact through its tokens |

**Additive M3 components with no Bootstrap ancestor:** icon buttons, FABs,
segmented buttons, chips, navigation bar / rail / drawer, bottom app bar,
search bar, sliders beyond `form-range` styling, snackbar (as a class), date/
time fields, dividers.

**m3x extensions, in neither Bootstrap nor M3:** token islands
(`.m3-island--*`), the colour palette popover (`.m3-color-palette`), the
disclosure (`details.m3-disclosure`), the dense editor toolbar
(`.m3-toolbar--dense`), the emphasis channel (`--m3-sys-emphasis-*`), and the
library globals M3 publishes no token set for -- spacing, density, stroke
widths, z-index. All are built from M3's tokens and follow its state and
shape system; none is an M3 component.

---

## The cascade-layer contract

The **first statement** of the compiled CSS is exactly:

```css
@layer reset, bootstrap, tokens, bootstrap-compat, base, components, utilities, overrides;
```

1. `reset` -- minimal modern reset (box-sizing, margin zeroing, media defaults,
   `:focus-visible` groundwork). Nothing opinionated.
2. `bootstrap` -- **reserved and left empty by the library.** Consumers who
   still ship real Bootstrap import it here so every later layer beats it:

   ```css
   @layer reset, bootstrap, tokens, bootstrap-compat, base, components, utilities, overrides;
   @import url("bootstrap.min.css") layer(bootstrap);
   @import url("m3x.css");
   ```

3. `tokens` -- all `@property` registrations and every tier-1/2/3 custom
   property (M3 system tokens, palettes, component tokens, motion, shape,
   spacing, elevation, state opacities).
4. `bootstrap-compat` -- remaps `--bs-*` variables onto M3 tokens and emits the
   full Bootstrap component re-skin. Compiled only when enabled. Sits **after**
   `bootstrap` so its definitions win. Split into `own` and `rules` sub-layers
   (see *Box ownership* below).
5. `base` -- element defaults: body typography, headings on the M3 typescale,
   links, `::selection`, scrollbar color, `accent-color`. Element rules
   target *unclassed* elements (`h2:where(:not([class]))`, ...) at zero added
   specificity, so class-carrying markup in the earlier `bootstrap-compat`
   layer keeps control of its own typography and link styling.
6. `components` -- the full M3 catalog (`own` + `rules` sub-layers).
7. `utilities` -- typescale classes (baseline and emphasized),
   color/surface/shape/elevation utilities, M3's transition patterns,
   token-island context classes, the Bootstrap utility API and helpers
   (`own` + `rules` sub-layers).
8. `overrides` -- **declared, always empty, owned by downstream consumers.**
   The library never writes into it.

### Consumer escape hatches (in precedence order)

- **(a) Unlayered CSS wins, zero config.** Per the cascade spec, anything you
  write *outside* any layer beats **all** library layers. Your existing
  stylesheet already overrides m3x.
- **(b) `@layer overrides { ... }`** is the disciplined path if you run your
  own layered architecture -- it is the last library-declared layer, so it
  beats everything the library ships while staying inside the layer system.

**`@scope` and the contract:** scoping proximity ranks *below* both layers and
specificity in the cascade. `@scope` blocks (always authored inside their
proper layer) can never leapfrog the layer order or defeat your `overrides` /
unlayered styles.

Advanced consumers who manage the layer order themselves can suppress the
library's order statement with `$emit-layer-statement: false`.

### Box ownership

Every piece of component chrome -- a button, a card container, a list item's
headline, a switch's handle, a touch target -- owns its **complete resting
box**: every property a stylesheet can visibly set. Nothing about a
component's resting look is left to the UA stylesheet or to whatever the host
page declares in a lower layer (a reset, a legacy theme, stock Bootstrap in
the reserved layer). The contract splits by inheritance:

- **Non-inherited properties are reset** to their neutral value: position and
  insets, z-index, float, sizes and min/max sizes, margin, padding, overflow,
  flex and grid item properties, gap, columns, aspect-ratio, border, radius,
  border-image, outline, background (every longhand), shadow, opacity,
  transforms, filters, clip-path, mask, blend mode, isolation, will-change,
  contain, animation, transition, appearance, resize, object-fit/position,
  user-select, touch-action, text decoration, text-overflow, vertical-align.
- **Inherited text properties are neutral on chrome.** Chrome text never
  inherits the page's italics, small caps, transforms, shadows, indents,
  spacing, hyphenation or list markers; the face itself is owned by the
  typescale wherever chrome carries text.
- **The rest is inherited on purpose, explicitly:** color, cursor, visibility,
  pointer-events, caret and accent color, color-scheme, image-rendering. A
  part follows its component root, the root follows the page, and a host
  rule aimed at the element itself has no effect.
- **Generated content is owned too.** `::before`/`::after` of every chrome
  element reset to `content: none`; the marks, chevrons, dividers and touch
  targets m3x draws set `content` after that and explicitly inherit font,
  color and cursor, so a host `*::after` rule cannot repaint them.
- **`display` is stated by every chrome rule** (it is the one visual
  property with no neutral value).

Two consequences worth knowing:

- **Density is the only vertical authority.** Controls set `padding-block: 0`
  and take their height from `calc(token + var(--m3-sys-density) * 4px)`. A host
  rule such as `.btn { padding: 6px 12px }` in the `bootstrap` layer changes
  nothing; padding is horizontal only.
- **Content regions inherit on purpose.** Slots and bodies (`.m3-card__slot`,
  `.card-body`, `.m3-list-item__slot`, `.offcanvas-body`, ...) reset their
  non-inherited box and re-inherit everything else, so the typography of
  *your* content inside them stays yours.

Not chrome, and deliberately not owned beyond what they set: wrappers placed
on your own elements (`.m3-badge-anchor`, `.m3-tooltip-anchor`) and layout
scaffolding (`.container*`, `.row`, `.col*`).

Mechanically, each layer that carries chrome (`bootstrap-compat`,
`components`, `utilities`) is split into two sub-layers:

```css
@layer components {
  @layer own, rules;
  @layer rules { /* every component rule */ }
  @layer own   {
    .m3-btn, .m3-card, .m3-list-item__headline, ... { /* one shared reset */ }
    .m3-btn::before, .m3-btn::after, ... { content: none; /* ... */ }
  }
}
```

`rules` beats `own` regardless of specificity or source order, so the reset can
never clobber a library rule, and it costs one rule per layer instead of one
per component. Rules you write directly into `@layer components { }` beat both
sub-layers (a layer's own declarations rank above its sub-layers); unlayered
CSS and `overrides` beat everything, as before.

This is verified by a differential audit in headless Chromium: every
component, every re-skinned Bootstrap class, and open dialogs, sheets and
popovers are rendered once cleanly and once under a hostile host -- a
universal `*, *::before, *::after` rule that sets a visibly wrong value for
every property in the contract (`display`, `content` and the
inherited-by-design properties are aimed at leaf chrome so legitimate
inheritance is never confused with a leak), plus stock Bootstrap 5.3, both in
the `bootstrap` layer. Over a thousand elements (1,073 at 1.3.0), 0 leaked
declarations.

---

## Browser support

The support **floor is `@layer`** (Chrome/Edge 99, Firefox 97, Safari 15.4 --
Baseline 2022). `@layer` is an unknown at-rule to anything older and cannot be
cheaply polyfilled, so it defines the floor. Above the floor, features tier up
via `@supports`:

| Capability | Gate | Without it |
|---|---|---|
| Static sRGB scheme | none (floor) | -- (dark mode via `prefers-color-scheme` only) |
| `light-dark()` scheme switching | `@supports (color: light-dark(#000, #fff))` | media-query dark scheme; `[data-theme]` forcing unavailable |
| OKLCH palettes | `@supports (color: oklch(0% 0 0)) and (color: light-dark(#000, #fff))` | build-time sRGB equivalents |
| Runtime seed retheming | `@supports (color: oklch(from red l c h))` | Sass-precomputed palette stands |
| Contrast levels (`prefers-contrast: more`, `[data-contrast]`) | none: emitted per tier, static + media pairs first, `light-dark()` pairs above | -- (a tier-1 browser switches levels through the same static/media pairing as its base scheme) |
| Spring easings as `linear()` curves | `@supports (transition-timing-function: linear(0, 1))` | cubic-bezier stand-ins at the same durations |
| Hover states | `@media (hover: hover)` (universal) | -- (touch screens never keep a hover stuck on) |
| Scroll-driven top app bar | `@supports (animation-timeline: scroll())` | the resting look; `.m3-top-app-bar--scrolled` applies the tint from a class you toggle |
| Customizable `<select>` picker | `@supports (appearance: base-select)` | the styled native select (CSS chevron, native picker) |
| Animated disclosure, `auto` sizes | `@supports selector(::details-content)` and `@supports (interpolate-size: allow-keywords)` | instant open/close, exactly like a bare `<details>` |
| Auto-growing textareas | `@supports (field-sizing: content)` | the `rows` attribute / the field's minimum height |
| Cut corner family (`corner-shape`) | `@supports (corner-shape: bevel)` | the same radii, drawn as M3's rounded corners |
| Dense toolbar overflow | `@container` (Baseline 2023) | groups never collapse; `.m3-toolbar__more` stays hidden |
| `@scope` refinements | none -- see below | slightly less isolation, identical rendering |
| Anchor-positioned tooltips/menus, Popover menus, `:has()` selection states | per-feature `@supports`; every `:has()` / `:popover-open` rule stands alone in its selector list | hidden gracefully / static fallback / the non-`:has()` state |
| Time picker dial | `@supports (inline-size: calc(sin(30deg) * 1px))` | the dial is not emitted at all; the input mode is unaffected |
| Container transform | `@supports (view-transition-name: none)`, then `view-transition-name: auto` or `--m3-sys-view-transition-name` | the element does not participate; the navigation is instant |
| Automatic text-field slot reservation | one `:has()` rule per slot | write the `.m3-field--leading-icon` / `--trailing-icon` / `--prefix` / `--suffix` modifier, which sets exactly the same value |

`@scope` (Chrome 118, Safari 17.4, Firefox 140) carries **refinement, never
load-bearing structure**: donut slot protection, low-specificity internals, and
token islands. Browsers without it drop those blocks wholesale and every
component still renders correctly. `@scope` blocks are never gated behind
`@supports` -- the `at-rule()` query is newer than `@scope` itself and would
only shrink support further.

---

## Accessibility floor

`:focus-visible` indicators on every interactive element (outlines are never
removed without replacement); M3 role pairings are preserved so on-color
contrast holds; `prefers-reduced-motion` is respected globally (every animated
declaration is gated); a `forced-colors: active` block lets system colors
through on controls; hit targets are >= 48x48px via pseudo-element expansion on
small controls (icon buttons, checkbox, radio, switch, carousel indicators).
CSS cannot announce anything, so each component's markup example is its
accessibility contract: it follows the WAI-ARIA Authoring Practices, its
**Yours** row says what is left to your markup or script, and
`test/aria.js` checks every example with axe-core and the library's own
APG checks.

---

## Printing

Browsers print with `print-color-adjust: economy` unless the reader turns on
background graphics: backgrounds are dropped (Chromium paints any box that
has one plain white) and light text is only darkened to grey. So, in every
theme:

- **Paper is light.** Under `@media print` the root and every
  `[data-theme]` / `[data-bs-theme]` scope take `color-scheme: light`, and
  the roles that cannot follow `color-scheme` (shadows, opacities, the
  `--bs-*-rgb` triplets) take their light values. Chromium already prints a
  page that allows light (`color-scheme: light dark`) in light; this extends
  it to a forced dark scope, whose light text would otherwise print grey on
  white -- or, with backgrounds on, as a black sheet. A site that wants a
  dark printout sets `color-scheme` itself, unlayered, under `@media print`.
- **State survives.** A control whose state is a fill -- checkbox, radio,
  switch (`.form-check-input` too), linear and circular progress -- keeps
  its colours (`print-color-adjust: exact`), as Bootstrap 5.3 does for
  `.form-check-input` and Carbon for its checkbox and radio. Without it, a
  checked box prints empty and its state-layer gradient prints as a white
  disc over the label beside it. The mixin is `m3.print-exact()`.
- **Pinned chrome prints once.** `.m3-fab--fixed`, `.m3-nav-bar--fixed`,
  `.m3-bottom-app-bar--fixed`, `.m3-toolbar--fixed`, `.m3-snackbar--fixed`,
  `.m3-rail--fixed` and `.m3-adaptive-nav` print in the document flow
  instead of on every page over the text (a fixed box repeats on every
  printed page, CSS 2.1 section 9.6.1). An open modal dialog, sheet, drawer
  or rail prints once, on the first page, with no scrim.
- **Cards and list items** (`.card` and `.list-group-item` included) move
  whole to the next page rather than split (`break-inside: avoid`).

What to print is the site's choice: hide navigation or show link URLs with
your own `@media print` rules, or Bootstrap's `.d-print-*` utilities. Filled
buttons, badges, snackbars and inverse islands print their label without
their fill, as the browser's economy mode decides. `test/print.js` prints
every theme to PDF and checks the above.

---

## Sass API

Dart Sass >= 1.79, modern modules only (`@use`/`@forward`; the library contains
no `@import`).

```scss
@use "m3x/src" with (
  $seed: #6750a4,                  // scheme seed (any Sass-parsable color)
  $scheme: "tonal-spot",           // M3 scheme variant (vibrant, expressive, neutral, monochrome, fidelity, content, rainbow, fruit-salad)
  $contrast: "standard",           // baked contrast level: standard | medium | high
  $custom-colors: (),              // ("brand": #ff6f00) -> harmonized --md-extended-color-brand roles + utilities
  $motion-scheme: "expressive",    // spring physics set: expressive | standard
  $enable-shape-library: true,     // M3 Expressive's 35 decorative shapes as clip-path polygons (~26KB)
  $emphasis-pressed-state-layer-opacity: 16%,   // deprecated, no effect (a changed value warns): set the
  $emphasis-selected-state-layer-opacity: 12%,  // --m3-sys-emphasis-* tokens instead (see The emphasis channel)
  $window-size-classes: (...),     // compact 0 / medium 600px / expanded 840px / large 1200px / extra-large 1600px
  $icon-blank-fallback: true,      // embedded 332-byte blank face behind --m3-icon-font (missing icon font renders nothing)
  $font-family-plain: (Roboto, system-ui, sans-serif),  // --md-ref-typeface-plain (never bundled or fetched)
  $font-family-brand: (Roboto, system-ui, sans-serif),  // --md-ref-typeface-brand
  $root-font-size: 16,             // the px-to-rem divisor for M3's px values
  $prefix: "m3",                   // class prefix + the library's own token tiers (--m3-sys-*, --m3-<component>-*)
  $sys-prefix: "md",               // the M3 tier: --md-ref-*, --md-sys-*, --md-extended-*, --md-seed
  $legacy-global-aliases: true,    // also emit the pre-1.0 global names (--m3-space-4 beside --m3-sys-space-4)
  $enable-bootstrap-compat: true,  // --bs-* remap (9a)
  $enable-bootstrap-reskin: true,  // component re-skin (9b)
  $enable-bootstrap-grid: true,    // containers + .row/.col grid
  $enable-bootstrap-utilities: true, // full utility API (9c)
  $enable-bootstrap-helpers: true, // helpers + content classes
  $enable-bootstrap-important-parity: false, // literal !important parity with stock
  $grid-breakpoints: (...),        // xs 0 / sm 576px / ... / xxl 1400px
  $container-max-widths: (...),    // sm 540px / ... / xxl 1320px
  $grid-columns: 12,
  $bootstrap-font-sizes: (...),    // the RFS heading and .fs-* sizes, (fluid, fixed) per level 1-6
  $bootstrap-mark-padding: 0.1875em, // reboot's <mark> padding
  $bootstrap-small-font-size: 0.875em, // reboot's <small> size
  $bootstrap-dimensions: (...),    // --bs-modal-width, -offcanvas-height, -toast-width, ... in px (a partial map keeps the other defaults)
  $bootstrap-font-monospace: (...), // --bs-font-monospace
  $toolbar-dense-collapse: ("low": 68rem, "medium": 56rem), // dense toolbar collapse widths
  $color-palette: ("theme": (...), "standard": (...)), // palette swatches by position
  $bootstrap-reskin-scope: null,   // e.g. "[data-m3]" for migration zones
  $emit-layer-statement: true,     // suppress if you own the layer order
  $components: (...)               // only these components and what they need (src/_catalog.scss); default: all
);
```

Functions and mixins are forwarded for building your own components:
`tone($hue, $chroma, $t)`, `palette()`, `okl()`, `rem()`, `hex()`, plus
`state-layer()`, `typescale()`, `focus-ring()`, `elevation()`,
`surface-tint()`, `material-shape()`, `transition()`
(with `$spring-properties`), `spring-transition()`, `hover()`, `touch-target()`,
the ownership mixins `own-box()` / `own-region()` / `own-pseudo()`, the
layout helpers `layout-at("medium")` / `layout-only("compact")`, and every
component's rules mixins under prefixed names (`btn-filled`, `card-container`,
`field-input-filled`, ...):

```scss
@use "m3x/src" as m3;
.my-cta { @include m3.btn-base; @include m3.btn-filled; }
```

Standalone includes emit their box-ownership declarations inline
(`$ownership: "inline"`, the default outside the entry point), so a component
built from the mixins is as host-proof as the shipped classes without needing
the `own` sub-layer.

### Build

```bash
npm i
npm run build    # every theme: dist/<theme>.css, .min.css, source maps, .tokens.json (Material also as dist/m3x.*), through scripts/optimize.js
npm run build -- carbon   # one theme
npm run shapes   # regenerate src/themes/material/_shape-library.scss (build runs this first)
npm run watch    # rebuilds every theme on change (npm run watch -- carbon: one)
npm run pages    # static site of the theme demo in site/ (deployed from main)
npm run tokens   # regenerate dist/m3x.tokens.json from dist/m3x.css (npm run tokens -- carbon: another theme's)
npm test         # every test suite (see Tests below)
```

### Tests

`npm test` runs thirty-five suites against the built CSS, rebuilding `dist/`
first if any source is newer. The suites run in parallel, each in its own
process (four at a time, the longest first, or `node test/run.js --jobs 2`;
checklist, package, motion and bootstrap-js run alone first). Name suites to run only
those, for example `node test/run.js a11y motion`. The full run takes about
seven minutes on four cores. The ones below check Material;
the last group runs on every theme:

- **contrast** (`test/contrast.js`), in two passes. The first reads the static
  sRGB tier out of the built CSS and asserts M3's minimum ratios for every
  accent / on-accent, container / on-container, surface / on-surface, outline
  and inverse pair in light and dark, at the configured level and at high
  contrast. The second renders the fixture in headless Chromium and measures
  what a browser actually paints: every element carrying its own text against
  the nearest opaque background behind it, in both schemes, islands and
  forced-contrast subtrees included. Pass one proves the pairs M3 names are
  sound; only pass two catches a component reaching for the *wrong* pair --
  which is how a filled button inside `.m3-island--inverse` was found painting
  a 1.6:1 label while every role pair involved was individually fine.
- **feedback** (`test/feedback.js`): what contrast's second pass measures at
  rest, measured while hovered and while pressed. Every control in the
  fixture, in every theme and both schemes, gets a real pointer over it and
  then a held button, and each label is measured against what the state
  paints behind it -- the state layer, the theme's hover and pressed accent,
  the ancestors under both. 4.5:1 for text, 3:1 for large text and an
  icon-only control's glyph; Material's own state layer is held to 3:1
  (docs/theming.md, "State contrast").
- **namespace** (`test/namespace.js`, no browser): the token namespace
  contract. Every `--m3-*` token is either a library global (`--m3-sys-*`) or
  resolves to exactly one component stem, the stems are read from the partials
  that declare them, both `$prefix` and `$sys-prefix` are honoured (it compiles
  a build with neither default and asserts no `--md-*` or `--m3-*` name
  survives), and the exported token file is grouped by tier.
- **audit** (`test/audit.js`, headless Chromium): the differential audits the
  library is built with. *Box ownership* compares every chrome element's
  computed style on a clean page against a hostile host (stock `bootstrap.css`
  plus a universal hostile rule in the reserved `bootstrap` layer) and demands
  zero differences; *stock parity* renders the Bootstrap vocabulary with and
  without stock `bootstrap.css` in that layer, light and dark, on the
  `$enable-bootstrap-important-parity` build, and demands identity. The
  fixture is `test/fixtures/sink.html` (one of everything).
- **hit areas** (`test/hit-areas.js`): 48dp touch targets stay 48dp, and never
  cross the seam of a connected button group or the dense toolbar.
- **icon** (`test/icon.js`): without an icon font a `.m3-icon` paints no text
  and keeps its box (the blank fallback face), containers set `opsz` to the
  icon size, and a selected control sets `FILL 1`.
- **morph** (`test/morph.js`): a real press and release on a button and an
  icon button, and a selection change on a connected-group member, sampled
  every frame: the pill is half the height, the radius moves through visible
  intermediate values, never clamps toward square, and settles on the target
  shape. It also drives each of M3's transition patterns to points on its own
  timeline -- the 30% split where the outgoing half ends and the incoming one
  begins, and both endpoints -- since those need a page without reduced
  motion, which this suite already has.
- **equivalence** (`test/equivalence.js`): every element of the fixture, 83
  computed longhands each, against a baseline committed in
  `test/fixtures/baseline.json`. The other suites assert intent; this one
  asserts that nothing else moved, which is what a behaviour-preserving
  refactor needs. It refuses to compare a page that rendered unstyled, so a
  green result means something. When a change is meant to alter rendering,
  review the reported differences and re-record with `npm run baseline`.
- **cascade** (`test/cascade.js`): re-pointing a system role, a surface role,
  a shape token or a library global on a plain ancestor reaches the components
  below it; a component token set on an ancestor still beats all of them; and
  the island utilities and a forced `[data-contrast]` subtree re-tint real
  components, not just inherited text.
- **shape** (`test/shape.js`): M3's shape model, both axes, plus the shape
  library. Every slot of the
  scale resolves to M3's published value; all 26 containers render on their
  assigned slot, on the corner that actually carries it (a drawer takes its
  radius on the trailing edge, a bottom sheet and a filled field on the top),
  so a component cannot drift off its slot silently; re-pointing one slot on a
  plain ancestor moves the containers on it and leaves the others alone; the
  corner family computes `bevel` on chrome without resizing anything, with the
  round-by-identity controls pinned; and a flattened scale keeps its circles
  while the morph goes quiet — asserted in both directions, so the emphasis
  tokens' reason for existing is documented rather than latent. Every one of
  the 35 generated library shapes is then checked to have reached the
  stylesheet as a percentage polygon of the sampled length, so a generator
  that silently drops a shape fails the suite.
- **spec** (`test/spec.js`): M3's published numbers asserted against what the
  stylesheet computes in a browser, not against what the Sass declares --
  typescale (including all fifteen emphasized weights and trackings, and that
  each emphasized style's font, size and line height still resolve to its
  baseline style's), state-layer opacities, the focus indicator, the shape
  scale, the easing and duration ramps; the text field's anatomy geometry (the
  icon inset and slot, where the text and the floating label start beside an
  icon, an affix stacking on top of that, and a plain field left untouched);
  the slider's value indicator (its 12dp rise off the track and its travel
  from end to end), that it hides at rest, that a range slider stacks its
  inputs and hands the pointer to its handles, and that a vertical slider's
  rotated input lands flush on its wrapper; the rail's expanded width, its
  56px horizontal item, the icon going back to a glyph box, and the 40px
  header gap, its 44px top space with nothing below, its 4px item gap, its
  64px destinations and its `secondary` active label; the four carousel
  layouts on a fixed track; that every
  transition pattern is inert under reduced motion; the time picker's dial
  (its face, three numbers' places on the circle, and the hand following the
  checked hour), the date picker's year cell, the menu shortcut's trailing
  gap, the search bar's icon insets, the dialog headline centring on its hero
  icon and not centring without one, and the chip avatar;
  the five tonal-elevation opacities and
  the surface each renders as, with the shadow and tint channels proven not to
  touch each other's property; the five-rung Expressive size ramp on
  `.m3-btn`,
  `.m3-icon-btn` and `.m3-split-button`; the 1dp/3dp resting and focused text
  field indicators; chip label space; checkbox, radio, switch and slider
  geometry; the linear progress stop indicator and active-to-track gap; tab
  heights; rich tooltip padding; the list subheader colour and video frame;
  and the navigation rail width.

Across the themes:

- **optimize** (`test/optimize.js`): the build's optimizer
  (`scripts/optimize.js`, see [Build](#build)) changes nothing. Small
  stylesheets where a regrouping would change the cascade come back as they
  went in (equal specificity, a shorthand and its longhand, a logical
  property and its physical twin, a prefixed alias, a `:has()` list, a
  `@layer` in between) and ones where it cannot are regrouped; every
  `dist/<file>.css` is its `.min.css` rule for rule; and in every theme the
  fixture computes every CSS longhand, `::before`, `::after`, `::marker` and
  `::placeholder` included, the same under `dist/` as under Sass's own
  output: light and dark, and with every `:hover`, every focus and every
  `:active` rule made to match.
- **docs** (`test/docs.js`, no browser): the documentation names only what
  exists. Every class, custom property, Sass variable, mixin and function,
  repository path, package specifier, npm script and suite named in this
  README, `docs/*.md`, the newest `CHANGELOG.md` section and the demo pages
  is checked against the builds, `src/` and `package.json`; links land on a
  heading; the Sass examples compile; the size figures are within 4% of the
  build (`node test/docs.js --sizes` prints the tables); and every class a
  build draws is named somewhere. Example names that are not claims are in
  its commented `ALLOW` list.
- **static** (`test/static.js`, no browser): the base names no design
  system's tokens or values and branches on no theme name, and every custom
  property a built stylesheet uses without a fallback is declared somewhere.
- **motion** (`test/motion.js`): the animation rules in `CLAUDE.md` on every
  built theme; each finding must be fixed or listed as an exception in
  `docs/motion.md`.
- **a11y** (`test/a11y.js`): every focusable control shows a visible focus
  change, in light and dark, at standard and high contrast and under forced
  colours, and that change is painted: screenshots of each control focused
  and blurred must differ by 3:1 in contrast over a line half its shorter
  side (WCAG 2.4.13, 1.4.11), so a ring in the colour it sits on, or clipped
  away, fails. Bootstrap's own 25% ring is held to its design at standard
  contrast. Every pointer target meets WCAG 2.2's 24px, or the design
  system's own minimum where it asks for more.
- **aria** (`test/aria.js`): the markup the library documents is its
  accessibility contract, so it is held to the WAI-ARIA Authoring Practices
  and HTML-AAM in Material and Neutral, light and dark: axe-core's full rule
  set on `test/fixtures/sink.html`, `demo/index.html`, `demo/catalog.html`
  and the theme demo, and on every `html` example in this README and every
  markup example in a partial's header, each rendered alone; plus the
  library's own checks: a dialog is named, a tooltip is its trigger's
  `aria-describedby`, a tab names its panel, no menu or grid role promises
  arrow keys a CSS library cannot ship, a ligature icon is `aria-hidden`, a
  wrapping `<label>` does not fold supporting text or a nested button into
  a control's name, a snackbar is a live region, a progress bar announces
  the value it draws, a group or toolbar is named, a rail or drawer is a
  `<nav>`, and a switch is `role="switch"`. Exceptions are in its commented
  `ALLOW` list, and an entry that matches nothing fails.
- **anatomy** (`test/anatomy.js`): the geometry an anatomy variant adds lines
  up with the markup it decorates: a sliding segmented thumb sits under the
  checked segment (ltr and rtl, 2 to 5 segments), alert dialog actions span
  the dialog, and round slider handles are clipped to a circle. In ltr and
  rtl, a filled textarea's first line starts below its floated label, a
  select's chevron sits in the padding at its inline end, the time picker's
  selector circle sits on the checked number, and the hour and minute boxes
  fit their digits.
- **overflow** (`test/overflow.js`): `demo/index.html`, the theme demo's
  component sections and (in Material) `demo/catalog.html`, at 320, 768 and
  1200px wide: the page never scrolls sideways, no element's box sticks out
  of a parent that does not scroll or clip it (or out of its demo specimen
  downwards), no element's own text runs out of its box, and a static
  dialog never scrolls its own content. Out-of-flow parts (badges,
  popovers, offscreen sheets) and hidden elements are not judged.
- **mobile** (`test/mobile.js`): what floats over a phone screen stays on
  it, at 320x568, 360x740 and 390x844 with touch, ltr and rtl: plain and
  rich tooltips on triggers at either edge and in the middle (and a
  `.m3-tooltip--floating` one at the top corner) stay inside the screen and off their
  trigger; a split button's menu opened at either end of a row near the
  bottom stays on screen; a modal dialog, a full-screen dialog and a bottom
  sheet with more content than the screen holds fit it with their last
  action reachable; and no label in a tab bar with more tabs than fit runs
  out of its tab.
- **text** (`test/text.js`): every component keeps real-world text
  readable. A page of specimens filled with German-length labels,
  unbroken URLs and e-mail addresses, Japanese and Arabic is rendered in
  every theme, light and dark, ltr and rtl, at 320px, at 320px with WCAG
  2.2's Text Spacing override (1.4.12: line height 1.5, paragraph spacing
  2em, letter spacing 0.12em, word spacing 0.16em, all `!important`), with
  the root font size at 200% on a 1280px desktop (1.4.4) and at 200% on a
  360px phone; it fails when the page scrolls sideways, a component runs
  out of its box, text runs out of the part that draws it or is cut off by
  one (unless it ends in an ellipsis on one line, where the design system
  truncates: a segment, a destination, a chip, a field's label), or the
  text of two parts overlaps.
- **states** (`test/states.js`): interaction feedback lands where the
  pointer is. On `test/fixtures/sink.html` with the suite's own specimens
  (`test/fixtures/states.html`), in light and dark, every disabled control is
  hovered and pressed and every read-only text input hovered, and any change
  to the computed paint of the control and its parts or to the pixels around
  it fails; a button inside an interactive card is hovered and pressed and
  the card's background must not change, while the card's own surface still
  answers; and a disabled text field, select and `.form-control` must not
  look enabled -- its border or indicator, value and label differ from the
  enabled one's, except where the design system keeps them (Bootstrap's
  border and value, Carbon's text-input indicator).
- **likeness** (`test/likeness.js`): a theme against its design system's own
  published CSS, element by element, within 1px and a small colour distance:
  the Bootstrap theme against stock Bootstrap 5.3, the Carbon theme
  against `@carbon/styles` (compiled from its Sass) in white and g100, and
  the Fluent 2 theme against Microsoft's `@fluentui/web-components` (v3,
  themed with `setTheme()` and `@fluentui/tokens`' web light and dark
  themes), measuring the box inside each web component's shadow root where
  it draws one. Deviations (AA, or no equivalent) are listed with their
  reason.
- **sources** (`test/sources.js`, no browser): the Fluent 2 and Carbon
  themes' values against `@fluentui/tokens` and `@carbon/themes`,
  `@carbon/colors`, `@carbon/type`, `@carbon/motion` and `@carbon/layout`:
  each colour role names its token per scheme (or the palette step an `AA`
  or `~` value uses), and the type ramp, motion, spacing, sizes, radii and
  shadows are checked against theirs.
- **elevation** (`test/elevation.js`): every raised surface (card, menu,
  dialog, rich tooltip, snackbar, FAB, `.dropdown-menu`, `.modal-content`,
  `.popover`) in every theme, light and dark: the strongest contrast along
  its edge -- fill, border or ring, or the shadow just outside -- against
  the page must reach 1.08:1 (what the design systems' own surfaces reach;
  M3's dark elevated card is 1.09:1), 1.25:1 for Neutral, and 3:1 under
  forced colours; and the shadow each Fluent 2, Carbon and Bootstrap
  surface renders is the one its system's package publishes
  (`@fluentui/tokens`, `@carbon/styles` over `@carbon/themes`, Bootstrap's
  `_variables.scss`), with Bootstrap's border on its floating surfaces.
- **package** (`test/package.js`): every theme and its core build resolve
  through the package `exports` from a simulated install, every export
  target is in the tarball, and `@use "pkg:m3x/themes/<name>" with (...)`
  configures a theme.
- **core** (`test/core.js`): each core build carries no `--bs-*` property and
  no class name stock Bootstrap defines (bar the state classes components
  read), keeps the layer order, and paints every library element of the
  fixture exactly as the full build does, in light and dark.
- **components** (`test/components.js`): `$components` in every theme. The
  default selection, through the build's optimizer, builds byte-identical to
  `dist/`; a button-only build is
  much smaller, carries the button's classes and no other component's, and
  paints a page of buttons exactly as the full build does; every catalog
  component builds alone, keeps the layer order, reads no undeclared custom
  property without a fallback, and paints its own markup (every specimen of
  it in the fixture and the catalog demo, Bootstrap's too with the Bootstrap
  layer) exactly as the full build does, light and dark -- the proof of
  each component's dependency list; an unknown name fails with the list of
  valid ones. Its few hundred Sass builds run in sass-embedded's native
  compiler (a devDependency, used when its version is sass's), or else on a
  pool of worker threads.
- **checklist** (`test/checklist.js`, no browser): every directory in
  `src/themes` is built and tested, and each theme has its core entry, its
  `dist/` files, a Sources header (and an UNOFFICIAL notice where it is
  one), a demo option and entry, README and `docs/motion.md` mentions and
  light and dark screenshots. It also compiles a theme from
  `scripts/new-theme.js`.
- **browsers** (`test/browsers.js`): every theme's one-of-everything fixture
  computes the same values in Firefox and WebKit as in Chromium, light and
  dark: display and position, paddings, borders and radii, colours
  (compared in sRGB), opacity, cursor, and the height of anything whose
  height the theme sets. Browsers that are not installed are skipped
  locally (`npx playwright-core install firefox webkit`); CI installs both.
- **print** (`test/print.js`): every theme printed to PDF by Chromium
  (`page.pdf()`) and rasterised with poppler's `pdftoppm` (CI installs
  poppler-utils): from a light page, `prefers-color-scheme: dark`,
  `[data-theme="dark"]` and `[data-bs-theme="dark"]`, text prints at 4.5:1
  on the paper, the page on a light surface with backgrounds on, and a
  schemed shadow and the `--bs-*-rgb` triplets as on the light page; a
  checkbox, radio, switch, `.form-check-input`, progress, slider and filter
  chip print differently on and off without covering their labels; each
  pinned component and `.m3-adaptive-nav` prints once in a three-page
  document; an open modal dialog, sheet, drawer or rail prints once and
  leaves the later pages as they print without it; cards and list items do
  not split across pages; `.d-print-*` hides and shows library components
  in print only.
- **visual** (`test/visual.js`): pixel snapshots of the theme demo's
  component sections for every theme, light and dark, against PNG baselines
  in `test/fixtures/visual/`; any changed pixel fails, naming the section and
  catalog items, with actual and diff images in `test/.visual-out/` (a CI
  artifact on failure). Re-record an intended change with
  `node test/visual.js --record <theme>` (`npm run visual:record` for all).
- **interop** (`test/interop.js`, no browser): every class Bootstrap 5.3's
  own stylesheet defines is styled in every theme, apart from two lists in
  the suite: what is left out on purpose (arrow placement, placeholder
  sizes, half-opaque black and white text) and the known gaps, of which
  there are none. A listed class that is now styled fails until its line
  goes.
- **bootstrap-js** (`test/bootstrap-js.js`): Bootstrap's own
  `bootstrap.bundle.js` on every theme, used with the mouse and keyboard:
  alerts, toggles, collapse and accordion, menus in each direction, a navbar
  on a phone, modals (long, scrollable, static, one from another, with
  tooltips inside), offcanvas from each edge, tooltips and popovers on each
  side, tabs, toasts, carousels and scrollspy. What should be on screen is,
  what should be gone is, nothing is left behind, and Bootstrap does not
  call a transition over while it is still running. Stock `bootstrap.css`
  runs the same scenarios as the control.
- **variants** (`test/variants.js`): the cases a component is used in, asked
  as questions rather than photographed: on, off, mixed, disabled and
  invalid are drawn apart in light and dark, and a change of state does not
  change a control's size; size scales rise; every input type is one height
  and fills its column; an icon or control keeps its shape beside a label
  that wraps; a dialog, menu, sheet or drawer with more than fits stays on a
  short screen, scrolls, and keeps its title and actions in view; a class
  with a breakpoint in its name does what the plain one does, on its side of
  the breakpoint only; labels, heading classes, card header tabs and the
  dark menu match what they stand beside or in for. A theme's
  intended exceptions are listed in the suite with their reasons.

CI (`.github/workflows/test.yml`) installs the fonts the geometry suites
were recorded with (`test/fixtures/fonts/`) and Firefox and WebKit, builds
and runs `npm test`. When a push to `main`
passes, it tags the commit `v<version>` from `package.json` and makes a
GitHub release from that version's CHANGELOG section, unless the tag
exists, and publishes the version to npm when the repository has an
`NPM_TOKEN` secret and the version is not there yet. Bumping the version
(with its CHANGELOG section) is the release step.

Chromium comes from `CHROME_PATH`, `npx playwright-core install chromium`, or
a `PLAYWRIGHT_BROWSERS_PATH` directory, in that order.
Browsers change how they serialise computed values between releases, so the
equivalence baseline records the Chrome it was taken with
(`test/fixtures/baseline.json`, `browser`), and CI downloads exactly that
Chrome for Testing build and runs every suite in it. Locally, point
`CHROME_PATH` at the same version if the suite names a mismatch. Stock `bootstrap.css`
for the audits comes from the `bootstrap` devDependency.

### Token export

`dist/m3x.tokens.json` is a [W3C Design Tokens](https://tr.designtokens.org/format/)
file generated from the built CSS: `md.ref.palette.*` as sRGB hex,
`md.sys.color.*` as an alias to the light step with the dark step in
`$extensions.m3x.dark`, and every `md.sys.*` / `m3.*` token typed by value
(dimension, duration, cubicBezier, number, fontFamily); `var()` references
become `{aliases}`, computed values keep their CSS text alongside
`$extensions.m3x.css`. Whatever Sass configuration produced the build is what
gets exported.

---

## Notes on the built artifacts

- The top-level layer order statement is unchanged; `bootstrap-compat`,
  `components` and `utilities` additionally declare `own` and `rules`
  sub-layers (see *Box ownership*).
- `!important` appears only on `[hidden]`. With
  `$enable-bootstrap-important-parity` on, the declarations it re-emits
  carry it too: the `.text-bg-*` text colours and the colour utilities
  stock Bootstrap marks important (`.text-*`, `.bg-*`, `.border-*`,
  `.link-*` with its hover and focus), see *Running alongside real
  Bootstrap*.
- `dist/m3x.tokens.json` is regenerated by `npm run build` (see *Token
  export*).
- `dist/m3x.css` (expanded) contains zero `rgba()`/`hsla()` anywhere. In
  `dist/m3x.min.css`, Dart Sass's compressed mode re-serializes the
  `transparent` keyword as `rgba(0,0,0,0)` in structural
  declarations (tap-highlight, transparent backgrounds/borders); these are
  never state layers or disabled treatments and render identically.

---

## License

MIT
