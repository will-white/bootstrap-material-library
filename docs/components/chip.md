# Chip

[m3x](../../README.md) / [Components](../../README.md#components) / [Selection](../../README.md#selection).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-chip` + `--assist` / `--suggestion` / `--filter` / `--input` / `--elevated`; `__avatar`, `__input` (the checkbox of a filter or input chip), `__label`, `__remove`, `__text` (optional: the label's text, ellipsized) |
| Tokens | `--m3-chip-*` (`src/components/_chip.scss`) |
| Bootstrap | none |
| Yours | what the remove button does, and its name (`aria-label="Remove Ada"`; an input chip's checkbox is named by its label span through `aria-labelledby`, or it would take in the button's name) |

```html
<button class="m3-chip m3-chip--assist" type="button">Add to calendar</button>
<label class="m3-chip m3-chip--filter">
  <input class="m3-chip__input" type="checkbox" checked>
  <span class="m3-chip__label">Unread</span>
</label>
<label class="m3-chip m3-chip--input">
  <input class="m3-chip__input" type="checkbox" aria-labelledby="chip-ada">
  <span class="m3-chip__label" id="chip-ada">Ada</span>
  <button class="m3-chip__remove" type="button" aria-label="Remove Ada"></button>
</label>
```

**Disabled** is `disabled` on a `<button>`, or `aria-disabled="true"` on a
link or on a button that should stay focusable; both look the same
([State system](../states.md#disabled)).

A chip is one line and never wider than its box (M3: Android's `Chip` does
not support multi-line text, Material Web ellipsizes its label; Carbon's tag
truncates): a label that does not fit is cut at the chip's edge, or ends in
an ellipsis inside `.m3-chip__text`
(`<button class="m3-chip m3-chip--assist" type="button"><span class="m3-chip__text">Add to calendar</span></button>`).
