# Utility classes

[m3x](../README.md) / [Documentation](README.md)

A small set of classes that go together. They are in every build, whatever
`$components` selects and with or without the Bootstrap layer. The names are
the same in every theme; the prefix is the build's: `m3-` in Material, as
here, `ui-` in the other themes, or your `$prefix`.

Each kind has one job, so a class list reads as one decision per kind:

| Kind | Decides | Classes |
|---|---|---|
| **Surface** | what the content sits on | `.m3-surface-*` |
| **Tone** | what a component means | `.m3-tone-*` |
| **Layout** | how the parts are arranged | `.m3-stack`, `.m3-cluster`, `.m3-split`, `.m3-auto-grid`, `.m3-content-width` |
| **Spacing** | how far apart, how far in | `.m3-gap-*`, `.m3-pad-*` |
| **Text** | size and emphasis | the typescale, `.m3-text-*` |
| **Edge** | corner and depth | `.m3-radius-*`, `.m3-elevation-*` |

## One example

```html
<section class="m3-surface-danger m3-stack m3-gap-3 m3-pad-5 m3-radius-lg">
  <h2 class="m3-title-large">Delete this project?</h2>
  <p class="m3-text-muted">Its 14 files go with it. This cannot be undone.</p>
  <div class="m3-cluster m3-justify-end">
    <button class="m3-btn m3-btn--text" type="button">Keep it</button>
    <button class="m3-btn m3-btn--filled" type="button">Delete</button>
  </div>
</section>
```

The surface sets every colour inside it, both buttons included. The stack sets
the space between the three parts; the heading's and paragraph's own margins
do not add to it. The cluster keeps its own gap, not the stack's.

On the page itself, where there is no surface to say it, the button says it:

```html
<button class="m3-btn m3-btn--filled m3-tone-danger" type="button">Delete</button>
```

When a class list like the first one comes back a third time, make it a
component: every kind is a Sass mixin too ([Sass API](sass-api.md)).

Four whole pages are built this way in `demo/examples/`: a dashboard, a
checkout, a landing page and a sign-in.

## Surfaces

A surface paints a background and re-points every colour role its content
reads: text, muted text, code, borders, the accent and its label and hover
steps, the surfaces of cards inside it, and the focus ring. So anything put on
it stays readable, in light and dark and at high contrast
(`test/composition.js` measures it).

| Classes | What |
|---|---|
| `.m3-surface-{base,lowest,low,mid,high,highest,bright}` | the page's surface and the theme's steps from it, in the page's text colour |
| `.m3-surface-raised` | the look of a card on a plain element: the low step, with its edge or shadow |
| `.m3-surface-sunken` | a well: the dim step |
| `.m3-surface-{accent,secondary,tertiary,danger,success,warning,info}` | the family's pale container |
| `.m3-surface-accent-strong`, `-secondary-strong`, `-tertiary-strong`, `-danger-strong`, `-success-strong`, `-warning-strong`, `-info-strong` | the family's full colour |
| `.m3-surface-inverse` | the other scheme's surface: dark on a light page |

`$custom-colors: ("brand": ...)` in Material adds `.m3-surface-brand` and
`.m3-surface-brand-strong` ([Custom colors](color.md#custom-colors)).

- **For containers, not components.** A surface sets a background outright, in
  a later layer than the components. On a button it would hold through hover
  and press and hide both. Colour a component with a tone.
- **They nest**, and the nearest wins. Inside a coloured surface, the accent
  is the surface's content colour, and `-raised`, `-sunken` and the steps are
  steps of its fill. `.m3-surface-accent-strong` inside another strong surface
  is therefore painted in that content colour.
- **Set the contrast outside.** `data-contrast` on an element inside a
  coloured surface brings the page's own colours back there; put it on the
  surface or further out.

## Tones

`.m3-tone-{danger,success,warning,info,secondary,tertiary}`
(and one per custom colour) re-point the accent. Whatever a component draws
from the accent takes the tone, with its own hover and press: a filled, tonal,
outlined or text button, an icon button, a selected chip, a checkbox, a
switch, a slider, a link.

A tone paints nothing itself. Put it on the component, or on an ancestor to
reach every component in it; the nearest tone wins. An assist chip and a plain
icon button draw nothing from the accent, so a tone leaves them alone.

A tone's colours are picked to read on the page. On a coloured surface, leave
the tone out: the surface already says it.

## Layout

| Class | What | Gap |
|---|---|---|
| `.m3-stack` | parts under each other | step 4 |
| `.m3-cluster` | parts in a row, centred on it, wrapping | step 2 |
| `.m3-split` | the two ends of a row; the second goes under the first where they do not fit | step 4 |
| `.m3-auto-grid` | as many equal columns as fit | step 4 |
| `.m3-content-width` | a centred column with gutters, for the page or a section of it | -- |

None has breakpoint variants. A cluster and a split wrap, and an auto-grid
drops columns, when their own box is too narrow, wherever that box is. For a
layout that changes with the window, use the
[pane layouts](components/layout.md); `.m3-hide-<class>` and
`.m3-only-<class>` work on these classes too.

Two lengths are yours to set, on the element or on any ancestor:

- `--m3-sys-auto-grid-min`: the narrowest a column may get (16rem);
- `--m3-sys-content-max-width`: the widest the column gets (72rem).

In the other themes they are `--ui-auto-grid-min` and
`--ui-content-max-width`.

Adjustments, one property each:

| Classes | What |
|---|---|
| `.m3-gap-{none,1,2,3,4,5,6,7,8}` | the gap of this box, not of a stack inside it |
| `.m3-pad-{1,2,3,4,5,6,7,8}`, `.m3-pad-inline-{1,2,3,4,5,6,7,8}`, `.m3-pad-block-{1,2,3,4,5,6,7,8}` | padding on all sides, beside, above and below; an axis class wins over the all-sides one |
| `.m3-align-{start,center,end,stretch,baseline}` | across the direction the parts run |
| `.m3-justify-{center,end}` | along it |
| `.m3-grow` | this part takes the room that is left |

The numbers are the theme's own spacing steps, `space-1` to `space-8`. There
are no margin classes: the space between parts belongs to the box that
arranges them.

All of these work on a component's root as well: `m3-card m3-stack` sets the
gap between a card's parts.

## Text

| Classes | What |
|---|---|
| `.m3-{display,headline,title,body,label}-{large,medium,small}`, `.m3-{display,headline,title,body,label}-{large,medium,small}-emphasized` | the typescale ([Typography](typography.md)) |
| `.m3-text-muted` | supporting text |
| `.m3-text-{accent,secondary,tertiary,danger,success,warning,info}` | a colour as text on the page. On a coloured surface use plain or muted text |
| `.m3-visually-hidden` | for screen readers only |
| `.m3-visually-hidden-focusable` | the same until it is focused: a skip link |

```html
<a class="m3-btn m3-btn--filled m3-visually-hidden-focusable" href="#main">Skip to content</a>
```

## Edges

| Classes | What |
|---|---|
| `.m3-radius-{none,xs,sm,md,lg,xl,full}` | a slot of the theme's corner scale ([Shape](motion-and-shape.md#shape)) |
| `.m3-elevation-{0,1,2,3,4,5}`, `.m3-surface-tint-{0,1,2,3,4,5}` | the two elevation channels ([Elevation](elevation.md)) |

## Motion

| Classes | What |
|---|---|
| `.m3-theme-transition` | on `<html>`: scheme and seed changes interpolate ([Theme transitions](color.md#theme-transitions)) |
| `.m3-motion-{fade-through,shared-x,shared-y,shared-z,fade}` and `.m3-motion-{fade-through,shared-x,shared-y,shared-z,fade}-out`; `.m3-motion--reverse`; `.m3-container-transform`; `.m3-view-transition`, `.m3-view-transition-{fade-through,shared-x}` | Material's transition patterns ([Motion patterns](motion-and-shape.md#motion-patterns)) |
| `.m3-shape-<name>` | Material's 35 shapes, as `clip-path` ([The shape library](motion-and-shape.md#the-shape-library)) |
