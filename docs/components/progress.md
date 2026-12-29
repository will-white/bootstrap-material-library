# Progress

[m3x](../../README.md) / [Components](../../README.md#components) / [Communication](../../README.md#communication).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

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
