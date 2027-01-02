# Table

[m3x](../../README.md) / [Components](../../README.md#components) / [Data](../../README.md#data).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

**m3x extension.** M3 has no table component; this is a native `<table>`
drawn from M3's roles, at the sizes of Material 2's data table. Carbon,
Fluent 2 and Bootstrap have one, and their themes take its values.

| | |
|---|---|
| Classes | `.m3-table` on `<table>` + `--row-hover` / `--striped` / `--sticky-header`; on a cell: `.m3-table__numeric`, `.m3-table__control`; `.m3-table__sort` on the button in a sortable header; `.m3-table-scroll`, the box a table scrolls in |
| Tokens | `--m3-table-*` (`src/components/_table.scss`) |
| Bootstrap | none; `.table` is styled natively from roles and keeps Bootstrap's own classes and `--bs-table-*` |
| Yours | sorting the rows and moving `aria-sort`; setting `aria-selected` with the row's checkbox |

```html
<div class="m3-table-scroll" role="region" aria-labelledby="invoices" tabindex="0">
  <table class="m3-table m3-table--row-hover">
    <caption id="invoices">Invoices due in March</caption>
    <thead>
      <tr>
        <td class="m3-table__control"></td>
        <th scope="col" aria-sort="ascending">
          <button class="m3-table__sort" type="button">Customer</button>
        </th>
        <th class="m3-table__numeric" scope="col" aria-sort="none">
          <button class="m3-table__sort" type="button">Total</button>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr aria-selected="false">
        <td class="m3-table__control"><input class="m3-checkbox" type="checkbox" aria-label="Select Aurora"></td>
        <th scope="row">Aurora</th>
        <td class="m3-table__numeric">1,204.00</td>
      </tr>
      <tr aria-selected="true">
        <td class="m3-table__control"><input class="m3-checkbox" type="checkbox" aria-label="Select Borealis" checked></td>
        <th scope="row">Borealis</th>
        <td class="m3-table__numeric">86.50</td>
      </tr>
    </tbody>
    <tfoot>
      <tr>
        <td></td>
        <th scope="row">Total</th>
        <td class="m3-table__numeric">1,290.50</td>
      </tr>
    </tfoot>
  </table>
</div>
```

Rows and cells need no class: `.m3-table` reaches its own through child
combinators, so a table inside a cell is styled only by its own class.

**Rows.** `--row-hover` tints the row under the pointer, to help the eye
across a wide table; it does not make the row a control, so put a link or a
button in it for what the row does. `--striped` fills every other row.
`aria-selected="true"` on a row fills it. Screen readers do not reliably
announce that attribute outside a `role="grid"`, which would also need
arrow-key navigation from your script, so in a plain table let the row's
checkbox say it.

**Sorting.** Put the button inside the `<th>` and the order on the `<th>`:
`aria-sort="ascending"` or `"descending"` on the one sorted column, `"none"`
on the others that can be sorted. The chevrons follow the attribute.

**Scrolling.** A column is never narrower than its longest word, so a table
too wide for its place needs the `.m3-table-scroll` around it. `tabindex="0"`
lets the arrow keys scroll it, and the role and name say what was reached:
use all three together. `--sticky-header` keeps the header at the top of that
box once it has a height, `--m3-table-scroll-max-height: 24rem`; without the
box it sticks to the page, `--m3-table-sticky-offset` below the top to clear
an app bar.

**Density.** Row and header heights follow the density role, `--m3-sys-density`
from 0 to -3, on the table or anything around it.

**Surface.** A table paints its own surface. On a card or in a dialog, set
`--m3-table-container-color` to that surface's colour; keep it opaque if the
header is sticky.

In print the whole table comes out, its header repeated on each page and no
row split across two. Under forced colours a selected row is outlined.
