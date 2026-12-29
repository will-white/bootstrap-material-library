# Navigation rail

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-rail` + `--expanded` / `--modal` (on `<dialog>`) / `--fixed`; `__header`, `__item`, `__icon`, `__label` (optional: the label, ellipsized, as the navigation bar's) |
| Tokens | `--m3-rail-*`, among them `--m3-rail-expanded-width` and `--m3-rail-expanded-item-height` (`src/components/_navigation-rail.scss`) |
| Bootstrap | none |
| Yours | `aria-current` on the active destination; `showModal()` for the modal rail. The rail is a `<nav>` (a modal one holds a `<nav>`), not an `<aside>`: an `<aside>` is a complementary landmark, and a screen reader's list of navigation regions would not find it |

M3 Expressive's rail has three forms and an optional header, and the markup
is the same for all of them — only the class on the container changes, so a
rail can swap form at a breakpoint without touching its HTML.

| | Class | Width | Item |
|---|---|---|---|
| Collapsed | `.m3-rail` | 96px | label under its icon on a 56×32 pill |
| Expanded | `.m3-rail--expanded` | 220–360px | label beside its icon on a 56px indicator spanning the row |
| Modal | `.m3-rail--modal` on a `<dialog>` | as expanded | as expanded, over a scrim |

**Header.** `.m3-rail__header` is M3's leading slot: a menu button, a FAB, or
both, above the destinations with M3's `HeaderSpaceMinimum` (40px) between
them.

```html
<nav class="m3-rail m3-rail--expanded" aria-label="Primary">
  <div class="m3-rail__header">
    <button class="m3-icon-btn" type="button" aria-label="Menu"><span class="m3-icon" aria-hidden="true">menu</span></button>
    <button class="m3-fab m3-fab--small" type="button" aria-label="Compose"><span class="m3-icon" aria-hidden="true">edit</span></button>
  </div>
  <a class="m3-rail__item" href="/" aria-current="page">
    <span class="m3-rail__icon"><span class="m3-icon" aria-hidden="true">inbox</span></span>Inbox
  </a>
  <a class="m3-rail__item" href="/starred"><span class="m3-rail__icon"><span class="m3-icon" aria-hidden="true">star</span></span>Starred</a>
</nav>
```

**Vertical rhythm.** M3 hangs the collapsed rail from the top: 44px of top
space (`TopSpace`) with nothing below it, 4px between destinations
(`ItemVerticalSpace`), and 64px minimum per destination (`ContainerHeight`).
The expanded rail closes that gap to zero — its rows are each their own 56px
indicator, so a gap between them would read as a break in a list rather than
spacing. The active label is `secondary` (`ItemActiveLabelText`), not
`on-surface`.

**What moves when it expands.** In the collapsed rail the active indicator is
the pill around the icon; in the expanded rail M3's horizontal item is one
56px row carrying icon and label together, so the indicator moves onto the
item and the icon goes back to being a plain 24px glyph box. Both read the
same state-layer opacity, which lives on the item, so hover, focus and press
tint whichever box is currently the indicator.

`--m3-rail-expanded-width` is clamped to M3's published 220px minimum and
360px maximum, so re-pointing it moves the width *inside* the spec rather
than past it.

**Modal.** `.m3-rail--modal` goes on a native `<dialog>` and is opened with
`showModal()` from your own code — the same contract `.m3-drawer--modal` has.
M3 gives it its own container role (`surface-container`), level 2 and a large
trailing corner, and it slides in over a scrim under
`prefers-reduced-motion: no-preference`.
