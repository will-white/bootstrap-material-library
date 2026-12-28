# Search

[m3x](../../README.md) / [Components](../../README.md#components) / [Text inputs](../../README.md#text-inputs).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-search` with `__input`, `__leading`, `__trailing`, `__panel` (suggestions, shown while the search has focus or as a `[popover]`) |
| Tokens | `--m3-search-*` (`src/components/_search.scss`) |
| Bootstrap | none |
| Yours | the suggestions |

```html
<form class="m3-search" role="search">
  <span class="m3-search__leading"><span class="m3-icon" aria-hidden="true">search</span></span>
  <input type="search" class="m3-search__input" placeholder="Search settings" aria-label="Search settings">
  <button class="m3-search__trailing" type="reset" aria-label="Clear"><span class="m3-icon" aria-hidden="true">close</span></button>
</form>
```

The leading and trailing slots are the text field's 48px box, nudged 4px so
the icon reads at M3's 16px.
