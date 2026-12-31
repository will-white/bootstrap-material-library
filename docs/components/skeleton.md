# Skeleton

[m3x](../../README.md) / [Components](../../README.md#components) / [Data](../../README.md#data).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

**m3x extension.** M3 has no skeleton component; this is a tint of its text
colour in the shape of what is loading. Carbon, Fluent 2 and Bootstrap have
one, and their themes take its colour.

| | |
|---|---|
| Classes | `.m3-skeleton` + `--text` / `--circle` / `--block` |
| Tokens | `--m3-skeleton-*` (`src/components/_skeleton.scss`) |
| Bootstrap | none; `.placeholder` is styled natively and keeps Bootstrap's own classes |
| Yours | `aria-busy` on the region while it loads; `aria-hidden` on the skeletons; swapping them for the content |

```html
<section aria-busy="true" aria-labelledby="orders">
  <h2 id="orders">Orders</h2>
  <div aria-hidden="true">
    <span class="m3-skeleton m3-skeleton--circle"></span>
    <p>
      <span class="m3-skeleton m3-skeleton--text"></span>
      <span class="m3-skeleton m3-skeleton--text" style="--m3-skeleton-width: 60%"></span>
    </p>
    <span class="m3-skeleton m3-skeleton--block"></span>
  </div>
</section>
```

A `--text` skeleton takes exactly the room of one line of the text around it,
so put it inside the element whose text it stands for (an `<h2>`, a
`.m3-body-small`) and nothing moves when the text arrives. Set
`--m3-skeleton-width` for a shorter line, `--m3-skeleton-circle-size` for the
avatar it stands for and `--m3-skeleton-block-height` for an image or a chart.

**Say that it is loading once.** The shapes mean nothing to a screen reader,
so hide them, and mark the region that is filling with `aria-busy="true"`.
Take it off, with the skeletons, when the content is in. For a wait someone
asked for, a button they pressed, use [progress](progress.md) or a
[loading indicator](loading-indicator.md) with a name instead.

**It does not move.** A sweep or a pulse adds nothing the shape has not said,
runs for as long as the wait and repeats in every placeholder on the page.
Carbon and Fluent 2 animate theirs and stop under reduced motion; this is
that still form.
