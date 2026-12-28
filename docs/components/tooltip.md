# Tooltip

[m3x](../../README.md) / [Components](../../README.md#components) / [Communication](../../README.md#communication).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-tooltip` + `--rich` (with `__title`) / `--floating`; `.m3-tooltip-anchor` (a wrapper around the trigger) |
| Tokens | `--m3-tooltip-*`, including `--m3-tooltip-show-delay` (`src/components/_tooltip.scss`) |
| Bootstrap | `.tooltip`, `.popover` (as a rich tooltip; arrows are dropped, M3 has none) |
| Yours | `aria-describedby` on the trigger, naming the tooltip (APG Tooltip); it shows on hover after the delay and at once on keyboard focus |

```html
<span class="m3-tooltip-anchor">
  <button class="m3-btn m3-btn--text" type="button" aria-describedby="save-tip">Save</button>
  <span class="m3-tooltip" role="tooltip" id="save-tip">Saves the draft</span>
</span>
```

Positioning uses anchor positioning behind `@supports`; without it the
tooltip is hidden rather than misplaced.
