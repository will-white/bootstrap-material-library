// npm test: every suite against the built CSS (npm's pretest rebuilds dist/
// when it is stale).
//
// Suites run in child processes, several at once (--jobs N, default the CPU
// count, at most 4; --jobs 1 runs them one after another), each suite's
// output printed whole when it finishes, the longest started first. Four
// suites run alone, first:
// checklist and package because they touch shared state (checklist writes a
// temporary theme into src/themes, package runs npm pack, which runs the
// prepare build), and motion and bootstrap-js because they time transitions
// in real time, which other suites' load makes unreliable.
//
//   node test/run.js [--jobs N] [suite ...]
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const SUITES = [
  'static', 'docs', 'contrast', 'feedback', 'namespace', 'audit', 'hit-areas', 'icon', 'morph', 'spec', 'cascade', 'shape', 'equivalence', 'siblings', 'optimize',
  'alert-nav', 'motion', 'a11y', 'aria', 'anatomy', 'overflow', 'mobile', 'text', 'likeness', 'package', 'core', 'independence', 'native-gaps', 'sources', 'checklist', 'browsers', 'components', 'states', 'elevation', 'print', 'visual', 'chart', 'table', 'interop', 'bootstrap-js', 'variants', 'layout', 'keyboard', 'examples',
  'composition', 'contract', 'bs-vars', 'm3-tokens', 'bootstrap-parity', 'api',
];
const ALONE = new Set(['checklist', 'package', 'motion', 'bootstrap-js']);
// The longest suites start first (measured, most CPU first), so the run
// does not end on one of them running alone; the rest follow in SUITES
// order.
const FIRST = ['aria', 'a11y', 'states', 'components', 'feedback', 'docs', 'browsers', 'variants', 'print', 'examples', 'layout', 'overflow', 'visual', 'bootstrap-parity', 'composition', 'cascade', 'audit', 'core', 'anatomy', 'contrast'];
const MARK = '\u0000failures:';

// In a child: run one suite and report its failures on the last line.
if (process.argv[2] === '--child') {
  const name = process.argv[3];
  // A rejection nobody handled would end the child before it reports and
  // hide what went wrong ("exited without reporting"): report it instead.
  const report = (failures) => process.stdout.write(`\n${MARK}${JSON.stringify(failures)}\n`, () => process.exit(0));
  for (const event of ['unhandledRejection', 'uncaughtException']) {
    process.on(event, (e) => report([`${event}: ${(e && (e.stack || e.message)) || e}`]));
  }
  (async () => {
    let failures;
    try {
      failures = await require(`./${name}`).run();
    } catch (e) {
      failures = [e.stack || e.message];
    }
    report(failures);
  })();
  return;
}

function runSuite(name) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [__filename, '--child', name], { cwd: path.join(__dirname, '..') });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => {
      const at = out.lastIndexOf(MARK);
      let failures;
      if (at < 0) failures = [`exited with code ${code} without reporting`];
      else {
        failures = JSON.parse(out.slice(at + MARK.length));
        out = out.slice(0, at);
      }
      resolve({ name, out: out.trimEnd(), failures, seconds: (Date.now() - t0) / 1000 });
    });
  });
}

(async () => {
  const args = process.argv.slice(2);
  const j = args.indexOf('--jobs');
  const jobs = j >= 0 ? Math.max(1, +args[j + 1]) : Math.min(4, os.cpus().length);
  const named = args.filter((a, i) => !a.startsWith('--') && (j < 0 || i !== j + 1));
  const unknown = named.filter((n) => !SUITES.includes(n));
  if (unknown.length) {
    console.error(`unknown suite(s): ${unknown.join(', ')}; one of ${SUITES.join(', ')}`);
    process.exit(2);
  }
  const list = named.length ? named : SUITES;
  const t0 = Date.now();
  const results = [];
  const report = (r) => {
    results.push(r);
    console.log(`${r.out}${r.out ? '\n' : ''}  -- ${r.name}: ${r.failures.length ? `${r.failures.length} failure(s)` : 'ok'} in ${r.seconds.toFixed(1)}s\n`);
  };

  for (const name of list.filter((n) => ALONE.has(n))) report(await runSuite(name));
  const rank = (n) => (FIRST.includes(n) ? FIRST.indexOf(n) : FIRST.length);
  const queue = list.filter((n) => !ALONE.has(n)).sort((a, b) => rank(a) - rank(b));
  await Promise.all(
    Array.from({ length: Math.min(jobs, queue.length) }, async () => {
      while (queue.length) report(await runSuite(queue.shift()));
    }),
  );

  const failures = list.flatMap((n) => results.find((r) => r.name === n).failures.map((f) => `${n}: ${f}`));
  const took = `${list.length} suites in ${((Date.now() - t0) / 1000).toFixed(0)}s with ${jobs} job(s)`;
  if (failures.length) {
    console.error(`\n${failures.length} failure(s) (${took}):\n  ` + failures.join('\n  '));
    process.exit(1);
  }
  console.log(`\nall suites passed (${took})`);
})();
