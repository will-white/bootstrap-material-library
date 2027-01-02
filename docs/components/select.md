# Select

[m3x](../../README.md) / [Components](../../README.md#components) / [Text inputs](../../README.md#text-inputs).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-select` (on a native `<select>`, outlined) + `--filled`; `--valid` (checked and accepted; an error wins) |
| Tokens | `--m3-select-*` (`src/components/_select.scss`) |
| Bootstrap | `.form-select` and its sizes |
| Yours | `aria-invalid="true"` for an error your script finds (`:user-invalid` draws the browser's own) |

```html
<select class="m3-select" aria-label="Sort by">
  <option>Newest</option>
  <option>Oldest</option>
</select>
```

Under `appearance: base-select` the picker is an M3 menu (also for
`.form-select` and the dense toolbar's select); elsewhere it is the native
option list. The chevron is CSS either way.
