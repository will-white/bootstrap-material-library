// Mutation testing: does a suite notice when the stylesheet breaks?
//
//   node scripts/mutate.js [--count 24] [--seed 2026-12-29] [--theme material]
//                          [--only button,_modal] [--changed origin/main]
//                          [--jobs 3] [--fast]
//   node scripts/mutate.js --replay
//
// Each mutant is one small fault in a theme's stylesheet: a declaration dropped,
// a number changed, a side or keyword swapped, a colour role re-pointed. It
// is planted in a scratch copy of the repository (never in this checkout), in
// the build with the Bootstrap layer and, where that has the rule, in core,
// and the suites run against it. A mutant every suite passes "survives": the
// suites are blind there. Survivors are the output, in
// test/.mutants/report.json and report.md, each with the source partial it
// came from.
//
// The sample is seeded (default: today's date, so nightly runs walk the
// stylesheet) and spread evenly over the partials in src/; --only and
// --changed narrow it to the partials named, or changed since a git ref.
//
//   1. the FAST suites, on one mutant at a time, the first failure ends it;
//   2. the SLOW suites, on all of stage 1's survivors planted together; a
//      suite that fails is run again on halves until the mutants it caught
//      are found. --fast leaves this stage out.
//
// A suite that fails on the unchanged stylesheet here (visual outside the
// Chrome its baselines were recorded in) is left out and named.
//
// --replay plants every fault in test/fixtures/mutants.json, one at a time,
// and fails unless the suite named there still catches it: a blind spot,
// once closed, stays closed. Survivors judged to change nothing a user could
// see are listed with the reason in test/ledger/mutants.json and not drawn
// again. The loop that works through the rest is docs/regression-loop.md.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const postcss = require('postcss');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'test/.mutants');
const themes = require('../test/lib/themes');
const ledger = require('../test/lib/ledger');
const { splitList } = require('./optimize');

// Suites that read dist/. The rest build from src/ or read text, so they
// either cannot see a fault planted in dist/ or fail on any (core,
// components and optimize compare dist/ with a build of their own).
const FAST = ['equivalence', 'contract', 'spec', 'm3-tokens', 'shape', 'hit-areas', 'static', 'icon', 'chart', 'table', 'interop', 'api', 'siblings'];
const SLOW = ['alert-nav', 'visual', 'likeness', 'elevation', 'text', 'anatomy', 'mobile', 'cascade', 'contrast', 'feedback', 'morph', 'bootstrap-parity', 'bs-vars', 'print', 'variants', 'overflow', 'audit', 'states', 'a11y', 'motion', 'bootstrap-js', 'aria', 'layout', 'keyboard', 'examples', 'composition'];
// These run in real time, so with nothing beside them, as in test/run.js:
// under load they would "catch" faults they never saw.
const ALONE = new Set(['motion', 'bootstrap-js']);
// Suites of one theme: pointless on the others.
const ONLY = { material: ['equivalence', 'spec', 'm3-tokens', 'shape', 'hit-areas', 'icon', 'audit', 'morph'], others: ['likeness', 'siblings'] };

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const flag = (name) => args.includes(`--${name}`);

// ---------------------------------------------------------------------------
// Faults.

const SWAPS = {
  left: 'right', right: 'left', start: 'end', end: 'start', 'flex-start': 'flex-end', 'flex-end': 'flex-start', center: 'start',
  'space-between': 'center', row: 'column', column: 'row', none: 'block', block: 'none', flex: 'block', grid: 'block', 'inline-flex': 'inline-block', 'inline-block': 'block',
  hidden: 'visible', visible: 'hidden', absolute: 'static', fixed: 'static', relative: 'static', sticky: 'static', nowrap: 'normal', auto: '0', pointer: 'default', solid: 'dashed',
  uppercase: 'none', bold: '400', 'border-box': 'content-box', underline: 'none', 'inline-size': 'none',
};
const SWAPPABLE = /^(float|text-align|justify-|align-|place-|flex-direction|display|overflow|position|white-space|visibility|cursor|border.*-style|text-transform|text-decoration|box-sizing|clear|margin-inline|pointer-events)/;

function faults(value, prop) {
  const out = [['drop', null]];
  const v = value.trim();
  if (SWAPPABLE.test(prop) && SWAPS[v] && !(v === 'none' && prop !== 'display')) out.push(['swap', SWAPS[v]]);
  const n = /(^|[\s(,])(-?\d*\.?\d+)(px|rem|em|%|dvh|vh|vw|deg|ms|s)?(?=[\s),]|$)/.exec(v);
  if (n && !/^(--|font-family|transition|animation|will-change|grid-template)/.test(prop) && +n[2] !== 0) {
    const at = n.index + n[1].length;
    out.push(['number', `${v.slice(0, at)}${Math.round(+n[2] * 1.5 * 1000) / 1000}${n[3] || ''}${v.slice(at + n[2].length + (n[3] || '').length)}`]);
  }
  const c = /(--(?:md-sys|ui)-color-)([a-z-]+)/.exec(v);
  if (c) out.push(['colour', v.replace(c[0], `${c[1]}${/error|danger/.test(c[2]) ? (c[1].includes('md') ? 'primary' : 'accent') : 'error'}`)]);
  return out;
}

const contextOf = (rule) => {
  const at = [];
  for (let p = rule.parent; p && p.type !== 'root'; p = p.parent) at.unshift(p.type === 'atrule' ? `@${p.name} ${p.params}`.trim() : p.selector.replace(/\s+/g, ' '));
  return at.join(' / ');
};
const key = (m) => `${m.theme} ${m.at ? `${m.at} / ` : ''}${m.selector} { ${m.prop}: ${m.from} -> ${m.to ?? 'dropped'} }`;

// Faults are drawn from the build with the Bootstrap layer, which holds every
// rule of the core one.
const sheet = (theme, build = 'bootstrap') => themes.of(theme, build).file;

function parse(theme, build) {
  const file = path.join(ROOT, 'dist', sheet(theme, build));
  return postcss.parse(fs.readFileSync(file, 'utf8'), { from: file });
}

function every(theme) {
  const out = [];
  parse(theme).walkDecls((d) => {
    const rule = d.parent;
    if (rule.type !== 'rule') return; // @font-face, @property descriptors
    const at = contextOf(rule);
    if (/@keyframes/.test(at)) return;
    const origin = d.source.input.origin(d.source.start.line, d.source.start.column);
    const source = origin && origin.file ? path.relative(ROOT, origin.file).split(path.sep).join('/') : '?';
    for (const [kind, to] of faults(d.value, d.prop)) {
      out.push({ theme: theme.name, at, selector: rule.selector.replace(/\s+/g, ' '), prop: d.prop, from: d.value.replace(/\s+/g, ' '), to, kind, source });
    }
  });
  return out;
}

// The stylesheet with the mutants planted. A fault goes into every
// declaration it names (a repeated rule is one fault). In core a rule may
// have lost some of its selectors, the Bootstrap ones.
function plant(theme, mutants, build) {
  const root = parse(theme, build);
  const lists = new Map(mutants.map((m) => [m, new Set(splitList(m.selector).map((s) => s.trim()))]));
  const names = (m, selector) => selector === m.selector || (build === 'core' && splitList(selector).every((s) => lists.get(m).has(s.trim())));
  const left = new Set(mutants);
  root.walkDecls((d) => {
    if (d.parent.type !== 'rule') return;
    for (const m of mutants) {
      if (d.prop !== m.prop || !names(m, d.parent.selector.replace(/\s+/g, ' '))) continue;
      if (m.at !== undefined && contextOf(d.parent) !== m.at) continue;
      if (m.from !== undefined && d.value.replace(/\s+/g, ' ') !== m.from) continue;
      left.delete(m);
      if (m.to === null) d.remove();
      else d.value = m.to;
      return;
    }
  });
  return { css: root.toString(), missing: [...left] };
}

// ---------------------------------------------------------------------------
// The sample.

// A repeatable order: sort by a hash of the seed and the mutant.
const order = (seed, m) => crypto.createHash('sha256').update(`${seed}|${key(m)}`).digest('hex');

function sample(all, { count, seed, partials }) {
  const known = new Set(ledger.read('mutants').flatMap((g) => Object.keys(g.entries)));
  const by = new Map();
  for (const m of all) {
    if (known.has(key(m)) || (partials && !partials.some((p) => m.source.includes(p)))) continue;
    if (!by.has(m.source)) by.set(m.source, []);
    by.get(m.source).push(m);
  }
  const files = [...by.keys()].sort((a, b) => (order(seed, { selector: a }) < order(seed, { selector: b }) ? -1 : 1));
  for (const list of by.values()) list.sort((a, b) => (order(seed, a) < order(seed, b) ? -1 : 1));
  const out = [];
  while (out.length < count && files.some((f) => by.get(f).length)) {
    for (const f of files) {
      if (out.length >= count) break;
      const m = by.get(f).shift();
      // One fault per rule: two in one rule would hide each other in stage 2.
      if (m && !out.some((o) => o.selector === m.selector && o.at === m.at)) out.push(m);
    }
  }
  return out;
}

function changedPartials(ref) {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
  const files = git('diff', '--name-only', git('merge-base', ref, 'HEAD').trim(), '--', 'src').split('\n').filter((f) => f.endsWith('.scss'));
  return files.length ? files : null;
}

// ---------------------------------------------------------------------------
// Scratch copies and suites.

const made = [];
const children = new Set();
function workspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm3x-mutants-'));
  made.push(dir);
  const copy = (p, filter) => fs.cpSync(path.join(ROOT, p), path.join(dir, p), { recursive: true, filter });
  for (const p of ['test', 'src', 'scripts', 'demo', 'docs', 'README.md', 'CHANGELOG.md', 'CLAUDE.md', 'package.json']) copy(p, (f) => !/screenshots|\.mutants|\.visual-out/.test(f));
  copy('dist', (f) => !f.endsWith('.map'));
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  return dir;
}
function cleanUp() {
  for (const c of children) c.kill();
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
}

// Runs one suite in a scratch copy; resolves to its first failure or null.
function suite(dir, theme, name) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['test/run.js', '--jobs', '1', name], { cwd: dir, env: { ...process.env, M3X_THEMES: theme.name, M3X_FIRST_FAILURE: '1' } });
    children.add(child);
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => {
      children.delete(child);
      const first = out.split(/failure\(s\) \(.*\n/)[1];
      resolve(code === 0 ? null : (first || out).trim().split('\n').slice(0, 2).join(' ').slice(0, 300) || `exit ${code}`);
    });
  });
}

const write = (dir, theme, mutants) => {
  const { css, missing } = plant(theme, mutants);
  if (missing.length) throw new Error(`no such declaration in dist/${sheet(theme)}: ${key(missing[0])}`);
  fs.writeFileSync(path.join(dir, 'dist', sheet(theme)), css);
  // A rule of the Bootstrap layer is not in core: nothing to plant there.
  fs.writeFileSync(path.join(dir, 'dist', sheet(theme, 'core')), plant(theme, mutants, 'core').css);
};

async function pool(items, workers, fn) {
  const queue = [...items];
  await Promise.all(workers.map(async (w) => { while (queue.length) await fn(queue.shift(), w); }));
}

// The same, where an item may turn into more items: fn returns them, and any
// worker with nothing to do takes one.
async function poolGrowing(items, workers, fn) {
  const queue = [...items];
  let busy = 0;
  await Promise.all(workers.map(async (w) => {
    while (queue.length || busy) {
      if (!queue.length) { await new Promise((r) => setTimeout(r, 50)); continue; }
      busy++;
      try { queue.unshift(...(await fn(queue.shift(), w))); } finally { busy--; }
    }
  }));
}

async function poolSuites(suites, workers, fn) {
  await pool(suites.filter((s) => !ALONE.has(s)), workers, fn);
  await pool(suites.filter((s) => ALONE.has(s)), workers.slice(0, 1), fn);
}

function suitesFor(theme, list) {
  const skip = new Set(theme.material ? ONLY.others : ONLY.material);
  return list.filter((s) => !skip.has(s));
}

// The suites that pass on the unchanged stylesheet.
async function usable(list, theme, workers) {
  const good = new Map();
  await poolSuites(list, workers, async (s, dir) => { good.set(s, await suite(dir, theme, s)); });
  const out = list.filter((s) => !good.get(s));
  const dropped = list.filter((s) => good.get(s)).map((s) => `${s} (${good.get(s)})`);
  return { out, dropped };
}

async function hunt(theme, mutants, workers, { fast }) {
  const t = await usable([...suitesFor(theme, FAST), ...(fast ? [] : suitesFor(theme, SLOW))], theme, workers);
  if (!t.out.length) throw new Error('every suite fails on the unchanged stylesheet: run npm test first');
  for (const d of t.dropped) console.log(`  left out, fails without a mutant: ${d}`);
  const stage = (l) => t.out.filter((s) => l.includes(s));

  await pool(mutants, workers, async (m, dir) => {
    write(dir, theme, [m]);
    for (const s of stage(FAST)) {
      const why = await suite(dir, theme, s);
      if (why) { m.killed = s; m.why = why; break; }
    }
    console.log(`  ${m.killed ? `caught by ${m.killed}` : 'not caught yet'}: ${key(m).slice(0, 170)}`);
  });

  // Stage 2: each slow suite on everything still alive, then on halves.
  const alive = mutants.filter((m) => !m.killed);
  if (!fast && alive.length) {
    const search = async ([s, group], dir) => {
      const live = group.filter((m) => !m.killed);
      if (!live.length) return [];
      write(dir, theme, live);
      const why = await suite(dir, theme, s);
      if (!why) return [];
      if (live.length === 1) { live[0].killed = s; live[0].why = why; console.log(`  caught by ${s}: ${key(live[0]).slice(0, 170)}`); return []; }
      const half = Math.ceil(live.length / 2);
      return [[s, live.slice(0, half)], [s, live.slice(half)]];
    };
    const whole = (alone) => stage(SLOW).filter((s) => ALONE.has(s) === alone).map((s) => [s, alive]);
    await poolGrowing(whole(false), workers, search);
    await poolGrowing(whole(true), workers.slice(0, 1), search);
  }
  return t;
}

// ---------------------------------------------------------------------------

function report(mutants, meta) {
  fs.mkdirSync(OUT, { recursive: true });
  const survivors = mutants.filter((m) => !m.killed);
  const score = mutants.length ? Math.round(((mutants.length - survivors.length) / mutants.length) * 100) : 100;
  const by = {};
  for (const m of mutants) if (m.killed) by[m.killed] = (by[m.killed] || 0) + 1;
  fs.writeFileSync(path.join(OUT, 'report.json'), `${JSON.stringify({ ...meta, planted: mutants.length, caught: mutants.length - survivors.length, score, by, survivors: survivors.map((m) => ({ key: key(m), ...m })) }, null, 1)}\n`);
  fs.writeFileSync(path.join(OUT, 'report.md'), [
    `# Mutants: ${mutants.length - survivors.length} of ${mutants.length} caught (${score}%)`, '',
    `Theme ${meta.theme}, seed ${meta.seed}. Suites: ${meta.suites.join(', ')}.${meta.dropped.length ? ` Left out: ${meta.dropped.map((d) => d.split(' ')[0]).join(', ')}.` : ''}`, '',
    'Caught by: ' + (Object.entries(by).sort((a, b) => b[1] - a[1]).map(([s, n]) => `${s} ${n}`).join(', ') || 'nothing'), '',
    ...(survivors.length ? ['| Source | Rule | Fault |', '|---|---|---|', ...survivors.map((m) => `| ${m.source} | \`${m.selector.replace(/\|/g, '\\|').slice(0, 90)}\`${m.at ? ` in \`${m.at.replace(/\|/g, '\\|').slice(0, 70)}\`` : ''} | \`${m.prop}: ${m.from.slice(0, 60)}\` -> ${m.to === null ? 'dropped' : `\`${m.to.slice(0, 60)}\``} |`)] : ['No survivors.']), '',
  ].join('\n'));
  console.log(`\n${mutants.length - survivors.length} of ${mutants.length} mutants caught (${score}%); ${survivors.length} survivor(s) in test/.mutants/report.md`);
}

async function replay(jobs) {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'test/fixtures/mutants.json'), 'utf8'));
  const workers = Array.from({ length: Math.min(jobs, list.length) }, workspace);
  const failures = [];
  await pool(list, workers, async (m, dir) => {
    const theme = themes.THEMES.find((t) => t.name === m.theme);
    let line;
    try {
      write(dir, theme, [m]);
      const why = await suite(dir, theme, m.suite);
      line = why ? null : `${m.suite} no longer notices: ${m.selector} { ${m.prop} -> ${m.to ?? 'dropped'} }`;
    } catch (e) {
      line = `${e.message}; if the rule moved, re-point the entry in test/fixtures/mutants.json at it`;
    }
    for (const b of themes.BUILDS) fs.copyFileSync(path.join(ROOT, 'dist', sheet(theme, b)), path.join(dir, 'dist', sheet(theme, b)));
    if (line) failures.push(line);
    else console.log(`  still caught by ${m.suite}: ${m.selector} { ${m.prop} -> ${m.to ?? 'dropped'} }`);
  });
  // A suite that fails without a fault would catch anything.
  const pairs = [...new Map(list.map((m) => [`${m.theme}|${m.suite}`, m])).values()];
  await pool(pairs, workers, async (m, dir) => {
    const why = await suite(dir, themes.THEMES.find((t) => t.name === m.theme), m.suite);
    if (why) failures.push(`${m.suite} fails on the unchanged ${m.theme} stylesheet, so replaying it proves nothing: ${why}`);
  });
  failures.forEach((f) => console.error(`  ${f}`));
  console.log(`\n${list.length} known faults replayed, ${failures.length} failure(s)`);
  return failures.length ? 1 : 0;
}

async function main() {
  const jobs = Math.max(1, +opt('jobs', Math.min(3, os.cpus().length)));
  if (flag('replay')) return replay(jobs);
  const theme = themes.THEMES.find((t) => t.name === opt('theme', 'material'));
  if (!theme) throw new Error(`unknown theme; one of ${themes.THEMES.map((t) => t.name).join(', ')}`);
  const seed = opt('seed', new Date().toISOString().slice(0, 10));
  let partials = opt('only') ? opt('only').split(',') : null;
  if (opt('changed')) {
    partials = changedPartials(opt('changed'));
    if (!partials) { console.log(`no partial in src/ changed since ${opt('changed')}: nothing to mutate`); return 0; }
  }
  const all = every(theme);
  const mutants = sample(all, { count: +opt('count', 24), seed, partials });
  if (!mutants.length) throw new Error('no declaration matches: check --only');
  console.log(`${mutants.length} of ${all.length} possible faults in dist/${sheet(theme)}, seed ${seed}`);
  const workers = Array.from({ length: jobs }, workspace);
  const { out, dropped } = await hunt(theme, mutants, workers, { fast: flag('fast') });
  report(mutants, { theme: theme.name, seed, date: new Date().toISOString().slice(0, 10), suites: out, dropped });
  return 0;
}

module.exports = { every, plant, sample, key, faults };
if (require.main === module) {
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { cleanUp(); process.exit(130); });
  main().then((code) => { cleanUp(); process.exit(code); }, (e) => { cleanUp(); console.error(e.stack || e); process.exit(1); });
}
