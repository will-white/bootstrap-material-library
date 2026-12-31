// Independence: native never depends on the Bootstrap layer.
//
// src/compat/ is a way out of Bootstrap. It may use the library's mixins and
// roles; the library may not use it, or a native class stops working the day
// the layer goes. No browser:
//
//   sources     no partial in src/components, src/utilities or src/base, nor
//               src/_mixins.scss and the other shared ones, loads a file
//               from src/compat/ or names a --bs-* property. No exceptions;
//   couplings   ... nor any other name of Bootstrap's: [data-bs-theme], a
//               `bootstrap-*` token or mixin, the $enable-bootstrap-* flags;
//   core        no core build declares or reads a --bs-* property;
//   prefix      every class a core build styles carries the theme's prefix.
//
// The couplings and unprefixed classes that are left are gaps in
// test/ledger/independence.json, each with its native equivalent; the list
// ends empty. Take one out of the library, then
// `node test/independence.js --prune`.
const fs = require('fs');
const path = require('path');
const ledger = require('./lib/ledger');
const themes = require('./lib/themes');
const { classNames } = require('./lib/native');

const { ROOT } = themes;
// src/_build.scss, which puts the two together, and the configuration it
// reads are the only files outside the layer that know it.
const DIRS = ['src/components', 'src/utilities', 'src/base'];
const FILES = ['src/_mixins.scss', 'src/_functions.scss', 'src/_catalog.scss', 'src/_selection.scss'];

function sources() {
  const out = [];
  const walk = (p) => {
    if (fs.statSync(path.join(ROOT, p)).isDirectory()) for (const f of fs.readdirSync(path.join(ROOT, p)).sort()) walk(`${p}/${f}`);
    else if (p.endsWith('.scss')) out.push(p);
  };
  [...DIRS, ...FILES].forEach(walk);
  return out;
}

// Comments may explain the layer; code may not name it.
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

// What a partial's text does that is never allowed, and the names of
// Bootstrap's it uses.
function read(text) {
  const src = code(text);
  const never = [];
  for (const m of src.matchAll(/(?:@use|@forward|@import|load-css\()\s*["']([^"']+)["']/g)) if (/(^|\/)compat(\/|$)|(^|\/)_?bootstrap/.test(m[1])) never.push(`loads "${m[1]}"`);
  for (const n of new Set(src.match(/--bs-[\w-]*/g))) never.push(`names ${n}`);
  const names = new Set([...src.matchAll(/\[data-bs-[\w-]+|\$?[\w-]*bootstrap[\w-]*/g)].map((m) => m[0].replace('[', '')));
  return { never, names: [...names].filter((n) => !never.some((x) => x.includes(n))) };
}

async function find() {
  const findings = new Map();
  const never = [];
  const files = sources();
  for (const f of files) {
    const r = read(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    for (const n of r.never) never.push(`${f} ${n}: native may not depend on the Bootstrap layer`);
    for (const n of r.names) findings.set(`${f}: ${n}`, `${f} names Bootstrap's ${n}`);
  }
  const built = themes.built();
  for (const theme of built) {
    const css = themes.css(theme);
    const bs = [...new Set(css.replace(/\/\*[\s\S]*?\*\//g, '').match(/--bs-[\w-]+/g))];
    if (bs.length) never.push(`dist/${theme.file}: ${bs.length} --bs-* propert(ies) in a core build, e.g. ${bs.slice(0, 3).join(', ')}`);
    if (/\[data-bs-/.test(css)) findings.set('core builds: data-bs-theme', 'a core build has [data-bs-*] selectors');
    for (const c of classNames(css)) if (!c.startsWith(`${theme.prefix}-`)) findings.set(`.${c}`, `a core build styles .${c}, which has no prefix`);
  }
  if (files.length < 40) never.push(`only ${files.length} partials read: the reader is broken`);
  if (!built.length) never.push('no core build in dist/: run npm run build');
  return { findings, never, counts: { files: files.length, builds: built.length } };
}

async function run() {
  const { findings, never, counts } = await find();
  // A class only some themes style may be missing from a narrowed run.
  const all = counts.builds === themes.THEMES.length;
  const failures = [...never, ...ledger.reconcile('independence', findings, (key) => all || !key.startsWith('.'))];
  console.log(`[independence] ${counts.files} native partials, ${counts.builds} core builds: nothing from src/compat, no --bs-*; ${ledger.summary('independence')}: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run, read };
if (require.main === module) ledger.main('independence', { run, find });
