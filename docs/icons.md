# Icons (Material Symbols)

[m3x](../README.md) / [Documentation](README.md)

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
  selected controls set to 1 (`aria-pressed`, a checked `.m3-toggle-input`,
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
