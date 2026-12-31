# Migrating from Bootstrap's utilities

[m3x](../README.md) / [Documentation](README.md)

The Bootstrap layer (the `.compat.css` builds) keeps Bootstrap 5.3 markup
working while you move off it.
This page says what to write instead of its utility classes. For components
(`.btn`, `.card`, `.modal`) see the
[interop table](bootstrap-interop.md#interop-table).

The classes below are written with `ui-`; in Material the prefix is `m3-`.
They need nothing from the Bootstrap layer, so once a page has none of the
left column, it can load the theme's own build: drop the `.compat`.

## The spacing numbers are different

Bootstrap has five spacing steps, m3x has eight, so **the same number is not
the same space**. Renaming `gap-3` to `ui-gap-3` makes a gap smaller, and
nothing warns you.

| Bootstrap | Its size | m3x step |
|---|---|---|
| `*-0` | 0 | `none` |
| `*-1` | 0.25rem | `1` |
| `*-2` | 0.5rem | `2` |
| `*-3` | 1rem | **`4`** |
| `*-4` | 1.5rem | **`5`** |
| `*-5` | 3rem | **`7`** |

So `gap-3` becomes `ui-gap-4`, `p-4` becomes `ui-pad-5` and `py-5` becomes
`ui-pad-block-7`. Steps `3`, `6` and `8` have no Bootstrap equivalent. The
compat layer uses the same mapping, so a page looks the same before and after.

## Class by class

### Colour

| Bootstrap | m3x |
|---|---|
| `bg-primary`, `text-bg-primary` on a container | `ui-surface-accent-strong` |
| `bg-danger`, `text-bg-danger` on a container; likewise `success`, `warning`, `info`, `secondary` | `ui-surface-danger-strong`, ... |
| `bg-primary-subtle`, `bg-danger-subtle`, ... | `ui-surface-accent`, `ui-surface-danger`, ... |
| `bg-dark`, `text-bg-dark` | `ui-surface-inverse` (dark on a light page, light on a dark one) |
| `bg-body` | `ui-surface-base` |
| `bg-body-tertiary`, `bg-light` | `ui-surface-low` or `ui-surface-sunken` |
| `bg-body-secondary` | `ui-surface-high` |
| `btn-danger`, `btn-success`, ... | `ui-btn ui-btn--filled ui-tone-danger`, ... |
| `btn-outline-danger`, ... | `ui-btn ui-btn--outlined ui-tone-danger`, ... |
| `text-primary`, `text-danger`, `text-success`, ... | `ui-text-accent`, `ui-text-danger`, `ui-text-success`, ... |
| `text-body-secondary`, `text-muted` | `ui-text-muted` |
| `text-white` on a coloured background | nothing: the surface sets its text |
| `bg-opacity-*`, `text-opacity-*`, `bg-gradient` | none |

A Bootstrap background is only a background: `bg-primary` needs `text-white`,
and a link or button on it needs more. A surface sets all of it, so drop the
classes that patched the rest.

### Layout

| Bootstrap | m3x |
|---|---|
| `d-flex flex-column gap-3`, `vstack gap-3` | `ui-stack` |
| `d-flex flex-wrap align-items-center gap-2` | `ui-cluster` |
| `d-flex justify-content-between align-items-center` | `ui-split` |
| `row row-cols-1 row-cols-md-3 g-3` around equal cards | `ui-auto-grid` |
| `container`, `container-lg`, ... | `ui-content-width` |
| `flex-grow-1`, `flex-fill` | `ui-grow` |
| `align-items-start`, `-center`, `-end`, `-baseline`, `-stretch` | `ui-align-start`, ... |
| `justify-content-center`, `-end` | `ui-justify-center`, `ui-justify-end` |
| `gap-*` | `ui-gap-*`, with the step from the table above |
| `p-*`, `px-*`, `py-*` | `ui-pad-*`, `ui-pad-inline-*`, `ui-pad-block-*`, with the step from the table above |
| `m*-*` between siblings | the gap of the `ui-stack` or `ui-cluster` around them |
| `ms-auto` to push a part to the end | `ui-split` on the row, or `ui-grow` on the part before it |
| `d-none d-md-block` and other display variants | `ui-hide-<class>`, `ui-only-<class>` ([Adaptive layout](components/layout.md)) |
| `row` and `col-*` with uneven spans | your own `grid-template-columns`, or the [pane layouts](components/layout.md) |

Most responsive variants have nothing to become: `ui-auto-grid`, `ui-cluster`
and `ui-split` answer to the width of their own box.

### Text, edges and helpers

| Bootstrap | m3x |
|---|---|
| `h1` ... `h6`, `display-*`, `fs-*`, `lead`, `small` | the typescale: `ui-headline-large`, `ui-title-medium`, `ui-body-small`, ... |
| `fw-bold`, `fw-semibold` | the `-emphasized` cut of the style |
| `rounded`, `rounded-3`, `rounded-pill`, `rounded-0` | `ui-radius-md`, `ui-radius-lg`, `ui-radius-full`, `ui-radius-none` |
| `shadow-sm`, `shadow`, `shadow-lg` | `ui-elevation-1`, `ui-elevation-2`, `ui-elevation-4` |
| `border` around a group | `ui-card ui-card--outlined`, or `ui-surface-raised` |
| `visually-hidden`, `visually-hidden-focusable` | `ui-visually-hidden`, `ui-visually-hidden-focusable` |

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
<div class="ui-stack ui-pad-5 ui-surface-danger ui-radius-lg">
  <p>Payment failed.</p>
  <div class="ui-cluster">
    <button class="ui-btn ui-btn--filled">Try again</button>
  </div>
</div>
```
