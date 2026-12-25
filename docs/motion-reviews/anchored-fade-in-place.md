# Anchored popovers fade in place: motion review

Scope: commit `8967fe5` ("Fade anchored popovers in place instead of moving
toward a flipped trigger"), against its parent `687b85d`. The motion-relevant
parts:

- A new `m.enter-in-place` mixin sets `--_enter-travel: 0`, and
  `m.$enter-travel` (`var(--_enter-travel, 1)`) scales the travel of
  `menu.popover-entry` and the FAB menu's `popover-entry`. It is included on
  every rule that anchors a surface with `position-try-fallbacks`: the
  split-button menu, the submenu, the dense toolbar's menus, palette and
  split menu, and the anchored FAB menu stack. Those surfaces now only fade,
  both ways, on their existing enter and exit timing, where before they
  dropped (or, for the FAB menu, rose) 4px.
- `menu.popover-entry` takes `$travel: false`, which the select's
  `::picker(select)` uses: it fades with no `translate` at all.
- Un-anchored menus and palettes, the `<details>` choice menu, drawers and
  sheets keep their travel. Reduced motion is unchanged. No duration or
  easing changes.
- A new `placement` check in `test/motion.js` (`placementFindings`) and a
  new section in `docs/motion.md`.

A separate agent reviewed the change against `review-animations` `SKILL.md`
and `STANDARDS.md` (skills at `ea0f5d8`), the Animation ruleset in
`CLAUDE.md` and the exceptions table in `docs/motion.md`. It rebuilt
`dist/` (`node scripts/build.js`) and read the emitted rules, ran
`node test/run.js motion` (passes on all six themes, every finding a
recorded exception), and ran four probes in Chromium 158:

1. **Mutation.** A copy of the tree with `src/` reset to `687b85d` and the
   new test kept, built and run through the motion suite.
2. **The picker's exit.** The computed `translate` and `opacity` of
   `::picker(select)` frame by frame after Escape, on the mutated build (4px
   travel) and on this commit's build.
3. **Inheritance.** An un-anchored `.ui-menu[popover]` nested inside the
   split-button's anchored menu, and the same with
   `@property --_enter-travel { syntax: "<number>"; inherits: false;
   initial-value: 1 }` prepended to the sheet.
4. **The author's CSS claims.** An `@position-try` rule that sets
   `translate` and a custom property; `container-type: anchored` with an
   `@container anchored(fallback: ...)` query; `CSS.supports` for `anchor()`
   in `transform-origin`.

## Checks

- **(a) Losing the cue vs. a wrong-direction cue (standards 1, 5, 10).**
  Before this commit the split-button menu, the toolbar menus and the
  palette dropped *toward* their trigger when flipped above it. The FAB menu
  rose toward the FAB when it flipped below, and the submenu dropped across
  its item on either side. The mutation run shows 25 (Fluent: no exit) to 43 such findings per
  theme. A cue that points the wrong way breaks standard 5: the motion
  contradicts where the surface came from.

  "Pure-fade entrances with no initial transform" is one of the skill's
  escalation triggers, and this commit adds five of them at full motion. It
  is still the right call, for these reasons:
  - The remedial hierarchy puts "reduce it" (2) ahead of "fix the origin"
    (4), and no CSS-only origin fix exists. Probe 4 confirms the author's
    claims in Chromium: `@position-try` dropped both `translate: 0 10px` and
    `--t: 7` on a flipped surface; the anchored container query matched,
    but only on the child; `transform-origin: anchor(...)` is unsupported.
    Firefox and WebKit were not probed.
  - Scaling from `center`, the one placement-agnostic origin, is itself an
    escalation trigger ("`transform-origin: center` on a trigger-anchored
    popover"). Its near edge would also move toward the trigger.
  - Fluent's `MenuSurfaceMotion` does the same thing: with no resolved
    placement it falls back to `0px` and only fades. That is a system
    making this exact trade, not taste.
  - The surfaces are dropdown-class and opened occasionally, so a clean
    fade on the theme's ease-out (or Apple's spring) reads as responsive.
    Nothing appears from nothing at a scale.

  Accepted. It should be recorded so that the next review does not report
  it again (note 3).
- **(b) The inherited `--_enter-travel` (performance, cohesion).** It does
  leak. In probe 3 the nested un-anchored menu computes
  `--_enter-travel: 0` and a closed `translate` of `0px`, where a free menu
  gets `0px -4px`. Only surfaces whose travel reads `$enter-travel` are
  affected (a menu, palette or FAB stack inside an anchored surface). The
  effect is always a *reduction* (a fade where a drop was meant), never a
  wrong-direction cue, so it is Low. With the `@property` rule
  (`inherits: false`, `initial-value: 1`) the nested menu goes back to `1`
  and `0px -4px`. The anchored menu keeps `0`. The variable is set
  statically, once per surface, and never per frame, so it is not the "CSS
  variable on a parent drives a child transform" recalc storm.
- **(c) Exit faster, and back the way it came (CLAUDE.md, standard 9).** The
  closed state carries the `*-exit` timing and the same hidden values as
  `@starting-style` (`dist/neutral.css`: closed `.ui-menu[popover]` on
  `--ui-motion-exit-*`, open on `--ui-motion-enter-*`). With zero travel the
  exit is the entrance's fade, reversed. The `speed` check still passes on
  every theme. Fluent's menu and palette have no exit, which is already a
  recorded exception (`exit:menu`, `exit:color-palette`). The placement run
  shows `exit -` for Fluent and a static box for everyone else.
- **(d) Interruptibility (standard 6).** All the surfaces stay on
  `surface-motion`: transitions with `@starting-style` and
  `transition-behavior: allow-discrete`. There is no `@keyframes` on any
  touched selector, so a reopen during the exit retargets from the current
  opacity.
- **Reduced motion (standard 8).** This is unchanged: opacity on the colour
  timing, with no `translate` in `transition-property`.
- **(e) The placement test.** It is not vacuous for the boxes it measures.
  The mutation run fails 236 placement checks across the six themes. Every
  flipped split-button, toolbar menu, palette, split menu and FAB case is
  caught, both enter and exit. Every submenu case is caught as "across", in
  both ltr and rtl. The picker's entrance above the select is caught in
  every theme. The landing check (`-setup` findings) stops a layout change
  from quietly losing a fallback. Two gaps remain: the picker's exit check
  can never fail (note 1), and nothing asserts that an entrance played at
  all (note 2).

## Part 1: findings

| Before | After | Why |
| --- | --- | --- |
| `test/motion.js:429-430`: picker `'last'` returns `far`, the exit frame farthest from the exit's own rest, which is the *open* state | Return the exit's final frame (`rest`) for `'last'`, as for `'finish'` | As written, `E` always equals `F` for the picker, so `-exit` cannot fire. Probe 2: on the mutated build the exit ends at `0px -4px` (away from the trigger when above), and the suite stays silent |
| `$enter-travel: var(--_enter-travel, 1)` on an inherited custom property (`src/_mixins.scss:1268-1271`) | `@property --_enter-travel { syntax: "<number>"; inherits: false; initial-value: 1; }` (the `var()` fallback then never applies) | A popover nested in an anchored surface inherits `0` and loses its drop. Verified fixed by probe 3 |
| Fade-only entrances on anchored surfaces, recorded only in prose (`docs/motion.md:109-173`) | A `*` row in the exceptions table: rule 5, component "anchored surfaces with `position-try-fallbacks`", key "(entrance; not a suite key)", reason and sources as in the prose | "Pure-fade entrance" is an escalation trigger. Without a row, every later review re-reports it |
| `placementFindings` accepts an entrance with zero animations (`test/motion.js:433-444`) | Require `S.n > 0`, and opacity at `first` below opacity at `finish`, unless the case is marked instant; report a skipped picker or missing class as a `-skipped` note | A surface that pops in with no motion passes the placement rule. In the run, `bootstrap tooltip-flip-block-ltr` measured 0 entrance animations |

## Part 2: verdict

**Interruptibility and timing**: none. These are transitions, the exit is
faster, and nothing changed in timing.

**Origin, physicality and cohesion**: the pure-fade entrance is a
deliberate, sourced reduction, and better than the wrong-direction drop it
replaces (see (a)). The `--_enter-travel` leak can turn a nested
un-anchored menu's drop into a fade (Low).

**Test coverage**: the picker exit check is inert (Medium, test only). The
entrance has no "it played" guard (Low).

**Accessibility**: reduced motion is unchanged and correct.

## Verdict: Approve with notes

No feel-breaking regression. Nothing fires on a keyboard-driven or
high-frequency action, there is no `scale(0)` or `ease-in` (Carbon's exit
curve is an existing exception), and no layout property is animated. The
change removes a real standard 5 violation: a cue that pointed toward the
trigger on every flipped placement. The replacement fade is the
highest-ranked remedy available in CSS today. The notes are a broken
assertion in the new test, a benign inheritance leak and a missing
exceptions row. None of them changes what ships for the surfaces in scope.

## Notes

| Severity | Location | Rule | Finding | Fix |
|---|---|---|---|---|
| Medium (test) | `test/motion.js:421-430` | 5, 9 (exit retraces entrance) | The picker's `'last'` measurement returns the exit frame farthest from the exit's rest, which is the open position. So `toward(E, F)` is always 0, and the picker's exit check cannot fail. The mutation run (old 4px drop) flagged `select-picker-above-*-enter` in every theme and no `-exit`. Probe 2 shows the exit is readable frame by frame (`0px -1.75px` … `0px -4px`). `docs/motion.md` says the exit is checked "at its last" frame, which is not what the picker branch does. | For the picker, return `rest` (the last sampled frame) for `'last'`. Add a mutation-style self-check if possible (a fixture with a known travel must fail). |
| Low | `src/_mixins.scss:1268-1271` (`$enter-travel`, `enter-in-place`) | 5, 10 | `--_enter-travel: 0` inherits. An un-anchored `.{p}-menu[popover]` (or palette, or FAB stack) nested in an anchored menu fades in place instead of dropping (probe 3: `0`, `translate 0px`). It is always a reduction, never a wrong direction. | Register `@property --_enter-travel { syntax: "<number>"; inherits: false; initial-value: 1; }` once. Verified in Chromium: the nested menu goes back to `1` / `0px -4px` and the anchored one keeps `0`. In a browser without `@property` it degrades to today's behaviour. |
| Low | `docs/motion.md:240` (Exceptions) | 5 (escalation trigger: pure-fade entrance) | The fade-only entrance on anchored surfaces with fallbacks is justified in prose (`docs/motion.md:109-173`) but has no row in the exceptions table, so a future review will flag it again. | Add a `*` row: rule 5, the surfaces listed in the section's table, key "(entrance; not a suite key)", citing the CSS limits and Fluent `getPlacementSlideDirections` / `MenuSurfaceMotion` (`0px` fallback) and MDC `autoposition`. |
| Low (test) | `test/motion.js:391, 401, 433-444` | 1 (motion has a purpose: it must exist to be judged) | No guard that an entrance animated: `S.n` can be 0 (`bootstrap tooltip-flip-block-ltr: anims 0/2` in the run), and then `S == F` passes. A missing class (`sheet.includes`) or no `base-select` skips silently. | Assert `n > 0` and a lower opacity at `first` than at `finish` for every non-instant case. Print a skipped count. |
| Nit (test) | `test/motion.js:421` | 6 | The picker's `'first'` is a live read after `click()`, not a paused frame, so it sees part of the travel (material read `-2` of `-4`). A very fast theme could read `0`. It caught every theme on the mutated build. | Sample from before the click, or add `transition-delay` in the fixture, to pin frame 0. |
| Nit | `docs/motion.md:126-133` | none | The claims about Firefox 155 and WebKit 26.6 (`container-type: anchored` computing to `normal`; Firefox animating a flipped margin) were not verified here. Only Chromium 158 was probed, and it agreed on every Chromium claim. | None needed for this change. Re-verify if a later change depends on them. |

## Follow-up (after the review)

All four non-nit findings are fixed in the commit after the review:

1. The picker's exit is judged on the frame it ends on (`rest`), not the
   frame farthest from it. Run against the pre-fix source, the suite now
   also fails `select-picker-above-exit` in every theme (246 placement
   failures, was 236 with the picker exit unable to fire).
2. `--_enter-travel` is registered with `@property` (`inherits: false`,
   initial 1) in every build, so a free popover nested in an anchored menu
   keeps its own travel.
3. docs/motion.md's exceptions table has a `*` row for rule 5 on anchored
   surfaces.
4. A missing surface class, or a browser without `base-select`, is now a
   `-setup` finding instead of a silent skip, and a surface with a
   transition whose entrance ran no animation is a `-setup` finding. That
   check found 7 vacuous cases on its first run: the popover was opened in
   one round trip and read in the next, so a short fade could finish in
   between under load. The popover now opens inside the measuring task;
   the suite passes with no setup findings.

The nits (the picker's first frame is a live read; the Firefox and WebKit
claims in the prose) stand as notes.
