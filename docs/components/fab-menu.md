# FAB menu

[m3x](../../README.md) / [Components](../../README.md#components) / [Actions](../../README.md#actions).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-fab-menu` with `__fab` (on a `.m3-fab`), `__items` (a `[popover]`), `__item`, `__label` |
| Tokens | `--m3-fab-menu-*` (`src/components/_fab-menu.scss`) |
| Bootstrap | none |
| Yours | nothing: the FAB is the `popovertarget` of the items (the popover gives it `aria-expanded`) and flips to its open look through `:has()`; anchored above the FAB where anchor positioning exists. The items are plain buttons, not `role="menu"`: a menu role promises arrow-key focus management that needs script |

```html
<div class="m3-fab-menu">
  <button class="m3-fab m3-fab-menu__fab" type="button" popovertarget="new-menu" aria-label="New">
    <span class="m3-icon" aria-hidden="true">add</span>
  </button>
  <div class="m3-fab-menu__items" id="new-menu" popover>
    <button class="m3-fab-menu__item" type="button">
      <span class="m3-icon" aria-hidden="true">mail</span>
      <span class="m3-fab-menu__label">Message</span>
    </button>
    <button class="m3-fab-menu__item" type="button">
      <span class="m3-fab-menu__label">Upload</span>
    </button>
  </div>
</div>
```

**Disabled** is `disabled` on a `<button>`, or `aria-disabled="true"` on a
link or on a button that should stay focusable; both look the same
([State system](../states.md#disabled)).
