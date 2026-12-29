# Dialog

[m3x](../../README.md) / [Components](../../README.md#components) / [Containment](../../README.md#containment).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-dialog` (on `<dialog>`) + `--fullscreen` / `--static` (an in-flow surface, for documentation pages); `__icon` (hero icon), `__title`, `__content`, `__actions` |
| Tokens | `--m3-dialog-*` (`src/components/_dialog.scss`) |
| Bootstrap | `.modal` and its parts (opened by Bootstrap's JS; `.show` / `.fade` honoured) |
| Yours | `showModal()` and `close()`; `aria-labelledby` naming the title (APG Dialog) |

```html
<dialog class="m3-dialog" id="discard" aria-labelledby="discard-title">
  <span class="m3-dialog__icon"><span class="m3-icon" aria-hidden="true">delete</span></span>
  <h2 class="m3-dialog__title" id="discard-title">Discard draft?</h2>
  <div class="m3-dialog__content">The message will be deleted.</div>
  <div class="m3-dialog__actions">
    <button class="m3-btn m3-btn--text" type="button">Cancel</button>
    <button class="m3-btn m3-btn--text" type="button">Discard</button>
  </div>
</dialog>
```

A hero icon centres the headline with it, through `:has()`; without one the
headline stays start-aligned.

A dialog longer than the screen keeps its title and actions in view and
scrolls `__content` between them, when the parts are the dialog's own
children as above. With the parts wrapped in another element (a `<form>`
around all of them), on a screen under 22.5em tall, or without `:has()`, the
whole dialog scrolls instead.
