# The cascade-layer contract

[m3x](../README.md) / [Documentation](README.md)

The **first statement** of the compiled CSS is exactly:

```css
@layer reset, bootstrap, tokens, bootstrap-compat, base, components, utilities, overrides;
```

1. `reset` -- minimal modern reset (box-sizing, margin zeroing, media defaults,
   `:focus-visible` groundwork). Nothing opinionated.
2. `bootstrap` -- **reserved and left empty by the library.** Consumers who
   still ship real Bootstrap import it here so every later layer beats it:

   ```css
   @layer reset, bootstrap, tokens, bootstrap-compat, base, components, utilities, overrides;
   @import url("bootstrap.min.css") layer(bootstrap);
   @import url("m3x.compat.css");
   ```

3. `tokens` -- all `@property` registrations and every tier-1/2/3 custom
   property (M3 system tokens, palettes, component tokens, motion, shape,
   spacing, elevation, state opacities).
4. `bootstrap-compat` -- remaps `--bs-*` variables onto M3 tokens and emits the
   full Bootstrap component re-skin. Compiled only in the `dist/<name>.compat.css` builds. Sits **after**
   `bootstrap` so its definitions win. Split into `own`, `rules` and `hooks` sub-layers
   (see *Box ownership* below).
5. `base` -- element defaults: body typography, headings on the M3 typescale,
   links, `::selection`, scrollbar color, `accent-color`. Element rules
   target *unclassed* elements (`h2:where(:not([class]))`, ...) at zero added
   specificity, so class-carrying markup in the earlier `bootstrap-compat`
   layer keeps control of its own typography and link styling. The tone
   classes are here too, so a component's own hover and press win over the
   tone it carries.
6. `components` -- the full M3 catalog (`own` + `rules` sub-layers).
7. `utilities` -- typescale classes (baseline and emphasized),
   surface, text colour, corner, elevation and layout classes, M3's
   transition patterns, the Bootstrap utility API and helpers
   (`own` + `rules` sub-layers).
8. `overrides` -- **declared, always empty, owned by downstream consumers.**
   The library never writes into it.

## Consumer escape hatches (in precedence order)

- **(a) Unlayered CSS wins, zero config.** Per the cascade spec, anything you
  write *outside* any layer beats **all** library layers. Your existing
  stylesheet already overrides m3x.
- **(b) `@layer overrides { ... }`** is the disciplined path if you run your
  own layered architecture -- it is the last library-declared layer, so it
  beats everything the library ships while staying inside the layer system.

**`@scope` and the contract:** scoping proximity ranks *below* both layers and
specificity in the cascade. `@scope` blocks (always authored inside their
proper layer) can never leapfrog the layer order or defeat your `overrides` /
unlayered styles.

Advanced consumers who manage the layer order themselves can suppress the
library's order statement with `$emit-layer-statement: false`.

## Box ownership

Every piece of component chrome -- a button, a card container, a list item's
headline, a switch's handle, a touch target -- owns its **complete resting
box**: every property a stylesheet can visibly set. Nothing about a
component's resting look is left to the UA stylesheet or to whatever the host
page declares in a lower layer (a reset, a legacy theme, stock Bootstrap in
the reserved layer). The contract splits by inheritance:

- **Non-inherited properties are reset** to their neutral value: position and
  insets, z-index, float, sizes and min/max sizes, margin, padding, overflow,
  flex and grid item properties, gap, columns, aspect-ratio, border, radius,
  border-image, outline, background (every longhand), shadow, opacity,
  transforms, filters, clip-path, mask, blend mode, isolation, will-change,
  contain, animation, transition, appearance, resize, object-fit/position,
  user-select, touch-action, text decoration, text-overflow, vertical-align.
- **Inherited text properties are neutral on chrome.** Chrome text never
  inherits the page's italics, small caps, transforms, shadows, indents,
  spacing, hyphenation or list markers; the face itself is owned by the
  typescale wherever chrome carries text.
- **The rest is inherited on purpose, explicitly:** color, cursor, visibility,
  pointer-events, caret and accent color, color-scheme, image-rendering. A
  part follows its component root, the root follows the page, and a host
  rule aimed at the element itself has no effect.
- **Generated content is owned too.** `::before`/`::after` of every chrome
  element reset to `content: none`; the marks, chevrons, dividers and touch
  targets m3x draws set `content` after that and explicitly inherit font,
  color and cursor, so a host `*::after` rule cannot repaint them.
- **`display` is stated by every chrome rule** (it is the one visual
  property with no neutral value).

Two consequences worth knowing:

- **Density is the only vertical authority.** Controls set `padding-block: 0`
  and take their height from `calc(token + var(--m3-sys-density) * 4px)`. A host
  rule such as `.btn { padding: 6px 12px }` in the `bootstrap` layer changes
  nothing; padding is horizontal only.
- **Content regions inherit on purpose.** Slots and bodies (`.m3-card__slot`,
  `.card-body`, `.m3-list-item__slot`, `.offcanvas-body`, ...) reset their
  non-inherited box and re-inherit everything else, so the typography of
  *your* content inside them stays yours.

Not chrome, and deliberately not owned beyond what they set: wrappers placed
on your own elements (`.m3-badge-anchor`, `.m3-tooltip-anchor`) and layout
scaffolding (`.container*`, `.row`, `.col*`).

Mechanically, each layer that carries chrome (`bootstrap-compat`,
`components`, `utilities`) is split into two sub-layers:

```css
@layer components {
  @layer own, rules;
  @layer rules { /* every component rule */ }
  @layer own   {
    .m3-btn, .m3-card, .m3-list-item__headline, ... { /* one shared reset */ }
    .m3-btn::before, .m3-btn::after, ... { content: none; /* ... */ }
  }
}
```

`rules` beats `own` regardless of specificity or source order, so the reset can
never clobber a library rule, and it costs one rule per layer instead of one
per component. Rules you write directly into `@layer components { }` beat both
sub-layers (a layer's own declarations rank above its sub-layers); unlayered
CSS and `overrides` beat everything, as before.

This is verified by a differential audit in headless Chromium: every
component, every re-skinned Bootstrap class, and open dialogs, sheets and
popovers are rendered once cleanly and once under a hostile host -- a
universal `*, *::before, *::after` rule that sets a visibly wrong value for
every property in the contract (`display`, `content` and the
inherited-by-design properties are aimed at leaf chrome so legitimate
inheritance is never confused with a leak), plus stock Bootstrap 5.3, both in
the `bootstrap` layer. Over a thousand elements (1,073 at 1.3.0), 0 leaked
declarations.
