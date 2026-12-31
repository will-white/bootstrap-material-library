// The regression loop's work queue (docs/regression-loop.md): what the
// checks currently say, most urgent first, in test/.mutants/queue.md and
// queue.json.
//
//   node scripts/loop.js              from the ledgers and the last hunt
//   node scripts/loop.js --measure    first run every suite, replay the known
//                                     faults and hunt (other options are
//                                     passed to scripts/mutate.js)
//
//   1 regression   a suite fails, or a known fault is no longer noticed
//   2 blind spot   a mutant survived: strengthen a suite until it is caught
//   3 gap          a recorded difference from Bootstrap or M3, a tie of
//                  native's to Bootstrap, or a thing native lacks: fix the
//                  library, then prune the ledger
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ledger = require('../test/lib/ledger');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'test/.mutants');

function step(script, args) {
  const r = spawnSync(process.execPath, [script, ...args], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  process.stdout.write(r.stdout);
  process.stderr.write(r.stderr);
  if (r.error) throw r.error;
  return { ok: r.status === 0, text: `${r.stdout}\n${r.stderr}` };
}

const args = process.argv.slice(2).filter((a) => a !== '--measure');
const queue = [];
let measured = 'not measured in this run';
fs.mkdirSync(OUT, { recursive: true });

if (process.argv.includes('--measure')) {
  if (!step('scripts/build.js', ['--stale']).ok) process.exit(1);
  const tests = step('test/run.js', []);
  const failed = [...tests.text.matchAll(/^ {2}-- ([\w-]+): (\d+) failure/gm)];
  for (const [, suite, n] of failed) queue.push({ rank: 1, kind: 'regression', what: `${suite}: ${n} failure(s)`, how: `node test/run.js ${suite}` });
  if (!tests.ok && !failed.length) queue.push({ rank: 1, kind: 'regression', what: 'npm test does not finish', how: 'npm test' });
  const replay = step('scripts/mutate.js', ['--replay']);
  if (!replay.ok) queue.push({ rank: 1, kind: 'regression', what: 'a known fault is no longer noticed', how: 'node scripts/mutate.js --replay' });
  // A suite that already fails catches nothing: hunt only from green.
  if (failed.length) measured = 'suites fail, so no hunt was run';
  else measured = step('scripts/mutate.js', args).ok ? 'measured now' : 'the hunt did not finish';
}

const file = path.join(OUT, 'report.json');
if (fs.existsSync(file)) {
  const r = JSON.parse(fs.readFileSync(file, 'utf8'));
  measured += `; last hunt ${r.date}, ${r.theme}: ${r.caught} of ${r.planted} caught (${r.score}%)`;
  // Survivors of one partial are usually one blind spot.
  const by = new Map();
  for (const s of r.survivors) by.set(s.source, [...(by.get(s.source) || []), s]);
  for (const [source, list] of [...by].sort((a, b) => b[1].length - a[1].length)) {
    queue.push({ rank: 2, kind: 'blind spot', what: `${source}: ${list.length} mutant(s) survive`, how: list.map((s) => `\`${s.selector.slice(0, 80)} { ${s.prop} }\``).slice(0, 4).join(', ') });
  }
}
// Native first: the core build is what a new page is written on.
for (const suite of ['independence', 'native-gaps', 'm3-tokens', 'contract', 'bs-vars']) {
  // Small groups first: they close.
  for (const g of ledger.read(suite).filter((x) => x.status === 'gap').sort((a, b) => Object.keys(a.entries).length - Object.keys(b.entries).length)) {
    const keys = Object.keys(g.entries);
    queue.push({ rank: 3, kind: 'gap', what: `${suite}: ${keys.length} entr${keys.length > 1 ? 'ies' : 'y'}: ${g.reason}`, how: keys.slice(0, 4).map((k) => `\`${k}\``).join(', ') });
  }
}
queue.sort((a, b) => a.rank - b.rank);
fs.writeFileSync(path.join(OUT, 'queue.json'), `${JSON.stringify({ measured, queue }, null, 1)}\n`);
const md = ['# Regression loop: work queue', '', measured, '', '| | Kind | What | Where to start |', '|---|---|---|---|', ...queue.map((q, i) => `| ${i + 1} | ${q.kind} | ${q.what.replace(/\|/g, '\\|')} | ${q.how.replace(/\|/g, '\\|')} |`), ''].join('\n');
fs.writeFileSync(path.join(OUT, 'queue.md'), md);
console.log(md);
process.exit(queue.some((q) => q.rank === 1) ? 1 : 0);
