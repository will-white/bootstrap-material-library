# Sheet

[m3x](../../README.md) / [Components](../../README.md#components) / [Containment](../../README.md#containment).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-sheet--bottom` and `.m3-sheet--side` (modal, on `<dialog>`), `.m3-sheet--side-standard` (in flow, on `<aside>`); `__handle`, `__slot` (your content) |
| Tokens | `--m3-sheet-*` (`src/components/_sheet.scss`) |
| Bootstrap | `.offcanvas` and the responsive `.offcanvas-sm` ... `-xxl` |
| Yours | `showModal()` and `close()` for the modal sheets; `aria-labelledby` naming the title |

```html
<dialog class="m3-sheet--bottom" aria-labelledby="share-title">
  <div class="m3-sheet__handle"></div>
  <div class="m3-sheet__slot">
    <h2 class="m3-title-large" id="share-title">Share</h2>
    <p class="m3-body-medium">Choose who can see this.</p>
  </div>
</dialog>
```
