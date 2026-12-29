# Icon button

[m3x](../../README.md) / [Components](../../README.md#components) / [Actions](../../README.md#actions).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-icon-btn` (standard) + `--filled` / `--tonal` / `--outlined`; sizes `--xs` / `--small` / `--medium` / `--large` / `--xl`; `--square`; `.m3-btn-check` before a `label.m3-icon-btn` |
| Tokens | `--m3-icon-btn-*` (`src/components/_icon-button.scss`) |
| Bootstrap | `.btn-close` renders as an icon button with a CSS-drawn cross |
| Yours | an `aria-label`; `aria-pressed` for a toggle (the corner morphs and the icon fills) |

```html
<button class="m3-icon-btn" type="button" aria-label="Favourite" aria-pressed="false">
  <span class="m3-icon" aria-hidden="true">favorite</span>
</button>
<button class="m3-icon-btn m3-icon-btn--tonal m3-icon-btn--small" type="button" aria-label="Edit">
  <span class="m3-icon" aria-hidden="true">edit</span>
</button>
```
