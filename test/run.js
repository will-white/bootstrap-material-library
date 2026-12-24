// npm test: the design-neutral base check, contrast and the token-namespace
// contract (static), then the Chromium audits, hit-area, icon, shape-morph,
// M3 spec-conformance and motion checks. `motion` runs against every built
// theme; the M3-specific suites run against Material.
const suites = [['static', require('./static')], ['contrast', require('./contrast')], ['namespace', require('./namespace')], ['audit', require('./audit')], ['hit-areas', require('./hit-areas')], ['icon', require('./icon')], ['morph', require('./morph')], ['spec', require('./spec')], ['cascade', require('./cascade')], ['shape', require('./shape')], ['equivalence', require('./equivalence')], ['motion', require('./motion')], ['a11y', require('./a11y')], ['anatomy', require('./anatomy')], ['likeness', require('./likeness')], ['package', require('./package')], ['core', require('./core')], ['sources', require('./sources')], ['checklist', require('./checklist')], ['browsers', require('./browsers')], ['components', require('./components')], ['visual', require('./visual')]];
(async () => {
  const failures = [];
  for (const [name, suite] of suites) {
    try {
      failures.push(...(await suite.run()).map((f) => `${name}: ${f}`));
    } catch (e) {
      failures.push(`${name}: ${e.message}`);
    }
  }
  if (failures.length) {
    console.error(`\n${failures.length} failure(s):\n  ` + failures.join('\n  '));
    process.exit(1);
  }
  console.log('\nall suites passed');
})();
