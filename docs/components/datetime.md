# Date/time inputs

[m3x](../../README.md) / [Components](../../README.md#components) / [Text inputs](../../README.md#text-inputs).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-datetime` (on a native `type="date"`, `"time"`, `"datetime-local"`, `"month"` or `"week"` input, outlined) + `--filled` |
| Tokens | `--m3-datetime-*` (`src/components/_datetime.scss`) |
| Bootstrap | `.form-control` on the same inputs |
| Yours | nothing; the popup calendar or clock is the browser's |

```html
<input type="date" class="m3-datetime" aria-label="Start date">
```
