# Bootstrap interop

[m3x](../README.md) / [Documentation](README.md)

The Bootstrap layer is a way out of Bootstrap 5.3, and is **not in the default
build**. A page with Bootstrap markup loads `dist/<name>.compat.css`
(`m3x/m3x.compat.css` for Material), or in Sass `pkg:m3x/themes/<name>/compat`,
which turns on `$enable-bootstrap-compat`. New pages need none of it:
[Migrating from Bootstrap](migrating-from-bootstrap.md) says what to write
instead. Its pieces:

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
- **Grid (`$enable-bootstrap-grid`).** Containers
  (`.container`, `-fluid`, `-{sm..xxl}`), the `.row`/`.col-*` flex grid with
  the `--bs-gutter-x/y` contract, `.row-cols-*`, offsets, orders, `.g-*`
  gutters, and the CSS-grid opt-in (`.grid`, `.g-col-*`, `.g-start-*`), all
  responsive across `$grid-breakpoints` (576/768/992/1200/1400px) and driven
  by the spacing scale. Emitted in the `bootstrap-compat` layer.
- **Utility API (`$enable-bootstrap-utilities`).** The full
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
- **Helpers + content classes (`$enable-bootstrap-helpers`).**
  `.visually-hidden(-focusable)`, `.stretched-link`, `.ratio-*`,
  `.fixed-*`/`.sticky-*`, `.vstack`/`.hstack`, `.vr`, `.clearfix`,
  `.icon-link`, and the type/content classes (`.lead`, `.display-*`,
  `.blockquote(-footer)`, `.mark`, `.small`, `.initialism`,
  `.list-unstyled`/`.list-inline`, `.img-fluid`/`.img-thumbnail`,
  `.figure*`). Reboot-level element defaults (lists, `blockquote`, `mark`,
  `sub`/`sup`, `abbr`, `kbd`, `pre`, `table`, `caption`,
  `fieldset`/`legend`, `[hidden]`) live in the `base` layer.

Together these cover what a typical Bootstrap app consumes from
`bootstrap.css`; the components table below lists what still needs
Bootstrap's *JavaScript*. Sizes are in the [Themes](../README.md#themes) table: turn off the
grid, utilities, or helpers flags to trim a build.

## Component variables

Bootstrap's per-component custom properties work on every theme, set the way
Bootstrap documents them -- on the component, in a class of your own or inline:

```css
.btn-brand {
  --bs-btn-bg: rebeccapurple;
  --bs-btn-color: white;
  --bs-btn-hover-bg: indigo;
}
```

What you set wins; what you do not stays the theme's. None has a value of its
own on `:root` (they are `var(--bs-btn-bg, revert-layer)` in the
`bootstrap-compat.hooks` sub-layer), and one set on a component does not reach
the same component inside it, as in stock. A colour set for every state keeps
the theme's hover and press tint over it; `--bs-btn-hover-bg` and the like are
exact. `test/bs-vars.js` compares each with stock, with these differences:

| Variable | Here |
|---|---|
| `--bs-*-border-color` | shows where the theme draws a border; set the `-border-width` too where it draws none (a filled button, a modal) |
| `--bs-backdrop-bg` | alone, takes the theme's scrim opacity; with `--bs-backdrop-opacity`, exactly as stock |
| `--bs-carousel-indicator-active-bg` | the indicators that are not current are faded as the theme fades them |
| `--bs-modal-footer-gap`, `--bs-toast-spacing` | the space between items, not margins around each, so `--bs-modal-padding` is the footer's whole padding |
| `--bs-toast-border-radius` | the header's corners allow for a border only when there is one |
| `--bs-accordion-btn-icon`, `-btn-active-icon` | nothing: the icon is the theme's drawn chevron |
| `--bs-accordion-btn-icon-transform` | takes the place of the theme's half turn; a list of transforms, not `none` (use `rotate(0)`) |
| `--bs-offcanvas-transition`, `--bs-accordion-btn-icon-transition` | the duration and easing are yours, the property is the one the theme moves |
| `--bs-spinner-animation-name` | keyframes of your own: stock's `spinner-border` and `spinner-grow` are not in the build |
| `--bs-form-valid-*`, `--bs-form-invalid-*` | for a page to read; the fields take the danger and success colours where they are, and `--m3-field-error-color` and `--m3-field-valid-color` change them |
| `--bs-form-check-bg-image`, `--bs-form-switch-bg` | your image in place of the theme's mark or handle; not set, the theme's is drawn, so they have no value to read |
| `--bs-form-select-bg-img` | your image in place of the theme's chevron; `--bs-form-select-bg-icon` shows with it, not alone |
| the arrow variables of popovers and tooltips | nothing: the arrows are not drawn |

## Running alongside real Bootstrap (optional)

You do not need `bootstrap.css` at all. If you keep it during a migration
(for example for a Bootstrap plugin's own styles), import it into the
reserved layer so every m3x layer beats it:

```css
@layer reset, bootstrap, tokens, bootstrap-compat, base, components, utilities, overrides;
@import url("bootstrap.min.css") layer(bootstrap);
@import url("m3x.compat.css");
```

Everything m3x defines beats the `bootstrap` layer, and because every
component owns its resting box (see [Box ownership](cascade-layers.md#box-ownership)), a Bootstrap theme in
that layer cannot leak spacing, borders, typography or effects into
components. Stock Bootstrap's own `!important` declarations (its utilities,
helpers and responsive navbar/offcanvas rules) are `var(--bs-*)`-driven almost
without exception, and m3x defines those variables, so they compute to M3
values too. The exceptions are covered by **importance parity**: the handful
with literal values (`.text-bg-*` forces `#fff`/`#000` text, `.link-*:hover`
a shaded hex), and the colour utilities stock drives through
`RGBA(var(--bs-*-rgb))` -- a raw channel list cannot be a `var()` reference,
so those triplets are build-time literals that stay on the page palette inside
a coloured surface or a `[data-contrast]` subtree, where `--bs-primary` itself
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
and, on a coloured surface or a forced-contrast subtree, stock's triplet-driven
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
  `.fs-*` uses Bootstrap's fluid sizes, `.float-*` is left and right
  (mirrored in rtl, as in `bootstrap.rtl.css`), `.z-*` is numeric, helpers own every property stock sets on the same class.

What can still reach a component is a host's **own** `!important` in the
`bootstrap` layer (or unlayered). Strip importance from that theme at build
time (`bootstrap.css` itself stays untouched), extend the parity block, or
isolate with Shadow DOM. Blanket `!important` inside m3x would not help:
`bootstrap` precedes every m3x layer, so a theme's important declaration
beats an m3x important declaration regardless, while m3x's would beat every
normal declaration you write.

## Migration zones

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

## Interop table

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
| `.btn-group`, `.btn-check` | `.m3-button-group--connected`, `.m3-toggle-input` | No | horizontal groups render as connected button groups (checked member = primary); `.btn-group-vertical` stacks |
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
| `.placeholder` (+ glow/wave) | `.m3-skeleton` (does not move) | No | sizes (`.placeholder-lg` etc.) intentionally not shipped |
| `.popover` | `.m3-tooltip--rich` | Yes (trigger/position) | arrows are dropped (M3 has none) |
| `.tooltip` | `.m3-tooltip` | Yes (trigger/position) | CSS-only anchor pattern available |
| `.progress`/`.progress-bar` | `.m3-progress` | No | not the same box: `.progress` keeps Bootstrap's 1rem bar and its centred label (`--m3-progress-bootstrap-*`), `.m3-progress` is M3's 4px indicator with the stop dot and gap. Colour and shape are M3's in both. Inline `width` and `--m3-progress-value` both work |
| `.spinner-border`/`.spinner-grow` | `.m3-spinner` | No | |
| `.toast` | `.m3-snackbar` | Yes (show/hide timing) | |
| `.table` + variants | `.m3-table` | No | striped/hover ride the state-layer opacities |
| `.form-control` | `.m3-field` (filled) | No | |
| `.form-select` | `.m3-select` | No | |
| `.form-check` / `.form-switch` | `.m3-checkbox`/`.m3-radio`/`.m3-switch` | No | |
| `.form-range` | `.m3-slider` | No | |
| `.input-group` (+ `-sm` / `-lg`) | -- (field-aware joining) | No | the field sets the height; a button stretches to it |
| `.form-floating` | `.m3-field` floating label | No | identical markup shape (input then label); the anatomy slots are m3x-only |
| validation (`.is-invalid`/`.was-validated`) | `:user-invalid`, `aria-invalid="true"` | No | **pixel-identical error treatment by construction** |
| grid (`.container`, `.row`, `.col-*`, `.g-*`, `.grid`) | -- (token-driven, same contract) | No | responsive across `$grid-breakpoints` |
| utilities (`.d-*`, `.m-*`, `.text-*`, `.bg-*`, `.rounded-*`, ...) | -- (generated from tokens) | No | no `!important`; opacity contracts via `color-mix()` |
| helpers (`.visually-hidden`, `.stretched-link`, `.ratio`, `.sticky-top`, ...) | -- | No | in the `utilities` layer |
| `.text-black-50`, `.text-white-50` | -- | No | not shipped: a fixed colour that no theme or scheme can re-point. Use `.text-body-secondary`, or `.text-body` with `.text-opacity-50` |
| content (`.lead`, `.display-*`, `.h1`-`.h6`, `.blockquote`, `.img-fluid`, ...) | typescale utilities | No | |
| `.btn-toolbar` | `.m3-toolbar` / `.m3-toolbar--dense` | No | `.btn-toolbar` stays a wrapping flex row; drop Bootstrap groups, selects, and buttons into a dense m3x bar and they compact through its tokens |

**The current item** of a nav, navbar, pagination, list group, dropdown,
breadcrumb or carousel indicator is drawn for `aria-current="page"` or
`"true"` and `aria-selected="true"` as it is for `.active`, so what is
announced is what is shown. Bootstrap's own JavaScript sets both.

**State classes** (`.active`, `.disabled`, `.is-valid`, `.is-invalid`,
`.was-validated`) are read on Bootstrap's own classes only. When you move an
element to a library class, move its state too: `aria-current`,
`aria-selected` or `aria-pressed` for `.active`; `disabled` or
`aria-disabled="true"` for `.disabled`; `aria-invalid="true"` for
`.is-invalid`; `.m3-field--valid`, on the field, for `.is-valid`. Nothing
replaces `.was-validated`: `:user-invalid` waits for the user by itself.

**Additive M3 components with no Bootstrap ancestor:** icon buttons, FABs,
segmented buttons, chips, navigation bar / rail / drawer, bottom app bar,
search bar, sliders beyond `form-range` styling, snackbar (as a class), date/
time fields, dividers.

**m3x extensions, in neither Bootstrap nor M3:** surfaces and
tones (`.m3-surface-*`, `.m3-tone-*`), the colour palette popover (`.m3-color-palette`), the
disclosure (`details.m3-disclosure`), the alert, breadcrumb and pagination
(`.m3-alert`, `.m3-breadcrumb`, `.m3-pagination`), the dense editor toolbar
(`.m3-toolbar--dense`), the table (`.m3-table`) and skeleton (`.m3-skeleton`), the emphasis channel (`--m3-sys-emphasis-*`), and the
library globals M3 publishes no token set for -- spacing, density, stroke
widths, z-index. All are built from M3's tokens and follow its state and
shape system; none is an M3 component.
