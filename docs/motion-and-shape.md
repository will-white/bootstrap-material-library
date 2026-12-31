# Motion and shape

[m3x](../README.md) / [Documentation](README.md)

What the library ships. The rules every animation follows, and each theme's
exceptions to them, are in [motion.md](motion.md).

## Motion and shape (M3 Expressive)

**Springs.** `--md-sys-motion-spring-{fast,default,slow}-{spatial,effects}`
(+ `-duration`) are the six physics specs of `$motion-scheme` (`expressive`,
the default, or `standard`), each resolved at build time into a CSS `linear()`
curve sampled from the damped-oscillator solution, with the settle time as its
duration. The tokens default to cubic-bezier stand-ins and upgrade under
`@supports (transition-timing-function: linear(0, 1))`. Chevrons, switch
handles, menu entry and the shape morphs ride them; build your own with
`m3.spring-transition((rotate, translate), "fast-spatial")` or the
`$spring-properties` argument of `m3.transition()`.

**Shape morphs.** Buttons and icon buttons take a squarer shape while pressed
(`--m3-btn-shape-pressed`, per size) and when selected (`aria-pressed="true"`
or a checked `.m3-toggle-input`: `--m3-btn-shape-selected`); square toggles go
round instead. Connected button groups and the dense toolbar keep their own
geometry. Icon-button tokens mirror these (`--m3-icon-btn-shape-*`). The pill
itself is animatable: `corner-full` is 9999px, which renders as a pill but
cannot interpolate (a spring from 9999px to 8px shows nothing until its last
frames, and its overshoot clamps to square corners), so every morphing control
resolves its shape tokens against half its own height (`min()` with a private
`--_pill-radius`) and the spring runs between real radii, 20px to 8px on a
40px button. A smaller shape token passes through unchanged.

**Pointer gating.** Every hover state in the library sits behind
`@media (hover: hover)`, so a tap on a touch screen never leaves a control
stuck in its hover look. Bootstrap's explicit hover utilities
(`.link-*-hover`, `.table-hover`, `.icon-link-hover`) keep stock semantics.

## Motion patterns

The components transition their own properties. M3's **transition patterns**
are the layer above that: how one piece of UI *replaces* another. All four
are here, as classes.

| Pattern | Class | Use it for | Timing |
|---|---|---|---|
| Fade through | `.m3-motion-fade-through` | unrelated content | 300ms; out fades, then in fades while growing from 92% |
| Shared axis | `.m3-motion-shared-x` / `-y` / `-z` | a spatial or hierarchical relationship | 300ms; both travel one axis while cross-fading |
| Fade | `.m3-motion-fade` | something arriving *on top* (a menu, a dialog) | 150ms in from 80%, faster out |
| Container transform | `.m3-container-transform` | one container becoming another | the View Transition API, dressed in M3's motion |

Each has an `-out` twin for the element that is leaving
(`.m3-motion-fade-through-out`, `.m3-motion-shared-x-out`, …), and the shared
axes take `.m3-motion--reverse` so a back navigation runs the way it came.

```html
<section class="m3-motion-shared-x">…</section>                       <!-- forward -->
<section class="m3-motion-shared-x m3-motion--reverse">…</section>    <!-- back -->
<section class="m3-motion-shared-x-out">…</section>                   <!-- leaving -->
```

Put the `-out` class on the outgoing element and remove it from the DOM on
`animationend`.

**One animation, both halves.** Material Motion's cross-fade is a 90ms / 210ms
split: the outgoing element is *gone* before the incoming one starts, so they
never both sit at half opacity. Rather than two animations and a delay, each
pattern is one animation whose keyframes put that split at 30% of the
timeline — so re-pointing `--md-sys-motion-duration-medium2` moves both halves
together and they stay in step. Durations and easings are M3 tokens
throughout; the shared axes' 30px travel is
`--m3-sys-motion-axis-distance`.

Because one animation carries both the fade and the travel, the **transform is
pinned at the split too**: every keyframe holding opacity also holds its
translate or scale. Otherwise the transform interpolates across the whole
timeline while the element is only visible for part of it, and the easing
decides how much of the journey you actually see — on the outgoing half,
`emphasized-accelerate` leaves ~95% of the travel until after the element has
faded out, and a shared axis renders as a plain fade. Pinning spends the whole
distance inside the window where the element can be seen.

`--m3-sys-motion-axis-distance` is spatial, not timing. M3's 30dp is a
phone-scale default; on a wide surface 30px reads as a twitch, so re-point it
on the container the way you would any other token.

That is also how you slow one down. At M3's specified 300ms the patterns are a
few frames apart and hard to tell from one another — which matters when you are
choosing between them, or showing a colleague why fade through is not a fade.
Re-point the duration tokens on any ancestor and every pattern inside it
retimes, ratio intact:

```css
.slow-motion {
  --md-sys-motion-duration-medium2: 1200ms;  /* fade through, shared axis */
  --md-sys-motion-duration-short3: 600ms;    /* fade, in */
  --md-sys-motion-duration-short1: 200ms;    /* fade, out */
}
```

The catalog's transition-pattern demo is exactly this, wired to a segmented
control, and it opens at ⅛× for that reason. Two things there are the demo's
own rather than the library's, both teaching aids: its slowed settings insert a
pause between the halves so they read as two events (M3 specifies no such
pause, and its 1× setting runs without one), and it widens the axis distance
for a 700px-wide stage.

**Container transform** is the one pattern the web already has a mechanism
for, so m3x drives that rather than reimplementing the morph:

```html
<a class="m3-container-transform" style="--m3-sys-view-transition-name: card-7">…</a>
```

A transition name must be unique per element and CSS cannot generate one, so
the class takes it two ways: `--m3-sys-view-transition-name` if the element
sets it (set it *on the element* — it inherits, and two participants sharing
a name is not a transition), and otherwise `view-transition-name: auto`, which
derives one from the element's `id`. Where neither is supported the
declaration is dropped and the element simply doesn't participate.

Put `.m3-view-transition` on `<html>` to run the default root transition on
M3's emphasized easing, or `.m3-view-transition-fade-through` /
`-shared-x` to run a named pattern across it. Cross-*document* transitions
also need `@view-transition { navigation: auto; }`, which changes how
navigation behaves — that's yours to opt into, not the library's.

**Reduced motion.** Every pattern sits inside
`prefers-reduced-motion: no-preference`, keyframes included, so under reduced
motion the element is simply there. `test/spec.js` asserts exactly that, and
`test/morph.js` samples the frames on a page without it.

## Shape

M3 does not give each component a radius. It gives the system a set of named
**slots** and assigns every container to one — a card is `medium`, a dialog is
`extra-large`, a button is `full` — so theming shape means re-pointing a
**slot**, and every container sitting on it follows. That is the same
arrangement as Compose's
[`Shapes`](https://developer.android.com/develop/ui/compose/designsystems/material3)
object, whose `extraSmall`…`extraLarge` properties every component reads.

```css
/* Every container on the `medium` slot squares off: cards, small FABs,
   rich tooltips, the search panel, a pressed medium button. Nothing else
   moves. Works on :root or on any ancestor. */
.compact-zone { --md-sys-shape-corner-medium: 4px; }
```

### The slots

| Slot | m3x | M3 |
| --- | --- | --- |
| `none` | 0 | 0 |
| `extra-small` | 4px | 4dp |
| `small` | 8px | 8dp |
| `medium` | 12px | 12dp |
| `large` | 16px | 16dp |
| `large-increased` | 20px | 20dp (Expressive) |
| `extra-large` | 28px | 28dp |
| `extra-large-increased` | 32px | 32dp (Expressive) |
| `extra-extra-large` | 48px | 48dp (Expressive) |
| `full` | 9999px | 50% |

### The assignment

Which container sits on which slot. `test/shape.js` asserts every row against
what a browser computes, so a component cannot drift off its slot silently.

| Slot | Containers |
| --- | --- |
| `extra-small` | menu, snackbar, plain tooltip, colour palette, filled field (top corners), split-button seam, dense-toolbar control |
| `small` | chip, disclosure summary, time-picker field and period, pressed button, connected-group inner corner |
| `medium` | **card**, small FAB, rich tooltip, search panel, selected button, pressed medium button |
| `large` | **FAB**, navigation drawer (trailing corners), docked toolbar (top corners), date picker, pane, pressed large button |
| `extra-large` | **dialog**, bottom sheet (top corners), carousel item, large FAB, time picker, selected large button |
| `full` | **button**, icon button, badge, segmented button, search bar, toolbar, FAB menu item, date-picker day, loading indicator |

Each container also exposes its own token (`--m3-card-shape`,
`--m3-dialog-shape`, …) whose *default* is its slot, so you can move one
container off the shared slot without touching the slot itself. Precedence is
nearest-first: the container's own token, then the slot, then the scale.

```css
.m3-card { --m3-card-shape: var(--md-sys-shape-corner-large); }  /* just cards */
```

The morph targets are slot assignments too: a pressed button takes `small`, a
selected one `medium`, and each size rung shifts both up the scale
(`--m3-btn-shape-pressed-medium` → `medium`, `-large` → `large`). So flattening
the whole scale flattens the morph with it — see the emphasis channel below.

### The shape library

M3 Expressive publishes a second, unrelated shape system: **35 named
decorative shapes** — cookie, clover, burst, flower, pixel-circle, heart —
for avatars, media frames, badges and empty states. The scale rounds a
container's *corners*; the library replaces its *outline*.

```html
<img class="m3-shape-cookie-9" src="avatar.jpg" alt="Ada" width="64" height="64">
<div class="m3-shape-heart" style="width: 48px; height: 48px; background: var(--md-sys-color-primary)"></div>
```

```scss
.avatar { @include m3.material-shape("clover-4"); }
```

| | |
|---|---|
| circle, square, slanted, arch, fan, arrow, semi-circle, oval, pill | triangle, diamond, clam-shell, pentagon, gem |
| sunny, very-sunny, cookie-4/6/7/9/12 | ghostish, clover-4, clover-8 |
| burst, soft-burst, boom, soft-boom | flower, puffy, puffy-diamond |
| pixel-circle, pixel-triangle | bun, heart |

**How they get here.** M3 defines these as *rounded polygons* — a vertex list
plus a per-vertex corner radius — in androidx's `MaterialShapes.kt`, not as
paths. `scripts/shapes.js` is a port of that: it builds each shape's vertex
list exactly as Compose does, rounds every corner with the arc its radius
asks for, walks the outline at a constant arc length, and writes 56 samples
out as percentages. `npm run shapes` regenerates
`src/themes/material/_shape-library.scss`,
and `npm run build` runs it first.

Percentages, not `path()`: `clip-path: path()` takes absolute user units, so
a shape written that way would not scale with the box it clips. `polygon()`
scales, works everywhere `clip-path` does, and at 56 samples a rounded corner
is indistinguishable from its arc at UI sizes.

**One thing is not ported.** `CornerRounding` has a *smoothing* parameter that
blends the ends of each arc further along its edges; nine of the 35 ask for
it. Without it those corners are plain circular arcs rather than M3's
slightly softer transition — visible under magnification, not at UI sizes.
The alternative was leaving nine shapes out.

The library is the largest single block of CSS m3x emits (~26KB minified,
about 3% of the bundle). `$enable-shape-library: false` drops the lot.

`.m3-shape-<name>` (the library, a `clip-path`) and `.m3-shape-<slot>` (the
scale, a `border-radius`) share a prefix because M3 calls both of them shape.
The slot names — `none`, `extra-small`, `small`, `medium`, `large`,
`extra-large`, `full` — are all distinct from the 35 shape names, so nothing
collides.

### Corner family (`rounded` / `cut`)

M3's second shape axis: the slot says how *big* a corner is, the corner family
says how it is *drawn*. Material's spec has two,
[`rounded` and `cut`](https://github.com/material-components/material-components-android/blob/master/docs/theming/Shape.md)
(Android exposes them as `shapeCornerFamily`, with per-corner overrides). CSS
now has the property for it, so `--m3-sys-corner-shape` carries the
[`corner-shape`](https://drafts.csswg.org/css-borders-4/#corner-shaping)
keyword and the box-ownership rule applies it to every piece of chrome — which
also means a host stylesheet cannot re-cut the library's corners.

```css
:root { --m3-sys-corner-shape: bevel; }   /* M3's cut family */
.callout { --m3-sys-corner-shape: bevel; } /* or on one subtree */
```

`round` is the rounded family, `bevel` the cut one; CSS also offers `notch`,
`scoop` and `squircle`, which are not M3 values. The declaration sits behind
`@supports (corner-shape: bevel)`, and since the radii are the same radii, an
unsupported browser simply draws M3's rounded corners — the fallback needs no
second code path.

Controls that are round **by identity** rather than by corner treatment — a
radio, a switch handle, a spinner, a progress circle, a badge dot, an avatar,
a palette swatch, a carousel dot, the loading indicator, the slider — pin
themselves to `round` and take their radius from `--m3-sys-shape-pill`, which
the scale does not reach. Squaring those does not restyle them, it breaks them:
a square radio is indistinguishable from a checkbox, so single choice stops
reading as single choice. A bevel on a radius that is half the box would turn
a circle into a diamond for the same reason.

### The emphasis channel

**An m3x extension, not an M3 token set.** M3 publishes no colour channel for
this; the three tokens below are the library's own answer to a problem M3's
shape system creates when a project flattens the scale, and they are unset by
default so a stock build is exactly M3.

Corner geometry and interaction feedback come out of the same budget. M3
signals a press and a selection by *morphing* the corner — a 40px pill's 20px
radius drops to 8px pressed and settles at 12px selected — so the signal is
the *difference between two radii*. Flatten the scale and it is gone: a square
button cannot press squarer, and a selected one is indistinguishable from an
unselected one. `test/shape.js` asserts exactly that, so the problem is
documented rather than latent.

Three tokens move the signal to colour instead. All are **unset** by default,
so every read site falls back to the M3 value and the default build is
unchanged:

| Token | Default (unset) | Suggested |
| --- | --- | --- |
| `--m3-sys-emphasis-pressed-state-layer-opacity` | M3's pressed 10% | 16% |
| `--m3-sys-emphasis-selected-state-layer-opacity` | `state-none` (0%) | 12% |
| `--m3-sys-emphasis-selected-container-color` | the control's own content colour | any colour to tint toward |

```css
/* squared off, and still legible */
.brutalist {
  --md-sys-shape-corner-medium: 0px;
  --md-sys-shape-corner-full: 0px;
  --m3-sys-emphasis-pressed-state-layer-opacity: 16%;
  --m3-sys-emphasis-selected-state-layer-opacity: 12%;
}
```

The selected half is a persistent tint composited *under* the interaction
state layer, so hover, focus and press still read on a control already
carrying it. It tints toward the *content* colour rather than swapping the
container role, because that colour already contrasts with whatever container
the variant has: one rule works on `primary` and on `transparent` alike, and
it cannot lose a specificity fight with a variant modifier the way a container
swap would. The channel applies where shape *was* the signal — `.m3-btn`,
`.m3-icon-btn` and the split button's action; components that already swap a
container on selection (chips, segmented buttons, tabs, nav destinations, the
dense toolbar's toggles) are colour-forward already and are left alone.
