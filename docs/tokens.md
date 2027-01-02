# Tokens and overriding

[m3x](../README.md) / [Documentation](README.md)

## The four-tier variable architecture

Every value in the library flows through this chain, and each tier is
readable from the name alone:

1. **Reference tokens** -- `--md-ref-palette-*`: raw palette steps.
2. **System tokens** -- `--md-sys-*`: M3's semantic roles (color, typescale,
   shape, elevation, motion, state opacities), plus `--md-extended-color-*`
   for the library's added palettes. These carry **M3's own token names**, so
   Material Theme Builder output, a Figma token export and Material Web
   components all theme m3x with no adapter.
2b. **Library globals** -- `--m3-sys-*`: values M3 publishes no token set for,
   so they are m3x's own system tier: the spacing scale `--m3-sys-space-1..8`
   (4/8/12/16/24/32/48/64px), `--m3-sys-density` (0 to -3) and
   `--m3-sys-density-step`, `--m3-sys-stroke-*`, `--m3-sys-z-*`,
   `--m3-sys-opacity-*`, `--m3-sys-icon-size`, `--m3-sys-target-size`,
   `--m3-sys-selection-layer-size`, `--m3-sys-chevron-size` and
   `--m3-sys-elevation-level`. One of them, `--m3-sys-container-color`, is
   deliberately not declared at `:root`: it names the surface a component is
   sitting on, container components (card, dialog, sheet, menu, toolbar, the
   app bars, the nav surfaces, the pickers) set it to their own background,
   and anything that has to paint a hole in itself reads it with the page
   surface as the fallback. The slider's gap around its handle is the case
   that needs it -- painting the page surface there put a wrong-coloured notch
   on every slider that sat on anything else.
3. **Component tokens** -- `--m3-btn-*`, `--m3-card-*`, `--m3-field-*`, ...:
   the public API of each component, each defaulting to a system token.
   **The Bootstrap re-skin consumes these same tier-3 tokens**, so retheming
   a component rethemes both vocabularies.
4. **Private per-instance variables** -- `--_container`, `--_content`,
   `--_state-opacity`: set inside component rules. Variants and states
   re-point these and nothing else. Underscore prefix = not API.

### Where a default lives, and why it matters

A component token's default is emitted **as the fallback of the `var()` that
reads it**, never as a `:root` declaration:

```css
.m3-btn { background-color: var(--m3-btn-container-color, var(--md-sys-color-primary)); }
```

CSS substitutes a `var()` where the declaration it sits in applies. A `:root`
declaration would therefore freeze the whole chain at the root: re-pointing
`--md-sys-color-primary` on a subtree would move the role, but not the button
token that reads it, and the button would keep the page-level colour. With the
default at the point of use the substitution happens on the component itself,
so **every tier above cascades into it** -- and an override of the token on
any ancestor still wins, because a fallback only applies when the token is
unset. Precedence, nearest first:

```css
.card    { --m3-btn-container-color: teal; }  /* 1. the component token wins */
.section { --md-sys-color-primary: teal; }    /* 2. then the system role     */
:root    { --md-seed: teal; }                 /* 3. then the seed            */
```

This is what makes `.m3-surface-*`, `.m3-tone-*`, a `[data-contrast]` subtree and a plain
`--md-sys-color-*` re-point on any wrapper reach the components inside them
rather than only the inherited text. `test/cascade.js` holds it. (Surfaces
and tones are an **m3x extension**, not an M3 component: M3 describes theming
a region, and these are a set of ready-made ones; see
[Utility classes](utilities.md).)

The same rule applies one tier out. The `--bs-*` colour aliases are re-emitted
on every context that re-points a role -- the surfaces, the tones and `[data-contrast]` --
so Bootstrap's colour utilities follow a surface exactly as the M3 vocabulary
does; only the `--bs-*-rgb` triplets cannot, since a raw channel list is not a
`var()` reference. And a surface that re-points an accent role re-points that
role's `on-` partner in the same breath: `.m3-surface-inverse` moves
`--md-sys-color-primary` to `inverse-primary`, so it moves
`--md-sys-color-on-primary` too, or a filled control inside it keeps a label
mixed for an accent it no longer has.

Each partial keeps its defaults in one `$tokens` map and reads them through a
`v()` function, so a default has a single source however many places read it,
and `dist/m3x.tokens.json` collects them back out of the compiled fallbacks.

### Reading a token name

The prefix and the segment after it say which tier a token belongs to, so a
name is enough to know whether you are touching M3's vocabulary, the library's
globals, or one component:

| Name | Tier | Owner |
|---|---|---|
| `--md-ref-palette-primary40` | reference | M3 |
| `--md-sys-color-primary` | system role | M3 |
| `--m3-sys-space-4` | library global | m3x |
| `--m3-icon-weight` | component | the icon |
| `--m3-icon-btn-size` | component | the icon button |

Before the split the last three shared one namespace: `--m3-icon-size` (a
global) sat beside `--m3-icon-weight` (the icon component) and
`--m3-icon-btn-size` (a different component) with nothing in the name to tell
them apart, and the token export could not group them either. The pre-1.0
global names are still emitted while `$legacy-global-aliases` is on, and the
current token reads the old one, so a project that set `--m3-space-4` on
`:root` keeps working. On part of a page only the new name reaches the
components inside it (the alias resolves once, at `:root`), so set
`--m3-sys-space-4` there and in new code.

Both prefixes are build-time settings. `$prefix` renames the library's own
tiers and its classes; `$sys-prefix` renames the M3 tier, which you only need
if a host application already defines `--md-sys-*` with different values:

```scss
@use "m3x/src" with ($sys-prefix: "acme", $prefix: "ax");
// --acme-sys-color-primary, --ax-sys-space-4, --ax-btn-height, .ax-btn
```

Keep `$sys-prefix` at its default unless you have that collision -- `md` is
M3's own namespace, and it is what Material Theme Builder, a Figma token
export and Material Web components all speak.

Components consume only tiers 3-4 (plus the shared state/focus/motion machinery
in the library's mixins); tier-3 defaults reference tier 2; tier 2 references
tier 1. Tiers chain **by declaration**, never by nested
`var(a, var(b, var(c)))` fallback pyramids (banned: undebuggable, and they hide
the tier structure).

### The composability payoff

```css
.brand-cta { --m3-btn-container-color: var(--md-sys-color-tertiary); }
```

recolors every button inside `.brand-cta` -- **including `.btn` Bootstrap
buttons** -- with no selector wars. Works per instance via `style=""`, per
region via any ancestor, or globally via `:root`. Every height-based
interactive control participates in density:
`height: calc(var(--m3-btn-height) + var(--m3-sys-density) * 4px)`.
A filled field with a floating label stops shrinking where its label and value
would no longer fit one above the other (48px in Material), and every field,
select and nav pill where its text would no longer fit.
(Selection-control glyphs -- checkbox, radio, switch, slider thumb -- are
fixed-size per the M3 spec; their >=48px touch targets stay constant.)

Every component's own tokens follow this pattern; the button's full table is under
[Button variable API](components/button.md#button-variable-api-the-canonical-example).

## How to override (in recommended order)

1. **Retheme globally**: set `--md-seed` (relative-color browsers) or any
   system token: `:root { --md-sys-color-primary: oklch(0.5 0.1 150); }`.
1b. **Retheme a region**: the same system tokens on any ancestor. Component
   defaults resolve on the component, so a role, a surface, a shape or a
   library global re-pointed on a wrapper reaches everything inside it --
   `.hero { --md-sys-color-primary: oklch(0.5 0.1 150); }` retints the buttons,
   chips and cards in that region, and nests.
2. **Component tokens** per type, per region, or per instance:
   `.sidebar { --m3-card-shape: var(--md-sys-shape-corner-none); }` or
   `<button style="--m3-btn-height: 3rem">`. These beat any system token
   re-pointed above them, at any depth.
3. **`@layer overrides { ... }`** -- the disciplined path for layered setups.
4. **Unlayered CSS always wins** -- your plain stylesheet already outranks
   every m3x layer; no config needed.
5. **Sass `with (...)`** -- `@use "m3x/src" with ($seed: #00695c, $prefix: "md",
   $components: ("button", "card", "text-field"));` for build-time control.
6. **Your `var(--bs-primary)` still works** -- the compat layer redefines every
   `--bs-*` variable on top of M3 tokens, and it lives in a later layer than
   real Bootstrap, so legacy reads resolve to the M3 scheme automatically.
