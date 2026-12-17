# Theming

m3x is a design-neutral base -- layout, anatomy, states, accessibility --
themed at build time. Material is one theme among six; it is the one whose
public API (`.m3-*`, `--md-*`, `--m3-*`, the Sass config and mixins) the
library has always had, and it builds to the same CSS it did before the
split.

> The themes are unofficial interpretations of public design guidance. They
> are not affiliated with or endorsed by Google, Apple, Microsoft, the
> Bootstrap team or IBM, and they bundle no proprietary fonts, icons or logos.

## The layers

| Layer | Lives in | Contains |
|---|---|---|
| **Base** | `src/base/`, `src/components/`, `src/compat/`, `src/utilities/`, `src/_mixins.scss`, `src/_build.scss` | Layout, anatomy, states, accessibility, and the neutral roles it reads |
| **Theme** | `src/themes/<name>/_theme.scss` | Values for the roles, component values, and the theme's feedback and motion choices |
| **Theme structure** | `src/themes/<name>/_structure.scss` (optional) | Anatomy that variables cannot express |

`test/static.js` keeps the base honest: no `--md-*` names, raw colours,
lengths, durations, curves or font stacks, and no branch on a theme's name.

## How a theme supplies values

A theme is a Sass map handed to `src/base/_theme.scss` before anything else
loads it. The base asks it questions; it never knows which theme answers.

```scss
// in a component
background-color: #{t.role("color-accent")};
```

| Theme | `t.role("color-accent")` compiles to |
|---|---|
| Material | `var(--md-sys-color-primary)` |
| Neutral (and every non-Material theme) | `var(--ui-color-accent)` |

Component tokens keep the shape they always had -- the token, with its
default as the fallback at the point of use:

```css
/* Material */
background-color: var(--m3-btn-container-color, var(--md-sys-color-primary));
/* Neutral, same component source */
background-color: var(--ui-btn-container-color, var(--ui-color-accent));
```

Because the default is resolved on the component, re-pointing a role on any
ancestor reaches every component inside it, in every theme
(`test/cascade.js`).

### The theme map

| Key | Meaning |
|---|---|
| `name` | the theme's name |
| `resolve` | Material only: a function from a neutral role to M3's token for it |
| `values` | role -> value. Emitted as `--<prefix>-<role>` at `:root` by `base/_values.scss`; a value may be `(light: a, dark: b, light-high: c, dark-high: d)` |
| `slots` | API variables read with a fallback but never declared at `:root` (`container-color`, `select-tint-color`) |
| `components` | component token -> default, overriding the base default |
| `motion` | motion role or component slot -> `(duration-role easing-role)` |
| `lists` | `type-scales`, `status-colors`: what the utilities generate |
| `class-names` | Material only: M3's names for the neutral utilities (`bg-primary` for `bg-accent`) |
| `features` | build-time capabilities that are not one value (`shape-library`) |

### Component defaults

Each component keeps a `$tokens` map of its defaults. A default is one of:

- a role reference, `t.ref("color-accent")` -- every theme answers it;
- `null` -- no neutral derivation exists (a switch's track size), so each
  theme supplies it in its `components` map, or the build fails naming the
  token;
- for optional feedback (a corner morph on press, a hover lift, a handle
  that grows while pressed), `null` means *off*: the rules that would use it
  are not emitted at all, so a theme without that feedback ships none of its
  CSS. `m.provided($tokens, name)` asks whether a theme turned it on.

Theme choices that are not public API -- the elevation a filled button lifts
to on hover -- are read with `m.choice(name)` and emitted as-is.

## Settings, not themes

Scheme, contrast and density are settings, and work the same way in every
theme:

- **Scheme**: `[data-theme="light" | "dark"]` on any element, or the OS
  preference. `[data-theme]` always means the colour scheme, never the design
  theme. Non-Material themes emit their colour roles as `light-dark()` pairs
  with a static light/dark fallback for older browsers, mirroring Material's
  tiers.
- **Contrast**: `prefers-contrast: more`, or `[data-contrast="standard" |
  "medium" | "high"]` on any subtree. A theme gives `-high` variants for the
  roles that move; `medium` uses `-medium` variants where given.
- **Density**: `--<prefix>-density` (0 to -3); control heights subtract
  `density * density-step`.

## Building

```bash
npm run build            # every theme
npm run build -- neutral # one theme
```

| Theme | Entry | Output | Prefix |
|---|---|---|---|
| Material | `src/index.scss` | `dist/m3x.css` (also `dist/material.css`) | `m3` / `md` |
| Neutral | `src/themes/neutral/index.scss` | `dist/neutral.css` | `ui` |

Each build also writes `.min.css`, source maps and a W3C design-token
export (`dist/<name>.tokens.json`; Material's is `dist/m3x.tokens.json`).

## Decisions

- **Material resolves roles to M3's tokens instead of emitting `--ui-*`
  aliases.** An alias such as `--ui-color-accent: var(--md-sys-color-primary)`
  at `:root` would freeze the cascade (rule 1), and Material Theme Builder
  exports must keep theming Material with no adapter. Resolving at build time
  keeps the Material build's CSS text the same as before the split, which is
  also the strongest check that the refactor changed nothing.
- **Optional feedback is emitted only where a theme opts in.** Emitting a
  neutral `scale: 1` on every `:active` would have created stacking contexts
  in Material and changed its computed styles; leaving the rule out keeps
  Material identical and keeps other themes' CSS small.
- **Non-Material themes use one prefix (`ui`) for classes, component tokens
  and roles.** `$prefix` remains configurable. The demo rewrites the class
  prefix when it switches between Material and the others.
- **Role names are by purpose, not by design system**, but keep an M3-shaped
  granularity where components need it (`color-secondary-container`,
  `radius-lg-increased`) so Material can map one role to exactly one M3 token.
