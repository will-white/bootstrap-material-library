# Working in this repository

m3x is a pure CSS/Sass component library with zero runtime JavaScript. A
design-neutral base (`src/base/`, `src/components/`, `src/compat/`,
`src/_mixins.scss`) is themed at build time by `src/themes/<name>/`. Read
`docs/theming.md` before changing either side.

- The base never names a design system's tokens or values. It asks the theme
  for roles (`t.role("color-accent")`, `t.ref(...)` in default maps) and
  component tokens (`v("btn-height")`). `test/static.js` enforces this.
- Component defaults are `var()` fallbacks at the point of use, never `:root`
  aliases, so re-pointing a role on an ancestor reaches the components inside
  it (`test/cascade.js`).
- The Material theme keeps M3's token vocabulary, `--md-*`: the names are the
  specification's. The `.m3-*` classes, `--m3-*` tokens, Sass config and
  mixins are ours and may change.
- Never weaken a test to make it pass. Change an expectation only when the
  change is intended, and say why in the commit message.

## Native and Bootstrap

- Native never depends on the Bootstrap layer (`src/compat/`). A native class
  carries the prefix, ships in the core build, reads no `--bs-*` property and
  loads nothing from `src/compat/`. The layer may use native mixins and roles.
  `test/independence.js` enforces this; what is still tied is listed in
  `test/ledger/independence.json`, which only shrinks.
- The layer is a migration path. It keeps Bootstrap markup working and gets no
  new features: what a page needs is added natively, under a name of our own.
- `test/native-gaps.js` lists what the layer has and native lacks.
- A native suite tests the core build (`themes.built()`); one about Bootstrap
  asks for `themes.built('bootstrap')`. `scripts/builds.js` is the only place
  that names the files.

## Animation ruleset

Any change to motion -- a transition, a keyframe, a duration, an easing, a
reduced-motion rule -- follows Emil Kowalski's design-engineering skills:
<https://github.com/emilkowalski/skills> (read at `ea0f5d8`). Install them
with `npx skills@latest add emilkowalski/skills` or clone them outside this
repo; do not copy them in, and do not work from memory of them.

| When | Skill |
|---|---|
| Before writing or changing motion | `emil-design-eng`, `animate` |
| Auditing the whole library | `improve-animations` |
| The Apple theme | `apple-design` (the CSS-only parts) |
| Anything that may drop frames | `animation-performance` |
| After any motion change | `review-animations` with its `STANDARDS.md` |

`review-animations` cannot be invoked by an agent directly: open its
`SKILL.md` and `STANDARDS.md` and follow them. Run it on the diff, ideally
from an agent that did not write the code, and give it the exceptions table
in `docs/motion.md` so approved exceptions are not re-reported. A **Block**
verdict means the work is not finished. Record each verdict in
`docs/motion-reviews/`.

In short, for every theme:

- An animation needs a reason: feedback, a state change, spatial continuity,
  or avoiding a jarring jump. Frequent or keyboard-driven actions do not
  animate.
- Name the properties; never `transition: all`. Animate `transform` and
  `opacity`; an animated layout property needs a recorded reason.
- Nothing grows from `scale(0)` -- start at 0.9 or more, with opacity.
  Popovers, menus and tooltips grow from their trigger; modals from the
  centre.
- Use transitions, not keyframes, for anything that can be triggered quickly,
  so it can be interrupted.
- Exits go back the way the element came, and faster than it arrived.
- Hover motion lives inside `@media (hover: hover) and (pointer: fine)`.
- Reduced motion keeps short opacity and colour changes and drops movement.

Values are the theme's own: Neutral takes the skills' curves and durations;
Apple follows `apple-design` unless Apple's guidance differs; Material,
Fluent 2, Bootstrap and Carbon follow their own specifications. Where a
theme's specification breaks a rule above, record the exception in
`docs/motion.md` with the rule, theme, component and official source.

`npm test` runs the `motion` suite on every built theme
(`test/motion.js`).

## Regression loop

`docs/regression-loop.md` describes it; the `regression-loop` skill
(`.claude/skills/regression-loop/SKILL.md`) runs one round. For every change:

- `test/ledger/` only shrinks. Closing a gap means fixing the library and
  running `node test/contract.js --prune` (or the suite it belongs to), never
  adding an entry or relabelling a gap as accepted.
- A new or changed rule in `src/` needs a suite that notices when it breaks:
  `node scripts/mutate.js --changed origin/main`.
- A blind spot that gets closed goes into `test/fixtures/mutants.json`.
- `npm run loop:guard` must not say **Blocked**.
