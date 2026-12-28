# Typography

[m3x](../README.md) / [Documentation](README.md)

M3's typescale is fifteen styles across five roles -- `display`, `headline`,
`title`, `body`, `label`, each in `-large` / `-medium` / `-small`. Every one
is five tokens (`-font`, `-size`, `-line-height`, `-weight`, `-tracking`) and
one utility class:

```html
<h1 class="m3-display-small">Inbox</h1>
<p class="m3-body-medium">Twelve unread</p>
```

Sizes and line heights are converted to `rem` at build time, so a page that
sets a root font size scales the whole grid. The font stack is never bundled
or fetched: `--md-ref-typeface-plain` is Roboto if the system has it and
`system-ui` otherwise.

## The emphasized scale

M3 Expressive adds an **emphasized** cut of all fifteen styles: the same
style at the same size and line height, set heavier and re-tracked, for
headlines, selected items and anywhere a focal point is wanted. Styles that
were Regular go to Medium (500); the styles that were already Medium
(`title-medium`, `title-small` and every `label`) go to Bold (700).

```html
<h2 class="m3-headline-medium-emphasized">This month</h2>
<span class="m3-label-large-emphasized">Selected</span>
```

| Role | Baseline weight | Emphasized weight | Emphasized tracking |
|---|---|---|---|
| `display-large` / `-medium` / `-small` | 400 | 500 | normal |
| `headline-large` / `-medium` / `-small` | 400 | 500 | normal |
| `title-large` | 400 | 500 | normal |
| `title-medium` | 500 | 700 | 0.15px |
| `title-small` | 500 | 700 | 0.1px |
| `body-large` | 400 | 500 | 0.15px |
| `body-medium` | 400 | 500 | 0.25px |
| `body-small` | 400 | 500 | 0.4px |
| `label-large` | 500 | 700 | 0.1px |
| `label-medium` / `-small` | 500 | 700 | 0.5px |

Only weight and tracking are the emphasized style's own. Its `-font`,
`-size` and `-line-height` tokens *read* the baseline style's tokens rather
than repeating their values, so re-pointing one moves both:

```css
:root {
  /* Both .m3-display-large and .m3-display-large-emphasized follow. */
  --md-sys-typescale-display-large-size: 3rem;
}
```

An emphasized style is only a heavier cut of one style, not a sixteenth
style, and the alias keeps that true. `test/spec.js` asserts all fifteen
weights and trackings, and that each emphasized style's font, size and line
height come back identical to its baseline.

Reaching for the emphasized cut needs a variable font or the matching static
weights installed; with only one weight available the browser synthesises
the difference, which is legible but not the designed cut.
