// The public surface against the last release: every class, custom property
// and Sass option, function and mixin that release shipped is still there.
// Names only; test/visual.js and test/equivalence.js watch what they draw.
//
//   removed   a name in test/fixtures/api.json (recorded at a release) that
//             the build no longer has fails, unless package.json has moved
//             to a new major version
//   recorded  the record is of this package version: the release commit runs
//             `npm run api:record`, which refuses a removal the same way
//
// Read from the full build of each theme and, with the core builds, from
// what a class or property is called, not from where it is used.
const fs = require('fs');
const path = require('path');
const sass = require('sass');
const { THEMES } = require('../scripts/build');
const { file } = require('../scripts/builds');

const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(__dirname, 'fixtures/api.json');
const version = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const major = (v) => +v.split('.')[0];

function names(file) {
  const css = fs.readFileSync(path.join(ROOT, 'dist', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, '');
  return {
    classes: [...new Set([...css.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]))].sort(),
    // --_x is private by the library's convention, bar the chart readouts.
    properties: [...new Set([...css.matchAll(/--[a-zA-Z_][\w-]*/g)].map((m) => m[0]))].filter((p) => !/^--_(?!chart-)/.test(p)).sort(),
  };
}

function sassApi(entry) {
  const css = sass.compileString(
    `@use "sass:meta"; @use "sass:map"; @use "${entry}" as m;
     api { v: map.keys(meta.module-variables("m")); f: map.keys(meta.module-functions("m")); }`,
    { loadPaths: [path.join(ROOT, 'src')], silenceDeprecations: ['if-function'], logger: sass.Logger.silent },
  ).css;
  const list = (k) => (new RegExp(`^api \\{[\\s\\S]*?^\\s*${k}: ([^;]*);`, 'm').exec(css)?.[1] || '').split(/,\s*/).map((s) => s.replace(/"/g, '')).filter(Boolean).sort();
  return { variables: list('v'), functions: list('f') };
}

// Sass cannot list a module's mixins: read them, public ones, from the files
// src/index.scss forwards.
function mixins() {
  const index = fs.readFileSync(path.join(ROOT, 'src/index.scss'), 'utf8');
  return [...index.matchAll(/@forward "([\w/-]+)"(?: as ([\w-]+)\*)?(?: hide ([^;]+))?;/g)].flatMap(([, file, prefix = '', hide = '']) => {
    const hidden = new Set(hide.split(/,\s*/));
    const f = path.join(ROOT, 'src', `${file.replace(/([\w-]+)$/, '_$1')}.scss`);
    if (!fs.existsSync(f)) return [];
    return [...fs.readFileSync(f, 'utf8').matchAll(/^@mixin ([a-z][\w-]*)/gm)].filter((m) => !hidden.has(m[1])).map((m) => prefix + m[1]);
  }).sort();
}

function capture() {
  const out = { version: version(), themes: {}, sass: { ...sassApi('index'), mixins: mixins() } };
  for (const theme of Object.values(THEMES)) for (const build of ['bootstrap', 'core']) { const f = file(theme.out[0], build); out.themes[f.replace(/\.css$/, '')] = names(f); }
  return out;
}

// On disk, one line per name with the builds that have it as a bit mask:
// most names are in most of the twelve stylesheets.
function pack(api) {
  const builds = Object.keys(api.themes);
  const kind = (k) => {
    const mask = {};
    builds.forEach((b, i) => { for (const n of api.themes[b][k]) mask[n] = (mask[n] || 0) | (1 << i); });
    return Object.fromEntries(Object.keys(mask).sort().map((n) => [n, mask[n]]));
  };
  return { version: api.version, builds, classes: kind('classes'), properties: kind('properties'), sass: api.sass };
}
function unpack(p) {
  const pick = (k, i) => Object.keys(p[k]).filter((n) => p[k][n] & (1 << i));
  return { version: p.version, sass: p.sass, themes: Object.fromEntries(p.builds.map((b, i) => [b, { classes: pick('classes', i), properties: pick('properties', i) }])) };
}

function removed(was, now) {
  const gone = [];
  const compare = (at, a, b) => {
    for (const kind of Object.keys(a)) {
      const have = new Set(b?.[kind]);
      for (const n of a[kind]) if (!have.has(n)) gone.push(`${at} ${kind}: ${n}`);
    }
  };
  for (const t of Object.keys(was.themes)) compare(`${t}.css`, was.themes[t], now.themes[t]);
  compare('Sass', was.sass, now.sass);
  return gone;
}

async function run() {
  if (!fs.existsSync(FILE)) return ['no API recorded: npm run api:record'];
  const was = unpack(JSON.parse(fs.readFileSync(FILE, 'utf8')));
  const now = capture();
  const failures = [];
  if (now.sass.variables.length < 10 || now.sass.mixins.length < 20) failures.push(`read only ${now.sass.variables.length} Sass options and ${now.sass.mixins.length} mixins: the comparison would be vacuous`);
  const gone = removed(was, now);
  if (gone.length && major(now.version) <= major(was.version)) {
    failures.push(`${gone.length} public name(s) of ${was.version} are gone; keep them (deprecated) or release a new major version`, ...gone.slice(0, 40).map((g) => `    ${g}`));
  }
  if (now.version !== was.version) failures.push(`package.json is ${now.version}, the API record ${was.version}: run npm run api:record in the release commit`);
  const count = (a) => Object.values(a.themes).reduce((n, t) => n + t.classes.length + t.properties.length, 0);
  console.log(`[api] ${count(was)} CSS names and ${Object.values(was.sass).flat().length} Sass names of ${was.version}: ${gone.length ? `${gone.length} gone` : 'all still there'}, ${removed(now, was).length} new`);
  return failures;
}

function record() {
  const now = capture();
  if (fs.existsSync(FILE)) {
    const was = unpack(JSON.parse(fs.readFileSync(FILE, 'utf8')));
    const gone = removed(was, now);
    if (gone.length && major(now.version) <= major(was.version)) {
      console.error(`refused: ${gone.length} name(s) of ${was.version} are gone without a new major version:\n  ${gone.slice(0, 40).join('\n  ')}`);
      process.exit(1);
    }
  }
  fs.writeFileSync(FILE, `${JSON.stringify(pack(now), null, 0).replace(/,"/g, ',\n"')}\n`);
  console.log(`recorded the API of ${now.version} -> test/fixtures/api.json (${Math.round(fs.statSync(FILE).size / 1024)} KB)`);
}

module.exports = { run, record };
if (require.main === module) {
  if (process.argv.includes('--record')) record();
  else run().then((f) => { f.forEach((x) => console.log(`  ${x}`)); process.exit(f.length ? 1 : 0); });
}
