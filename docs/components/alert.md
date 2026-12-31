# Alert

[m3x](../../README.md) / [Components](../../README.md#components) / [Communication](../../README.md#communication).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

**m3x extension.** M3 has no inline message; this one is built from M3's
roles. It stays in the page, in the flow, until its cause is gone or the
reader closes it. For a brief message over the page, use the
[snackbar](snackbar.md).

| | |
|---|---|
| Classes | `.m3-alert` + `--info` / `--success` / `--warning` / `--danger` (none is neutral); `__icon`, `__title`, `__body`, `__actions`, `__close` (on a `.m3-icon-btn`) |
| Tokens | `--m3-alert-*` (`src/components/_alert.scss`) |
| Bootstrap | `.alert` is styled natively and keeps Bootstrap's own markup and JS |
| Yours | the icon or the title that says what the colour says; removing the alert when it is closed, and where focus goes then; the live region, below |

```html
<div class="m3-alert m3-alert--success">
  <span class="m3-icon m3-alert__icon" aria-hidden="true">check_circle</span>
  <div class="m3-alert__body">
    <p class="m3-alert__title">Filter saved</p>
    It moved 14 messages. <a href="/moved">See them</a>
  </div>
  <div class="m3-alert__actions">
    <button class="m3-btn m3-btn--text" type="button">Undo</button>
  </div>
  <button class="m3-icon-btn m3-alert__close" type="button" aria-label="Dismiss"></button>
</div>
```

Only `__body` is required. The icon is an `.m3-icon` or an inline `<svg>`;
the close button draws its own cross, so leave it empty; the actions sit on
a row of their own under the text.

**Status is not colour alone.** Name it in the title ("Not sent"), or give
the icon a text alternative when the text does not say it: `role="img"` and
`aria-label="Warning"` in place of `aria-hidden="true"`.

**Announcing it.** An alert that is in the page when it loads needs no role;
it is read where it stands. One that a script adds needs a live region that
was in the page first: put an empty `role="status"` element there and add the
alert to it. Use `role="alert"` in its place only for what the reader must
hear at once, such as a failed payment, since it interrupts.

```html
<div role="status">
  <div class="m3-alert m3-alert--danger">
    <div class="m3-alert__body"><p class="m3-alert__title">Not sent</p>The address was not found.</div>
  </div>
</div>
```

A status alert re-points the text and accent roles for what it holds: links,
muted text, buttons and focus rings inside it take its content colour. In Carbon and Fluent 2 links and
buttons keep the accent, as those systems draw them.
