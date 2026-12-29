# Navigation bar

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-nav-bar` + `--fixed`; `__item`, `__icon`, `__label` (optional: the label, ellipsized) |
| Tokens | `--m3-nav-bar-*` (`src/components/_navigation-bar.scss`) |
| Bootstrap | none |
| Yours | `aria-current="page"` on the active destination (its icon fills) |

```html
<nav class="m3-nav-bar" aria-label="Primary">
  <a class="m3-nav-bar__item" href="/" aria-current="page">
    <span class="m3-nav-bar__icon"><span class="m3-icon" aria-hidden="true">home</span></span>Home
  </a>
  <a class="m3-nav-bar__item" href="/search">
    <span class="m3-nav-bar__icon"><span class="m3-icon" aria-hidden="true">search</span></span>Search
  </a>
</nav>
```

**Long labels.** A destination never takes more than its share of the bar,
so five long labels on a phone stay apart: a bare label is cut at its
destination's edge. Wrap it in `.m3-nav-bar__label` to keep it on one line
ending in an ellipsis, as M3 (Android's `NavigationBarView`: `labelMaxLines`
1, `ellipsize` end) and an iOS tab bar draw it:
`<span class="m3-nav-bar__label">Benachrichtigungen</span>`. The rail takes
the same `.m3-rail__label`.
