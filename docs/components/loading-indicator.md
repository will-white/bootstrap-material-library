# Loading indicator

[m3x](../../README.md) / [Components](../../README.md#components) / [Communication](../../README.md#communication).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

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
