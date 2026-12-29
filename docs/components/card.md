# Card

[m3x](../../README.md) / [Components](../../README.md#components) / [Containment](../../README.md#containment).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-card` (elevated) + `--elevated` / `--filled` / `--outlined` / `--interactive`; `__media`, `__slot` (your content), `__actions` |
| Tokens | `--m3-card-*` (`src/components/_card.scss`) |
| Bootstrap | `.card` and its parts render as an outlined card; `.card-body` is the slot; `.card-group`, `.card-img-overlay` |
| Yours | nothing |

```html
<article class="m3-card m3-card--outlined">
  <div class="m3-card__slot">
    <h3 class="m3-title-medium">Storage</h3>
    <p class="m3-body-medium">12 GB of 15 GB used.</p>
  </div>
  <div class="m3-card__actions">
    <button class="m3-btn m3-btn--text" type="button">Manage</button>
  </div>
</article>
```

The slot is a donut scope: the card's chrome typography stops at its edge,
so the typography of your content inside is yours. A whole-card link is
`<a class="m3-card m3-card--interactive">`; buttons inside an interactive
card keep their own hover and press, and the card's does not fire under
them.
