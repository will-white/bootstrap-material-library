# Motion

How motion works across the themes, the rules every theme follows, and the
recorded exceptions to them.

The rules come from Emil Kowalski's design-engineering skills
(<https://github.com/emilkowalski/skills>, read at commit `ea0f5d8`):
`emil-design-eng`, `animate`, `improve-animations`, `animation-performance`,
`apple-design` and `review-animations` with its `STANDARDS.md`. The
repository's `CLAUDE.md` restates them for anyone changing motion here.

## Where motion is decided

Components never name a curve or a duration. They declare *what* moves and
which **motion role** it plays, and optionally a **slot** name for that use:

```scss
@include m.motion(
  (background-color, color) "color",              // role only
  (border-radius) "press" "btn-shape"             // role + slot
);
```

| Role | Used for |
|---|---|
| `enter` | a surface arriving (dialog, sheet, menu, tooltip) |
| `exit` | a surface leaving; faster than `enter` |
| `move` | something travelling on screen (a switch handle, an indicator) |
| `press` | press feedback (scale, corner change) |
| `color` | colour, opacity and elevation changes |
| `loop` | indeterminate indicators (progress, loading, placeholders); its easing is `linear` by default, and slots that need a curve (a pulse, a morph) route their own |

The theme answers each with a duration and an easing (`base/_theme.scss`,
`motion()`): first the slot, if the theme routes it, then the role. Material
routes slots to M3's own tokens -- the button's corner morph and the switch
handle to the fast spatial spring, container movement to the default spatial
spring -- and every other theme answers with its `--<prefix>-motion-<role>-*`
variables.

Everything animated sits behind `prefers-reduced-motion`.

## Rules every theme follows

1. Every animation has a purpose: feedback, state, spatial continuity, or
   preventing a jarring change.
2. Nothing animates on keyboard shortcuts or on actions repeated 100+ times a
   day.
3. No `transition: all`.
4. Nothing enters from `scale(0)`; a scaled entrance starts at 0.9 or higher,
   with opacity.
5. Menus, popovers and tooltips that scale do so from their trigger; modals
   from the centre.
6. Anything triggered rapidly uses transitions, not keyframes.
7. Prefer `transform` and `opacity`; an animated layout property needs a
   recorded reason (below).
8. Exits return the way they came and are faster than entrances.
9. Hover motion sits inside `@media (hover: hover) and (pointer: fine)`.
10. Reduced motion keeps short opacity and colour changes and removes
    movement.

Values are the theme's: Neutral follows the skills' curves, durations and
0.97 press scale; Apple follows `apple-design` unless Apple's guidance says
otherwise; Material, Fluent 2, Bootstrap and Carbon follow their own specs.

## How it is checked

- `npm test` runs the `motion` suite (`test/motion.js`) on every theme's
  built CSS. It fails on rules 3, 4 and 9, on an animated layout property
  that is not in the table below, and on movement with no reduced-motion
  handling. In Chromium it opens and closes every overlay surface the theme
  ships and checks that the surface animates out before `display` flips, and
  that the exit is faster than the entrance.
- Each phase that touches motion ends with a `review-animations` pass on its
  diff, recorded in `docs/motion-reviews/phase-N.md`.
- Before phase 3, problems that predate the refactor are listed in
  `docs/motion-reviews/known-issues.md`; the suite reports them without
  failing. Phase 3 clears that file.

## Exceptions

A theme's own specification wins over a rule above, for that theme only.
Each exception names the rule, the theme, the component, the key the
`motion` suite reports (`{p}` stands for the theme's class prefix) and the
official source. "It looked better" is not a source.

| Rule | Theme | Component | Key | Source |
|---|---|---|---|---|
