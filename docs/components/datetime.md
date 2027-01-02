# Date/time inputs

[m3x](../../README.md) / [Components](../../README.md#components) / [Text inputs](../../README.md#text-inputs).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-datetime` (on a native `type="date"`, `"time"`, `"datetime-local"`, `"month"` or `"week"` input, outlined) + `--filled`; `--valid` (checked and accepted; an error wins) |
| Tokens | `--m3-datetime-*` (`src/components/_datetime.scss`) |
| Bootstrap | `.form-control` on the same inputs |
| Yours | `aria-invalid="true"` for an error your script finds (`:user-invalid` draws the browser's own); the popup calendar or clock is the browser's |

```html
<input type="date" class="m3-datetime" aria-label="Start date">
```
