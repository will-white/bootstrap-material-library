# Top app bar

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-top-app-bar` (small) + `--center` / `--medium` / `--large`; `--sticky`; `--scrolled` (the tint, as a class); `__title` |
| Tokens | `--m3-top-app-bar-*` (`src/components/_top-app-bar.scss`) |
| Bootstrap | `.navbar` and its parts; the toggler icon is CSS-drawn |
| Yours | `--scrolled` where scroll-driven animations are unsupported; mark a back arrow `.m3-icon--mirror` |

```html
<header class="m3-top-app-bar m3-top-app-bar--sticky">
  <button class="m3-icon-btn" type="button" aria-label="Back"><span class="m3-icon m3-icon--mirror" aria-hidden="true">arrow_back</span></button>
  <h1 class="m3-top-app-bar__title">Settings</h1>
</header>
```

A sticky bar tints when the page scrolls under it, and a sticky medium or
large bar collapses to the small height, both through scroll-driven
animations.
