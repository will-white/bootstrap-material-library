# The regression loop

[m3x](../README.md) / [Documentation](README.md)

A test suite only sees what someone thought to put in front of it. The loop
keeps asking what it does not see: it breaks the stylesheet on purpose, finds
the faults no suite notices, and hands them to an agent whose job is to make
the suites notice, or to close a known gap in the library.

```
measure ----> queue ----> one agent round ----> guard ----> a person merges
   ^                                                              |
   +------------- what was learnt is replayed for good -----------+
```

Everything that decides whether something is right is an ordinary script with
the same answer every time. The agent chooses and writes changes; it does not
judge them.

## Measuring

**Outside sources.** `contract`, `bs-vars`, `m3-tokens` and `bootstrap-parity` read what is
right from the published packages of Bootstrap and Material, not from
baselines of this library ([Tests](testing.md)).

**Mutants.** `npm run mutate` plants small faults in a scratch copy of
`dist/`, in both builds of a theme: a declaration dropped, a number changed, a side or keyword swapped, a
colour role re-pointed. The suites that notice "catch" it; a survivor is a
blind spot.

```bash
npm run mutate                                  # 24 faults, seeded by the date
npm run mutate -- --only _button --count 40     # one component
npm run mutate -- --changed origin/main         # what this branch touched
npm run mutate -- --theme bootstrap
npm run mutate -- --replay                      # every fault once learnt
npm run mutate -- --fast                        # only the suites that take seconds
```

The report is
`test/.mutants/report.md`; the score is a sample, so compare scores for the
same seed and count only.

Not every survivor is a hole. A fallback a later rule always replaces can go
without anything changing. Those are listed with the reason in
`test/ledger/mutants.json`.

**Native.** `independence` lists what still ties the library's own classes to
the Bootstrap layer, and `native-gaps` what the layer has and native lacks
(`test/ledger/independence.json`, `test/ledger/native-gaps.json`). They come
first among the gaps. A name in `native-gaps` is a job to be done, not a class
to copy: whether the library wants a utility for it at all is a person's
decision, and leaving one out for good is `accepted`, which the guard does not
let an agent write.

**Known gaps.** `test/ledger/contract.json` and `test/ledger/m3-tokens.json`
list every known difference from stock Bootstrap and from M3: `gap` is work to
do, `accepted` names where the decision is documented. Each entry is signed
with the exact difference, so new damage to a listed class still fails.

## One round

`npm run loop` prints the queue: regressions first, then blind spots, then
gaps. `npm run loop -- --measure` runs all of the measuring first. The
`regression-loop` skill, which `CLAUDE.md` points to, takes the
top item, closes it, proves it, has a second agent check the diff, and leaves
a branch for review. Ask Claude Code to run the regression loop, or schedule
that request.

A blind spot that is closed is added to `test/fixtures/mutants.json` and
replayed on every pull request.

## What the agent cannot do

`npm run loop:guard` compares the checks themselves with `main` and blocks a
change that adds to a ledger (any file in `test/ledger/`), relabels a gap as accepted, drops a known fault,
removes a suite or makes a check optional. Baselines recorded again, lines
taken out of a test and mutants judged harmless are listed for the reviewer.
On pull requests, `.github/workflows/regression.yml` runs the copy of the
guard that is on `main`, and fails branches named `loop/` or `claude/`.

It cannot see a test made weaker by rewording it, which is why it lists every
test file with lines removed, and why a person merges.

## When it runs

| When | What |
|---|---|
| every push | every suite (`.github/workflows/test.yml`) |
| every pull request | known faults replayed, mutants in the changed partials, the guard |
| every night | 80 new mutants in each of Material, Bootstrap and Neutral |
| when asked or scheduled | an agent round |
