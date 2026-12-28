# Adaptive layout

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-adaptive-layout` with `.m3-adaptive-nav` (`__item`, `__icon`, `__label`); `.m3-pane-layout` + `--list-detail` / `--supporting-pane` / `--feed`, `.m3-pane`; `.m3-only-<size>` / `.m3-hide-<size>` for `compact`, `medium`, `expanded`, `large`, `extra-large` |
| Tokens | `--m3-layout-*`, `--m3-pane-*` (`src/components/_layout.scss`); the size classes are `$window-size-classes` |
| Bootstrap | none (the grid is separate) |
| Yours | which pane a compact window shows |

The navigation is a bar in a compact window, a rail from medium and a drawer
from large, by viewport media queries at M3's window size classes.

```html
<div class="m3-adaptive-layout">
  <nav class="m3-adaptive-nav" aria-label="Primary">
    <a class="m3-adaptive-nav__item" href="#inbox" aria-current="page">
      <span class="m3-adaptive-nav__icon"><span class="m3-icon" aria-hidden="true">inbox</span></span>
      <span class="m3-adaptive-nav__label">Inbox</span>
    </a>
  </nav>
  <main class="m3-pane-layout m3-pane-layout--list-detail">
    <section class="m3-pane">List</section>
    <section class="m3-pane m3-hide-compact">Detail</section>
  </main>
</div>
```

`demo/adaptive.html` shows the switch, the collapsing large app bar and a
list-detail layout.
