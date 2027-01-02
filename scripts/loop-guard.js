// What a change does to the checks themselves, against a base ref:
//
//   node scripts/loop-guard.js [origin/main]
//
// The regression loop (docs/regression-loop.md) is an agent told to make
// checks pass, so the easy way out has to be shut. BLOCKED fails:
//
//   - an entry added to a ledger, or a gap relabelled "accepted"
//   - a known fault taken out of, or changed in, test/fixtures/mutants.json
//   - a suite taken out of test/run.js, or a file deleted from test/
//   - a suite made optional in CI (continue-on-error, || true)
//
// REVIEW passes, but a person has to look: baselines re-recorded, known
// differences re-signed, lines removed from a test or a gate, mutants judged
// harmless. It prints as Markdown for the pull request's description.
//
// The diff is of the working tree, so it can be run before committing. The
// base's copy of this script is what CI runs, so a change cannot edit its
// own guard.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = process.env.LOOP_GUARD_ROOT || path.resolve(__dirname, '..');
const ref = process.argv[2] || 'origin/main';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const base = git('merge-base', ref, 'HEAD').trim();
const now = (f) => (fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : null);
const was = (f) => { try { return git('show', `${base}:${f}`); } catch { return null; } };

const blocked = [];
const review = [];

const entries = (text) => new Map((text ? JSON.parse(text).groups : []).flatMap((g) => Object.entries(g.entries).map(([k, sig]) => [k, { status: g.status, sig }])));
// Every ledger there is or was, so a new one is guarded from its first merge.
const ledgers = new Set([
  ...git('ls-tree', '--name-only', base, 'test/ledger/').split('\n'),
  ...(fs.existsSync(path.join(ROOT, 'test/ledger')) ? fs.readdirSync(path.join(ROOT, 'test/ledger')).map((f) => `test/ledger/${f}`) : []),
].filter((f) => f.endsWith('.json')));
for (const f of [...ledgers].sort()) {
  const suite = path.basename(f, '.json');
  const before = was(f);
  // The commit that introduces a ledger has nothing to be compared with.
  if (before === null) { if (now(f)) review.push(`${f} is new: ${entries(now(f)).size} entries`); continue; }
  if (now(f) === null) { blocked.push(`${f} is gone`); continue; }
  const [a, b] = [entries(before), entries(now(f))];
  const signed = [];
  for (const [k, e] of b) {
    if (!a.has(k)) (suite === 'mutants' ? review : blocked).push(`${f}: ${suite === 'mutants' ? 'judged harmless' : 'added'}: ${k}`);
    else if (a.get(k).status === 'gap' && e.status !== 'gap') blocked.push(`${f}: "${k}" relabelled from gap to ${e.status}`);
    else if (a.get(k).sig !== e.sig) signed.push(k);
  }
  if (signed.length) review.push(`${f}: ${signed.length} known difference(s) changed value: ${signed.slice(0, 6).join(', ')}`);
}

const faults = 'test/fixtures/mutants.json';
if (was(faults)) {
  const have = new Set(JSON.parse(now(faults) || '[]').map((m) => JSON.stringify(m)));
  for (const m of JSON.parse(was(faults))) if (!have.has(JSON.stringify(m))) blocked.push(`${faults}: a known fault is gone or changed: ${m.selector} { ${m.prop} } (${m.suite})`);
}

const suites = (text) => [...(/const SUITES = \[([\s\S]*?)\];/.exec(text || '')?.[1] || '').replace(/\/\/.*$/gm, '').matchAll(/'([\w-]+)'/g)].map((m) => m[1]);
const left = new Set(suites(now('test/run.js')));
for (const s of suites(was('test/run.js'))) if (!left.has(s)) blocked.push(`test/run.js no longer runs ${s}`);

for (const line of git('diff', '--no-renames', '--name-status', base, '--', 'test').split('\n').filter(Boolean)) {
  const [status, f] = line.split('\t');
  if (status === 'D') blocked.push(`${f} deleted`);
  else if (status === 'M' && /baseline\.json$|fixtures\/(visual\/.*|api\.json)$/.test(f)) review.push(`${f} re-recorded`);
}
const GATES = ['test', 'scripts/mutate.js', 'scripts/loop.js', 'scripts/loop-guard.js', '.github', 'docs/motion.md'];
for (const line of git('diff', '--numstat', base, '--', ...GATES).split('\n').filter(Boolean)) {
  const [, gone, f] = line.split('\t');
  if (+gone && /\.(js|yml|html|md)$/.test(f)) review.push(`${f}: ${gone} line(s) removed or changed`);
}
for (const m of git('diff', '-U0', base, '--', '.github', 'package.json').matchAll(/^\+(?!\+\+).*(continue-on-error: true|\|\| true).*$/gm)) blocked.push(`a check made optional: ${m[0].slice(1).trim()}`);

const list = (title, items) => (items.length ? `**${title}**\n\n${[...new Set(items)].map((x) => `- ${x}`).join('\n')}\n` : '');
console.log(`### Checks, against \`${ref}\`\n\n${list('Blocked', blocked)}${blocked.length && review.length ? '\n' : ''}${list('For review', review)}${blocked.length || review.length ? '' : 'No check was loosened, re-recorded or removed.\n'}`);
process.exit(blocked.length ? 1 : 0);
