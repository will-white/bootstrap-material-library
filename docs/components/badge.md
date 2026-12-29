# Badge

[m3x](../../README.md) / [Components](../../README.md#components) / [Communication](../../README.md#communication).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-badge` + `--dot`; `.m3-badge-anchor` (a wrapper you put around what the badge marks) |
| Tokens | `--m3-badge-*` (`src/components/_badge.scss`) |
| Bootstrap | `.badge`; `.text-bg-*` re-points the badge tokens |
| Yours | the count, in the marked control's name too (`aria-label="Inbox, 3 new"`): the badge itself is `aria-hidden`, or a screen reader reads a bare "3" after the control |

```html
<span class="m3-badge-anchor">
  <button class="m3-icon-btn" type="button" aria-label="Inbox, 3 new">
    <span class="m3-icon" aria-hidden="true">inbox</span>
  </button>
  <span class="m3-badge" aria-hidden="true">3</span>
</span>
```
