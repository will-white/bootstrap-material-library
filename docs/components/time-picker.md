# Time picker

[m3x](../../README.md) / [Components](../../README.md#components) / [Selection](../../README.md#selection).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-time-picker` + `--modal`; `__label`, `__fields` with `__field`s (+ `--selected`) holding an `__input` and a `__hint`, `__separator`, `__period` with `__period-option`s (`__period-input` + `__period-label`), `__dial` with `__dial-hand` and `__dial-number`s, `__actions` |
| Tokens | `--m3-time-picker-*` (`src/components/_time-picker.scss`) |
| Bootstrap | none |
| Yours | switching between the input and dial modes; dragging the hand (the dial is click-to-select) |

```html
<div class="m3-time-picker" role="group" aria-label="Select time">
  <span class="m3-time-picker__label">Select time</span>
  <div class="m3-time-picker__fields">
    <label class="m3-time-picker__field">
      <input class="m3-time-picker__input" inputmode="numeric" value="07" aria-label="Hour">
      <span class="m3-time-picker__hint">Hour</span>
    </label>
    <span class="m3-time-picker__separator" aria-hidden="true">:</span>
    <label class="m3-time-picker__field">
      <input class="m3-time-picker__input" inputmode="numeric" value="30" aria-label="Minute">
      <span class="m3-time-picker__hint">Minute</span>
    </label>
    <fieldset class="m3-time-picker__period" aria-label="Period">
      <label class="m3-time-picker__period-option">
        <input class="m3-time-picker__period-input" type="radio" name="period" checked>
        <span class="m3-time-picker__period-label">AM</span>
      </label>
      <label class="m3-time-picker__period-option">
        <input class="m3-time-picker__period-input" type="radio" name="period">
        <span class="m3-time-picker__period-label">PM</span>
      </label>
    </fieldset>
  </div>
</div>
```

An hour or minute out of range is `:user-invalid`, or `aria-invalid="true"`
from your script, on the `__input`; its hint takes the error colour with it.

**The dial** is twelve real radio inputs laid out on a circle
with CSS trigonometry, so picking an hour is a click on a form control and a
plain `<form>` still submits it. The numbers' order in the markup *is* their
position on the face — the first is one o'clock — so nothing carries an angle
in the HTML, and the hand follows the checked radio through `:has()`.

```html
<div class="m3-time-picker__dial" role="radiogroup" aria-label="Hour">
  <span class="m3-time-picker__dial-hand"></span>
  <label class="m3-time-picker__dial-number">
    <input type="radio" name="hour" value="1"><span>1</span>
  </label>
  <!-- twelve of them, in order -->
</div>
```

`sin()` and `cos()` arrived after this library's `@layer` support floor and
without them every number would stack on the dial's centre, so the whole face
is behind `@supports` rather than degraded. What the CSS dial does **not** do
is M3's drag: you click a number rather than sweeping the hand round to it.
Dragging is a pointer-tracking problem, not a styling one.
