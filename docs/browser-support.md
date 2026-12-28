# Browser support

[m3x](../README.md) / [Documentation](README.md)

The support **floor is `@layer`** (Chrome/Edge 99, Firefox 97, Safari 15.4 --
Baseline 2022). `@layer` is an unknown at-rule to anything older and cannot be
cheaply polyfilled, so it defines the floor. Above the floor, features tier up
via `@supports`:

| Capability | Gate | Without it |
|---|---|---|
| Static sRGB scheme | none (floor) | -- (dark mode via `prefers-color-scheme` only) |
| `light-dark()` scheme switching | `@supports (color: light-dark(#000, #fff))` | media-query dark scheme; `[data-theme]` forcing unavailable |
| OKLCH palettes | `@supports (color: oklch(0% 0 0)) and (color: light-dark(#000, #fff))` | build-time sRGB equivalents |
| Runtime seed retheming | `@supports (color: oklch(from red l c h))` | Sass-precomputed palette stands |
| Contrast levels (`prefers-contrast: more`, `[data-contrast]`) | none: emitted per tier, static + media pairs first, `light-dark()` pairs above | -- (a tier-1 browser switches levels through the same static/media pairing as its base scheme) |
| Spring easings as `linear()` curves | `@supports (transition-timing-function: linear(0, 1))` | cubic-bezier stand-ins at the same durations |
| Hover states | `@media (hover: hover)` (universal) | -- (touch screens never keep a hover stuck on) |
| Scroll-driven top app bar | `@supports (animation-timeline: scroll())` | the resting look; `.m3-top-app-bar--scrolled` applies the tint from a class you toggle |
| Customizable `<select>` picker | `@supports (appearance: base-select)` | the styled native select (CSS chevron, native picker) |
| Animated disclosure, `auto` sizes | `@supports selector(::details-content)` and `@supports (interpolate-size: allow-keywords)` | instant open/close, exactly like a bare `<details>` |
| Auto-growing textareas | `@supports (field-sizing: content)` | the `rows` attribute / the field's minimum height |
| Cut corner family (`corner-shape`) | `@supports (corner-shape: bevel)` | the same radii, drawn as M3's rounded corners |
| Dense toolbar overflow | `@container` (Baseline 2023) | groups never collapse; `.m3-toolbar__more` stays hidden |
| `@scope` refinements | none -- see below | slightly less isolation, identical rendering |
| Anchor-positioned tooltips/menus, Popover menus, `:has()` selection states | per-feature `@supports`; every `:has()` / `:popover-open` rule stands alone in its selector list | hidden gracefully / static fallback / the non-`:has()` state |
| Time picker dial | `@supports (inline-size: calc(sin(30deg) * 1px))` | the dial is not emitted at all; the input mode is unaffected |
| Container transform | `@supports (view-transition-name: none)`, then `view-transition-name: auto` or `--m3-sys-view-transition-name` | the element does not participate; the navigation is instant |
| Automatic text-field slot reservation | one `:has()` rule per slot | write the `.m3-field--leading-icon` / `--trailing-icon` / `--prefix` / `--suffix` modifier, which sets exactly the same value |

`@scope` (Chrome 118, Safari 17.4, Firefox 140) carries **refinement, never
load-bearing structure**: donut slot protection, low-specificity internals, and
token islands. Browsers without it drop those blocks wholesale and every
component still renders correctly. `@scope` blocks are never gated behind
`@supports` -- the `at-rule()` query is newer than `@scope` itself and would
only shrink support further.
