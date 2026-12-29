// Known differences from an outside source (stock Bootstrap, Google's M3
// tokens), one file per suite in test/ledger/. A ledger only shrinks:
//
//   - a finding that is not in the ledger fails: it is a regression;
//   - a known finding that differs in another way than recorded fails: each
//     entry carries a signature of the exact difference, so a listed class
//     is not a place to hide new damage;
//   - an entry whose finding is gone fails: the gap is closed, so its entry
//     goes and it cannot quietly reopen.
//
// { groups: [{ status, reason, entries: { key: signature } }] }. status is
// "gap" (to be closed; the regression loop's backlog) or "accepted"
// (deliberate, with where that is documented). `node test/<suite>.js
// --prune` drops closed entries and re-signs changed ones; it never adds.
// scripts/loop-guard.js refuses a change that adds entries.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'ledger');
const STATUS = new Set(['gap', 'accepted']);
const fileOf = (suite) => path.join(DIR, `${suite}.json`);
const sign = (message) => crypto.createHash('sha256').update(message).digest('hex').slice(0, 8);
const short = (m) => (m.length > 240 ? `${m.slice(0, 240)}...` : m);

function read(suite) {
  return fs.existsSync(fileOf(suite)) ? JSON.parse(fs.readFileSync(fileOf(suite), 'utf8')).groups : [];
}

function write(suite, groups) {
  fs.writeFileSync(fileOf(suite), `${JSON.stringify({ groups: groups.filter((g) => Object.keys(g.entries).length) }, null, 1)}\n`);
}

// findings: Map of key -> the whole difference, as text; tested(key) is
// false for an entry this run did not look at (a theme left out by
// M3X_THEMES). Returns failures.
function reconcile(suite, findings, tested = () => true) {
  const failures = [];
  const seen = new Set();
  for (const g of read(suite)) {
    if (!STATUS.has(g.status)) failures.push(`test/ledger/${suite}.json: status "${g.status}" is not gap or accepted`);
    if (!g.reason) failures.push(`test/ledger/${suite}.json: a group has no reason`);
    for (const [key, signature] of Object.entries(g.entries)) {
      if (seen.has(key)) failures.push(`test/ledger/${suite}.json: ${key} is listed twice`);
      seen.add(key);
      if (!tested(key)) continue;
      if (!findings.has(key)) failures.push(`${key}: no longer differs; remove its entry (node test/${suite}.js --prune)`);
      else if (sign(findings.get(key)) !== signature) failures.push(`${key}: a known difference changed; now ${short(findings.get(key))}`);
    }
  }
  for (const [key, message] of findings) if (!seen.has(key)) failures.push(`${key}: ${short(message)}`);
  return failures;
}

function prune(suite, findings) {
  const groups = read(suite);
  for (const g of groups) {
    for (const key of Object.keys(g.entries)) {
      if (!findings.has(key)) delete g.entries[key];
      else g.entries[key] = sign(findings.get(key));
    }
  }
  write(suite, groups);
}

function summary(suite) {
  const n = { gap: 0, accepted: 0 };
  for (const g of read(suite)) n[g.status] += Object.keys(g.entries).length;
  return `${n.gap} known gap(s), ${n.accepted} accepted difference(s)`;
}

// A suite's command line: run it, or prune its ledger.
function main(suite, { run, find }) {
  const done = process.argv.includes('--prune')
    ? find().then(({ findings }) => { prune(suite, findings); return run(); })
    : run();
  done.then((f) => { f.forEach((x) => console.log(`  ${x}`)); process.exit(f.length ? 1 : 0); })
    .catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { DIR, read, write, sign, reconcile, prune, summary, main };
