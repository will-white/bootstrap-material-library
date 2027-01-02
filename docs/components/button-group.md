# Button group

[m3x](../../README.md) / [Components](../../README.md#components) / [Actions](../../README.md#actions).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-button-group` + `--connected`; sizes `--xs` / `--small` / `--medium` / `--large` / `--xl`; members are `.m3-btn`, `.m3-icon-btn`, or `.m3-toggle-input` inputs before `label`s |
| Tokens | `--m3-button-group-*` (`src/components/_button-group.scss`) |
| Bootstrap | `.btn-group` renders as a connected group (the checked member takes the primary colour), `.btn-group-vertical` stacks, `.btn-check` |
| Yours | a name for the group (`aria-label`, or a `<legend>`); a selected member is `aria-pressed="true"`, a link with `aria-current` (`"page"` or `"true"`) or a checked `.m3-toggle-input` |

In a connected group an icon button's 48dp hit area keeps its block-axis
overhang but stops at the seam.

```html
<fieldset class="m3-button-group m3-button-group--connected" aria-label="Alignment">
  <input class="m3-toggle-input" type="radio" name="align" id="align-left" checked>
  <label class="m3-btn m3-btn--outlined" for="align-left">Left</label>
  <input class="m3-toggle-input" type="radio" name="align" id="align-center">
  <label class="m3-btn m3-btn--outlined" for="align-center">Center</label>
</fieldset>
```
