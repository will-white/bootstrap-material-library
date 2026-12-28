# Disclosure

[m3x](../../README.md) / [Components](../../README.md#components) / [Icon and disclosure](../../README.md#icon-and-disclosure).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

**m3x extension.** M3 has no disclosure component; this is a native
`<details>` dressed in M3's tokens.

| | |
|---|---|
| Classes | `.m3-disclosure` on `<details>` |
| Tokens | `--m3-disclosure-*` (`src/components/_disclosure.scss`) |
| Bootstrap | none; `.accordion` is styled natively from tokens and keeps Bootstrap's own markup and JS |
| Yours | nothing; a shared `name` makes a group exclusive |

```html
<details class="m3-disclosure" name="faq">
  <summary>Shipping</summary>
  <p>Orders leave within two working days.</p>
</details>
```

It opens and closes with an animated `::details-content` where supported,
and instantly, like a bare `<details>`, elsewhere.
