# Migrating from Bootstrap's utilities

[m3x](../README.md) / [Documentation](README.md)

The Bootstrap layer (the `dist/<name>.compat.css` builds) keeps Bootstrap 5.3 markup
working while you move off it.
This page says what to write instead of its utility classes. For components
(`.btn`, `.card`, `.modal`) see the
[interop table](bootstrap-interop.md#interop-table).

The classes below are Material's, `m3-`; in the other themes the prefix is `ui-`.
They need nothing from the Bootstrap layer, so once a page has none of the
left column, it needs only the theme's own build: load `dist/<name>.css`
in place of `dist/<name>.compat.css`.

## The spacing numbers are different

Bootstrap has five spacing steps, m3x has eight, so **the same number is not
the same space**. Renaming `gap-3` to `m3-gap-3` makes a gap smaller, and
nothing warns you.

| Bootstrap | Its size | m3x step |
|---|---|---|
| `*-0` | 0 | `none` |
| `*-1` | 0.25rem | `1` |
| `*-2` | 0.5rem | `2` |
| `*-3` | 1rem | **`4`** |
| `*-4` | 1.5rem | **`5`** |
| `*-5` | 3rem | **`7`** |

So `gap-3` becomes `m3-gap-4`, `p-4` becomes `m3-pad-5` and `py-5` becomes
`m3-pad-block-7`. Steps `3`, `6` and `8` have no Bootstrap equivalent. The
compat layer uses the same mapping, so a page looks the same before and after.

## Class by class

### Colour

| Bootstrap | m3x |
|---|---|
| `bg-primary`, `text-bg-primary` on a container | `m3-surface-accent-strong` |
| `bg-danger`, `text-bg-danger` on a container; likewise `success`, `warning`, `info`, `secondary` | `m3-surface-danger-strong`, ... |
| `bg-primary-subtle`, `bg-danger-subtle`, ... | `m3-surface-accent`, `m3-surface-danger`, ... |
| `bg-dark`, `text-bg-dark` | `m3-surface-inverse` (dark on a light page, light on a dark one) |
| `bg-body` | `m3-surface-base` |
| `bg-body-tertiary`, `bg-light` | `m3-surface-low` or `m3-surface-sunken` |
| `bg-body-secondary` | `m3-surface-high` |
| `btn-danger`, `btn-success`, ... | `m3-btn m3-btn--filled m3-tone-danger`, ... |
| `btn-outline-danger`, ... | `m3-btn m3-btn--outlined m3-tone-danger`, ... |
| `text-primary`, `text-danger`, `text-success`, ... | `m3-text-accent`, `m3-text-danger`, `m3-text-success`, ... |
| `text-body-secondary`, `text-muted` | `m3-text-muted` |
| `text-white` on a coloured background | nothing: the surface sets its text |
| `bg-opacity-*`, `text-opacity-*`, `bg-gradient` | none |

A Bootstrap background is only a background: `bg-primary` needs `text-white`,
and a link or button on it needs more. A surface sets all of it, so drop the
classes that patched the rest.

### Layout

| Bootstrap | m3x |
|---|---|
| `d-flex flex-column gap-3`, `vstack gap-3` | `m3-stack` |
| `d-flex flex-wrap align-items-center gap-2` | `m3-cluster` |
| `d-flex justify-content-between align-items-center` | `m3-split` |
| `row row-cols-1 row-cols-md-3 g-3` around equal cards | `m3-auto-grid` |
| `container`, `container-lg`, ... | `m3-content-width` |
| `flex-grow-1`, `flex-fill` | `m3-grow` |
| `align-items-start`, `-center`, `-end`, `-baseline`, `-stretch` | `m3-align-start`, ... |
| `justify-content-center`, `-end` | `m3-justify-center`, `m3-justify-end` |
| `gap-*` | `m3-gap-*`, with the step from the table above |
| `p-*`, `px-*`, `py-*` | `m3-pad-*`, `m3-pad-inline-*`, `m3-pad-block-*`, with the step from the table above |
| `m*-*` between siblings | the gap of the `m3-stack` or `m3-cluster` around them |
| `ms-auto` to push a part to the end | `m3-split` on the row, or `m3-grow` on the part before it |
| `d-none d-md-block` and other display variants | `m3-hide-<class>`, `m3-only-<class>` ([Adaptive layout](components/layout.md)) |
| `row` and `col-*` with uneven spans | your own `grid-template-columns`, or the [pane layouts](components/layout.md) |

Most responsive variants have nothing to become: `m3-auto-grid`, `m3-cluster`
and `m3-split` answer to the width of their own box.

### Text, edges and helpers

| Bootstrap | m3x |
|---|---|
| `h1` ... `h6`, `display-*`, `fs-*`, `lead`, `small` | the typescale: `m3-headline-large`, `m3-title-medium`, `m3-body-small`, ... |
| `fw-bold`, `fw-semibold` | the `-emphasized` cut of the style |
| `rounded`, `rounded-3`, `rounded-pill`, `rounded-0` | `m3-radius-md`, `m3-radius-lg`, `m3-radius-full`, `m3-radius-none` |
| `shadow-sm`, `shadow`, `shadow-lg` | `m3-elevation-1`, `m3-elevation-2`, `m3-elevation-4` |
| `border` around a group | `m3-card m3-card--outlined`, or `m3-surface-raised` |
| `visually-hidden`, `visually-hidden-focusable` | `m3-visually-hidden`, `m3-visually-hidden-focusable` |

### No equivalent

Text alignment, position, size (`w-*`, `h-*`), float, `z-*`, overflow, order
and object fit are one line of CSS each and say nothing about the design
system. Write them in your own stylesheet, which wins over every m3x layer
without `!important` ([Cascade layers](cascade-layers.md)).

## An example

```html
<!-- Bootstrap -->
<div class="d-flex flex-column gap-3 p-4 bg-danger-subtle rounded-3">
  <p class="mb-0 text-danger-emphasis">Payment failed.</p>
  <div class="d-flex flex-wrap gap-2">
    <button class="btn btn-danger">Try again</button>
  </div>
</div>

<!-- m3x -->
<div class="m3-stack m3-pad-5 m3-surface-danger m3-radius-lg">
  <p>Payment failed.</p>
  <div class="m3-cluster">
    <button class="m3-btn m3-btn--filled">Try again</button>
  </div>
</div>
```
