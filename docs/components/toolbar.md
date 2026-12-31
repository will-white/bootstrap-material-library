# Toolbar

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-toolbar` + `--floating` / `--docked` / `--standard` / `--vibrant` / `--vertical` / `--fixed`; `--dense` (the editor bar) with `__group` (+ `--priority-low` / `--priority-medium`), `__dropdown`, `__choice` (+ `__option` / `__label`), `__select`, `__stepper` + `__stepper-input`, `__color` + `__swatch`, `__spacer`, `__more` |
| Tokens | `--m3-toolbar-*`, `--m3-toolbar-dense-*` (`src/components/_toolbar.scss`) |
| Bootstrap | `.btn-toolbar` stays a wrapping flex row; Bootstrap's groups, selects and buttons inside a dense bar compact through its tokens |
| Yours | what the overflow menu lists; a name (`aria-label`); and, for `role="toolbar"`, the APG keyboard: one tab stop, arrow keys between controls. Without that script every control is its own tab stop, which works, but `role="group"` then describes it better |

```html
<div class="m3-toolbar m3-toolbar--floating" role="toolbar" aria-label="Format">
  <button class="m3-icon-btn" type="button" aria-label="Bold"><span class="m3-icon" aria-hidden="true">format_bold</span></button>
  <button class="m3-icon-btn" type="button" aria-label="Italic"><span class="m3-icon" aria-hidden="true">format_italic</span></button>
  <button class="m3-fab m3-fab--small" type="button" aria-label="Add"><span class="m3-icon" aria-hidden="true">add</span></button>
</div>
```

## Dense toolbar (editor bar)

`.m3-toolbar--dense` is the formatting-bar shape of a slide or document
editor: one 40px pill, 28px controls two pixels apart, hairlines between
groups, compact native selects and popover menus, a stepper, color swatches,
and an overflow button. It is not an M3 component of its own; it is the M3
toolbar at maximum density, so the bar pins `--m3-sys-density` to `0` inside
itself and re-points the tokens every control reads:

- `--m3-sys-target-size` becomes the control size. Two pixels apart, a 48dp hit
  area would sit over the neighbors and take their clicks; desktop editor bars
  are the one place M3 accepts the smaller target.
- `--m3-icon-btn-*` and `--m3-btn-*` sizes, icon sizes, and shapes become the
  dense tokens (`--m3-toolbar-dense-control-size` 28px, `-icon-size` 20px,
  `-control-shape` corner-extra-small), so `.m3-icon-btn`, `.m3-btn`,
  `.m3-toggle-input` and Bootstrap's `.btn`, `.btn-group`, `.btn-check`,
  `.dropdown-toggle` compact with no extra classes. Bootstrap's `.form-select`
  inside the bar takes the `.m3-toolbar__select` look (compat layer).
- Toggled controls (`aria-pressed="true"`, or a checked `.m3-toggle-input` before
  its `label.m3-icon-btn`) get the `--m3-toolbar-dense-selected-*` rectangle
  (secondary-container by default) through the icon button's
  `--m3-icon-btn-selected-container-color` token.

```html
<div class="m3-toolbar m3-toolbar--dense" role="toolbar" aria-label="Format">
  <div class="m3-toolbar__group">
    <button class="m3-icon-btn" type="button" aria-label="Undo"><span class="m3-icon" aria-hidden="true">undo</span></button>
    <button class="m3-icon-btn" type="button" aria-label="Redo"><span class="m3-icon" aria-hidden="true">redo</span></button>
  </div>
  <div class="m3-toolbar__group m3-toolbar__group--priority-low">
    <select class="m3-toolbar__select" aria-label="Font"><option>Arial</option></select>
    <div class="m3-toolbar__stepper" role="group" aria-label="Font size">
      <button class="m3-icon-btn" type="button" aria-label="Decrease"><span class="m3-icon" aria-hidden="true">remove</span></button>
      <input class="m3-toolbar__stepper-input" type="number" value="11" aria-label="Font size">
      <button class="m3-icon-btn" type="button" aria-label="Increase"><span class="m3-icon" aria-hidden="true">add</span></button>
    </div>
  </div>
  <span class="m3-toolbar__spacer"></span>
  <button class="m3-icon-btn m3-toolbar__more" type="button" aria-label="More"><span class="m3-icon" aria-hidden="true">more_vert</span></button>
</div>
```

Sub-elements: `__group` (adjacent groups draw the hairline themselves),
`__dropdown` (a text button with a trailing chevron; make it the
`popovertarget` of a following `.m3-menu[popover]` and the chevron flips while
the menu is open, or drive `aria-expanded`), `__select` on a native `<select>`,
`__stepper` around two icon buttons and a `__stepper-input`, `__swatch` on an
icon button (the color bar under the icon reads `--m3-toolbar-swatch-color`
set on the element), `__spacer`, and `__more`. A `.m3-split-button` inside
the bar compacts through its own tokens into the list-button shape of an
editor bar: an icon-button leading half that applies the action (a toggle
when it carries `aria-pressed`) and a 14px trailing sliver that opens the
style menu, both uncontained like the bar's icon buttons, with the menu
hanging under the whole control. A `.m3-menu[popover]` invoked from inside the bar hangs below its
invoker, start-aligned, where anchor positioning exists. Select chevrons
(`.m3-toolbar__select`, `.m3-select`, `.form-select`) point up while the native picker
is showing, in browsers with `:open`.

**Choices.** `.m3-toolbar__choice` wraps a `__dropdown` and a `.m3-menu` whose items are
`<label>`s around `__option` radios; the checked option's `__label` span shows
in the dropdown (the first while none is checked), the same zero-JS mechanism
as the split button's option pattern. Two forms:

- `<div class="m3-toolbar__choice">` with a `popovertarget` dropdown and a
  `.m3-menu[popover]`: the Popover API opens it, the chevron flips through
  `:has(+ .m3-menu:popover-open)`, and anchor positioning hangs it under the
  dropdown (a centered popover where anchor positioning is missing).
- `<details class="m3-toolbar__choice">` with a `<summary class="m3-toolbar__dropdown">`
  and a plain `.m3-menu`: the disclosure opens and closes it, `[open]` flips
  the chevron, and the menu drops below it as an absolutely positioned box.
  This form needs only `<details>` and `:has()`, so it behaves the same in
  Firefox, Safari and Chromium; give sibling choices the same `name` so
  opening one closes the others. Menus past the `__spacer` align to the end.

A native `.m3-toolbar__select` keeps the operating-system picker and the best keyboard
and touch behavior, but its chevron can only flip through `:open`, which
Chromium has and Firefox and Safari do not yet. Pick the `<details>` choice
when the flip matters everywhere.

**Colors.** `.m3-toolbar__color` wraps a `__swatch` button (its `popovertarget`) and a
`.m3-color-palette` popover. The bar under the icon follows the checked
swatch: the palette's `__theme` and `__standard` groups are painted by
position from the `$color-palette` Sass map, and the same map emits one
`:has()` rule per color on the wrapper, so the markup carries no colors. A
`.m3-color-palette__swatch--none` swatch clears the bar; the `__custom` swatch is a native
color input that shows its own value but cannot reach the bar without script.
Picking a swatch leaves the popover open until light dismiss, because labels
are not popover invokers.

Priority collapse is CSS-only: the bar is a container-query context, groups
marked `.m3-toolbar__group--priority-low` hide below the `"low"` width and
`__group--priority-medium` below `"medium"`, and `__more` shows once the first
tier is hidden. The widths are Sass config (`$toolbar-dense-collapse`, default
68rem / 56rem, sized for a full formatting bar; tune them to your content),
since container queries cannot read custom properties. The overflow menu's
contents are yours to author.
