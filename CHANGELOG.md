# Changelog

All notable changes to m3x. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[semantic versioning](https://semver.org/).

## 2.0.0

**The Bootstrap layer is no longer in the default build.** `dist/<theme>.css`,
`m3x/src` and `themes/<name>` hold the library's own classes alone, 41 to 47%
smaller. A page with Bootstrap markup loads `dist/<theme>.compat.css`, or
`themes/<name>/compat` in Sass, and looks as it did.

### Added

- Classes for composing, in every theme and as Sass mixins
  ([Utility classes](docs/utilities.md)):
  - **layout** `stack`, `cluster`, `split`, `auto-grid`, `content-width`,
    `grow`, `gap-*`, `pad-*`, `pad-inline-*`, `pad-block-*`, `align-*`,
    `justify-*`;
  - **surfaces** `surface-*` (the neutral steps, each accent and status, and a
    `-strong` of each), which set background, text, muted text, borders, accent
    and focus ring together;
  - **tones** `tone-*`, which colour a component by meaning and keep its hover
    and press;
  - `visually-hidden`, `visually-hidden-focusable`, and `radius-*` in every
    theme.
- Native components: table, skeleton, alert, breadcrumb and pagination.
- `aria-disabled="true"` looks as `disabled` does on buttons, chips, items,
  tabs, pages and navigation ([the list](docs/states.md#disabled)), so a link
  drawn as a button can be. Checkbox, radio and the time picker's input have an error look
  (`aria-invalid="true"`), and `field--valid`, `select--valid` and
  `datetime--valid` mark a value a script has accepted.
- [Migrating from Bootstrap's utilities](docs/migrating-from-bootstrap.md).
- Mixins `when-disabled()` and `pressed()`.

### Changed

- `$enable-bootstrap-compat` is `false` by default.
- `btn-check` is `toggle-input`, and `btn-group` is
  `button-group--connected`.
- Fluent's dark tertiary colour is `$colorPaletteBerryForeground2`, and
  Carbon's accent on its two highest light surfaces starts from its hover
  colour. Both were under 4.5:1 there.

### Removed

- The `.core.css` files and `themes/<name>/core`: use the plain names.
- `bg-*`, the token islands (`island--*`) and `text-*-container`: use
  `surface-*`. Muted text on a strong `bg-*` fell as low as 1.0:1, a `bg-*` on
  a control took away its hover, and `text-*-container` was the background's
  colour used as text.
- Material's `m3-text-{primary,error,on-surface,on-surface-variant,outline,inverse-primary}`
  and `m3-shape-{small,medium,...}`: use the names the other themes have,
  `text-accent`, `text-danger`, `text-muted`, `radius-*`. The shape library
  (`m3-shape-heart`) stays.
- `.active`, `.disabled`, `.is-valid`, `.is-invalid`, `.was-validated` and
  `[data-bs-theme]` on the library's own components: they read `aria-current`,
  `aria-selected`, `:disabled`, `aria-disabled`, `aria-invalid`,
  `:user-invalid` and `[data-theme]`. The Bootstrap layer still answers to all
  of them.
- The `btn-bootstrap-*` and `progress-bootstrap-*` tokens moved to the
  Bootstrap layer.

### Fixed

- Small targets: a chip's cross, a carousel's dots and a dense toolbar's split
  toggle take a tap at least 24px wide (WCAG 2.5.8). In Apple, day cells, rail
  and drawer items, tabs, page buttons and split toggles are 44pt.
- A checkbox stays where it is when it is ticked. Beside text, and in a table
  row, it moved up by 3 to 6px.
- A link with a class of your own has the page's link colour. In a build
  without the Bootstrap layer it had the browser's.
- Neutral: the switch's track has its colour. A helper missing from the
  theme's file left the declaration invalid.
- `.list-group-item-action` has the list's border, in every theme. Only the
  line above it was drawn.
- `.list-group-flush` and `.accordion-flush` draw only the lines between their
  items, as in Bootstrap, not one above the first and below the last. In a
  card, a list is ruled off from the parts beside it once.
- A disabled `.nav-link` (in tabs, pills, an underlined nav and a navbar) looks
  disabled, and so do a disabled `.m3-tabs__tab`, `.m3-nav-bar__item` and
  `.m3-search__input`. They looked like enabled ones.
- The buttons of a `.btn-group` share its width (`.w-100`) and one height, and
  a long label wraps where the group would be wider than its container.
- `.nav-fill` and `.nav-justified` tabs are clickable over their whole share of
  the bar, not only at the label.
- An `.input-group` in a `.btn-toolbar` stays on the row.
- `.placeholder-glow` and `.placeholder-wave` keep the box of their element: two
  paragraphs of placeholders ran into each other.
- Short words stay whole when space is tight. A `.btn` or `.m3-btn` beside a
  form field ("Sear/ch" in a search form), a link in a nav or a pagination, a
  form label, a card title and a `.table` column could shrink to a letter a
  line. They stop at their longest word now, as in Bootstrap. So a row of tabs
  with `.flex-nowrap` can be wider than a phone, and so can a long address in a
  `.table` cell: put the table in `.table-responsive`, or use `.text-break` on
  the cell, its row, the table or anything around it. A `.pagination` that does
  not fit takes a second row; its links lay over each other.
- A `.list-group-item` that holds a heading, a paragraph, a list, a line break,
  a form, a table, a `.d-block`, or a `<div>` with another `<div>` or `<small>`
  after it stacks its content, as in Bootstrap; it was laid out in a row. For a
  row, add `.d-flex`. Text with only an icon, a picture, a badge or a checkbox
  stays the row it was.
- `.w-25`, `.w-50`, `.w-75` and `.w-100` on a `.btn` win over a theme's minimum
  width (Fluent's).
- The controls in a `.btn-toolbar` each keep their own height, in the middle of
  the row, beside a taller field.
- An accordion or a list group nested in a flush one has all its lines. As in
  Bootstrap, an item is flush only as a child of the flush group, not inside
  an element of the page's between them.
- Carbon, on a phone (under 600px): a `.btn` or `.ui-btn` with a field,
  another button or a dropdown next to it in the markup has 16px at both ends,
  not 64px at its end, whether they share a line or not. Two buttons beside a
  field ran out of the page, and three in a row were split into letters. A
  button with none of them next to it, and every button on a wider page, keeps
  the 64px.
- A radio group in a horizontal form (`<fieldset class="row">`) stands beside
  its `<legend>`, not under it.

## 1.13.0

### Changed

- An `<hr>` without a class has 16px above and below it, as in Bootstrap and as
  one with a class. It had none and touched the text on both sides.
- The Bootstrap theme's `.alert-*` and `.list-group-item-*` (not `light` and
  `dark`) take their border from `--bs-*-border-subtle`'s colours, as in
  Bootstrap. The list items had the plain list border.
- The Bootstrap theme's `--bs-*-border-subtle`, and the `.border-*-subtle`
  utilities that use them, are strong enough to see at high contrast: the
  status's `-text-emphasis` colour, or the plain border's for `light` and
  `dark`.

### Fixed

- Carbon, in forced colours: a focused `.form-control` or a field without a
  class draws its ring round the field, as the library's own fields do, not
  inside its border.
- A disabled `.list-group-item-*` looks disabled, in every theme. Its text kept
  the full colour of its status. An active one takes the active item's text
  colour, to go with its background.

## 1.12.0

### Changed

- A `<table>` and a `<caption>` without a class get Bootstrap's base styles:
  borders collapse, and the caption is below the table, padded and aligned to
  the start. The caption keeps the text colour around it, where Bootstrap mutes
  it, so that it reads on a toast or a filled block.

## 1.11.0

### Added

- `--bs-secondary-color-rgb` and `--bs-tertiary-color-rgb`, which stock
  Bootstrap defines and no theme did.
- Bootstrap's per-component custom properties (`--bs-btn-bg`,
  `--bs-card-spacer-x`, `--bs-modal-border-radius`, ...) work on every theme.
  289 of them did nothing before. What a page sets on a component wins, and
  what it does not set stays the theme's: no page that sets none looks any
  different. See [Component variables](docs/bootstrap-interop.md#component-variables).
- Every custom property of stock Bootstrap's `:root` has a value: its named
  colours (`--bs-blue` ... `--bs-gray-900`, set with `$bootstrap-colors`),
  `--bs-link-decoration`, `--bs-border-radius-2xl`,
  `--bs-focus-ring-opacity` and the four `--bs-form-valid-*` and
  `--bs-form-invalid-*` colours.
- `--bs-form-check-bg`, `--bs-form-check-bg-image`, `--bs-form-switch-bg`,
  `--bs-form-select-bg-img`, `--bs-body-text-align` and
  `--bs-focus-ring-x`, `-y` and `-blur` do what they do in Bootstrap.

### Changed

- The layers of a page (`--m3-sys-z-sticky`, `-nav`, `-overlay`, `-snackbar`,
  `-tooltip`) are numbered 1020 to 1080, Bootstrap's range, not 30 to 70. Their
  order is the same. `.fixed-*` is 1030 and `.sticky-*` 1020, as in Bootstrap.
  **A page's own layer numbered between 30 and 1080 to sit above a bar, dialog
  or tooltip needs a higher number now.**
- `.vr` is one letter tall, in the text's colour at 25%, and `.icon-link` has
  Bootstrap's gap and underline, as in stock.
- The Bootstrap theme takes Bootstrap's own values for the `.rounded-*`
  scale, `.border-*-subtle`, `.bg-light-subtle`, `.bg-dark-subtle`,
  `.text-light-emphasis`, `.text-dark-emphasis`, `.text-body-emphasis`,
  `.img-thumbnail`'s corners, `.text-body-tertiary` (it was nearly invisible, 1.3:1 on white; Bootstrap's
  is 3.1:1) and the text of `.text-bg-light` and `.btn-light`.
- `--bs-font-monospace` is Bootstrap's list; it no longer starts with
  `ui-monospace`.
- `address`, `caption`, `dd`, `kbd`, `pre` and `table` with a class on them get
  Bootstrap's base styles, as under stock: a classed `kbd` is a key again, a
  classed `pre` scrolls, a classed `table` collapses its borders. They have no
  specificity, so what a class sets still wins. `$bootstrap-kbd-padding` sets
  the key's padding.

### Fixed

- A `kbd` inside a `kbd` no longer draws a second box.
- `.form-control-plaintext` on a `<p>` has no margin below it, as in stock.
- Fluent 2: `.text-body-tertiary` (`--bs-tertiary-color`) is readable. It was
  the border colour, 1.5:1 on white and 2.9:1 on the dark page, and is now
  Fluent's own `colorNeutralForeground4`, 5.0:1 and 5.8:1.
- `.text-body-tertiary` in a token island is the island's muted text colour, in
  every theme. It was the page's border colour, invisible on some islands.
- Material: text and icons on primary and tertiary (`--md-sys-color-on-primary`,
  `-on-tertiary`) were a pale pink in every browser that supports relative
  colour, and are now white, as M3 has them. The runtime palette kept the
  seed's chroma at tones 0 and 100, which are black and white.
- `--bs-progress-bg`, `-height`, `-bar-bg` and the rest of the progress
  variables set on a `.progress` have an effect.
- `.btn-group-vertical` rounds its top and bottom, not its left and right
  ends; the first of a stack of `.btn-check` labels keeps its corners, and
  dropdowns inside join the stack.
- A stock Bootstrap imported into `@layer bootstrap` no longer changes the
  width of a modal or the height of an offcanvas.

## 1.10.0

### Fixed

- `.invalid-feedback` and `.valid-feedback` show only when their field is
  invalid or valid. They were always shown.
- `.float-*-start` and `.float-*-end` swap sides in rtl.
- `.bg-body-secondary` and `.bg-body-tertiary` (`--bs-secondary-bg`,
  `--bs-tertiary-bg`) were the wrong way round: tertiary is the fainter.
- `.text-start`, `-center` and `-end` reach the parts of a component inside, so
  `.card.text-center` centres its body. Pills in a column start where links do.
- A checkbox, radio or switch in a `.form-check` sits level with the first
  line of its label in every theme.
- A `fieldset` or `legend` with a class loses the browser's frame, as one
  without a class did.
- `.col` has stock's `0` flex basis.
- Text contrast below 4.5:1: status and accent colours on tinted surfaces in
  Apple, an invalid field's floated label and tertiary text in Bootstrap,
  the caps of a `.text-bg-*` card, and the active label of the adaptive
  navigation at its widest.

### Changed

- Apple: the light accent and status colours are 1% darker, the dark danger
  colour a little lighter, and the highest surface is systemGray5. Bootstrap:
  the dark highest surface is `#343a40` and the dark tertiary colour
  `#c29ffa`.

### Added

- The component token `field-label-error-color`: an invalid field's floated
  label, by default the field's error colour.
- Four example pages in `demo/examples/`: a dashboard, a checkout, a sign-in
  and a landing page.
- Three test suites on every theme: `test/layout.js`, `test/keyboard.js` and
  `test/examples.js`. `test/aria.js` now runs on every theme too.
- The regression loop ([docs/regression-loop.md](docs/regression-loop.md)):
  suites that hold the library to the published Bootstrap and Material
  packages and to the last release's API, and mutation testing
  (`npm run mutate`).

## 1.9.0

### Changed

- A page that closes a Bootstrap `.offcanvas` by removing `.show` itself,
  without Bootstrap's JavaScript, hides the panel at once instead of sliding
  it out, as stock Bootstrap does.
- An open dialog whose title, content and actions are its own children is a
  flex column, so its content can scroll between the other two.

### Added

- Three test suites on every theme: `test/interop.js` (every class Bootstrap 5.3
  defines is styled, or listed as a gap), `test/bootstrap-js.js` (Bootstrap's own
  JavaScript, used with the mouse and keyboard, with stock `bootstrap.css` as
  the control) and `test/variants.js` (states told apart, size scales that rise,
  wrapped labels, surfaces longer than the screen). Each suite lists its
  intended exceptions.
- The Bootstrap 5.3 classes that did nothing: `.h1` to `.h6`,
  `.table-responsive-*`, `.modal-fullscreen-*-down`, `.dropdown-menu-*-start`
  and `-end` from a breakpoint up, `.col-form-label` and its sizes,
  `.input-group-sm` / `-lg`, `.pagination-sm` / `-lg`, `.card-header-tabs`,
  `.card-header-pills`, `.navbar-nav-scroll`, `.dropdown-menu-dark`,
  `.carousel-dark`, `.modal-static` (a static backdrop's dialog answers a
  click), `.link-offset-*-hover` and `.link-underline-opacity-0`. All are drawn
  from the theme's own roles; the dark ones switch the theme's scheme rather
  than set colours. `.text-black-50` and `.text-white-50` are left out on
  purpose (docs/bootstrap-interop.md).
- Themes can name the colours a selected button takes,
  `btn-selected-container-color` and `btn-selected-label-color`
  (`docs/theming.md`).

### Fixed

- An `<svg>` or `<img>` icon in a button, menu item or navigation drawer item
  keeps its size beside a label that wraps, instead of being squeezed.
- A popover menu longer than the screen stays on it and scrolls. It grew past
  both ends, so its first and last items could not be reached.
- A dialog longer than the screen opens at its top and keeps its title and
  actions in view while its content scrolls. The whole dialog scrolled, and
  opened at its end, where `showModal()` focuses the first button.
- Carbon and Fluent 2: a selected button or icon button looks selected,
  whether by `aria-pressed="true"`, a checked `.m3-btn-check` or Bootstrap's
  `.active`. Neither theme morphs or tints a selection, so several looked
  the same on and off.
- Bootstrap's `.offcanvas` and `.offcanvas-<breakpoint>` are hidden as soon as
  they have slid out. The panel stayed rendered off the screen, its links still
  reachable with Tab, for one more exit duration after `hidden.bs.offcanvas`.
- A button in an `.input-group` is as tall as the field it joins. In Carbon it
  stood 8px taller.
- `.link-underline-opacity-*` works beside `.link-underline` and
  `.link-underline-<colour>`, which reset it.
- `.modal-fullscreen` scrolls its body and keeps its title and actions in
  view, as stock Bootstrap does.
- A standard icon button toggled by a checked `.m3-btn-check` takes the
  selected icon colour, as `aria-pressed="true"` already gave it.

## 1.8.0

### Changed

- A prefix reserves its own width, whatever its length, where the browser has
  `:has()` and container query units. `--m3-field-affix-size` is now what a
  suffix reserves (and a prefix in older browsers), and defaults to 48px
  instead of 24px, so `USD` no longer runs into the value. A field
  with a prefix is a size container, so a shrink-to-fit one is as wide as a
  default input.
- In a labelled field, the prefix and suffix are hidden until the label
  floats, as in M3, and the label sits on the text column rather than after
  the prefix.
- A filled field with a floating label (`.m3-field--filled`,
  `.form-floating`) stops shrinking with density where its label and value
  would overlap: 48px in Material, Neutral and Apple, 53px in Bootstrap,
  44px in Fluent 2, 42px in Carbon.
- Labels, values and supporting text share one column in every field and
  control: `--m3-field-padding-inline` now measures from the box's edge, its
  border included. Outlined controls add no pixel to it (16px in Material,
  Neutral and Apple); Bootstrap and Fluent 2 use their own 13px, labelled
  fields too. A custom value moves text in plain outlined controls 1px
  towards the edge.
- `.fs-1` to `.fs-6` take Bootstrap's 1.5 line height instead of the body's
  fixed one, which overlapped wrapped `.fs-1` to `.fs-4` lines. Headings keep
  their own. Single lines are taller too: `.fs-1` is 60px, from 20px (24px
  in Bootstrap).

### Added

- `--m3-field-affix-gap`, the space between a prefix and the value (2px in
  Material, 4px elsewhere).

### Fixed

- Filled fields centre the floated label and the value as one block: they
  were 1.5 to 4px apart with 10 to 13px empty below, and overlapped at
  compact density. Material now matches M3's 8dp / 16dp / 24dp / 8dp, and
  `.form-floating` uses the same geometry.
- An outlined field's label, floated label and value share one text column;
  they were up to 3px apart.
- Selects centre their value at every size and density: it sat up to 7px off
  and ran into the bottom border at compact density. Nav pills centre their
  label, which spilled out of a compact pill.
- Fields, selects and nav pills never get shorter than their text (Fluent 2's
  `.form-control-sm` shrank to 12px around a 20px line).
- A placeholder no longer paints under a resting label: it shows once the
  label floats (with `:has()`), as in `.form-floating`.
- A filled textarea's text, and a `.form-floating` textarea's, scrolls under
  the floated label instead of over it.
- A prefix or suffix in a textarea sits on its first line; it was centred in
  the field's height, up to 3px off, or 7px at compact density.
- Text in cards, sheets, carousels, tables and other surfaces keeps the body
  style's letter-spacing instead of `normal`; `<small>`, `<sub>`, `<sup>`,
  `.small`, `.initialism` and `.fs-*` take their own style's rather than the
  body's; Apple's and Carbon's floated labels take their small text's.

## 1.7.0

### Added

- **Chart tokens** (`chart` in `$components`): a contract between the theme
  and a chart library that draws on a canvas, which cannot read `var()`,
  `light-dark()` or `color-mix()`. `.m3-chart` resolves every `--m3-chart-*`
  token into a registered readout, `--_chart-<token>`, so
  `getComputedStyle()` answers with absolute colours, pixels and numbers in
  either scheme, at any contrast level and inside an island. Eight
  categorical colours, seven sequential and seven diverging steps;
  `--ordinal`, `--sequential` and `--diverging` choose what fills
  `--m3-chart-series-1` to `-8`, and `.m3-chart-palette` paints the same
  colours as a strip, without a script. The library still ships no
  JavaScript: `docs/components/chart.md` shows how to read the values and
  `docs/echarts.md` designs an Apache ECharts theme on them.
- Every theme brings its own series: the HIG's system colours in Apple,
  `@fluentui/react-charts`' palette in Fluent 2, `@carbon/charts`' in Carbon
  (with its blue and its red and cyan ramps), Bootstrap's own hues, and
  m3x's own in Material and Neutral. `test/chart.js` holds them to
  colour-vision, lightness, chroma and contrast gates and lists where a
  published palette misses one; `test/sources.js` checks the values against
  their sources.
- `dist/*.tokens.json` carry the chart tokens. The build grows by about
  21 KB minified (2-5%); leave `chart` out of `$components` to drop it.
- Bootstrap components draw their current item from the ARIA state that
  announces it as well as from `.active`: `aria-current="page"` or `"true"`
  and `aria-selected="true"` on `.nav-link` (tabs, pills, underline, navbar),
  `.page-item` and `.page-link`, `.list-group-item`, `.dropdown-item`,
  `.breadcrumb-item` and carousel indicators. The specificity is `.active`'s.

### Changed

- `npm run watch` skips the optimizer and builds themes in parallel, so an
  edit shows sooner; `npm test` and `npm pack` rebuild what it leaves.
  `npm run build` builds themes in parallel too.
- `src/compat/_bootstrap-components.scss` is split into one partial per
  Bootstrap component under `src/compat/bootstrap/`. The output is the same.
- Build plumbing is no longer forwarded by `@use "m3x/src"`: the mixins
  `accent-fill-reset`, `accent-state`, `emit-ownership`, `emphasis-layer`,
  `enter-travel-property`, `fill-state`, `global-token` and
  `own-*-declarations`, and the functions `accent-states`, `cap-chroma`,
  `oklch-str`, `raw`, `rgb-triplet`, `scheme-scopes` and `tone-l-str`. None
  was documented; every documented function and mixin, and every component
  mixin, is still there.
- The README is a front page now (3,266 lines became about 400): quick start,
  themes and sizes, a line on each component, and how to override. Everything
  else moved, word for word, to `docs/`: one page per component in
  `docs/components/`, and pages for colour, tokens, typography, elevation,
  motion and shape, icons, states, utilities, conformance, Bootstrap interop,
  cascade layers, browser support, accessibility, printing, the Sass API, the
  build and the tests. [docs/README.md](docs/README.md) lists them. The
  README keeps an anchor for each component and main section, so old links to
  those still land on a line that leads to the page.
- The npm package includes those pages (`docs/*.md`, `docs/components/`; not
  the screenshots or the motion review records), so what the README used to
  hold is still there offline.
- The last five rows of the Bootstrap interop table (grid, utilities, helpers,
  content classes, `.btn-toolbar`) are part of the table again; a blank line
  had cut them off.
- `test/docs.js` checks every relative link and `#anchor` in the README,
  `CLAUDE.md`, `docs/` and the whole changelog, and that `docs/README.md`
  links to every page; `test/aria.js` runs the examples on every page.

## 1.6.0

### Fixed

- Browsers above the `@layer` floor but without `:has()` (Chrome 99-104,
  Firefox 97-120) dropped the shared ownership rules whole, because a
  `:has()` entry (the segmented button's, Bootstrap's split button's) sat in
  their selector lists: no component's box or generated content was owned
  there. Such entries are now collected inside forgiving `:is()`, same
  specificity, and the `static` suite fails any newer selector that shares a
  list with older ones outside `:is()` or `@supports`.

- A carousel track shows keyboard focus. The markup contract puts
  `tabindex="0"` on `.m3-carousel` so the keyboard can scroll it, but the
  track drew no focus indicator in any theme; it now takes the theme's
  focus ring, like every other control. `test/fixtures/sink.html`'s
  carousels carry the documented `tabindex`, so `test/a11y.js` holds it.
- The date picker paints the states a screen reader announces. A selected
  day or year is `aria-pressed="true"` (a `<button>` cannot carry
  `aria-selected`, which the picker read alone) and today is
  `aria-current="date"`, which the documentation used but the CSS did not
  read (only `.m3-date-picker__day--today` drew the ring). Both are
  additive: `aria-selected`, `.m3-date-picker__day--selected` and
  `.m3-date-picker__day--today` paint as before.
- The documented markup follows the WAI-ARIA Authoring Practices. In the
  README, the partials' headers, `demo/index.html`, `demo/catalog.html`
  and `demo/themes.html`: dialogs and sheets are named by their titles;
  tooltips are their triggers' `aria-describedby`; tabs name their panels;
  the FAB menu, the catalog's popover menu and the date picker are no longer
  `role="menu"` or `role="grid"` (each promised arrow-key handling no script
  provides), and the date picker's month is a group of toggle buttons;
  navigation rails and drawers are `<nav>`, not `<aside>`; ligature icons
  are `aria-hidden`; a text field with supporting text, a counter or a
  button names its input with `aria-labelledby` and describes it with
  `aria-describedby`, and an input chip's checkbox no longer takes in its
  remove button's name; segmented buttons, button groups and toolbars are
  named; switches are `role="switch"`; progress bars are named and announce
  the value they draw; snackbars are `role="status"`; a badge's count is in
  its control's name and the badge `aria-hidden`; the scrolling demo frame
  and the demo carousel are focusable regions. Each component's **Yours**
  row says what is left to the consumer's markup or script.
- `demo/catalog.html`: the colour swatches' token names and four tonal-ramp
  steps reach 4.5:1 (they drew Bootstrap's code colour, and white on a
  tone-50 step), and `demo/index.html` no longer sets a label in
  `.text-body-tertiary`, which the theme maps to Bootstrap's de-emphasised
  colour below 4.5:1.

### Added

- Text fields draw their error state for `aria-invalid="true"` as well as
  `.is-invalid` and `:user-invalid`, so the state a script announces and the
  state that is drawn cannot disagree. The `aria` suite checks the parity.

- `test/aria.js` (`node test/run.js aria`): axe-core (a new devDependency)
  and the library's own APG checks on the fixture, `demo/index.html`,
  `demo/catalog.html` and the theme demo, and on every HTML example in the
  README and in the partials' headers, in Material and Neutral, light and
  dark. Its commented `ALLOW` list holds the exceptions, each with its
  reason, and fails on an entry that no longer matches anything.

### Changed

- **Smaller `dist/` files, same stylesheet.** The build passes Sass's output
  through a new optimizer, `scripts/optimize.js` (postcss, a new
  devDependency), before writing `dist/`. It merges rules with the same
  selector, rules with the same declarations and conditional blocks with
  the same prelude (a layer's dozens of `@media (prefers-reduced-motion:
  ...)` blocks become a few), moves declarations several rules share into
  one rule over all their selectors, and drops repeated declarations and
  the whitespace Sass leaves after commas in standard properties' values.
  Every move stays inside its layer and condition and is made only where
  no rule it passes could compete with it in the cascade: no shared
  property family (shorthands, logical twins and prefixed aliases count as
  one), or another pseudo-element, or another specificity, or an exclusive
  media query. Selector lists are joined only when both are valid in the
  same browsers, so a `:has()` rule never joins a plain one, and token
  tables (schemes, contrast tiers, islands) stay whole. With the date and
  time input change below, every build is 8-11.5% smaller minified
  (Material 898 KB to 826 KB, its core 570 KB to 522 KB, Neutral 727 KB to
  660 KB) and 2-3.3% smaller gzipped; the expanded files shrink as much. `dist/<name>.css` and `.min.css` stay the same
  stylesheet rule for rule. Builds you compile yourself with `@use` are
  Sass's output as before. `dist/*.tokens.json` list the same tokens; some
  keys within a group come in a different order.
- **Date and time inputs: one selector per class.** `.<p>-datetime` and
  `.<p>-datetime--filled` are matched as `input.<p>-datetime:is([type="date"],
  [type="time"], [type="datetime-local"], [type="month"], [type="week"])`
  instead of five `input[type="..."].<p>-datetime` selectors, so each of
  their state and slot rules is written once instead of five times. Same
  elements, same specificity (0-2-1).
- **`test/optimize.js`**, a thirty-first suite: the optimizer's decisions on
  small stylesheets (what must stay apart, what may merge), `.css` and
  `.min.css` rule for rule, and every theme's fixture computing every CSS
  longhand, pseudo-elements included, the same under `dist/` as under
  Sass's own output, light and dark, with every hover, focus and active
  rule made to match. `test/components.js` compares the default selection
  to `dist/` through the same optimizer, and `test/docs.js` measures the
  shape library between two optimized builds (now ~26KB).


## 1.5.0

### Fixed

- Anchored popovers no longer move toward their trigger when the browser
  flips them. The split-button menu dropped 4px into place even when it
  opened above its toggle. The dense toolbar's menus, colour palette and
  split menu did the same, and the select's picker did it when it opened
  above the select. The FAB menu rose toward the FAB when it opened below
  it, and a submenu dropped down across its item on either side. CSS cannot
  tell a surface which `position-try-fallbacks` placement the browser
  chose: an anchored container query styles only the surface's
  descendants, and only in Chromium, and `@position-try` cannot set a
  translate. So every surface anchored with fallbacks now fades in place,
  in and out, on its theme's own timing (new `m.enter-in-place` and
  `m.$enter-travel`; `menu.popover-entry` takes `$travel`). Menus with no
  anchor, which the UA centres, keep their drop. Reduced motion is
  unchanged (a fade). `docs/motion.md`, "Anchored surfaces fade in place",
  lists every anchored surface and its fallbacks.
- `test/motion.js` opens each anchored surface (split-button menu, submenu,
  dense toolbar menu, palette and split menu, FAB menu, rich tooltip,
  select picker) where each of its placements is forced, in LTR and RTL. It
  fails if the entrance moves toward the trigger, the exit moves away from
  it, or the surface moves across it.
- Printing, in every theme (Chromium's default economy print, background
  graphics off):
  - checkboxes, radios and switches (`.form-check-input` too) printed
    blank, checked or not, and their state-layer gradient printed as a
    white disc over the label beside them; linear and circular progress
    printed no value. They now keep their colours in print
    (`print-color-adjust: exact`), as Bootstrap 5.3's `.form-check-input`
    and Carbon's checkbox and radio do.
  - a `[data-theme="dark"]` or `[data-bs-theme="dark"]` page or scope
    printed its light text grey on white (2.3-3.6:1), or with backgrounds
    on as a near-black sheet. Paper is light now: `color-scheme: light`
    under `@media print`, and the roles `light-dark()` cannot carry
    (Neutral, Fluent 2 and Carbon's shadows and opacities, the `--bs-*-rgb`
    triplets) take their light values, under the dark preference too.
  - the pinned components (`.m3-fab--fixed`, `.m3-nav-bar--fixed`,
    `.m3-rail--fixed`, `.m3-bottom-app-bar--fixed`, `.m3-toolbar--fixed`,
    `.m3-snackbar--fixed`) and `.m3-adaptive-nav` printed on every page over
    the text; they print once, in the flow.
  - an open modal dialog, sheet, drawer or rail printed on every page, its
    scrim as a white (or, with backgrounds on, grey) sheet that hid the
    document; it prints once, on the first page, with no scrim, and the
    edge-pinned ones without the shadow that fell onto the next page.
  - cards and list items (`.card`, `.list-group-item` included) split
    across page breaks; they move whole to the next page.
- Real-world text no longer breaks components, in every theme, light and
  dark, ltr and rtl, under WCAG 2.2 Text Spacing (1.4.12), at 200% text
  (1.4.4) and on a 320px screen (1.4.10):
  - Unbroken URLs, e-mail addresses and long compounds wrap inside their
    component instead of pushing it out of the page: the library's own
    `overflow-wrap` reset is `anywhere` (was `break-word`, which does not
    let a flex row shrink below its longest word). A `.list-group-item`, a
    menu item, a drawer item, a Bootstrap table cell and a toast header
    were 30-800px wider than a phone.
  - Segmented buttons and the navigation bar with five long labels no
    longer run out of the page (the group was 374px too wide at 320px) or
    print their labels over each other: segments and destinations shrink
    to their share, and a label that does not fit is cut at its own edge,
    its start kept (`safe center`). The track anatomy's columns
    (`minmax(0, 1fr)`) shrink too. The rail's labels stay inside the rail.
  - Chips are one line and never wider than their box (M3's Android `Chip`
    "does not support multi-line text"; Material Web ellipsizes; Carbon's
    tag truncates): a long label no longer wraps inside the 32px chip and
    over the chip below it.
  - A field's floating label is one line ending in an ellipsis inside the
    text column (Material Web's field label, Bootstrap's
    `.form-floating > label`): a long label no longer wraps over the
    outline or over the value.
  - Buttons (`.m3-btn`, `.btn`) are never wider than their box: a long
    label wraps and the button grows from its height (now a minimum), as
    Bootstrap's `.btn` does (`$btn-white-space: null`). In a dense toolbar,
    a one-line row that clips, labels keep their line. A `.btn` in an
    `.input-group` now stretches to its field's height, as Bootstrap's
    group does (`align-items: stretch`), rather than standing 40px tall
    beside a 56px field. A split button's
    halves stay level; the extended FAB's label is one line with an
    ellipsis (M3's `android:maxLines` 1).
  - Menus are never wider than the screen (`.m3-menu--static`: than its box), a
    long item wraps and grows, and a shortcut keeps one line until it would
    take half the item. Drawer items grow with a wrapped label and keep
    their count whole.
  - A snackbar's action and close button move below the message when it
    cannot keep a few words' width beside them (M3's long-action layout),
    instead of running the message out of the bar at 200% text.
  - The time picker's digits stay whole under text spacing (the input sizes
    to its value where `field-sizing` exists), its colon widens with the
    spacing, and its AM/PM selector widens for longer words ("vorm." /
    "nachm.").

### Added

- `test/print.js`: every theme printed to PDF and rasterised (poppler's
  `pdftoppm`, which CI now installs), checking the above and Bootstrap's
  `.d-print-*` utilities on library components.
- Mixins `print-exact`, `print-in-flow`, `print-once`, `print-no-scrim` and
  `print-unbroken` (forwarded by `m3x/src`), and a Printing section in the
  README.
- `.m3-segmented__text`, `.m3-nav-bar__label`, `.m3-rail__label` and
  `.m3-chip__text` (`.ui-*` in the other themes): optional wrappers that
  end a one-line label in an ellipsis where it does not fit, as M3, Apple
  and Carbon truncate those labels. The adaptive navigation's
  `__label` does the same.
- The `text` suite (`test/text.js`): German-length labels, unbroken URLs and
  e-mail addresses, Japanese and Arabic in 27 specimens, every theme, light
  and dark, ltr and rtl, at 320px, under WCAG 2.2 Text Spacing, at 200% on a
  desktop and at 200% on a phone.


## 1.4.0

### Changed

- README: a Quick start (install, load a theme, a first page, scheme,
  contrast and density, Sass configuration, the demos) and a table of
  contents at the top. The component catalog is now one section per
  component, each in the same shape -- classes, tokens, Bootstrap
  counterpart, what is yours, a markup example -- with the anatomy notes
  (carousel layouts, rail, slider, text field, dense toolbar, menus, date
  and time pickers) under their component, and a Utility classes section.
  Sections are reordered for a reader (components, then theming,
  foundations, interop, the layer contract, browser support), with nothing
  removed.
- Documentation corrected against the code: the size tables (every build
  had grown 5-10% since they were written), the shape library's size (~28KB,
  about 3%) and the no-shape-library button build (161 KB); the shape
  library's path (`src/themes/material/_shape-library.scss`); the number of
  test suites; the box-ownership audit's element count; which declarations
  `$enable-bootstrap-important-parity` marks `!important`; `npm run tokens`
  and `npm test`'s one-line descriptions; the Sass API block now lists every
  `!default` in `src/_config.scss` (`$font-family-plain`,
  `$font-family-brand`, `$root-font-size` and the `$bootstrap-*` contract
  were missing) and says that `$emphasis-pressed-state-layer-opacity` /
  `$emphasis-selected-state-layer-opacity` are not read by the build;
  `docs/theming.md` names the wavy progress classes in full,
  `docs/motion.md` the review-file pattern, and the catalog demo's interop
  table names `.m3-sheet--side`, a class that exists, for `.offcanvas`.
- `npm test` runs in about half the time, checking the same things:
  `test/run.js` starts the longest suites first; `test/states.js` takes its
  shots straight from the compositor with partial raster off (a partially
  re-rasterised rounded corner read a few pixels off on Apple's disabled
  filled select), stops shooting a state once a shot matches the resting
  look (the closest pair has decided already) and runs six pages at a time; `test/feedback.js` reuses a tab per worker and scheme
  instead of a new browser context per page; `test/a11y.js` shoots at the
  display's frame rate, which costs far less CPU than unthrottled frames;
  and `test/components.js` compiles in sass-embedded's native compiler (a
  new devDependency, used only at sass's own version), falling back to
  worker threads running sass.

### Added

- **docs** test suite (`test/docs.js`, no browser): every class, custom
  property, Sass variable, mixin and function, repository path, package
  specifier, npm script and suite named in README.md, `docs/*.md`, the
  newest CHANGELOG section and the demo pages exists in the builds, `src/`
  or `package.json`; links land on a heading; the Sass examples compile
  (and emit what their comments name); the size figures are within 4% of
  the build (`node test/docs.js --sizes` prints the tables); the README's
  Sass API block matches `src/_config.scss` and its list of forwarded
  functions and mixins is the module's public API; and every class a build
  draws is named in a document (`node test/docs.js --undocumented`).
  Example names that are not claims are in its commented `ALLOW` list.
- `test/mobile.js`: at 320x568, 360x740 and 390x844 with touch, ltr and
  rtl, in every theme, tooltips at the edges, split-button menus, modal
  dialogs and sheets stay on the screen (dialogs with their last action
  reachable), and no tab label runs out of its tab.
- `test/elevation.js`: every raised surface in every theme, light and dark,
  measured against its page (1.08:1, Neutral 1.25:1, forced colours 3:1),
  and the shadows Fluent 2, Carbon and Bootstrap surfaces render checked
  against their packages. `test/sources.js` checks Carbon's elevation ramp
  in both schemes.
- Theme choices `<slot>-elevation` (a surface's level on the theme's ramp)
  and `surface-outline-color` (a hairline on floating surfaces at rest);
  `elevation($level, $slot)` takes the slot.

### Fixed

- A partial `$bootstrap-dimensions` override (`("modal-width": 600)`)
  keeps the other defaults instead of failing with `Undefined operation`;
  an unknown key is a clear `@error`.
- Tooltips stay on a phone's screen. A tooltip centred on a trigger near
  either edge ran off it (at 320px a rich tooltip on an edge trigger lost
  120px of its text). Where anchor positioning and `anchor-scope` exist, a
  tooltip in an `.m3-tooltip-anchor` is now placed by the browser: above its
  anchor and centred on it while there is room, shifted inward to keep the
  new `--m3-tooltip-viewport-margin` (`--ui-tooltip-viewport-margin`) from
  the screen's edges when there is not, no wider than the screen allows, and
  flipped below when there is no room above. `--floating` tooltips take the
  same margin and flip (one at the top of the screen covered its trigger).
  Browsers without `anchor-scope` keep the absolute, centred tooltip. The
  margin is Material's 8px (MDC's `MIN_VIEWPORT_TOOLTIP_THRESHOLD`),
  Bootstrap's 0 (Popper's `preventOverflow` with no padding) and `space-2`
  elsewhere. No motion changed.
- Scrollable tabs scroll. A tab bar with more tabs than fit squeezed every
  tab below its label's width, so labels overprinted their neighbours; a
  tab now keeps its label's width and the bar scrolls, as M3's scrollable
  tabs do. `.m3-tabs--fixed` tabs still share the bar's width.
- A split button's menu opened at the start of a row near the bottom of the
  screen ran off the bottom: hung from the toggle's end edge it fit neither
  below nor above, so no fallback was taken. It now also tries the
  start-aligned placements, and last, centred across the whole width.
- Forced colours: cards, menus, dialogs, rich and plain tooltips, snackbars,
  sheets, modal drawers and rails, pickers, the search panel, the colour
  palette, the toolbar and Bootstrap's `.dropdown-menu`, `.modal-content`,
  `.popover` and `.toast` had no edge where box-shadow is dropped and fills
  are repainted to `Canvas` (1.00:1 against the page in every theme). Each
  now draws a hairline in `CanvasText` there (`surface-outline()`), in every
  theme.
- Neutral: raised surfaces did not read as raised. A card's edge was 1.10:1
  against the page in light and 1.05:1 in dark, menus and dialogs under
  1.2:1, where a shadow on the near-black page does not show at all. Every
  level now carries a hairline ring (black at 10%, white at 12% in dark)
  under a soft shadow that is darker in dark mode: 1.38:1 at the weakest in light, 1.28:1 in dark.
- Fluent 2: surfaces drew the wrong shadow. Dialogs had `$shadow16`, menus,
  listboxes and popovers `$shadow4`, cards `$shadow2`, toasts `$shadow16`.
  They now draw what Fluent 2's components draw: `$shadow4` on cards
  (`$shadow8` when an interactive card is hovered), `$shadow16` on menus,
  pickers and popovers, `$shadow8` on toasts, `$shadow64` on dialogs and
  overlay drawers. The ramp is `$shadow2`, 4, 8, 16, 64 (`$shadow28`, which
  only rings an active avatar, left it), so `--bs-box-shadow-lg` is now
  `$shadow16`.
- Carbon: the g100 (dark) floating shadow used white's `$shadow`
  rgba(0,0,0,.3) instead of g100's .8; modals drew a shadow Carbon's modal
  does not have, and a hovered clickable tile lifted where Carbon's only
  changes to `$layer-hover`.
- Bootstrap: `.shadow` rendered `$box-shadow-sm` and `.shadow-lg`
  rendered `$box-shadow`; menus and popovers took `$box-shadow-sm` where
  `$dropdown-box-shadow` and `$popover-box-shadow` are `$box-shadow`. The
  ramp now puts `$box-shadow-sm`, `$box-shadow` and `$box-shadow-lg` where
  `.shadow-sm`, `.shadow` and `.shadow-lg` read them. Dropdowns, modals,
  popovers and the other floating surfaces draw Bootstrap's 1px
  `$border-color-translucent` border, which is how Bootstrap separates them
  from the page in dark mode (a dark modal was 1.06:1 against the page; now
  1.89:1).

### Deprecated

- `$emphasis-pressed-state-layer-opacity` and
  `$emphasis-selected-state-layer-opacity` have had no effect since the shape
  families were replaced by M3's slot model. They still compile, and now warn
  when set; set the `--m3-sys-emphasis-*` tokens instead.


## 1.3.0

### Added

- `.m3-icon--mirror` (`.ui-icon--mirror` in the other themes): a directional
  icon -- back and forward arrows, a chevron that leads on, undo and redo --
  is flipped on the inline axis under `:dir(rtl)`, as Material's
  bidirectionality guidance asks. Works on an `.m3-icon` or an inline
  `<svg>`. The catalog and demo mark their back, forward, undo/redo and
  trailing-chevron icons with it.
- `test/anatomy.js`, in ltr and rtl: tooltips are centred on their anchor,
  `--fixed` snackbars and toolbars on the viewport, the dense toolbar's
  swatch bar under its icon; badges (and Bootstrap's
  `.start-100.translate-middle`) overhang the anchor's inline-end corner; a
  `size="3"` list box is three rows tall and a bare `multiple` four;
  `--mirror` icons and the date picker's arrows mirror only in rtl;
  Bootstrap's carousel chevrons point outward and its next slide waits at
  the inline end.
- `test/overflow.js` renders every page again with `dir="rtl"` on the root.
- Bootstrap compat: the documented markup that rendered unstyled now lays out
  as Bootstrap 5.3 does, in each theme's colours and shapes:
  `.list-group-horizontal(-sm ... -xxl)` and `.list-group-numbered`;
  `.card-group` (one row from sm) and `.card-img-overlay`; `.text-bg-*` on a
  `.card` or a `.toast` fills it; `.progress-stacked` segments; `.nav-underline`;
  `.valid-tooltip` / `.invalid-tooltip`; the responsive `.offcanvas-sm ... -xxl`
  (a panel below its breakpoint, a static, visible, transparent container from
  it up); `.table-active` and `.caption-top`; `.table-striped-columns`.
- `test/anatomy.js` measures Bootstrap's documentation markup (the new
  `#bs-docs` section of `test/fixtures/sink.html`), in ltr and rtl, wide and
  narrow.
- `.navbar-dark` (deprecated in Bootstrap 5.3, still shipped by it) is the
  same switch as `.navbar[data-bs-theme="dark"]`, and `.navbar-light` (a
  no-op since 5.2) the light one, so legacy `navbar-light bg-light` markup
  stays dark-on-light on a dark page.
- `test/cascade.js` renders the one-of-everything fixture with a dark
  subtree on a light page (`[data-theme]` and `[data-bs-theme]`), a light one
  on a dark page, and a dark one under `prefers-contrast: more`, and fails
  on any colour, background, border, shadow or accent that differs from the
  page in that scheme, in every theme. The fixture gains Bootstrap 5.3's
  navbar colour-scheme markup, which the contrast suite measures.
- **states** test suite (`test/states.js`): in every theme, light and dark,
  every disabled control in `test/fixtures/sink.html` and in the suite's own
  specimens (`test/fixtures/states.html`: disabled controls of every kind,
  read-only fields, interactive cards holding buttons) is hovered and
  pressed and every read-only text input hovered, and any change of computed
  paint or pixels fails; a button pressed inside an interactive card must
  leave the card's background alone; a disabled field, select and
  `.form-control` must not look enabled.
- Field state tokens: `field-disabled-container-color`,
  `field-disabled-outlined-container-color`, `field-disabled-indicator-color`,
  `field-disabled-outline-color`, `field-disabled-content-color`,
  `field-disabled-label-color`, `select-disabled-indicator-color`, and the
  optional `field-read-only-container-color` /
  `field-read-only-indicator-color` and `field-invalid-outline-width`
  (`docs/theming.md`, Field states).
- Mixin `m.state-layer-yields`: a container's hover and press tints stand
  down while a control inside it is hovered or pressed (`:has()`; without it
  the container keeps its states).
- Fluent 2 roles `color-stroke-disabled` and `color-text-disabled`.
- **feedback** test suite (`test/feedback.js`): hovers and presses every
  control in the fixture in every theme, light and dark, and measures each
  label against what the state paints behind it (4.5:1 text, 3:1 large text
  and icon-only glyphs; Material's M3 state layer at least 3:1). Before the
  fixes below it reported 255 failures across the non-Material themes.
- Optional roles `accent-hover-color` / `accent-pressed-color` (and
  `inverse-accent-hover-color` / `inverse-accent-pressed-color`): a theme
  that defines them has hovered and pressed controls re-point the accent to
  them, and accent fills take them as their colour instead of a tint of
  their label. Mixins `m.hover-opacity`, `m.accent-fill`,
  `m.accent-state-roles`.
- Component choices `state-layer-color` (the colour a hover or press tints
  with) and `menu-shortcut-active-color`.
- likeness: the unchecked switch, against Bootstrap's and Fluent 2's.

### Fixed

- Hovering or pressing an interactive card no longer shows the filled
  buttons inside it as hovered or pressed (Neutral, Bootstrap, Carbon,
  Fluent): a card keeps its own state tint but leaves the accent its
  controls inherit alone (`m.state-layer($accent: false)`).
- Apple: the light focus ring was 2.8:1 on systemGray5 and 2.3:1 on
  systemGray4, where filled controls and Bootstrap's `bg-body-tertiary`
  navbar sit. It is Blue mixed with 15% black (#0074D9), 3.1:1 or more on
  every light surface, as the theme's other system colours are mixed for AA.
- Bootstrap compat: the theme colours' `--bs-*-rgb` triplets stay at their
  light-scheme channels in dark mode and dark subtrees, as Bootstrap 5.3's
  do, so stock `!important` `.bg-*` utilities agree with the re-skinned
  ones; `--bs-link-color-rgb` follows the scheme on its own triplet.
- Bootstrap `.icon-link-hover`: in right-to-left text the icon nudged
  backward; it now moves toward the inline end, as `bootstrap.rtl.css` does.
- Right to left: a tooltip in a tooltip anchor sat one full tooltip width
  off its trigger, and a hidden rich tooltip made the page scroll sideways;
  `--fixed` snackbars and toolbars and the dense toolbar's swatch bar were
  off centre. They paired a logical `inset-inline-start: 50%` with a
  physical `translate: -50%`; they are now centred from the physical
  `left: 50%`, which holds in either direction.
- Right to left: a badge in a badge anchor sat over the icon instead of the
  inline-end corner, and Bootstrap's `.translate-middle` / `-x` did not
  turn with direction; both now translate by +50% inline under `:dir(rtl)`,
  as `bootstrap.rtl.css` does.
- Right to left: Bootstrap's carousel chevrons pointed inward and the next
  slide still entered from the right; the chevrons swap and the slides
  travel along the inline axis (next enters from the inline end), as
  `bootstrap.rtl.css` has them. Same duration and easing.
- The date picker's previous/next arrows pointed inward in right to left;
  the component now mirrors an `svg` or `.m3-icon` inside its `__arrows`
  buttons.
- Chromium: a list box (`<select size="3">`, `select[multiple]`) ignored
  `size` and grew to every option under `appearance: base-select`. List
  boxes are no longer given base-select (drop-down selects still are); their
  options keep the menu-item look, the box keeps `size`'s rows and scrolls
  the rest.
- `test/motion.js` reads a scale factor's magnitude for rule 4, so a
  full-size reflection (`scale: -1 1`, a mirrored icon) is not reported as a
  growth from below 0.9; `scale(0)`, `-0.5` and the like still are.
- Bootstrap compat: a `.form-floating` control's placeholder is transparent,
  so it no longer overlaps the resting label (`placeholder="name@example.com"`).
- Bootstrap compat tables follow Bootstrap's `--bs-table-*` model: a variant
  (`.table-dark`, `.table-primary` ...) on the table, a `<thead>`, a `<tr>` or
  a cell paints its cells; striped, active and hover tints lie over the
  variant's fill in its own content colour, so `.table-dark.table-striped`
  rows stay dark and readable, and a dark header's labels take its colour.
  Table row groups and rows are owned like the cells.
- Bootstrap compat input groups wrap (`.has-validation` feedback takes its own
  line below the field), a `.form-floating` in one grows to fill the row, and
  the corners where members meet are square on the floating control.
- A `.carousel-caption`'s bare headings and text take the caption's colour.
- A bare `<fieldset>` in a `.row` takes the gutter: the UA fieldset reset moved
  from the base layer to the reset layer.
- `[data-theme="light" | "dark"]` and `[data-bs-theme]` on a subtree now
  re-scheme everything inside it in every theme, as a forced root does. In
  Material the subtree did not change at all: the `--md-sys-color-*` roles
  are registered `<color>`, so their `light-dark()` resolved once on `:root`
  and was inherited resolved. The roles (and the `--bs-*` aliases) are now
  restated on every forcing element, at the contrast level the OS or a
  `[data-contrast]` ancestor asks for; the registrations stay. In the other
  themes the components recoloured but inherited text, `accent-color` and
  the background stayed the page's (about 1.03:1 text on a dark subtree):
  the forcing element now takes the page's surface, text colour, accent and
  scrollbar colours. A light subtree of a dark page gets the light
  `--bs-*-rgb` triplets, and Bootstrap's `.shadow` follows a theme's schemed
  shadows there.
- A forced scheme on a component's own root (`.m3-card[data-theme="dark"]`)
  is no longer undone by the chrome's `color-scheme: inherit`.
- Bootstrap's theme colours keep their colour in both schemes, as in
  Bootstrap 5.3: `.bg-dark`, `.bg-light` and `--bs-light` / `--bs-dark`
  (with `.btn-light`, `.btn-dark`, `.btn-outline-light`, `.text-bg-light`,
  `.text-bg-dark` and their triplets) hold the light-scheme colour, and the
  `.bg-primary` ... `.bg-info` backgrounds too. `<nav class="navbar bg-dark"
  data-bs-theme="dark">` was a light grey bar with near-white text (about
  1.1:1), and `.navbar.bg-primary[data-bs-theme="dark"]` light text on a
  light blue. The light scheme renders as before; text and border
  utilities still follow the scheme. An accent `.bg-*` is treated as a
  coloured surface, like a token island: muted text on it takes the text
  colour and the focus ring takes that colour too (a navbar's inactive links
  were about 2.4-3:1 on `.bg-primary`, and an accent ring vanished on it).
- Pressing or hovering a button inside an interactive card no longer tints
  the card under it (every theme; Carbon light's "Dismiss" fell from 5.0:1 to
  2.55:1 on the pressed card).
- Disabled text fields, selects, date inputs, `.form-control` and
  `.form-select` no longer react to hover or press, and no longer look
  enabled at rest: the label, supporting text and icons take the disabled
  colour, and the outline or indicator and container the theme's disabled
  values. Material follows M3 (outline on-surface 12%, filled indicator 38%,
  filled container 4%, label and value 38%): the disabled outlined select
  loses the 12% fill the text field never had, and the filled field gains its
  4% container. Carbon keeps `$field` and the text input's `$border-strong`
  under `$text-disabled`, and a disabled select drops its bottom border;
  Bootstrap fills `$input-disabled-bg` and keeps the border and value, with a
  `$gray-600` floating label; Fluent 2 draws a transparent field in
  `$colorNeutralStrokeDisabled` with `$colorNeutralForegroundDisabled` text.
- Read-only text inputs no longer show hover, in every theme. Carbon draws
  its read-only field: a transparent background over a `$border-subtle`
  bottom border.
- Carbon: an invalid text input draws Carbon's 2px inset `$support-error`
  outline, not only a red bottom border.
- A search bar holding a disabled input no longer shows hover.
- Material: a disabled checked switch no longer grows its handle while
  pressed.
- Hovered and pressed accent fills no longer lighten toward their labels.
  Carbon takes `$button-primary-hover` / `-active`, Fluent 2
  `colorBrandBackgroundHover` / `Pressed`, Bootstrap its `button-variant`
  15% / 20% shade, with Carbon's hover tint gray 50 and Fluent 2's its text
  colour; Bootstrap's subtle hover and press tints are 5% / 10%
  (`$body-tertiary-bg` / `$body-secondary-bg`, ~), Fluent 2's dark press 7%.
  Neutral's and Apple's pressed toggles keep 4.5:1.
- Fluent 2's menu shortcut darkens with its hovered or pressed item
  (`colorNeutralForeground3Hover`).
- Bootstrap's off switch: its knob was the colour of its track. It is now
  Bootstrap's: the body background inside `$form-check-input-border`, with a
  `$form-switch-color` knob (1.8:1, recorded in docs/theming.md).
- Neutral's off switch handle sits on the surface (3.4:1 light, 4.1:1 dark;
  it was 2.8:1 on the highest surface).


## 1.2.0

### Added

- **overflow** test suite (`test/overflow.js`): `demo/index.html`, the theme
  demo's component sections in every theme and `demo/catalog.html`, at 320,
  768 and 1200px, fail if the page scrolls sideways, an element sticks out of
  a parent that neither scrolls nor clips it (or out of its demo specimen
  downwards), an element's own text runs out of its box, or a static dialog
  scrolls its own content.
- `test/a11y.js` checks that focus is painted, not only styled: each control
  is shot focused and blurred (with a margin for an outset ring, and the
  element that rings it), in every theme and mode, and a 1px line half as
  long as its shorter side must change by 3:1 in contrast (WCAG 2.4.13,
  1.4.11). Controls under a cover are uncovered and controls in a clipping
  scroller scrolled to; Bootstrap's translucent ring is held to its own
  ~1.2-1.4:1 at standard contrast (`focusRatio` in `test/lib/themes.js`).
  `test/a11y.js` takes about 2.5-3 minutes, up from about 20 seconds.
- Optional roles `focus-ring-inner-color` and `focus-ring-inner-width`: a
  contrasting line inside the focus ring. Carbon defines them.
- Mixins `m.focus-ring-color()`, `m.focus-ring-inner`,
  `m.surface-focus-ring($content, $container)` and
  `m.forced-colors-focus-ring`.

- `test/static.js`: every `linear()` spring in every built theme is first
  set, outside `@supports`, to a cubic-bezier stand-in that is not ease-in.
- `npm test` runs its suites in parallel (`node test/run.js --jobs N`, or
  name suites to run only those); the motion suite runs the six themes side
  by side, and re-measures a close exit-versus-entrance timing before
  reporting it.
- `test/a11y.js` checks keyboard focus in dark, high contrast (light and
  dark) and forced colours as well as the light scheme, in every theme.
- The base emits a role given as `(spring: linear(...), stand-in: <bezier>)`
  as the stand-in, upgraded to the spring under
  `@supports (transition-timing-function: linear(0, 1))`.
- `browsers` test suite: every theme renders the same in Firefox and WebKit
  as in Chromium (computed paddings, borders, radii, colours, set heights),
  light and dark. CI installs both browsers.
- The release job publishes each new version to npm, with provenance, when
  the repository has an `NPM_TOKEN` secret.
- **Fluent 2 likeness** (`test/likeness.js`): the Fluent 2 theme is compared
  with Microsoft's Fluent 2 web components (`@fluentui/web-components` 3.3.0,
  a new devDependency, themed with `setTheme(webLightTheme | webDarkTheme)`)
  in light and dark: primary, default, outline, subtle, small and short
  buttons, text input, dropdown (as `.ui-select` and `.form-select`),
  checkbox, switch, radio and counter badge. The suite now reads shadow-root
  parts (`host >> part`), text through slots, the control that shows a
  value, and strokes drawn as inset box-shadows or bottom lines.
- `test/sources.js` checks the Apple theme against
  `test/fixtures/apple/sources.json`, extracted from WebKit's source and
  LayoutTests and the HIG's Color, Typography and Accessibility pages, each
  value with its file and commit or page: system backgrounds, labels and
  grays, Dynamic Type sizes, leading, weights and tracking, switch, slider,
  progress and focus-ring metrics, and control sizes (and, under Changed,
  the palette and the switch spring).
- **Build only the components you use**, in every theme:
  `@use "pkg:m3x/themes/carbon" with ($components: ("button", "checkbox"));`
  (also `pkg:m3x/themes/<name>/core` and `m3x/src`). One list,
  `src/_catalog.scss`, names every component and what it depends on, and a
  selection pulls its dependencies in. A button-only core build is 57-61 KB
  minified in the non-Material themes (about 380-400 KB with everything). The
  default is still every component, and builds byte-identical CSS. See
  `docs/theming.md`, "Building only some components".
- `test/components.js`: in every theme the default selection matches `dist/`,
  a button-only build paints buttons exactly as the full build does, every
  component builds alone with no undeclared custom property, and an unknown
  name fails. Every component built alone also paints its own markup -- its
  specimens, cut out of `test/fixtures/sink.html` and `demo/catalog.html` by
  `test/lib/specimens.js` -- with the same computed styles (`::before` and
  `::after` included, light and dark) as the full build: core builds in
  every theme, and with the Bootstrap layer in Neutral. Content a component
  merely holds (a badge on an icon button) is listed in `HOLDS` there and
  cut out first. The suite's Sass builds run on a pool of worker threads
  (`test/lib/sass-pool.js`) while one browser paints.
- **Visual regression suite** (`test/visual.js`): every theme, light and dark,
  is snapshotted per component section of the theme demo and compared pixel
  for pixel with baselines in `test/fixtures/visual/`. Re-record with
  `npm run visual:record` (or `node test/visual.js --record <theme>`); CI
  uploads the actual and diff images when it fails.
- Theme choices (`docs/theming.md`) a design system can set without
  changing any other theme's CSS: `btn-min-inline-size` and
  `btn-min-inline-size-<size>` (a minimum width for label buttons, not for
  icon buttons, FABs, segmented buttons, group members, split-button halves
  or a dense toolbar's buttons), `btn-shape-<size>` and
  `btn-label-typescale-<size>` (a corner and label type scale per rung of
  the size ramp), `badge-label-typescale` and `badge-label-weight`, and
  `checkbox-outline-width`, `radio-outline-width` and
  `switch-outline-width`.

### Fixed

- Bootstrap `.form-floating > textarea.form-control`: the floated label
  overlapped the first line by 1-2px. The textarea's first line now starts
  where the label ends, as in the filled field; `test/anatomy.js` checks it.
- Neutral, Apple, Fluent 2, Bootstrap and Carbon: a Bootstrap `.progress`
  was 8px tall and clipped its label. It keeps Bootstrap's own 1rem box, as
  the compat layer promises (`progress-bootstrap-height`).
- Catalog: the docked date picker's month arrows used markup the component
  does not document (`__header`, bare `__nav` buttons) and drew no glyph;
  the elevated chip had no variant and drew no container; the input chip
  had no `__label`; the disabled chip used `aria-disabled`, which the
  library does not style. Each now uses the documented markup.
- A filled multi-line field's floated label overlapped its first line in
  every theme (Carbon's outlined textarea too, which it draws filled): the
  textarea kept the single-line field's `space-4` top padding. Its first
  line now starts where the floated label ends, `space-2` plus the label's
  line at `field-label-float-scale`, as M3's filled multi-line field sets
  the input below the label.
- Right to left, a select's chevron (`.<p>-select`, Bootstrap's
  `.form-select`, the dense toolbar's select) stayed on the right, over the
  value, while the padding it reserves moved to the left. A `:dir(rtl)`
  rule now measures it from the left edge.
- Right to left, the time picker dial's selector circle and pin were pushed
  off the hand (the circle drawn near 9 with 10 selected): a logical inset
  was paired with a physical translate. Both are now centred on the hand
  from either side, so the hand agrees with the face, which does not mirror.
- Fluent 2: the time picker's hour and minute digits were clipped (68px
  display-large, "30" 88px wide in an 80px box). A field is now never
  narrower than two digits (`2ch`) or its hint; Fluent 2's boxes are 90px
  wide, and the other themes' boxes, which fit, do not change.
- `test/anatomy.js` checks all four in every theme, in ltr and rtl.
- Layout overflow, every theme:
  - `.<p>-dialog--static` no longer keeps the modal's viewport caps: in a
    grid or flex parent `max-block-size: calc(100% - 32px)` scrolled its own
    actions out of sight (Apple's alert actions entirely). In flow it grows
    with its content, and its minimum and maximum widths are capped at its
    container, so it fits a 240px column.
  - Date picker: the seven columns share the grid and may shrink below the
    day size; a narrower column takes a smaller day circle (the grid is a
    size container; days read `100cqi / 7`), the hit area stops at the
    column, and the range band spans each column exactly (it fell 2px
    short of the column edges where a column was wider than the cell, as in
    Bootstrap's and Fluent 2's docked pickers). The year grid's columns
    shrink too. A docked picker at 320px no longer widens the page.
  - Time picker: the hour and minute boxes narrow to their digits in a
    narrow container, the period selector wraps under them only when even
    that does not fit, and the surface is never narrower than what it holds
    (the AM/PM selector ended past the surface and the viewport at 320px,
    and past the surface in a 340px card).
  - Toolbar: controls keep their content's width (a squeezed "Share" ran
    under the next button, and Fluent 2's last button stuck out of the pill)
    and the bar is never narrower than its controls; a bar wider than its
    container overflows it. The dense bar keeps clipping and collapsing its
    priority groups.
  - Button group: members keep their content's width and the group is never
    narrower than its members. In Carbon a member no longer keeps the label
    button's 64px trailing-icon room: members pad both ends alike, as
    Carbon's content switcher does, so a group fits a 1200px card (it ran
    5px past it and widened the page) and a 320px phone.
  - Dialog, card, date and time picker actions wrap, end-aligned, when they
    do not fit side by side (M3: dialog buttons stack), instead of running
    out of the surface.
  - A label badge and a top app bar's buttons keep their content's width
    (the title truncates instead).
- Demo pages: the catalog's expanded navigation rail has its own specimen (in
  a wrapping row its `block-size: 100%` resolved against both rows, 728px,
  and it painted over the note and the next card); `demo/index.html`,
  `demo/themes.html` and `demo/catalog.html` lay out in a 320px window
  without scrolling sideways (grid tracks that cannot be narrower than their
  content, narrower page padding on phones, specimens of components wider
  than a phone's column scroll on their own).
- **Carbon focus is visible on filled surfaces.** The ring (2px `$focus`,
  inset 2px) was drawn in the colour of a primary button, a filled icon
  button or a selected date; it now has Carbon's 1px `$focus-inset` /
  `$background` line inside it (`button-base` in `@carbon/styles`), in
  light, dark and high contrast.
- Carbon checkbox, radio, switch and Bootstrap form checks show a ring: the
  selection layer collapsed it when the theme's offset was negative. An
  inset offset now draws the ring on the edge, in every theme.
- Focus is visible on inverse and accent surfaces in every theme: the
  snackbar, the vibrant toolbar, inverse/primary/tertiary islands and
  tinted Bootstrap alerts ring their controls in the surface's content
  colour (Material's high-contrast alert links were invisible).
- A ring driven by a hidden input (`m.focus-ring-within`: chips and the
  other components that use it) is drawn on or outside the edge, so the
  component's own children no longer paint over an inset ring (Carbon
  dark chips).
- Under forced colours, text fields, selects, switches and selection
  controls draw an outline outside their border, where it was lost on it.
- A one-item flush accordion and Apple's alert actions draw their ring
  inside their clipped edges, where it was cut away; `--bs-focus-ring-color`
  (the `.focus-ring` utility) and links use the theme's ring colour.


- A text field with no variant modifier (`.m3-field`, `.ui-field`) drew no
  container, indicator or focus change: its input was unstyled. It is now
  the filled field, M3's default. Wrappers round a select or a date input
  keep their own height. In Material, the six bare fields in the test
  fixture change and nothing else does (`test/fixtures/baseline.json`
  re-recorded).
- Apple: in browsers without `linear()` (Safari before 17.2), springs fell
  back to `ease`. They now fall back to the iOS-like ease-out
  `cubic-bezier(0.32, 0.72, 0, 1)` at each spring's duration, as Material's
  springs fall back to bezier stand-ins. `apple.tokens.json` exports that
  stand-in as a valid `cubicBezier`, not a `linear()` string.
- Building only some components: `toolbar` now pulls in `menu`. The dense
  bar's dropdowns and choices (`__dropdown`, `__choice`) open a
  `.<prefix>-menu`, which a toolbar-only build left unstyled.
- Building only some components: the hidden input of a toggle
  (`.<prefix>-btn-check` before its label) emitted only with
  `button-group`, so a build with `button`, `icon-button` or `toolbar` but
  no button group showed it as a visible checkbox. It now comes with any of
  the three (once, in the button group's place when that is built; the full
  build is unchanged).
- Building only some components with the Bootstrap layer: `.nav`,
  `.nav-item` and `.nav-link` now emit with `top-app-bar` as well as
  `tabs`, so a navbar's `.navbar-nav` links are styled when only the top
  app bar is selected.

- Neutral, Apple, Fluent 2, Bootstrap and Carbon: an icon whose font has
  not loaded showed its ligature name ("send", "save") in a fallback serif
  beside the label. The base value emitter now emits the icon's blank
  fallback face and its `--<prefix>-icon-fill` `@property`, as Material's
  tokens already did.
- Fluent 2: default and outline buttons label in `$colorNeutralForeground1`
  and subtle (text) buttons in the same role (Fluent's subtle Foreground2
  is a recorded deviation: islands re-point only the text role), not the
  brand colour; only primary buttons are brand.
- Fluent 2: small (`--xs`) buttons pad `$spacingHorizontalS` (8px), not 12px.
- Fluent 2: large (40px, `--medium`) buttons pad `$spacingHorizontalL`
  (16px), not 24px.
- Fluent 2: the select keeps 32px at its end for the chevron (20px icon,
  `$spacingHorizontalXXS` gap, `$spacingHorizontalMNudge` padding), not 48px.
- Fluent 2: the badge is Fluent's counter badge: 20px, on
  `$colorPaletteRedBackground3` #D13438 with white (new roles
  `color-danger-fill` / `color-on-danger-fill`), instead of 16px on the
  danger text colour.
- Fluent 2: label buttons are at least 96px wide (64px small, `--xs`), the
  label centred, as Fluent's `min-width`; icon buttons, group members and
  split-button halves keep their width.
- Fluent 2: small (`--xs`) buttons take `$borderRadiusSmall` (2px) and
  caption1 (12/16 regular), and large (`--medium`) buttons
  `$borderRadiusLarge` (6px), instead of every size at 4px in body1
  semibold.
- Fluent 2: the counter badge labels in caption1 semibold (12/16, 600),
  not caption2 (10px) on a line of 1.
- Fluent 2: checkboxes, radios and switches outline in `$strokeWidthThin`
  (1px), not 2px.

### Changed

- **Apple theme: Apple's current palette.** The theme moves from the iOS
  13-18 system colours (systemBlue #007AFF) to the iOS 26 ones the HIG Color
  page has published since June 9, 2025 (systemBlue #0088FF / #0091FF), with
  its Increased contrast variants, so every hue can be checked against the
  live page. Where a published colour fails WCAG AA in this theme's use, the
  theme takes the nearest published variant (the Increased contrast one) or,
  in light mode, that variant mixed with 12% black (24% for text on tinted
  containers and at high contrast); the old unsourced shades (#0066CC from
  apple.com, #0058B0, #17602A, #AD0011, #A2000F, #A32A00, #8A2400, #005866)
  are gone. Labels, backgrounds and the hairline separator come from
  WebKit's current-iOS LayoutTests baseline (separators are lighter:
  rgba(60,60,67,.12) over the cell, #E8E8E8 / #38383B). `test/sources.js`
  checks every colour, including each AA derivation, against the HIG table
  and WebKit (177 Apple values).
- **Apple theme: the switch thumb moves on Apple's own spring**, the one
  WebKit draws iOS switches with ("chosen for consistency with UIKit"):
  response 0.3s at damping ratio 0.75 over 488ms, instead of a critically
  damped response-0.25 spring over 264ms. It overshoots by 2.8%, an
  exception recorded in `docs/motion.md`; reduced motion still drops the
  travel. The theme header lists every remaining `~` approximation in one
  block.
- **`dist/` is no longer committed.** The npm package still ships it
  (`npm publish` builds it through the `prepare` script). A clone builds it
  on `npm install`, and `npm test` rebuilds it before testing. Anyone who
  loaded `dist/*.css` straight from the GitHub repository should install
  the package or build locally.
- **Apple: approximations re-sourced.** Every value that was marked `~` in
  `src/themes/apple/` now names its primary source -- WebKit at a pinned
  commit (`c2fa372`) or the Human Interface Guidelines page and section --
  or stays marked `~` with what it was derived from and why Apple publishes
  no number for it. The Sources header lists the WebKit commit and HIG pages used.
- **Apple: SF Pro tracking** follows the HIG's current table (Typography >
  Tracking values > SF Pro, in points): Large Title 0.37px -> 0.4px, Title 1
  0.36px -> 0.38px, Title 2 0.35px -> -0.26px, Title 3 0.38px -> -0.45px,
  Caption 2 0.07px -> 0.06px. Sizes, leading and weights were already the
  table's.
- **Apple: sourced instead of approximate**: the 51x31pt switch with its
  27pt thumb (WebKit `RenderThemeCocoa.mm`), the 3px focus ring (WebKit
  `RenderTheme::platformFocusRingWidth()`, UIFocusRingStyle's border
  thickness), the 28pt small button (HIG minimum control size) and the
  secondary-label colours behind muted text (WebKit's iOS 18 system colours).
  The dark muted text #98989F is now described as what it is: dark
  secondaryLabel over #1C1C1E, not over black.
- `$components` resolves dependencies: selecting a component also builds the
  components its markup uses (a dialog's buttons, a split button's menu, the
  icon class). Before, only the names given were built.
- An unknown name in `$components` fails the build, listing the valid names;
  before, it was ignored.
- With the Bootstrap layer on, Bootstrap's components follow `$components`
  where they render through one of the library's (`.btn` with `"button"`,
  `.modal` with `"dialog"`, ...); before, the whole re-skin emitted whatever
  the selection. The `--bs-*` variables, grid, utilities, helpers and the
  Bootstrap-only components still emit in full.


## 1.1.0

m3x is now a design-neutral base library themed at build time. Material 3 is
still the default build and keeps its whole public API; five more themes build
from the same components.

### Added

- **Five themes** besides Material: Neutral (`dist/neutral.css`), Apple
  (`dist/apple.css`), Fluent 2 (`dist/fluent.css`), Bootstrap
  (`dist/bootstrap.css`) and Carbon (`dist/carbon.css`). Apple, Fluent 2,
  Bootstrap and Carbon are unofficial interpretations of public guidance;
  their sources are listed in each `src/themes/<name>/_theme.scss`. Non-Material
  themes use the `ui` prefix (`.ui-btn`, `--ui-color-accent`); Bootstrap class
  names work in all six.
- **Theme contract** (`src/base/_theme.scss`): components ask the theme for
  roles, reference values, motion and component tokens, and never name a
  design system's values. See [docs/theming.md](docs/theming.md).
- **Anatomy variants**: a theme picks how a slot is drawn (filled, outlined,
  layered or underlined fields; rising or scaling dialogs; standard or alert
  dialogs; outlined or track segmented buttons; standard or inset-grouped
  lists). The build stops with an error on an unknown variant.
- `neutral.extend()`: a theme can inherit Neutral's slots, anatomy and
  component tokens and override only what differs.
- **Package exports**: `m3x/<theme>.css`, `m3x/<theme>.min.css`,
  `m3x/<theme>.tokens.json`, and `m3x/themes/<theme>` (CSS by default, the
  theme's Sass entry under the `sass` condition, so
  `@use "pkg:m3x/themes/carbon" with ($prefix: "acme")` works with Sass's
  Node package importer). `src/themes/material/index.scss` makes Material
  reachable the same way.
- **Core builds** without the Bootstrap layer: `dist/<theme>.core.css`
  (`dist/m3x.core.css` for Material), from `src/themes/<theme>/core.scss`,
  and `m3x/themes/<theme>/core` in the package. 34-41% smaller minified;
  `test/core.js` checks they carry nothing of Bootstrap's and paint the
  library's components exactly as the full builds do.
- A W3C design-token export for every theme (`dist/<theme>.tokens.json`).
- `demo/themes.html`: every component in each theme, with scheme, contrast
  and density switches. The settings live in the URL hash
  (`#carbon-dark-high-density2`), so a view can be linked.
- `npm run pages` builds a static site of the demo into `site/`, and a Pages
  workflow deploys it from `main`.
- `npm run watch` now rebuilds every theme (or the ones named:
  `npm run watch -- carbon`) on any change under `src/`.
- Test suites: `static` (the base names no design system's values, and every
  custom property used without a fallback is declared), `motion` (the
  animation rules, on every theme), `a11y`, `anatomy`, `likeness` (the
  Bootstrap theme against stock Bootstrap 5.3, and the Carbon theme against
  `@carbon/styles` in white and g100), `sources` (the Fluent 2 and Carbon
  themes' values against their published token packages), `package` (the
  exports), `core` (the core builds) and `checklist` (every theme is
  registered, built, sourced, labelled and documented).
- `node scripts/new-theme.js <name> ["Title"]` scaffolds a theme built on
  Neutral that compiles straight away, registers it with the build and the
  tests, and lists the remaining steps; `test/checklist.js` names any it
  misses.
- A CI workflow builds, checks that the committed `dist/` is current, and
  runs `npm test` with the fonts the geometry suites expect
  (`test/fixtures/fonts/`).
- `--bs-highlight-bg` and `--bs-highlight-color`, so `<mark>` and `.mark`
  follow the theme.
- `docs/motion.md` (the motion rules and each theme's recorded exceptions)
  and `docs/motion-reviews/` (each motion review's verdict).

### Changed

- Motion across the library follows the animation ruleset in `CLAUDE.md`:
  named properties instead of `transition: all`, transitions instead of
  keyframes where an animation can be interrupted, exits faster than entries,
  and hover motion only on devices that hover.
- Component defaults are `var()` fallbacks at the point of use, never `:root`
  aliases, so re-pointing a role on an ancestor reaches the components inside
  it.
- `.form-floating` takes the filled field's height.

### Fixed

- Single-line controls are exactly their theme's `field-height`. Padding
  and line height used to push them taller: Neutral's 40px controls drew
  50px, Apple's 36px 48px, Carbon's 40px 43px, and date inputs and bare
  filled selects overshot in every theme. Neutral, Apple and Carbon now give
  `field-padding-block` to match, so selects centre their value.
- Bootstrap's `.form-control-sm`/`-lg` and `.form-select-sm`/`-lg` re-point
  the field height, so their minimum and their single-line height agree.
- The Carbon theme follows `@carbon/styles` where it did not: buttons set
  their label at the start with 64px kept at the end, ghost and small
  buttons pad 16px, secondary buttons fill with `$button-secondary`,
  tertiary buttons outline in `$button-tertiary`, chips draw as Carbon's
  gray tags, and filled cards are tiles on `$layer-01`.
- Fluent 2's dark shadows and scrim are its published dark values
  (`$shadow*` at doubled alphas, `$colorBackgroundOverlay` 50%), where the
  light ones were used in both schemes. Non-colour roles that differ by
  scheme now follow `[data-theme]`/`[data-bs-theme]` by selector, since
  `light-dark()` takes only colours.
- Source comments in the Carbon theme now name the tokens its values are.
- A bare filled control (Material's `.form-control`, every theme's
  `--filled` select and date input) centres its value: the `control` and
  `control-filled` anatomy slots default to `underlined`, whose padding is
  derived from the field height, the line and the indicator. Inside
  `.form-floating` the control keeps the filled field's bottom space under
  its label. (Material's equivalence baseline re-recorded for these
  paddings only.)
- Every `:hover` rule sits inside `@media (hover: hover)`, Bootstrap's link
  colours, `.table-hover` and the `link-*-hover` utilities included, so a
  tap on a touch screen leaves no hover state behind; `:focus` keeps its
  shade everywhere. `test/static.js` checks every built theme.

- The broken `.m3-bg-*-container-container` utility classes are no longer
  emitted.
- The date-range field's layout.
- Invalid font stacks in the Bootstrap, Carbon and Fluent 2 themes.

## 1.0.0

The first release: Material 3 Expressive on modern CSS with a complete
Bootstrap 5.3 interop surface and no runtime JavaScript.

