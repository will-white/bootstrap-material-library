# Slider

[m3x](../../README.md) / [Components](../../README.md#components) / [Selection](../../README.md#selection).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-slider` (on `input[type="range"]`) + `--ticks` / `--centered`; `__label` (the value indicator, an `<output>`); `.m3-slider-field` (a wrapper) + `--range` / `--vertical` / `--label-persistent` |
| Tokens | `--m3-slider-*`; the handle's place as `--m3-slider-value`, `--m3-slider-start`, `--m3-slider-end`; the value indicator's `--m3-slider-label-{container-color,color,gap,padding-block,padding-inline,shape}` (`src/components/_slider.scss`) |
| Bootstrap | `.form-range` |
| Yours | for the value indicator, centred and range forms: the value as a percentage, and the label's text |

The slider follows the current M3 spec -- a 16px track, a bar handle and a
stop indicator -- and fills its active track with CSS alone in every
engine. The plain `.m3-slider` is one handle on a horizontal track, and
needs no JavaScript at all. M3's other three forms — a value indicator, a centered
track, a two-handle range — all need to know *where the handle is*, and CSS
cannot read an input's value. So they take a percentage, exactly as
`.m3-progress` already takes `--m3-progress-value`:

```html
<div class="m3-slider-field" style="--m3-slider-value: 40">
  <input type="range" class="m3-slider" min="0" max="100" value="40" aria-label="Volume">
  <output class="m3-slider__label">40</output>
</div>
```

```js
slider.addEventListener('input', (e) => {
  field.style.setProperty('--m3-slider-value', e.target.value);
  label.textContent = e.target.value;
});
```

**Value indicator.** `.m3-slider__label` is M3's value indicator: an
`inverse-surface` pill in `label-large`, centred on the handle and sitting
12dp above the track (M3's `ValueIndicatorActiveBottomSpace`). It appears
while the handle is being moved — pressed or keyboard-focused — and the field
reserves its row so a slider never jumps or overlaps what sits above it. Add
`.m3-slider-field--label-persistent` to keep it visible.

**Centered.** `.m3-slider--centered` fills from the track's midpoint out to
the handle in whichever direction it sits, for a value with a natural zero
(balance, an EQ band, an exposure trim), and moves the stop indicator to that
origin. Reads `--m3-slider-value`.

**Range.** `.m3-slider-field--range` is M3's two-handle slider. CSS has no
two-thumb range input, so it is two overlapping inputs in one grid cell: the
first draws the track and the band between `--m3-slider-start` and
`--m3-slider-end`, the second contributes only its handle. Both handles are
draggable — the inputs pass pointer events through to them — at the cost of
click-to-jump on the track, which would otherwise always land on whichever
input happens to be on top. Give each handle its own `<output>` with its own
inline `--m3-slider-value` and both labels track their handles.

```html
<div class="m3-slider-field m3-slider-field--range"
     style="--m3-slider-start: 20; --m3-slider-end: 70">
  <input type="range" class="m3-slider" value="20" aria-label="Minimum">
  <input type="range" class="m3-slider" value="70" aria-label="Maximum">
</div>
```

**Vertical.** `.m3-slider-field--vertical` is M3 Expressive's vertical
slider, `--m3-slider-length` tall (240px by default), minimum at the bottom
in LTR and RTL alike. It **rotates the laid-out slider** rather than
re-deriving its geometry for `writing-mode: vertical-*`: every part of the
horizontal drawing — the track's gap padding, the handle's `clip-path`, the
mask's rounded caps, the fill shadow's reach — is expressed along one axis,
the vendor pseudo-elements do not agree about which way their own boxes turn,
and rotating means the browser is still driving a plain horizontal range
input, so dragging, keyboard steps and the value all behave. The value
indicator is horizontal-only.

```html
<div class="m3-slider-field m3-slider-field--vertical" style="--m3-slider-length: 10rem">
  <input type="range" class="m3-slider" value="40" aria-label="Level">
</div>
```
