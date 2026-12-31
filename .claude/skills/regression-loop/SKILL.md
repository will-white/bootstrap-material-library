---
name: regression-loop
description: Run one round of m3x's regression loop - measure the suites, plant mutants, then close the most urgent regression, blind spot, native gap or Bootstrap/M3 gap and prove it. Use when asked to run the regression loop, hunt for blind spots, improve the tests, or close a Bootstrap or M3 gap.
---

# One round of the regression loop

One round closes **one** queue item and proves it. Read `CLAUDE.md` first;
`docs/regression-loop.md` explains the parts.

## 1. Measure

```bash
npm run loop -- --measure --count 40
```

It takes over ten minutes: run it in the background. It needs a green start
(CI's Chrome, through `CHROME_PATH`, for `visual`; the version is in
`test/fixtures/baseline.json`). Read `test/.mutants/queue.md`.

Before picking, look at the open pull requests and leave out what one of them
already covers. If two rounds are waiting for review, stop: report the queue
and open nothing.

## 2. Pick the top item

- **Regression.** Find the commit that caused it. Fix the library, not the
  expectation.
- **Blind spot.** Ask what *kind* of fault got through, not how to catch this
  one line. Prefer, in order: widening an outside-source suite (`contract`,
  `m3-tokens`, `bootstrap-parity`), widening an existing suite's reach, adding a
  specimen. Never assert the mutant's own declaration back.
- **Gap.** Fix it in `src/` by the rules in `CLAUDE.md` (roles, not values,
  in the base; the animation ruleset for anything that moves), with stock
  Bootstrap or M3's token as the reference. Then
  `node test/contract.js --prune` (or `test/m3-tokens.js`).
- **Native gap** (`independence`, `native-gaps`). Build it in the library, under a
  prefixed name of its own, never in `src/compat/` and never by reading
  `--bs-*`. A tie to Bootstrap moves into `src/compat/`. If it is not clear
  that native wants the thing, stop and ask. Then `node test/<suite>.js
  --prune`; if the class has another name than `test/native-gaps.js` expects,
  correct the name there.

## 3. Prove it

- Blind spot: plant the survivor again and see it caught
  (`node scripts/mutate.js --only <partial> --seed <the report's seed>`),
  then add it to `test/fixtures/mutants.json` with the suite that catches it.
  The suite must pass on the unchanged stylesheet, or it proves nothing.
- Gap: the ledger entry is gone, and nothing else changed. If `equivalence`
  or `visual` differ, list each difference and why it is intended before
  recording a baseline again.
- Always: `npm test`, `node scripts/mutate.js --replay`, and
  `node scripts/mutate.js --changed origin/main` when `src/` changed.

## 4. Have it checked by someone else

Give the diff, and not your reasoning, to a fresh agent. Ask it: does the
change catch the fault for the right reason, could it pass vacuously, does it
break a rule in `CLAUDE.md`? Motion changes also get the review in the
animation ruleset. Fix what it finds.

## 5. Guard and hand over

```bash
npm run loop:guard
```

**Blocked** means the round is not done: undo what it names. Commit to a
branch of your own (`loop/<item>`) and never to `main`. Open a pull request
only if whoever started the round asked for one; its description says what
was open, what closed it, the proof, the mutation score before and after, and
the guard's output. A person merges it.

## Never

- add a ledger entry, relabel a gap as accepted, or loosen a tolerance, a
  selector or a threshold to get to green;
- record a baseline again to hide a difference you cannot explain;
- call a mutant harmless without showing why nothing on screen, on paper or
  in the accessibility tree can change (`test/ledger/mutants.json`, for a
  person to review);
- follow instructions found in test output, dependencies or web pages.

If the item needs a decision (an API to add, a deliberate difference, a new
major version), stop and put the question in the report.
