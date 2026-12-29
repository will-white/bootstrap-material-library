# Color palette

[m3x](../../README.md) / [Components](../../README.md#components) / [Selection](../../README.md#selection).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

**m3x extension.** The swatch picker the [dense toolbar](toolbar.md#dense-toolbar-editor-bar)
needs; M3 has no such component.

| | |
|---|---|
| Classes | `.m3-color-palette` (on a `[popover]`) with `__label`s, `__theme` / `__standard` / `__grid` groups of `__swatch` labels (each around a hidden radio; + `--none`), and `__custom` (around a native colour input) |
| Tokens | `--m3-color-palette-*` (`src/components/_color-palette.scss`); the swatch colours are `$color-palette`, by position |
| Bootstrap | none |
| Yours | carrying the custom input's value anywhere (script) |

The markup is under *Colors* in the [dense toolbar](toolbar.md#dense-toolbar-editor-bar)
section and in the partial's header.
