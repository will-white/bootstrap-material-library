# Anatomy refactor motion review

Scope: `dd00e41..8c7b65f`. That change replaced the per-theme `_structure.scss`
override files with anatomy variants chosen in each theme's map
(`t.anatomy`). The motion-relevant parts:

- the dialog entry (`dialog-enter`: rise | scale);
- Apple's sliding segmented thumb (the `track` variant), moved into the base;
- the field variants (filled, outlined, layered, underlined) and the
  controls that now use them;
- the re-keyed Fluent 2 R4 exception rows.

A separate agent reviewed the change against `review-animations` `SKILL.md`
and `STANDARDS.md` (skills at `ea0f5d8`), using the exceptions table in
`docs/motion.md`. It built both commits and diffed each theme's CSS.
`test/motion.js` passes on all six themes: every finding is a recorded
exception, and there are no others.

## Verdict: Approve

- **Dialog.** When a theme picks `scale`:
  - `.dialog:not(.dialog--fullscreen)` carries the scale and opacity in its
    hidden, open and `@starting-style` states.
  - Full-screen dialogs carry the rise.
  - The two selectors don't overlap, and nothing is emitted then undone.
  - Apple's exit stays on the `exit` role. Fluent's exit stays on its own
    dialog timing, which the existing R8 rows cover.
  - Under reduced motion, both only fade.

  Fluent 2's full-screen dialog now rises 12px instead of scaling from 0.85.
  Fluent has no full-screen dialog spec, and a full-viewport surface scaled
  to 0.85 would show the page edges, so this is the better choice under
  rule 5.
- **Segmented thumb.** The compiled output matches the old structure file
  line for line:
  - `translate` on the move/`segmented-thumb` slot;
  - an instant jump on `:focus-visible`;
  - opacity only under reduced motion;
  - hidden in forced colours.

  The label stroke is now a token with the same value.
- **Fields.** The transitions are still `background-color`, `border-color`
  and `box-shadow` on the colour role: named, interruptible and the same
  under reduced motion. The floating label still animates only `translate`
  and `scale`, and with the new filled heights it settles `space-2` from the
  top.
- **`docs/motion.md`.** The re-keyed Fluent R4 rows describe what ships.

## Nits

- `docs/motion.md` prose: add that full-screen dialogs rise. Fixed.
- Carbon's `underlined` controls emit the filled variant's block padding,
  then replace it with centred padding in the same rule. This is layout,
  not motion. Left as is.
- Field hover colours are gated on `(hover: hover)` only, not
  `(pointer: fine)`. This predates the change and is a colour change, not
  motion.
