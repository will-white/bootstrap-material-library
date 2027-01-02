# Pagination

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

**m3x extension.** M3 has no pagination; this one is built from M3's roles.

| | |
|---|---|
| Classes | `.m3-pagination` on `<nav>`; `__list`, `__item`; `__page` + `--previous` / `--next`; `__ellipsis` |
| Tokens | `--m3-pagination-*` (`src/components/_pagination.scss`) |
| Bootstrap | `.pagination` is styled natively |
| Yours | which pages to list; `aria-current="page"` on the current one; the names of the pages and arrows |

```html
<nav class="m3-pagination" aria-label="Search results">
  <ul class="m3-pagination__list">
    <li class="m3-pagination__item"><a class="m3-pagination__page m3-pagination__page--previous" href="?page=4" aria-label="Previous page"></a></li>
    <li class="m3-pagination__item"><a class="m3-pagination__page" href="?page=1" aria-label="Page 1">1</a></li>
    <li class="m3-pagination__item"><span class="m3-pagination__ellipsis" aria-hidden="true">…</span></li>
    <li class="m3-pagination__item"><a class="m3-pagination__page" href="?page=5" aria-label="Page 5" aria-current="page">5</a></li>
    <li class="m3-pagination__item"><a class="m3-pagination__page" href="?page=6" aria-label="Page 6">6</a></li>
    <li class="m3-pagination__item"><a class="m3-pagination__page m3-pagination__page--next" href="?page=6" aria-label="Next page"></a></li>
  </ul>
</nav>
```

A page is a link where it has an address, and a `<button type="button">`
where a script swaps the content. `--previous` and `--next` draw a chevron
beside whatever text they hold, or alone with an `aria-label`; it points the
other way in right-to-left text.

At either end of the list, disable the arrow: `disabled` on a button; on a
link, leave out `href` and set `role="link"` and `aria-disabled="true"`.

The height follows [density](../theming.md#settings-not-themes), the touch
target stays the theme's own, and neighbours' targets meet between them
without overlapping. The row wraps when it does not fit.
