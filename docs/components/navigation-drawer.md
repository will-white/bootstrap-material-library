# Navigation drawer

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-drawer` + `--modal` (on `<dialog>`); `__headline`, `__item`, `__badge` |
| Tokens | `--m3-drawer-*` (`src/components/_navigation-drawer.scss`) |
| Bootstrap | none (a navbar's `.offcanvas` is a [sheet](sheet.md)) |
| Yours | `aria-current="page"` on the active destination (`.active` paints the same but is not announced); `showModal()` for the modal drawer. The drawer is a `<nav>`, as the rail |

```html
<nav class="m3-drawer" aria-labelledby="mail-nav">
  <h2 class="m3-drawer__headline" id="mail-nav">Mail</h2>
  <a class="m3-drawer__item" href="#inbox" aria-current="page">Inbox <span class="m3-drawer__badge">24</span></a>
  <a class="m3-drawer__item" href="#sent">Sent</a>
</nav>
```
