# Spec conformance

[m3x](../README.md) / [Documentation](README.md)

The token tiers carry M3's published values: the full typescale (baseline and
emphasized), the five elevation shadow pairs and the tonal-elevation tint
opacities, the shape scale from `none` through
`extra-extra-large` (48px) plus `full`, state-layer and disabled opacities,
the easing curves and duration ramp, the Expressive spring physics, and the
color-role tone assignments in light and dark. `test/spec.js` asserts them
against what a browser computes, so a value cannot drift without a test
edit.

Components follow M3 Expressive where the two generations differ. The size
ramp is the clearest case: `.m3-btn`, `.m3-icon-btn` and `.m3-split-button`
all carry the same five rungs.

| Size | Height | Inline padding | Icon | Label |
|---|---|---|---|---|
| `--xs` | 32px | 12px | 20px | label-large |
| (default) | 40px | 16px | 20px | label-large |
| `--medium` | 56px | 24px | 24px | title-medium |
| `--large` | 96px | 48px | 32px | headline-small |
| `--xl` | 136px | 64px | 40px | headline-large |

Two deliberate departures, both in service of the Bootstrap surface rather
than in disagreement with M3:

- **Bootstrap's size ramp is kept alongside M3's.** `.btn-sm` (32px) and
  `.btn-lg` (48px) render at Bootstrap's metrics, not M3's, so re-skinning an
  existing Bootstrap page does not re-flow it. They read
  `--m3-btn-height-bootstrap-small` / `-bootstrap-large`, tokens of their own,
  so Bootstrap's ramp and M3's never share a rung. M3's own ramp is the table
  above.

  `--small` on any of the three button families is M3's 40px rung, not
  Bootstrap's 32px. It carries the same metrics as the default — M3's default
  button *is* the small one — but the rung needs a name, or `--xs` and
  `--small` render identically and the ramp reads as four sizes, not five.
- **Spacing and the other globals are library extensions.** M3 publishes no
  token set for spacing, density, stroke widths or z-index, so those are
  m3x's own, under `--m3-sys-*` rather than mixed in with the per-component
  tier.

Where a component's anatomy needs an element M3 draws but HTML does not
provide, it is drawn with a pseudo-element rather than asked of the consumer:
the linear progress track and its stop indicator, the filter chip's leading
check, the tab active indicator, and the selection controls' state layers all
come for free from the documented markup.

Where M3 has revised a value and the older one is still widely seen in the
wild, m3x follows the current spec and keeps the value in a token, so a
project that wants the older look overrides one line:

| Component | Current M3 | Token to re-point |
|---|---|---|
| Linear / circular progress track | `secondary-container` (m3x shipped `surface-container-highest`) | `--m3-progress-track-color` |
| Progress active-to-track gap | 4px linear, 6deg circular | `--m3-progress-gap`, `--m3-progress-circle-gap` |
| List subheader | `on-surface-variant` | `--m3-list-subheader-color` |
| List leading video frame | 114x64 (16:9) | `--m3-list-item-video-width` / `-height` |
| Rich tooltip padding | 16px | `--m3-tooltip-rich-padding` |
| Collapsed navigation rail | 96px (80px pre-Expressive) | `--m3-rail-width` |
| Rail vertical rhythm | 44px above the first destination and 0 below, 4px between them, 64px per destination | `--m3-rail-top-space`, `--m3-rail-item-gap`, `--m3-rail-item-height` |
| Rail active label | `secondary` (m3x shipped `on-surface`) | `--m3-rail-active-label-color` |

The progress gap closes on its own at value 0 and on indeterminate tracks,
so the ring and the bar stay unbroken where there is no active indicator to
gap from.
