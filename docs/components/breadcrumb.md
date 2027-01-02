# Breadcrumb

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

**m3x extension.** M3 has no breadcrumb; this one is built from M3's roles.

| | |
|---|---|
| Classes | `.m3-breadcrumb` on `<nav>`; `__list`, `__item`, `__link` |
| Tokens | `--m3-breadcrumb-*` (`src/components/_breadcrumb.scss`) |
| Bootstrap | `.breadcrumb` is styled natively and keeps `--bs-breadcrumb-divider` |
| Yours | the `aria-label`, and `aria-current="page"` on the last level |

```html
<nav class="m3-breadcrumb" aria-label="Breadcrumb">
  <ol class="m3-breadcrumb__list">
    <li class="m3-breadcrumb__item"><a class="m3-breadcrumb__link" href="/mail">Mail</a></li>
    <li class="m3-breadcrumb__item"><a class="m3-breadcrumb__link" href="/mail/settings">Settings</a></li>
    <li class="m3-breadcrumb__item"><span class="m3-breadcrumb__link" aria-current="page">Filters</span></li>
  </ol>
</nav>
```

The current page is a `<span>`, or a link to itself; both take
`aria-current="page"`, the only thing that marks it.

The separators are drawn with borders and hold no text, so a screen reader
has nothing to read between the levels. They are chevrons, or slashes in
Bootstrap and Carbon, and point the other way in right-to-left text. On a
narrow screen the levels wrap, each separator staying with the level before
it.
