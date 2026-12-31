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
- [Themes](#themes) and their sizes
- [Components](#components): [Actions](#actions) · [Communication](#communication) · [Containment](#containment) · [Navigation](#navigation) · [Selection](#selection) · [Text inputs](#text-inputs) · [Icon and disclosure](#icon-and-disclosure) · [Data](#data) · [Utility classes](#utility-classes)
- [How to override](#how-to-override-in-recommended-order)
- [Bootstrap interop](#bootstrap-interop)
- [Browser support](#browser-support)
- [Sass API](#sass-api): [Build](#build) · [Tests](#tests) · [Token export](#token-export)
- [Guides](#guides): colour, tokens, typography, elevation, motion, shape, icons, states, conformance, layers, accessibility, printing
- [docs/README.md](docs/README.md) lists every page; [CHANGELOG.md](CHANGELOG.md) what changed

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

**2. Load one theme.** Each theme is one stylesheet, the **core build**: the
library's own classes and nothing else. Material keeps M3's token names; the
other five share the `ui` prefix.

| Theme | Stylesheet | Classes | Sass entry |
|---|---|---|---|
| Material 3 | `m3x/m3x.core.css` | `.m3-*`, `--md-*`, `--m3-*` | `pkg:m3x/themes/material/core` |
| Neutral | `m3x/neutral.core.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/neutral/core` |
| Apple | `m3x/apple.core.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/apple/core` |
| Fluent 2 | `m3x/fluent.core.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/fluent/core` |
| Bootstrap | `m3x/bootstrap.core.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/bootstrap/core` |
| Carbon | `m3x/carbon.core.css` | `.ui-*`, `--ui-*` | `pkg:m3x/themes/carbon/core` |

Each also comes minified (`m3x/carbon.core.min.css`). With a bundler, import
it; without one, link the file:

```css
@import url("m3x/m3x.core.css");
```

```html
<link rel="stylesheet" href="node_modules/m3x/dist/m3x.core.css">
```

**Coming from Bootstrap?** Load the build with the Bootstrap layer instead
(`m3x/m3x.css`, `m3x/carbon.css`): the same theme, and Bootstrap 5.3 markup
works in it as it is (`.btn.btn-primary`, `.form-control`, the grid and the
utilities). It is a way over, not a second set of components: it is about
twice the size and gets no features of its own. Move a page to the library's
classes, then load the core build ([Bootstrap interop](#bootstrap-interop)).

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
`.ui-switch`, `.ui-btn` and so on: replace `m3-` with `ui-`.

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
@use "pkg:m3x/themes/material/core" with ($seed: #00695c);  // Material from your own brand colour
```

```scss
@use "pkg:m3x/themes/carbon/core" with ($prefix: "acme", $components: ("button", "text-field"));
```

The options are under [Sass API](#sass-api).

**6. Look around.** In a clone, serve the repository root statically and open
`demo/catalog.html` (every component) or `demo/themes.html` (the six themes);
[The demo pages](docs/artifacts.md#the-demo-pages) lists all four.

This README and the pages it links to describe the Material build's names
(`.m3-*`, `--md-*`, `--m3-*`); the other themes follow it with their own prefix
and their own roles ([docs/theming.md](docs/theming.md#migration)).

---

## Themes

m3x is a design-neutral base themed at build time. Material 3 is the
default and keeps the whole API these docs describe; five more themes
build from the same components:

| Theme | Build | Look |
|---|---|---|
| Material 3 | `dist/m3x.core.css` | M3 Expressive: tonal colour from a seed, shape morphs, spring motion |
| Neutral | `dist/neutral.core.css` | an original, quiet design: thin borders, little shadow, minimal motion |
| Apple | `dist/apple.core.css` | system font, translucent bars and menus, alerts, sliding segmented control, inset grouped lists, critically damped springs |
| Fluent 2 | `dist/fluent.core.css` | Fluent UI web tokens, layered input strokes, Acrylic menus and bars, black/white focus ring |
| Bootstrap | `dist/bootstrap.core.css` | Bootstrap 5.3's own values (checked against the `bootstrap` package) |
| Carbon | `dist/carbon.core.css` | IBM Carbon v11: square corners, 32/40/48px controls, bottom-border fields, productive motion |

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

Non-Material themes use the `ui` prefix (`.ui-btn`, `--ui-color-accent`).
Scheme (`[data-theme]`),
contrast (`[data-contrast]`) and density are settings that work the same in
all six.

`dist/<name>.core.css` is the core build ([Core builds](docs/sass-api.md#core-builds));
`dist/<name>.css` adds the Bootstrap layer, for a project that has Bootstrap
markup or is leaving it. The
files in `dist/` have been through an optimizer that regroups Sass's output
without changing what it does ([The optimizer](docs/artifacts.md#the-optimizer)).
Sizes, minified and gzipped:

| Theme | `.min.css` | gzip | `.core.min.css` | gzip |
|---|---|---|---|---|
| Material | 951 KB | 110 KB | 557 KB | 65 KB |
| Neutral | 784 KB | 89 KB | 408 KB | 46 KB |
| Apple | 802 KB | 91 KB | 424 KB | 47 KB |
| Fluent 2 | 788 KB | 90 KB | 411 KB | 46 KB |
| Bootstrap | 790 KB | 90 KB | 417 KB | 46 KB |
| Carbon | 793 KB | 90 KB | 414 KB | 46 KB |

`$components` builds only the components you name and what they depend on
([how](docs/sass-api.md#building-only-the-components-you-use)). A button-only
build, minified and gzipped as Sass compiles it in your own build (without the
optimizer):

| Theme | `$components: ("button")` | gzip | core | gzip |
|---|---|---|---|---|
| Material | 393 KB | 52 KB | 192 KB | 28 KB |
| Neutral | 256 KB | 32 KB | 67 KB | 10 KB |
| Apple | 258 KB | 33 KB | 69 KB | 10 KB |
| Fluent 2 | 259 KB | 32 KB | 69 KB | 10 KB |
| Bootstrap | 265 KB | 33 KB | 77 KB | 10 KB |
| Carbon | 259 KB | 32 KB | 68 KB | 10 KB |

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
equivalent, and the component's page says what is left to you.

A few entries are marked **m3x extension**. Those are *not* M3 components:
they are pieces this library adds because a CSS-first Bootstrap-interop
library needs them, and nothing in M3's catalog covers them. They are built
from M3's tokens and follow its state and shape system, but do not go looking
for them in the spec.

Every component page has the same parts: a one-line summary, a table of
its **classes**, its **tokens**, its **Bootstrap** counterpart and **what is
yours** (what CSS cannot do and your markup or script must), then a minimal
markup example and any anatomy notes. Classes are written in Material's
prefix; in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`. Each
component's full token list, with defaults, is the comment block at the top
of its partial in `src/components/`; [Button variable API](docs/components/button.md#button-variable-api-the-canonical-example)
reproduces the button's. `demo/catalog.html` shows every class live.

### Actions

- <a id="button"></a>[Button](docs/components/button.md): five colour variants, five sizes, corners that morph on press and selection
- <a id="icon-button"></a>[Icon button](docs/components/icon-button.md): the same ramp around a single icon, and its toggle
- <a id="button-group"></a>[Button group](docs/components/button-group.md): related buttons in a row, plain or connected
- <a id="split-button"></a>[Split button](docs/components/split-button.md): an action and a menu of its variants on one pill
- <a id="fab"></a>[FAB](docs/components/fab.md): the screen's main action, in several sizes, extended or fixed to a corner
- <a id="fab-menu"></a>[FAB menu](docs/components/fab-menu.md): a FAB that opens a few related actions
- <a id="segmented-button"></a>[Segmented button](docs/components/segmented-button.md): a single or multiple choice in one row

### Communication

- <a id="badge"></a>[Badge](docs/components/badge.md): a count or a dot on an icon, a tab or a destination
- <a id="progress"></a>[Progress](docs/components/progress.md): linear and circular, determinate, indeterminate or wavy, and a spinner
- <a id="loading-indicator"></a>[Loading indicator](docs/components/loading-indicator.md): the morphing shape for short waits
- <a id="snackbar"></a>[Snackbar](docs/components/snackbar.md): a brief message with an optional action
- <a id="alert"></a>[Alert](docs/components/alert.md): an inline message that stays in the page (m3x extension)
- <a id="tooltip"></a>[Tooltip](docs/components/tooltip.md): plain and rich, on hover and focus

### Containment

- <a id="card"></a>[Card](docs/components/card.md): elevated, filled or outlined, optionally interactive
- <a id="carousel"></a>[Carousel](docs/components/carousel.md): snap-scrolling items in M3's layouts
- <a id="dialog"></a>[Dialog](docs/components/dialog.md): modal and full-screen, on `<dialog>`
- <a id="divider"></a>[Divider](docs/components/divider.md): full, inset, middle or vertical
- <a id="list"></a>[List](docs/components/list.md): one to three lines, with leading and trailing slots
- <a id="sheet"></a>[Sheet](docs/components/sheet.md): bottom and side, modal or in the flow

### Navigation

- <a id="navigation-bar"></a>[Navigation bar](docs/components/navigation-bar.md): three to five destinations along the bottom
- <a id="navigation-rail"></a>[Navigation rail](docs/components/navigation-rail.md): destinations down the side, collapsed, expanded or modal
- <a id="navigation-drawer"></a>[Navigation drawer](docs/components/navigation-drawer.md): labelled destinations, standard or modal
- <a id="adaptive-layout"></a>[Adaptive layout](docs/components/layout.md): bar, rail or drawer by window size, and pane layouts
- <a id="breadcrumb"></a>[Breadcrumb](docs/components/breadcrumb.md): the path to the current page (m3x extension)
- <a id="pagination"></a>[Pagination](docs/components/pagination.md): the pages of a long list (m3x extension)
- <a id="tabs"></a>[Tabs](docs/components/tabs.md): primary and secondary, by buttons or by radios
- <a id="top-app-bar"></a>[Top app bar](docs/components/top-app-bar.md): four sizes; tints and collapses on scroll
- <a id="bottom-app-bar"></a>[Bottom app bar](docs/components/bottom-app-bar.md): actions and a FAB along the bottom
- <a id="toolbar"></a>[Toolbar](docs/components/toolbar.md): floating, docked, and the dense bar of a document editor

### Selection

- <a id="checkbox-radio-switch"></a>[Checkbox](docs/components/checkbox-radio-switch.md), [radio](docs/components/checkbox-radio-switch.md) and [switch](docs/components/checkbox-radio-switch.md): each on its native `<input>`
- <a id="chip"></a>[Chip](docs/components/chip.md): assist, suggestion, filter and input
- <a id="menu"></a>[Menu](docs/components/menu.md): a popover of actions, cascading where you need it
- <a id="slider"></a>[Slider](docs/components/slider.md): value indicator, centred, range and vertical forms
- <a id="date-picker"></a>[Date picker](docs/components/date-picker.md): the calendar surface, docked, modal or range
- <a id="time-picker"></a>[Time picker](docs/components/time-picker.md): hour and minute fields, and a dial
- <a id="color-palette"></a>[Color palette](docs/components/color-palette.md): a popover of swatches (m3x extension)

### Text inputs

- <a id="text-field"></a>[Text field](docs/components/text-field.md): filled and outlined, with icons, affixes, a counter and error states
- <a id="select"></a>[Select](docs/components/select.md): the native `<select>`, with an M3 picker where supported
- <a id="datetime-inputs"></a>[Date/time inputs](docs/components/datetime.md): the native date, time, month and week inputs
- <a id="search"></a>[Search](docs/components/search.md): a search bar with a suggestions panel

### Icon and disclosure

- <a id="icon"></a>[Icon](docs/components/icon.md): the contract for a Material Symbols font you load
- <a id="disclosure"></a>[Disclosure](docs/components/disclosure.md): an animated `<details>` (m3x extension)

### Data

- <a id="table"></a>[Table](docs/components/table.md): a native `<table>` with sortable, sticky, striped and selectable forms (m3x extension)
- <a id="skeleton"></a>[Skeleton](docs/components/skeleton.md): the shape of content still loading (m3x extension)

### Charts

- <a id="chart"></a>[Chart](docs/components/chart.md): the theme's colours and sizes as values a canvas chart library can read (m3x extension)

### Utility classes

Surfaces, tones, layout, typescale, elevation, shape and motion patterns, in
every build: [docs/utilities.md](docs/utilities.md).

---

## How to override (in recommended order)

```css
:root     { --md-sys-color-primary: oklch(0.5 0.1 150); }           /* everywhere */
.hero     { --md-sys-color-primary: oklch(0.5 0.1 150); }           /* a region and everything in it */
.sidebar  { --m3-card-shape: var(--md-sys-shape-corner-none); }     /* one component's token */
```

A component token beats a system token re-pointed above it; `@layer overrides`
beats every layer the library ships; and your own unlayered CSS beats them all,
with no configuration. The whole list, with build-time control and
`var(--bs-*)`, is in
[Tokens and overriding](docs/tokens.md#how-to-override-in-recommended-order).

## Bootstrap interop

On by default. Every Bootstrap 5.3 component, the grid, the utility API and the
helpers render from the same mixins as the `.m3-*` classes, and
`var(--bs-primary)` and the rest resolve to the theme's tokens, so you need
nothing from `bootstrap.css`; Bootstrap's own JavaScript still drives
behaviour where you use it. [Bootstrap interop](docs/bootstrap-interop.md) has
the class-by-class table, running
[alongside real Bootstrap](docs/bootstrap-interop.md#running-alongside-real-bootstrap-optional)
and re-skinning a page [zone by zone](docs/bootstrap-interop.md#migration-zones).

## Browser support

The support **floor is `@layer`** (Chrome/Edge 99, Firefox 97, Safari 15.4).
Everything newer sits behind `@supports` or a media query and has a fallback:
[Browser support](docs/browser-support.md) lists each capability, its gate and
what you get without it.

## Sass API

Dart Sass 1.79 or newer, `@use` only. The options you are most likely to want:

```scss
@use "pkg:m3x" with (
  $seed: #00695c,                          // the scheme's seed colour
  $scheme: "vibrant",                      // one of M3's nine scheme variants
  $prefix: "acme",                         // class and token prefix
  $components: ("button", "text-field"),   // only these, and what they need
  $enable-bootstrap-compat: false          // no Bootstrap layer
);
```

[Sass API](docs/sass-api.md) lists every option, and the functions and mixins
for building your own components from the library's.

- <a id="build"></a>[Build](docs/artifacts.md#build): `npm run build` builds every
  theme into `dist/`, `npm run build -- carbon` one
- <a id="tests"></a>[Tests](docs/testing.md): `npm test` runs every suite,
  `node test/run.js a11y motion` just those two
- <a id="token-export"></a>[Token export](docs/artifacts.md#token-export): each
  theme's tokens as a W3C Design Tokens file (`dist/m3x.tokens.json`)

---

## Guides

### Color engine: OKLCH tonal palettes from one seed

[docs/color.md](docs/color.md): how the palettes derive from the seed, scheme
variants, contrast levels, custom colours, forcing dark mode, and retheming at
runtime.

### The four-tier variable architecture

[docs/tokens.md](docs/tokens.md): reference, system, component and private
tokens, where defaults live, and how to read a token's name.

### Motion patterns

[Motion patterns](docs/motion-and-shape.md#motion-patterns): fade through,
shared axis, fade and container transform.

### Shape

[Shape](docs/motion-and-shape.md#shape): the slots and which container sits on
which, the 35-shape library, cut corners, and the emphasis channel.

### The cascade-layer contract

[docs/cascade-layers.md](docs/cascade-layers.md): the layer order, the consumer
escape hatches, and [box ownership](docs/cascade-layers.md#box-ownership).

### More

- <a id="typography"></a>[Typography](docs/typography.md): the fifteen styles and their emphasized cuts
- <a id="elevation"></a>[Elevation](docs/elevation.md): the shadow and tonal channels, forced colours, and each theme's own answer
- <a id="motion-and-shape-m3-expressive"></a>[Motion and shape](docs/motion-and-shape.md): springs, shape morphs and pointer gating
- [Motion rules](docs/motion.md): what animations follow in every theme, and the recorded exceptions
- <a id="icons-material-symbols"></a>[Icons](docs/icons.md): loading the font, sizing, fill and direction
- <a id="state-system"></a>[State system](docs/states.md): state layers, disabled treatments and focus
- <a id="spec-conformance"></a>[Spec conformance](docs/conformance.md): the size ramp, the M3 values held, and the deliberate departures
- <a id="accessibility-floor"></a>[Accessibility floor](docs/accessibility.md): what the library guarantees, and what your markup must do
- <a id="printing"></a>[Printing](docs/printing.md): light paper, states that survive, and chrome that prints once

---

## License

MIT
