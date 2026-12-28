# Segmented button

[m3x](../../README.md) / [Components](../../README.md#components) / [Actions](../../README.md#actions).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-segmented` with `__segment`, `__input`, `__label`; `__text` (optional: the label's text, ellipsized) |
| Tokens | `--m3-segmented-*` (`src/components/_segmented-button.scss`) |
| Bootstrap | none |
| Yours | a name for the group (`aria-label`, or a `<legend>`): radios make a single choice, checkboxes a multiple one; the selected segment shows the check |

```html
<fieldset class="m3-segmented" aria-label="View">
  <label class="m3-segmented__segment">
    <input class="m3-segmented__input" type="radio" name="view" checked>
    <span class="m3-segmented__label">Day</span>
  </label>
  <label class="m3-segmented__segment">
    <input class="m3-segmented__input" type="radio" name="view">
    <span class="m3-segmented__label">Week</span>
  </label>
</fieldset>
```

**Long labels.** A group never grows wider than its box: segments shrink, and
a label that no longer fits is cut at its segment's edge rather than drawn
over the next one. Wrap the text in `.m3-segmented__text` to end it in an
ellipsis instead, as M3, Apple's segmented control and Carbon's content
switcher do (`<span class="m3-segmented__label"><span
class="m3-segmented__text">Week</span></span>`); the accessible name keeps
the whole label.
