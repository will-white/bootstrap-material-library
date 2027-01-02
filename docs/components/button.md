# Button

[m3x](../../README.md) / [Components](../../README.md#components) / [Actions](../../README.md#actions).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

M3 Expressive's common button: five colour variants, five sizes, and a
corner that morphs on press and selection.

| | |
|---|---|
| Classes | `.m3-btn` + `--filled` / `--tonal` (alias `--filled-tonal`) / `--elevated` / `--outlined` / `--text`; sizes `--xs` / `--small` / `--medium` / `--large` / `--xl`; `--square`; `.m3-toggle-input` (a hidden checkbox or radio before a `label.m3-btn`, the toggle) |
| Tokens | `--m3-btn-*` (`src/components/_button.scss`; the table under [Button variable API](#button-variable-api-the-canonical-example)) |
| Bootstrap | `.btn`, `.btn-*`, `.btn-outline-*`, `.btn-sm` / `.btn-lg`, `.btn-check`: `primary` renders filled, `secondary` tonal, the others re-point the filled colours |
| Yours | nothing: toggles are `aria-pressed` or a checked `.m3-toggle-input` |

```html
<button class="m3-btn m3-btn--filled" type="button">Save</button>
<button class="m3-btn m3-btn--outlined m3-btn--medium" type="button">
  <span class="m3-icon" aria-hidden="true">add</span>New
</button>
<button class="m3-btn m3-btn--tonal" type="button" aria-pressed="true">Starred</button>
```

**Disabled** is `disabled` on a `<button>`, or `aria-disabled="true"` on a
link or on a button that should stay focusable; both look the same
([State system](../states.md#disabled)).

The size ramp and the shape morphs are under
[Spec conformance](../conformance.md) and
[Motion and shape](../motion-and-shape.md#motion-and-shape-m3-expressive).

## Button variable API (the canonical example)

Every component partial opens with a comment block documenting its public
variable API; this table is the button's, and the pattern holds for all
components.

| Token | Default | Notes |
|---|---|---|
| `--m3-btn-height` | 40px (2.5rem) | participates in density |
| `--m3-btn-height-xs` | 32px | `.m3-btn--xs` |
| `--m3-btn-height-medium` | 56px | `.m3-btn--medium` |
| `--m3-btn-height-large` | 96px | `.m3-btn--large` |
| `--m3-btn-height-xl` | 136px | `.m3-btn--xl` |
| `--m3-btn-height-small` | 40px | `.m3-btn--small` (M3's small rung — the default height, named) |
| `--m3-btn-height-bootstrap-small` | 32px | `.btn-sm` (Bootstrap's ramp) |
| `--m3-btn-height-bootstrap-large` | 48px | `.btn-lg` (Bootstrap's ramp) |
| `--m3-btn-padding-inline` | `--m3-sys-space-4` (16px) | |
| `--m3-btn-padding-inline-xs` | `--m3-sys-space-3` (12px) | |
| `--m3-btn-padding-inline-medium` | `--m3-sys-space-5` (24px) | |
| `--m3-btn-padding-inline-large` | `--m3-sys-space-7` (48px) | |
| `--m3-btn-padding-inline-xl` | 64px | |
| `--m3-btn-icon-gap` | `--m3-sys-space-2` | |
| `--m3-btn-icon-size` | 20px | leading icon slot |
| `--m3-btn-shape` | `corner-full` | resolved to half the height for the morph |
| `--m3-btn-outline-width` | `--m3-sys-stroke-hairline` | outlined variant |
| `--m3-btn-container-color` | `primary` | filled container |
| `--m3-btn-label-color` | `on-primary` | filled label |
| `--m3-btn-tonal-container-color` | `secondary-container` | |
| `--m3-btn-tonal-label-color` | `on-secondary-container` | |
| `--m3-btn-elevated-container-color` | `surface-container-low` | |
| `--m3-btn-elevated-label-color` | `primary` | |
| `--m3-btn-outlined-label-color` | `primary` | |
| `--m3-btn-outlined-outline-color` | `outline` | |
| `--m3-btn-text-label-color` | `primary` | |
