// Assembles the theme demo as a self-contained static site in site/:
//
//   site/index.html     demo/themes.html
//   site/catalog.html   demo/catalog.html (the demo reads its sections)
//   site/bootstrap.html demo/index.html, both vocabularies on one page
//   site/examples/      demo/examples/, whole pages
//   site/css/<file>     each theme's minified stylesheet
//
// The demo in demo/ loads ../dist/*.css; the site has no dist/, so those
// paths are rewritten to css/, and links to demo/index.html to its new name. Build the themes first (npm run build).
//
//   node scripts/pages.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'site');
const FILES = ['m3x', 'm3x.compat', 'neutral', 'apple', 'fluent', 'bootstrap', 'carbon'];

// A hosted copy says what it is, for search and link previews.
const SEARCH = '<meta name="claude:search" content="A live demo of m3x, a zero-JavaScript CSS component library, rendered in six themes: Material, Neutral, Apple, Fluent 2, Bootstrap and Carbon. Switch the theme, light or dark scheme, contrast and density to restyle the same buttons, cards, navigation, selection controls and form fields. The non-Material themes are unofficial approximations.">';

function rewrite(html) {
  return html.replace(/\.\.\/dist\/([\w.-]+)\.css/g, (m, name) => {
    if (!FILES.includes(name)) throw new Error(`unknown stylesheet ${m}`);
    return `css/${name}.css`;
  }).replace(/href="index\.html"/g, 'href="bootstrap.html"');
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'css'), { recursive: true });

for (const name of FILES) {
  const src = path.join(ROOT, 'dist', `${name}.min.css`);
  if (!fs.existsSync(src)) throw new Error(`${src} is missing: run npm run build first`);
  // The source map comment points at a file the site does not ship.
  const css = fs.readFileSync(src, 'utf8').replace(/\/\*# sourceMappingURL=[^*]*\*\/\s*$/, '');
  fs.writeFileSync(path.join(OUT, 'css', `${name}.css`), css);
}

const index = rewrite(fs.readFileSync(path.join(ROOT, 'demo/themes.html'), 'utf8'))
  // The local-checkout hint means nothing on a hosted copy.
  .replace(/ Serve the repository over HTTP to load them\./, '')
  .replace(/(<title>[^<]*<\/title>)/, `$1\n  ${SEARCH}\n  <link rel="icon" href="data:,">`);
fs.writeFileSync(path.join(OUT, 'index.html'), index);
const EXAMPLES = fs.readdirSync(path.join(ROOT, 'demo/examples')).filter((f) => f.endsWith('.html')).map((f) => `examples/${f}`);
fs.mkdirSync(path.join(OUT, 'examples'));
const PAGES = { 'catalog.html': 'catalog.html', 'bootstrap.html': 'index.html', ...Object.fromEntries(EXAMPLES.map((f) => [f, f])) };
for (const [to, from] of Object.entries(PAGES)) fs.writeFileSync(path.join(OUT, to), rewrite(fs.readFileSync(path.join(ROOT, 'demo', from), 'utf8')));

const size = (f) => fs.statSync(path.join(OUT, f)).size;
const files = ['index.html', ...Object.keys(PAGES), ...FILES.map((n) => `css/${n}.css`)];
console.log(`site/: ${files.length} files, ${Math.round(files.reduce((a, f) => a + size(f), 0) / 1024)} KB`);
