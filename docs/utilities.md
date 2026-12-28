# Utility classes

[m3x](../README.md) / [Documentation](README.md)

Not components, and in every build whatever `$components` selects:

| Classes | What |
|---|---|
| `.m3-{display,headline,title,body,label}-{large,medium,small}` and `.m3-{display,headline,title,body,label}-{large,medium,small}-emphasized` | the fifteen typescale styles and their emphasized cuts ([Typography](typography.md)) |
| `.m3-bg-<role>`, `.m3-text-<role>` | a colour role as background (with its `on-` partner as text) or as text: `primary`, `secondary`, `tertiary`, `error`, their `-container`s, `on-primary`, the surfaces (`surface`, `surface-dim`, `surface-bright`, `surface-container-lowest` ... `-highest`, `inverse-surface`), `on-surface`, `on-surface-variant`, `outline`, `inverse-primary`, and the extended `success` / `warning` / `info` |
| `.m3-elevation-{0,1,2,3,4,5}`, `.m3-surface-tint-{0,1,2,3,4,5}` | the two elevation channels ([Elevation](elevation.md)) |
| `.m3-shape-<slot>` | a slot of the shape scale as `border-radius`: `none`, `extra-small`, `small`, `medium`, `large`, `extra-large`, `full` ([Shape](motion-and-shape.md#shape)) |
| `.m3-shape-<name>` | the 35 shapes of the shape library, as `clip-path` ([The shape library](motion-and-shape.md#the-shape-library)) |
| `.m3-island--inverse`, `--primary`, `--tertiary` | token islands: a region whose roles are re-pointed ([Where a default lives](tokens.md#where-a-default-lives-and-why-it-matters)) |
| `.m3-motion-{fade-through,shared-x,shared-y,shared-z,fade}` and `.m3-motion-{fade-through,shared-x,shared-y,shared-z,fade}-out`; `.m3-motion--reverse`; `.m3-container-transform`; `.m3-view-transition`, `.m3-view-transition-{fade-through,shared-x}` | the transition patterns ([Motion patterns](motion-and-shape.md#motion-patterns)) |
| `.m3-theme-transition` | interpolated scheme and seed changes ([Theme transitions](color.md#theme-transitions)) |

The other themes name the colour utilities after their own roles:
`.ui-bg-accent`, `.ui-bg-accent-container`, `.ui-bg-on-accent`,
`.ui-bg-danger`, `.ui-bg-danger-container`, `.ui-bg-surface-low` /
`-lowest` / `-high` / `-highest`, `.ui-text-accent`, `.ui-text-danger`,
`.ui-text-inverse-accent`, `.ui-text-text`, `.ui-text-text-muted`,
`.ui-text-border`; and their shape scale as
`.ui-radius-{none,xs,sm,md,lg,xl,full}`.
