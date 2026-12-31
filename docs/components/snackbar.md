# Snackbar

[m3x](../../README.md) / [Components](../../README.md#components) / [Communication](../../README.md#communication).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-snackbar` + `--fixed`; `__text`, `__action`, `__close`, `__slot` (your own content) |
| Tokens | `--m3-snackbar-*` (`src/components/_snackbar.scss`) |
| Bootstrap | `.toast` renders on the inverse surface; `.text-bg-*` fills it |
| Yours | showing and hiding it, and when; keep the `role="status"` element in the page and put the message into it, since a live region added along with its text is often not announced (`role="alert"` for one that needs attention) |

```html
<div class="m3-snackbar" role="status">
  <div class="m3-snackbar__text">Photo saved</div>
  <button class="m3-snackbar__action" type="button">Undo</button>
  <button class="m3-snackbar__close" type="button" aria-label="Dismiss"></button>
</div>
```

**Disabled** is `disabled` on a `<button>`, or `aria-disabled="true"` on a
link or on a button that should stay focusable; both look the same
([State system](../states.md#disabled)).
