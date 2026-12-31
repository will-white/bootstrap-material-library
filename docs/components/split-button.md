# Split button

[m3x](../../README.md) / [Components](../../README.md#components) / [Actions](../../README.md#actions).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-split-button` + `--tonal` / `--outlined` / `--elevated`; sizes `--xs` / `--small` / `--medium` / `--large` / `--xl`; `__action` and `__toggle` (each on a `.m3-btn`); `__option` (a radio in a menu item) and `__label` (one per option, in the action) |
| Tokens | `--m3-split-button-*` (`src/components/_split-button.scss`) |
| Bootstrap | a `.btn-group` holding a `.btn` and a `.dropdown-toggle-split` renders as the split button; Bootstrap's `aria-expanded` on the toggle drives the open morph |
| Yours | what the action does; the menu opens through `popovertarget` |

```html
<div class="m3-split-button m3-split-button--tonal">
  <button class="m3-btn m3-split-button__action" type="button">Save</button>
  <button class="m3-btn m3-split-button__toggle" type="button"
          popovertarget="save-menu" aria-label="More save options"></button>
  <div class="m3-menu" id="save-menu" popover>
    <button class="m3-menu__item" type="button">Save as draft</button>
    <button class="m3-menu__item" type="button">Save and close</button>
  </div>
</div>
```

**Disabled** is `disabled` on a `<button>`, or `aria-disabled="true"` on a
link or on a button that should stay focusable; both look the same
([State system](../states.md#disabled)).

The two halves are independently enabled buttons on one pill, with M3's
paddings, seam corners and a 48dp trailing half. While the menu is open (or
the toggle carries `aria-expanded="true"`) the toggle morphs to a circle
with a pressed state layer and its chevron flips.

To let the menu choose what the action does, make the menu items `<label>`s
around `.m3-split-button__option` radios and put one
`.m3-split-button__label` span per option in the action: the checked
option's label shows (the first while none is checked).
