# Bottom app bar

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-bottom-app-bar` + `--fixed`; `__trailing` (the FAB's slot) |
| Tokens | `--m3-bottom-app-bar-*` (`src/components/_bottom-app-bar.scss`) |
| Bootstrap | none |
| Yours | nothing |

```html
<footer class="m3-bottom-app-bar">
  <button class="m3-icon-btn" type="button" aria-label="Archive"><span class="m3-icon" aria-hidden="true">archive</span></button>
  <div class="m3-bottom-app-bar__trailing">
    <button class="m3-fab" type="button" aria-label="New"><span class="m3-icon" aria-hidden="true">add</span></button>
  </div>
</footer>
```
