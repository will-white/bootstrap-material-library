# Elevation

[m3x](../README.md) / [Documentation](README.md)

M3 raises a surface on two independent channels, and m3x ships both.

**Shadow.** `--md-sys-elevation-0` through `-5` are the six key/ambient shadow
pairs, each mixed from `--md-sys-color-shadow` at M3's 30% and 15% opacities.
Cards, menus, dialogs and FABs read them; `.m3-elevation-0`...`-5` and
`m3.elevation($level)` apply them directly. `--m3-sys-elevation-level` is a
registered `<integer>` so a component's own level can be animated.

**Tonal.** M3's other channel, and the only consumer of the
`--md-sys-color-surface-tint` role: a surface at level N is the tint
composited over `surface` at an opacity that grows with the level. Compose
computes it as `(4.5 · ln(dp + 1) + 2)%`, and M3's five levels are 1, 3, 6, 8
and 12dp, which is where these come from:

| Level | dp | Tint opacity | Token |
|---|---|---|---|
| 0 | 0 | — (plain `surface`) | |
| 1 | 1 | 5.12% | `--m3-sys-elevation-tint-1` |
| 2 | 3 | 8.24% | `--m3-sys-elevation-tint-2` |
| 3 | 6 | 10.76% | `--m3-sys-elevation-tint-3` |
| 4 | 8 | 11.89% | `--m3-sys-elevation-tint-4` |
| 5 | 12 | 13.54% | `--m3-sys-elevation-tint-5` |

```html
<div class="m3-surface-tint-2">tint only</div>
<div class="m3-elevation-2">shadow only</div>
<div class="m3-elevation-3 m3-surface-tint-3">both</div>
```

The classes stay separate because the channels are: neither one touches the
other's property, so a surface can be raised with a shadow, a tint, or both.
`m3.surface-tint($level)` is the mixin form. The base composited under the
tint is a read-site fallback, so a subtree sitting on a container role can
re-point it once and every tinted surface inside follows:

```css
.sheet { --m3-sys-surface-tint-base: var(--md-sys-color-surface-container-low); }
```

**m3x's own components use the shadow channel and the surface-container
roles, never the tint.** That is current M3: the container roles
(`surface-container-lowest` ... `-highest`) replaced tonal elevation as the
way a component's fill conveys its level, and mixing both would double the
signal. But `surface-tint` is a real role in M3's baseline scheme, and a role
whose one job is never done is a gap, not a simplification — so the channel
exists, documented, for consumers who want it or who need to match a Compose
or Flutter surface. `test/spec.js` asserts the five opacities and the rendered
composite at every level.

**Forced colours.** Windows High Contrast and other forced-colour modes drop
box-shadow and repaint fills to `Canvas`, which would leave a card, menu,
dialog, tooltip, snackbar or picker with no edge at all. Every raised surface
draws a hairline in `CanvasText` there (`m3.surface-outline()`), in every
theme.

**Other themes.** Each theme answers elevation -- and the dark mode where a
shadow on a near-black page does not show -- the way its design system does:
Fluent 2 with its own shadow per component (`$shadow4` cards, `$shadow16`
menus and popovers, `$shadow8` toasts, `$shadow64` dialogs) and doubled
alphas in dark; Carbon with layer colours and one drop shadow for floating
layers (`$shadow` .3 in white, .8 in g100), modals and tiles flat; Bootstrap
with `$box-shadow-sm`, `$box-shadow` and `$box-shadow-lg` (`.shadow-sm`,
`.shadow`, `.shadow-lg`) and the translucent border on dropdowns, modals and
popovers; Apple with lighter elevated backgrounds; Neutral with a hairline
ring and a soft shadow. `test/elevation.js` measures every raised surface
against its page in each theme, light and dark, and under forced colours.
