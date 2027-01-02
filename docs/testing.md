# Tests

[m3x](../README.md) / [Documentation](README.md)

`npm test` runs fifty suites against the built CSS, rebuilding `dist/`
first if any source is newer. The suites run in parallel, each in its own
process (four at a time, the longest first, or `node test/run.js --jobs 2`;
checklist, package, motion and bootstrap-js run alone first). Name suites to run only
those, for example `node test/run.js a11y motion`. The full run takes about
ten minutes on four cores.

Each theme has two builds, and a suite says which it means
(`test/lib/themes.js`): `built()` is the core build (the default, `dist/<name>.css`), the
library's own classes
alone, and is what a native suite tests; `built('bootstrap')` adds the
Bootstrap layer (`dist/<name>.compat.css`). `scripts/builds.js` is the one place that names their files.
A fixture with both kinds of markup is split (`test/lib/native.js`): the native
part under core, Bootstrap's under the other. The suites that keep their
fixture whole (browsers, equivalence, motion, optimize, print, states and
visual) use the build with the layer, and `core` proves that what they find
about native markup holds without it. A demo page is tested on the build it
links.

The ones below check Material; the last group runs on every theme:

- **contrast** (`test/contrast.js`), in two passes. The first reads the static
  sRGB tier out of the built CSS and asserts M3's minimum ratios for every
  accent / on-accent, container / on-container, surface / on-surface, outline
  and inverse pair in light and dark, at the configured level and at high
  contrast. The second renders the fixture in headless Chromium and measures
  what a browser actually paints: every element carrying its own text against
  the nearest opaque background behind it, in both schemes, surfaces and
  forced-contrast subtrees included. Pass one proves the pairs M3 names are
  sound; only pass two catches a component reaching for the *wrong* pair --
  which is how a filled button inside `.m3-surface-inverse` was found painting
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
- **equivalence** (`test/equivalence.js`): every element of the fixture and
  its `::before` and `::after`, 97 computed longhands each, against a baseline committed in
  `test/fixtures/baseline.json`; and every class alone on a `<div>`, at
  1280px and 400px, for what the fixture does not show. The other suites assert intent; this one
  asserts that nothing else moved, which is what a behaviour-preserving
  refactor needs. It refuses to compare a page that rendered unstyled, so a
  green result means something. When a change is meant to alter rendering,
  review the reported differences and re-record with `npm run baseline`.
- **siblings** (`test/siblings.js`): the themes are one base dressed
  differently, so what is not a theme's to choose (how a part is laid out,
  its cursor, whether its text wraps) is the same in all
  of them. Every other theme is held to the Material build on 51 such
  properties: the fixtures, every documented example and every class alone,
  at 1280px and 400px, each in light and in dark. A difference a theme makes on
  purpose is in the suite's `CHOICES` with its reason, and an entry that
  matches nothing fails.
- **cascade** (`test/cascade.js`): re-pointing a system role, a surface role,
  a shape token or a library global on a plain ancestor reaches the components
  below it; a component token set on an ancestor still beats all of them; and
  the surface classes and a forced `[data-contrast]` subtree re-tint real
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
  (`scripts/optimize.js`, see [The optimizer](artifacts.md#the-optimizer)) changes nothing. Small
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
  repository path, package specifier, npm script and suite named in
  README.md, `docs/` (the dated `docs/motion-reviews/` aside), the newest
  `CHANGELOG.md` section and the demo pages is checked against the builds,
  `src/` and `package.json`; every relative link and `#anchor` in README.md,
  CLAUDE.md, `docs/` and all of `CHANGELOG.md` lands on a file or a heading,
  and every page is linked from `docs/README.md`; the Sass examples compile;
  the size figures are within 4% of the
  build (`node test/docs.js --sizes` prints the tables); and every class a
  build draws is named somewhere. Example names that are not claims are in
  its commented `ALLOW` list.
- **static** (`test/static.js`, no browser): the base names no design
  system's tokens or values and branches on no theme name, and every custom
  property a built stylesheet uses without a fallback is declared somewhere,
  and every function in one is CSS's own (Sass writes an unknown one out as text).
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
  and HTML-AAM in every theme, light and dark: axe-core's full rule
  set on `test/fixtures/sink.html`, `demo/index.html`, `demo/catalog.html`
  and the theme demo, and on every `html` example in README.md
  and `docs/` and every
  markup example in a partial's header, each rendered alone; plus the
  library's own checks: a dialog is named, a tooltip is its trigger's
  `aria-describedby`, a tab names its panel, no menu or grid role promises
  arrow keys a CSS library cannot ship, a ligature icon is `aria-hidden`, a
  wrapping `<label>` does not fold supporting text or a nested button into
  a control's name, a snackbar is a live region, a progress bar announces
  the value it draws, a group or toolbar is named, a rail or drawer is a
  `<nav>`, and a switch is `role="switch"`. State
  parity, over every computed style: `aria-invalid="true"` is drawn as
  `:user-invalid`, `aria-disabled="true"` as `:disabled`, each ARIA form of a
  current or selected item as the others, and in Bootstrap's markup the ARIA
  form as the state class. An `aria-disabled` control keeps its focus ring
  and does not answer Space. Exceptions are in its commented `ALLOW` list,
  and an entry that matches nothing fails.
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
  text of two parts overlaps. And a short word stays whole in each of 21
  components, in a flex row or a table column with no room, and no link of a
  tight nav or pagination lies over the next or, in a pagination, leaves it. Buttons next to each other or to a field in
  a tight row on a phone fit in it, whoever sets their padding.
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
- **package** (`test/package.js`): every theme and its build with the Bootstrap layer resolve
  through the package `exports` from a simulated install, every export
  target and every documentation page is in the tarball, and `@use "pkg:m3x/themes/<name>" with (...)`
  configures a theme.
- **core** (`test/core.js`): each core build against the same theme with the
  Bootstrap layer: smaller, in the same layer order, and drawing native markup
  alike. The fixture without its Bootstrap markup computes every CSS longhand
  the same in both, pseudo-elements included, light and dark and with every
  hover, focus and press rule made to match; and beside Bootstrap's markup
  every library element is painted the same.
- **independence** (`test/independence.js`, no browser): native never depends
  on the Bootstrap layer. No partial in `src/components/`, `src/utilities/` or
  `src/base/`, nor a shared one, loads anything from `src/compat/` or names a
  `--bs-*` property, and no core build has one. Names of
  Bootstrap's in native source, and unprefixed classes in core, would be in
  `test/ledger/independence.json` with the native equivalent of each.
- **native-gaps** (`test/native-gaps.js`, no browser): every class the
  Bootstrap layer adds belongs to a family, and each family names the native
  class that does its job. One that is not in the core builds is a gap in
  `test/ledger/native-gaps.json`; a class in no family fails, and so does a
  listed gap that has been closed. `node test/native-gaps.js --list` prints the
  table.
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
  `src/themes` is built and tested, and each theme has both entries, its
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
- **chart** (`test/chart.js`): the chart tokens in every theme. Every
  `--_chart-*` readout computes to an absolute colour, a length in `px` or a
  number, light, dark, on a coloured surface, under forced contrast and under
  overrides, and the build-time initial values match; the palettes hold
  colour-vision, lightness, chroma and contrast gates, with each miss of a
  design system's published palette listed with its source.
- **table** (`test/table.js`): a table's rows, header and sort buttons at
  their token heights and with density; figures and their header's label
  ending together; each sort order told apart; a row answering the pointer
  only in a `.m3-table--row-hover`; stripes and selection, and neither reaching
  a nested table; the scroller scrolling, by keyboard too, before a word
  breaks or the page widens; a sticky header opaque, on top and clear of
  what has focus; print and forced colours. And a skeleton's line taking the
  room of a line of text, every form showing on the page and on a card, and
  nothing moving.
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
- **alert-nav** (`test/alert-nav.js`): in light and dark, the text, muted
  text, links, button labels, icon, close button and focus rings in an alert
  of every status keep their contrast, and its icon and close button centre
  on the first line, ltr and rtl. Breadcrumb separators and pagination
  chevrons turn round in rtl and hold no text; both lists wrap on a narrow
  screen; the pages' touch targets are the theme's own size and never overlap,
  at any density; the current and disabled pages look it.
- **variants** (`test/variants.js`): the cases a component is used in, asked
  as questions rather than photographed: on, off, mixed, disabled and
  invalid are drawn apart in light and dark, and a change of state does not
  change a control's size; size scales rise; every input type is one height
  and fills its column; an icon or control keeps its shape beside a label
  that wraps; a dialog, menu, sheet or drawer with more than fits stays on a
  short screen, scrolls, and keeps its title and actions in view; a class
  with a breakpoint in its name does what the plain one does, on its side of
  the breakpoint only; `.m3-only-*` and `.m3-hide-*` follow M3's window size
  classes; labels, heading classes, card header tabs and the
  dark menu match what they stand beside or in for; without a class, a link
  hovers as a classed one, a heading that wraps leaves no word alone, and a
  field in forced colours has the ring of the library's own. A theme's
  intended exceptions are listed in the suite with their reasons.
- **layout** (`test/layout.js`): every Bootstrap class with a breakpoint in
  its name, its plain counterpart, and eighteen grid layouts compute to what
  stock `bootstrap.css` gives them, at a width on each side of each
  breakpoint, ltr and rtl. Parts of components inside an alignment class,
  and validation feedback, are shown and aligned as in stock, and a filled
  card's text is all in the card's colour. List groups, flush
  accordions and lists in cards draw the lines and round the corners stock
  does, from each breakpoint. Button groups, toolbars, tabs and placeholders
  fill their width, stay in it and share rows as in stock.
- **keyboard** (`test/keyboard.js`): Tab walks through every documented
  example: each control on screen is reached, once, in the order it reads,
  and nothing hidden is. Then the keys the browser gives the library's own
  components, without JavaScript: arrows in a choice, Escape in a menu and a
  dialog, Space on a disclosure, a slider, a select.
- **examples** (`test/examples.js`): four whole pages, twice: in the library's
  own classes on the core build (`demo/examples/`), and in Bootstrap's markup
  on the build with the layer (`demo/bootstrap/`). Nothing overflows from
  320px up, axe-core's full rule set passes light and dark, Tab walks through
  them, each menu, drawer, modal, tab and panel opens uncovered and on screen,
  and the sticky bar stays on top. A native page uses no class the core
  stylesheet lacks. On Bootstrap's, what the markup asks for (hidden
  feedback, centred text, a check level with its label) is as in stock
  `bootstrap.css`, which is also the control. What a design system means to
  do otherwise is listed in the suite.

Against sources outside the repository. Their known differences are listed in
`test/ledger/`, which only shrinks: a new difference, a known one that
changes, and an entry that is no longer true all fail
([The regression loop](regression-loop.md)).

- **contract** (`test/contract.js`): every class and every `--bs-*` property
  of stock `bootstrap.css` is known to every theme; and every single-class
  rule of stock's utilities, helpers and grid, at a width in each breakpoint
  tier, computes what it computes under stock, for exactly the properties
  stock declares. The Bootstrap theme is held to all of them, Material to
  everything but colour, type, corners and shadows. In every theme, an
  element with a class keeps stock's reboot (its box, a heading's size, a
  `kbd`'s and a `caption`'s colours), one without a class keeps its box but
  for the values the suite lists, each `--bs-*-rgb` is the colour it names, by
  the system's scheme and by `data-bs-theme`, and links take the page's link
  variables.
  What stock paints from a status's variables (`.alert-danger`'s border is
  `--bs-danger-border-subtle`), each theme paints from its own; where one does
  not, the test says what it must be instead.
- **bs-vars** (`test/bs-vars.js`): every per-component custom property of
  stock Bootstrap (`--bs-btn-bg`, `--bs-card-spacer-x`, ...) is set, one at a
  time, on stock and on every theme, at rest, hovered, focused and pressed;
  what changes under stock takes the same value under the theme, and what
  stock keeps is kept. With none set, a page looks as it does without the
  hooks. Set on an
  ancestor it reaches no further than in stock, and with stock Bootstrap in
  `@layer bootstrap` the values stock gives them change nothing. Material
  also in Firefox and WebKit.
- **m3-tokens** (`test/m3-tokens.js`): Material against the tokens Google
  generates into `@material/web`: every colour role in light and dark as it
  is painted, shape, both typescales, state layers, easings, durations, and
  the container sizes, corners, paddings and icon sizes of components.
- **bootstrap-parity** (`test/bootstrap-parity.js`): where bootstrap-js asks
  whether each plugin works, this asks whether it works as under stock:
  every plugin is driven by clicks and keys under stock CSS and under each
  theme, and at every step the same events fire, the same things are
  visible, on the same side or edge, with the same focus and ARIA state. In
  Chromium, and for Material and Bootstrap also Firefox and WebKit.
- **composition** (`test/composition.js`): the composable classes
  ([Utility classes](utilities.md)) in the core build of every theme, light
  and dark, at standard and high contrast. On every surface the stylesheet
  draws, and on cards and other surfaces inside it, text, muted text, code
  and button labels hold 4.5:1 and the focus ring 3:1, and while
  hovered or pressed labels keep 4.5:1 on a pale coloured surface, 3:1 on
  the others. Every tone paints a control the same from the
  control itself and from an ancestor, the nearest of two wins, and hover and
  press still change what they change untoned. The layout classes compute
  what they claim on plain elements and on component roots, and a gap stays
  on the box it is set on.
- **api** (`test/api.js`, no browser): every class, custom property and Sass
  option, function and mixin of the last release still exists, unless the
  major version moved. A release commit runs `npm run api:record`.

CI (`.github/workflows/test.yml`) installs the fonts the geometry suites
were recorded with (`test/fixtures/fonts/`) and Firefox and WebKit, builds
and runs `npm test`. When a push to `main`
passes, it tags the commit `v<version>` from `package.json` and makes a
GitHub release from that version's CHANGELOG section, unless the tag
exists, and publishes the version to npm when the repository has an
`NPM_TOKEN` secret and the version is not there yet. Bumping the version
(with its CHANGELOG section, and `npm run api:record`) is the release step.

Chromium comes from `CHROME_PATH`, `npx playwright-core install chromium`, or
a `PLAYWRIGHT_BROWSERS_PATH` directory, in that order.
Browsers change how they serialise computed values between releases, so the
equivalence baseline records the Chrome it was taken with
(`test/fixtures/baseline.json`, `browser`), and CI downloads exactly that
Chrome for Testing build and runs every suite in it. Locally, point
`CHROME_PATH` at the same version if the suite names a mismatch. Stock `bootstrap.css`
for the audits comes from the `bootstrap` devDependency.
