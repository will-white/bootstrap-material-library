# Date picker

[m3x](../../README.md) / [Components](../../README.md#components) / [Selection](../../README.md#selection).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-date-picker` + `--docked` / `--modal` (inside a `.m3-dialog`) / `--range`; `__header`, `__headline`, `__supporting`, `__input`, `__nav` with `__menu` and `__arrows`, `__grid` with `__weekday`s and `__day`s (+ `--today` / `--selected` / `--outside` / `--range` / `--range-start` / `--range-end`, or `[aria-current="date"]`, `[aria-pressed]` (or `[aria-selected]` in a scripted grid) and `:disabled`), `__years` with `__year`s (+ `--today` or `[aria-current="date"]`; `[aria-pressed]` selects), `__actions` |
| Tokens | `--m3-date-picker-*` (`src/components/_date-picker.scss`) |
| Bootstrap | none |
| Yours | the calendar's contents: month navigation, selection and which view is showing are your script's or a form's. The month is a group of toggle buttons (`aria-pressed` on the selected day, `aria-current="date"` on today, each day's full date as its `aria-label`), not an ARIA grid, which promises arrow-key navigation only a script can keep |

```html
<div class="m3-date-picker" role="group" aria-label="Choose date">
  <div class="m3-date-picker__nav">
    <button class="m3-date-picker__menu" type="button" aria-expanded="false">August 2026</button>
    <span class="m3-date-picker__arrows">
      <button class="m3-icon-btn" type="button" aria-label="Previous month"><span class="m3-icon" aria-hidden="true">chevron_left</span></button>
      <button class="m3-icon-btn" type="button" aria-label="Next month"><span class="m3-icon" aria-hidden="true">chevron_right</span></button>
    </span>
  </div>
  <div class="m3-date-picker__grid" role="group" aria-label="August 2026">
    <span class="m3-date-picker__weekday" aria-hidden="true">S</span>
    <!-- ...seven weekdays, then the days... -->
    <button class="m3-date-picker__day m3-date-picker__day--outside" type="button" tabindex="-1" aria-label="July 26">26</button>
    <button class="m3-date-picker__day m3-date-picker__day--today" type="button" aria-current="date" aria-label="August 17">17</button>
    <button class="m3-date-picker__day" type="button" aria-pressed="true" aria-label="August 20">20</button>
  </div>
  <div class="m3-date-picker__actions">
    <button class="m3-btn m3-btn--text" type="button">Cancel</button>
    <button class="m3-btn m3-btn--text" type="button">OK</button>
  </div>
</div>
```

**Disabled** is `disabled` on a `<button>`, or `aria-disabled="true"` on a
link or on a button that should stay focusable; both look the same
([State system](../states.md#disabled)).

The previous/next arrows are mirrored by the component in right-to-left.
**The year view** (`.m3-date-picker__years` of `__year` buttons) is the
same surface with the calendar swapped for a scrolling three-column grid of
years. Which view is showing is yours — CSS has no notion of which year the
calendar is on.
