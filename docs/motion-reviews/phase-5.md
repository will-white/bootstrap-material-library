# Phase 5 motion review (Apple)

Review: `review-animations` (emilkowalski/skills @ `ea0f5d8`, `SKILL.md` +
`STANDARDS.md`), with `apple-design` (CSS parts) and `animation-performance`,
run by a separate agent on the Apple theme and the base changes it needed,
with the exceptions table in `docs/motion.md`. Two rounds.

| Round | Verdict | Findings | Resolution |
|---|---|---|---|
| 1 | **Block** | The selected segment's label turned semibold; the columns are sized by the widest label, so selecting it resized the control (296 to 303px), the thumb's width snapped mid-slide and the content after it shifted. | The selected label is drawn heavier with `-webkit-text-stroke` (same advance width). `test/anatomy.js` checks the control's width with each option selected; it fails on the old rule. |
| 1 | Should-fix | Every slot took its role's timing, so tooltips, menus and the radio dot entered at 370ms (response 0.35), above STANDARDS' budgets for small surfaces. | A slot table routes them to 264ms in / 211ms out (responses 0.25 / 0.2); the switch handle and segmented thumb move at 264ms. |
| 1 | Nit | A critically damped spring starts from rest, so a tapped menu is slow off the mark. | Kept (apple-design's physics); stated in `docs/motion.md`. |
| 2 | **Approve** | -- | -- |

The reviewer verified both fixes in Chromium (control width constant across
selections; every exit faster than its entrance; reduced motion keeps only
opacity and colour). The new Apple exception rows (R4 floating labels, R7
large-title collapse) were checked and hold.

## Follow-ups

- Record the top app bar's collapse on a mid-range phone: the bar now
  carries a 20px backdrop blur while its height animates (R7). If it drops
  frames, drop the blur during the collapse.
- A translucent menu opened over a translucent bar stacks material on
  material (apple-design advises against it); consider a more opaque menu
  there.
- iOS has no floating text-field labels; a static label for Apple would
  remove five R4 exception rows.
- Check the stroked selected label at 13px and in WebKit; lower the stroke
  to about 0.025em if counters fill in.
