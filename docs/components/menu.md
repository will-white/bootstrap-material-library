# Menu

[m3x](../../README.md) / [Components](../../README.md#components) / [Selection](../../README.md#selection).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-menu` (on a `[popover]`) + `--static` (in flow) / `--submenu`; `__header`, `__item` (+ `--submenu`), `__shortcut` |
| Tokens | `--m3-menu-*` (`src/components/_menu.scss`) |
| Bootstrap | `.dropdown-menu`, `.dropdown-item` and the dropdown wrappers (opened by Bootstrap's JS) |
| Yours | nothing for a plain menu (`popovertarget` opens it); the anchor name of a cascading one |

```html
<button class="m3-btn m3-btn--text" type="button" popovertarget="account-menu">Account</button>
<div class="m3-menu" id="account-menu" popover>
  <span class="m3-menu__header">Signed in as Ada</span>
  <button class="m3-menu__item" type="button">Profile <span class="m3-menu__shortcut">Ctrl P</span></button>
  <a class="m3-menu__item" href="/sign-out">Sign out</a>
</div>
```

**The current item** is `aria-current="page"` or `"true"`; in a
`role="menu"`, a chosen `menuitemradio` or `menuitemcheckbox` is
`aria-checked="true"`. **A disabled item** is a `<button disabled>`, or a link
or button with `aria-disabled="true"` ([State system](../states.md#disabled)).

Positioning uses the Popover API and anchor positioning; without them the
menu is hidden gracefully or opens centred.

**Cascading menus** are the Popover API's, not a script's: the parent item is
the `popovertarget` of a nested `.m3-menu`. CSS cannot pair an anchor with
its positioned element on its own, so the anchor name is yours on both ends —
and without anchor positioning the child opens centred, which is a placement
rather than a break. Escape closes one level at a time; the browser hands
focus back to the trigger when the outermost menu closes, and from an inner
one Tab goes on through the parent menu.

```html
<button class="m3-menu__item m3-menu__item--submenu"
        popovertarget="share" style="anchor-name: --share-anchor">
  Share <span class="m3-menu__shortcut">Ctrl S</span>
</button>
<div class="m3-menu m3-menu--submenu" id="share" popover
     style="--m3-menu-anchor: --share-anchor">…</div>
```
