# Printing

[m3x](../README.md) / [Documentation](README.md)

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
  whole to the next page rather than split (`break-inside: avoid`), and so
  do the rows of a `.m3-table`. A table in a `.m3-table-scroll` prints whole.

What to print is the site's choice: hide navigation or show link URLs with
your own `@media print` rules, or Bootstrap's `.d-print-*` utilities. Filled
buttons, badges, snackbars and coloured surfaces print their label without
their fill, as the browser's economy mode decides. `test/print.js` prints
every theme to PDF and checks the above.
