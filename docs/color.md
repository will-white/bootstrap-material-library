# Color engine: OKLCH tonal palettes from one seed

[m3x](../README.md) / [Documentation](README.md)

M3 schemes derive from tonal palettes. Google's reference implementation uses
**HCT**; m3x **approximates HCT with OKLCH**. HCT tone equals CIELAB L\*, so
tone *T*'s OKLCH lightness is computed exactly at build time as the OKLCH `l`
channel of `lab(T 0 0)`. Results are **visually close but not bit-identical**
to `material-color-utilities` output: OKLCH hue lines and gamut mapping differ
slightly from HCT's. Chroma is capped per tone at build time so every static
value stays inside sRGB.

Five palettes derive from the seed (`$seed: #6750a4` by default) by the rules
of the configured **scheme variant** (below; the default `tonal-spot` caps
`primary` at chroma 0.17, `secondary` ~0.05, `tertiary` at hue +60deg ~0.08,
`neutral` ~0.012, `neutral-variant` ~0.025), plus a fixed `error` palette,
**extended** `success` / `warning` / `info` palettes (`--md-extended-color-*`)
for Bootstrap parity, and any **custom colors** you configure. Role tones
follow the current M3 table (`on-*-container` is tone 30 in light schemes).

## Scheme variants

`$scheme` selects one of M3's nine variants; each is a per-palette rule
(chroma cap, fixed chroma, or a multiple of the seed's chroma, plus a hue
shift) that the runtime relative-color tier reproduces exactly:

| `$scheme` | Character |
|---|---|
| `tonal-spot` (default) | M3's default: muted accents, near-neutral surfaces |
| `vibrant` | maximal primary chroma, secondary/tertiary shifted 15/30deg |
| `expressive` | primary rotated 240deg, bright secondary and tertiary |
| `neutral` | barely tinted, near-grayscale |
| `monochrome` | zero chroma everywhere |
| `fidelity` / `content` | palettes keep the seed's chroma (for imagery-derived seeds; tertiary +180 / +60deg) |
| `rainbow` | saturated primary, gray neutrals |
| `fruit-salad` | primary and secondary rotated -50deg |

## Contrast levels

Every role carries M3's **contrast curve** (its target ratio at standard,
medium and high contrast against the background it reads on). The build
resolves the medium and high tones with the reference algorithm from
`material-color-utilities` (a role keeps its tone while it meets the target,
otherwise moves away from its background until it does; accents and their
containers keep at least ten tones apart; background roles avoid tones 50-59),
so a level switch is a pure `var()` re-pointing at runtime:

```css
@media (prefers-contrast: more) { /* every role at high contrast, automatically */ }
```

```html
<html data-contrast="high">     <!-- force a level: standard | medium | high -->
<section data-contrast="medium"> <!-- or on any subtree -->
```

`$contrast` bakes a level into the base tokens (and the `--bs-*-rgb`
triplets); the other levels stay available at runtime. The tone tables are
integer palette steps, so the extra steps a level needs are emitted in every
palette tier, and `npm test` asserts the resulting ratios in both modes.

## Custom colors

`$custom-colors: ("brand": #ff6f00)` adds a harmonized palette (hue rotated
toward the seed by up to 15deg, M3's blend) with the full role set --
`--md-extended-color-brand`, `-on-brand`, `-brand-container`,
`-on-brand-container` -- contrast-curved like an accent, plus the classes
`.m3-surface-brand`, `.m3-surface-brand-strong`, `.m3-tone-brand` and
`.m3-text-brand` ([Utility classes](utilities.md); the same ones exist for `success` / `warning` / `info`).

**Runtime retheming** (behind the relative-color gate): every palette step is
re-derived from `--md-seed`, so one line rethemes the entire app -- both
vocabularies, every component:

```css
:root { --md-seed: oklch(0.55 0.15 250); }   /* or any CSS color */
```

Dark mode is `color-scheme` all the way down: every `--md-sys-color-*` role is
defined once with `light-dark()`; forcing a theme is just:

```css
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"]  { color-scheme: dark; }
```

In the builds with the Bootstrap layer `[data-bs-theme]` is the same switch, so
existing Bootstrap theme togglers keep working. It works on any element, not only the
root: a `[data-theme="dark"]` section of a light page paints exactly as a dark
page does -- its own surface, text colour and accent included -- and a
`[data-contrast]` level above it still applies. (The roles are registered
`<color>`, which resolves `light-dark()` where a role is declared, so the
roles are restated on every forcing element as well as on `:root`.) Elevation container fills come from the
surface-container roles (current M3), never tonal-overlay hacks; shadows derive
from the `shadow` role via `color-mix()`.

## Theme transitions

Because color tokens are registered via `@property` as `<color>`, changing
`--md-seed` or toggling `[data-theme]` produces **smoothly interpolated theme
transitions** on elements that transition their color-consuming properties.
Opt in globally (respects `prefers-reduced-motion`):

```html
<html class="m3-theme-transition" ...>
```
