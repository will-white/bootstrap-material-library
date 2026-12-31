# List

[m3x](../../README.md) / [Components](../../README.md#components) / [Containment](../../README.md#containment).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-list` + `--dividers` / `--inset`; `__subheader`; `.m3-list-item` + `--two-line` / `--three-line` / `--interactive`; `__leading` (+ `--avatar` / `--image` / `--video`), `__body` with `__overline` / `__headline` / `__supporting`, `__trailing` (+ `--meta`), `__slot` (your content) |
| Tokens | `--m3-list-*`, `--m3-list-item-*` (`src/components/_list.scss`) |
| Bootstrap | `.list-group`, `-numbered`, `-horizontal(-*)`; `.active` is the selected state |
| Yours | nothing; trailing controls (a checkbox, a switch) are the other components, selected separately in a `$components` build. `--interactive` goes on an `<a>` or `<button>` item (in a `<div class="m3-list">`, since a `<ul>` holds only `<li>`s), never on a row nothing can focus |

```html
<ul class="m3-list m3-list--dividers">
  <li class="m3-list__subheader">Recent</li>
  <li class="m3-list-item m3-list-item--two-line">
    <span class="m3-list-item__leading m3-list-item__leading--avatar">A</span>
    <span class="m3-list-item__body">
      <span class="m3-list-item__headline">Ada Lovelace</span>
      <span class="m3-list-item__supporting">Notes on the engine</span>
    </span>
    <span class="m3-list-item__trailing m3-list-item__trailing--meta">2h</span>
  </li>
</ul>
```

**The current item** says so: `aria-current="page"` on a link to the page
being shown, `aria-current="true"` on another current item, or
`aria-selected="true"` on an option of a `role="listbox"`.

**A disabled item** is a `<button disabled>`, or a link or button with
`aria-disabled="true"` ([State system](../states.md#disabled)); its headline,
supporting text and trailing text are disabled with it.
