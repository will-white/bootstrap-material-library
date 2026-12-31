// Theme checklist (no browser): every theme is complete wherever a theme has
// to be named, and the new-theme scaffold compiles.
//
//   registered   the directories in src/themes are exactly the themes in
//                scripts/build.js and test/lib/themes.js
//   entries      each has index.scss and compat.scss, and its builds are in
//                dist/ (the core build, the one with the Bootstrap layer,
//                both minified, tokens)
//   sourced      _theme.scss names its Sources
//   unofficial   a theme marked unofficial says UNOFFICIAL in _theme.scss,
//                and its demo option and README entry say so too
//   documented   the demo has its option and THEMES entry; the README names
//                dist/<file>; docs/motion.md names the theme; light and dark
//                screenshots exist
//   scaffold     scripts/new-theme.js writes a theme that compiles to a
//                complete stylesheet with Neutral's values
const fs = require('fs');
const path = require('path');
const sass = require('sass');
const themes = require('./lib/themes');
const build = require('../scripts/build');
const { file } = require('../scripts/builds');
const { scaffold } = require('../scripts/new-theme');

const ROOT = themes.ROOT;
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(ROOT, p));

function same(a, b) {
  return a.length === b.length && a.every((x) => b.includes(x));
}

function scaffoldCompiles(failures) {
  const name = `zz-scaffold-${process.pid}`;
  const dir = path.join(ROOT, 'src/themes', name);
  try {
    scaffold(name, 'Scaffold');
    const css = sass.compile(path.join(dir, 'index.scss'), { silenceDeprecations: ['if-function'] }).css;
    const compat = sass.compile(path.join(dir, 'compat.scss'), { silenceDeprecations: ['if-function'] }).css;
    const want = ['--ui-color-accent:', '.ui-btn', '@layer'];
    for (const w of want) if (!css.includes(w)) failures.push(`scaffold: the new theme's build has no ${w}`);
    for (const w of [...want, '.btn', '--bs-']) if (!compat.includes(w)) failures.push(`scaffold: the new theme's build with the Bootstrap layer has no ${w}`);
    if (css.includes('--bs-')) failures.push('scaffold: the new theme\'s core build carries --bs-* variables');
    try {
      scaffold(name, 'Scaffold');
      failures.push('scaffold: overwrote an existing theme');
    } catch {}
  } catch (e) {
    failures.push(`scaffold: ${e.message.split('\n')[0]}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function run() {
  const failures = [];
  const dirs = fs
    .readdirSync(path.join(ROOT, 'src/themes'), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  const listed = themes.THEMES.map((t) => t.name);
  if (!same(dirs, Object.keys(build.THEMES))) failures.push(`src/themes has ${dirs.join(', ')}; scripts/build.js builds ${Object.keys(build.THEMES).join(', ')}`);
  if (!same(dirs, listed)) failures.push(`src/themes has ${dirs.join(', ')}; test/lib/themes.js tests ${listed.join(', ')}`);

  const demo = read('demo/themes.html');
  const readme = read('README.md');
  const motion = read('docs/motion.md');
  for (const t of themes.THEMES) {
    const src = `src/themes/${t.name}`;
    for (const f of ['index.scss', 'compat.scss', '_theme.scss', '_select.scss']) if (!exists(`${src}/${f}`)) failures.push(`${t.name}: no ${src}/${f}`);
    for (const f of [...themes.BUILDS.flatMap((b) => [file(t.out, b), file(t.out, b, true)]), `${t.out}.tokens.json`]) {
      if (!exists(`dist/${f}`)) failures.push(`${t.name}: no dist/${f} (npm run build -- ${t.name})`);
    }
    if (!t.title) failures.push(`${t.name}: no title in test/lib/themes.js`);
    if (exists(`${src}/_theme.scss`)) {
      const head = read(`${src}/_theme.scss`).split('\n').filter((l) => l.startsWith('//')).join('\n');
      if (!/^\/\/ Sources\b/m.test(head) || /Sources: TODO/.test(head)) failures.push(`${t.name}: _theme.scss names no Sources`);
      if (/TODO/.test(head)) failures.push(`${t.name}: _theme.scss header still has a TODO`);
      if (t.unofficial && !/UNOFFICIAL/.test(head)) failures.push(`${t.name}: unofficial, but _theme.scss does not say UNOFFICIAL`);
    }
    const option = demo.match(new RegExp(`<option value="${t.name}">([^<]*)</option>`));
    if (!option) failures.push(`${t.name}: no <option value="${t.name}"> in demo/themes.html`);
    else if (t.unofficial && !/\(unofficial\)/.test(option[1])) failures.push(`${t.name}: the demo option "${option[1]}" does not say (unofficial)`);
    else if (!t.unofficial && /unofficial/i.test(option[1])) failures.push(`${t.name}: the demo option calls an official theme unofficial`);
    if (!new RegExp(`^\\s*${t.name}: \\{ css: "\\.\\./dist/${file(t.out, 'core').replace(/\./g, '\\.')}"`, 'm').test(demo)) failures.push(`${t.name}: no ${t.name} entry for dist/${file(t.out, 'core')} in the demo's THEMES`);
    if (!readme.includes(`dist/${file(t.out, 'core')}`)) failures.push(`${t.name}: README.md does not name dist/${file(t.out, 'core')}`);
    if (t.title && t.unofficial && !new RegExp(`The [^.]*\\b${t.title}\\b[^.]*\\*\\*unofficial\\*\\*`).test(readme)) failures.push(`${t.name}: README.md does not list ${t.title} among the unofficial themes`);
    if (t.title && !motion.includes(t.title)) failures.push(`${t.name}: docs/motion.md does not mention ${t.title}`);
    for (const scheme of ['light', 'dark']) if (!exists(`docs/screenshots/${t.name}-${scheme}.png`)) failures.push(`${t.name}: no docs/screenshots/${t.name}-${scheme}.png (node scripts/screenshots.js)`);
  }

  scaffoldCompiles(failures);
  console.log(`checklist: ${themes.THEMES.length} themes, scaffold${failures.length ? `: ${failures.length} failure(s)` : ' ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => (f.length ? (console.error(f.join('\n')), process.exit(1)) : null));
