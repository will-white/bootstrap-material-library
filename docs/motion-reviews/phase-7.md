# Phase 7 motion review

Scope: the Phase 7 diff (`b4bd50f..c101ded`, plus the follow-up that
applies the filled height to Bootstrap's `.form-floating`): theme demo,
screenshots script, docs, the `field-filled-height` token and the date
picker's `isolation` move. Reviewed by a separate agent against
`review-animations` `SKILL.md` and `STANDARDS.md` (skills at `ea0f5d8`),
with the exceptions table in `docs/motion.md`.

## Verdict: Approve

- No transition, keyframe, duration, easing or reduced-motion rule was
  added or changed.
- The floating label's travel now follows the field's height (`--_h`).
  It still animates only `translate` and `scale`, through `m.motion`, so it
  stays compositor-only, interruptible and reduced-motion aware. The longer
  travel in the non-Material themes (Neutral, Apple, Fluent 36 to 52px;
  Bootstrap 38 to 58px; Carbon 40 to 48px) is a short move with a purpose,
  which is to clear the value. Material is unchanged, because
  `field-filled-height` defaults to `field-height`.
- `--_h` is set once per wrapper and never animated, so it adds no
  per-frame style recalculation.
- The date picker change affects stacking only. The demo and the
  screenshots script contain no motion; screenshots render with
  `reducedMotion: 'reduce'`.
- Label `scale` exceptions are already recorded in `docs/motion.md` and
  were not reported again.

## Non-motion findings (fixed)

- Bootstrap's `.form-floating` did not take the new height: fixed.
- The README build line described the old single-theme build: fixed.
- The README named only `_theme.scss` for approximations: fixed.
