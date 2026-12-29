# Bootstrap variable hooks motion review

Scope: `src/compat/_bootstrap-hooks.scss`, which lets a page set Bootstrap's
per-component custom properties, transitions and spinner timing among them,
and `.icon-link` (`src/compat/_bootstrap-helpers.scss`), whose hover nudge now
moves by `transform` so that `--bs-icon-link-transform` can replace it.

A separate agent reviewed the diff against `review-animations` `SKILL.md` and
`STANDARDS.md` (skills at `ea0f5d8`), with the exceptions table in
`docs/motion.md`. It read the source and the compiled stylesheets of all six
themes; it ran no browser.

## First pass: Block

| Severity | Finding | Outcome |
|---|---|---|
| High | `--bs-offcanvas-transition` in stock's form (`transform ...`) removed the slide: the themes move the panel by `translate`. | The page's duration and easing drive `translate`. |
| Medium | The same for the accordion icon, which the themes turn by `rotate`. | They drive `rotate` and `transform`. |
| Medium | `--bs-accordion-btn-icon-transform` was added to the theme's half turn, undoing it. | It takes the half turn's place. |
| Low | An image in `--bs-accordion-btn-icon` was drawn tilted, over the chevron. | Not drawn; a recorded gap (`test/ledger/bs-vars.json`). |
| Low | Stock's spinner keyframe names are not in the build. | Documented (`docs/bootstrap-interop.md`). |

It confirmed that nothing animates differently while no property is set, that
page values apply only under `prefers-reduced-motion: no-preference`, that the
hover hooks are gated, and that no layout property is newly animated.
`test/bs-vars.js` now requires the property each theme moves, and the page's
duration on it.

## Second pass: Approve

| Severity | Finding | Outcome |
|---|---|---|
| Low | The icon link's `:focus-visible` rule came after the hover rule, so a focused link no longer nudged on hover. | Moved before it. |
| Nit | A reset that fed nothing. | Removed. |
