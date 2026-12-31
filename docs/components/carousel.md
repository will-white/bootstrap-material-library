# Carousel

[m3x](../../README.md) / [Components](../../README.md#components) / [Containment](../../README.md#containment).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-carousel` + `--multi-browse` / `--hero` / `--uncontained`; `__item`; `__indicators` with `__indicator`s |
| Tokens | `--m3-carousel-*` (`src/components/_carousel.scss`) |
| Bootstrap | `.carousel` (its own markup, driven by Bootstrap's JS) |
| Yours | `tabindex="0"` on the track; `aria-current="true"` on the current indicator; its name (APG Carousel: a `region` with `aria-roledescription="carousel"`, each item a `group` "slide"); autoplay, if you want it, with a pause button |

```html
<div class="m3-carousel" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Photos">
  <div class="m3-carousel__item" role="group" aria-roledescription="slide" aria-label="1 of 2"><img src="a.jpg" alt="Harbour at dusk"></div>
  <div class="m3-carousel__item" role="group" aria-roledescription="slide" aria-label="2 of 2"><img src="b.jpg" alt="Market stalls"></div>
</div>
```

M3 has four carousel layouts. Three of them are layout, and all three are
here as one class on the track — the item markup never changes.

| Class | Layout | Item width |
|---|---|---|
| `.m3-carousel` | one large item, snapped to the centre | `--m3-carousel-item-width` (75%) |
| `--multi-browse` | large, medium and small visible at once | 60% / 35% / `clamp(40px, 12%, 56px)`, cycling |
| `--hero` | one large centred item, a small one either side | the track less a small item and a gap on each side |
| `--uncontained` | uniform items running off the edge | `--m3-carousel-uncontained-width` (40%) |

The fourth, full-screen, is one item filling the viewport and scrolling
vertically — a page layout rather than a component variant.

Put `tabindex="0"` on the track. A scroll container is not in the tab order by
default, so without it the arrow-key scrolling the browser already implements
is unreachable and a keyboard user never sees past the first item; CSS cannot
add an attribute for you. For the same reason the scrollbar is hidden only
under `(pointer: coarse)`, where dragging is native — a horizontal scroller
that hides its bar is inert to a mouse, since a vertical wheel does not scroll
it and nothing on screen says it scrolls at all. Everywhere else the track
keeps a thin bar tinted `--m3-carousel-scrollbar-color`.

Multi-browse comes out of one declaration: `grid-auto-columns` takes a track
*list* that repeats, so `large medium small` gives the whole strip its
rhythm however many items it holds. The small item is clamped between M3's
published `MinSmallItemSize` (40dp) and `MaxSmallItemSize` (56dp).

**What is not here.** In M3 the item sizes *morph* as you scroll — a small
item grows into the large slot as it reaches the centre. That is a per-frame
function of scroll offset; these four are the resting arrangement each layout
settles into, which is what actually distinguishes them.
