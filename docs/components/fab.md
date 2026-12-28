# FAB

[m3x](../../README.md) / [Components](../../README.md#components) / [Actions](../../README.md#actions).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-fab` + `--small` / `--medium` / `--large`; colours `--primary` / `--secondary` / `--tertiary` / `--surface`; `--extended` with a `__label`; `--fixed` (pinned to the viewport's end corner) |
| Tokens | `--m3-fab-*` (`src/components/_fab.scss`) |
| Bootstrap | none |
| Yours | an `aria-label` on an icon-only FAB |

```html
<button class="m3-fab" type="button" aria-label="Compose">
  <span class="m3-icon" aria-hidden="true">edit</span>
</button>
<button class="m3-fab m3-fab--extended m3-fab--tertiary" type="button">
  <span class="m3-icon" aria-hidden="true">add</span>
  <span class="m3-fab__label">New message</span>
</button>
```
