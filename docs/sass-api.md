# Sass API

[m3x](../README.md) / [Documentation](README.md)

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
  $emphasis-selected-state-layer-opacity: 12%,  // --m3-sys-emphasis-* tokens instead (docs/motion-and-shape.md)
  $window-size-classes: (...),     // compact 0 / medium 600px / expanded 840px / large 1200px / extra-large 1600px
  $icon-blank-fallback: true,      // embedded 332-byte blank face behind --m3-icon-font (missing icon font renders nothing)
  $font-family-plain: (Roboto, system-ui, sans-serif),  // --md-ref-typeface-plain (never bundled or fetched)
  $font-family-brand: (Roboto, system-ui, sans-serif),  // --md-ref-typeface-brand
  $root-font-size: 16,             // the px-to-rem divisor for M3's px values
  $prefix: "m3",                   // class prefix + the library's own token tiers (--m3-sys-*, --m3-<component>-*)
  $sys-prefix: "md",               // the M3 tier: --md-ref-*, --md-sys-*, --md-extended-*, --md-seed
  $legacy-global-aliases: true,    // also emit the pre-1.0 global names (--m3-space-4 beside --m3-sys-space-4)
  $enable-bootstrap-compat: false, // the Bootstrap layer, and its --bs-* remap (9a); themes/<name>/compat turns it on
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
  $bootstrap-kbd-padding: 0.1875rem 0.375rem, // reboot's <kbd> padding, when it has a class
  $bootstrap-small-font-size: 0.875em, // reboot's <small>, <kbd> and <pre> size, when they have a class
  $bootstrap-dimensions: (...),    // --bs-modal-width, -offcanvas-height, -toast-width, ... in px (a partial map keeps the other defaults)
  $bootstrap-font-monospace: (...), // --bs-font-monospace
  $bootstrap-colors: (...),        // --bs-blue, --bs-gray-100, ... (a partial map keeps the other defaults)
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
the class families of [Utility classes](utilities.md) (`surface("danger")`,
`tone("danger")`, `stack()`, `cluster()`, `split()`, `auto-grid()`,
`content-width()`, `gap()`, `pad()`, `align()`, `justify()`, `grow()`,
`visually-hidden()`, `visually-hidden-focusable()`), `when-disabled()`
(`:disabled` and `aria-disabled="true"`), `pressed()` (a press that a disabled
control does not show), the ownership mixins `own-box()` / `own-region()` /
`own-pseudo()`, the
layout helpers `layout-at("medium")` / `layout-only("compact")`, and every
component's rules mixins under prefixed names (`btn-filled`, `card-container`,
`field-input-filled`, ...):

```scss
@use "m3x/src" as m3;
.my-cta { @include m3.btn-base; @include m3.btn-filled; }
```

A class list you keep repeating becomes a component of your own:

```scss
@use "m3x/src" as m3;
// class="m3-surface-raised m3-stack m3-gap-3 m3-pad-5 m3-radius-lg"
.callout {
  @include m3.surface("raised");
  @include m3.stack(3);        // the gap, a step; 4 when left out
  @include m3.pad(5);          // pad(5, "inline") and pad(5, "block") for one axis
  border-radius: var(--md-sys-shape-corner-large);
}
.section { @include m3.auto-grid(12rem); }
.my-cta { @include m3.btn-base; @include m3.btn-filled; @include m3.tone("danger"); }
```

`tone()` and `surface("accent-strong")` write part of their rules into the
library's `base` layer, so the hover and press of the components involved
still win. Include them outside any `@layer` of your own: inside one, `base`
would be a layer of yours. The surface, tone and layout mixins are forwarded
by every theme's entry point (`@use "pkg:m3x/themes/carbon" as ui`, then
`ui.surface("danger")`); the rest by Material's.

Standalone includes emit their box-ownership declarations inline
(`$ownership: "inline"`, the default outside the entry point), so a component
built from the mixins is as host-proof as the shipped classes without needing
the `own` sub-layer.

## Loading a theme from the package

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

## Builds with the Bootstrap layer

A theme's own build holds the library's classes alone. Each theme also has
one with the Bootstrap layer -- the `--bs-*` variables, `.btn` and
`.form-control`, the grid, the utility API and the helpers -- for a project
that has Bootstrap 5.3 markup ([Bootstrap interop](bootstrap-interop.md)):
`dist/<name>.compat.css` (`dist/m3x.compat.css` for Material), from
`src/themes/<name>/compat.scss`, also reachable as `m3x/themes/<name>/compat`.
Everything else, settings and Sass configuration included, is the same.

## Building only the components you use

`$components` names them; the build adds what they depend on (a dialog's
buttons, a split button's or a
toolbar's menus, the icon class) and always keeps the shared foundations -- the `@layer`
statement, the theme's tokens, the element base and the utility classes:

```scss
@use "pkg:m3x/themes/carbon" with ($prefix: "acme", $components: ("button", "text-field", "checkbox"));
@use "pkg:m3x/themes/carbon/compat" with ($components: ("button")); // with .btn and the rest of the Bootstrap layer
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
builds leave the layer out. The README sizes a button-only build of each
theme, under [Themes](../README.md#themes).
