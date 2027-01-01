# State system

[m3x](../README.md) / [Documentation](README.md)

No hardcoded rgba state colors exist anywhere. M3 state layers and disabled
treatments are expressed exclusively as `color-mix()` **in sRGB** (matching
M3's alpha compositing; `oklab`/`oklch` interpolation is reserved for
decorative gradients):

```css
background-color: color-mix(in srgb, var(--_state-color) var(--_state-opacity), var(--_container));
```

State-layer opacities are tokens (hover 8%, focus 10%, pressed 10%, dragged
16%); disabled content is `on-surface` at 38%, containers at 12%. Focus is
`:focus-visible` everywhere: a 3px indicator with 2px offset, both tokenized
(`--md-sys-state-focus-indicator-*`), drawn around the component's shape.

**Every state is said in ARIA or by the browser, and drawn from that.** The
library's own components read `:disabled`, `:checked`, `:user-invalid`,
`aria-disabled`, `aria-current`, `aria-selected`, `aria-pressed` and
`aria-invalid`, so what is shown is what is announced. They do not read
Bootstrap's state classes (`.active`, `.disabled`, `.is-invalid`), which work
on Bootstrap's own markup in the Bootstrap layer.

## Disabled

`disabled` is right for a `<button>` or an input: the browser takes it out of
the tab order and submits nothing. Use `aria-disabled="true"` where that is
not possible or not wanted. It is drawn exactly the same, on buttons, icon
buttons, FABs, FAB menu items, chips, list and menu items, split buttons,
snackbar actions, date-picker days, pagination pages, tabs and the items of
the navigation bar, rail, drawer and adaptive navigation:

```html
<!-- a link has no disabled attribute; without an href it goes nowhere -->
<a class="m3-btn m3-btn--filled" role="link" aria-disabled="true">Next</a>

<!-- a button that stays in the tab order, so its reason can be found -->
<button class="m3-btn m3-btn--filled" type="button" aria-disabled="true"
        aria-describedby="why">Publish</button>
<span id="why">Add a title first</span>
```

- It takes no pointer: no hover, no press, no click. The cursor is the
  surroundings', as over a native disabled button.
- It keeps keyboard focus and the focus ring. Space or Enter still fires
  `click` on a focused button and follows a link that has an `href`, and CSS
  cannot stop either: leave the `href` off, and return early from the
  button's handler.
- Put it on the control itself, not on a wrapper.

## Selection controls

Selection controls follow the spec's own geometry rather than the generic
pattern: checkbox and radio paint a 40dp circular state layer inside the 48dp
touch target (on-surface unselected, primary selected, the two swapping when
pressed) and their focus indicator is the ring 2dp outside that circle, not a
box around the glyph; the switch paints its 40dp layer centered on the handle,
which grows to 28dp while pressed; a selected segmented button shows the check
icon. Check marks (checkbox, filter chip, segmented button) are drawn at the
Material Symbols glyph proportions and optically centered.
