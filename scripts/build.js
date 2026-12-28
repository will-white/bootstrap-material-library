// Builds the themes: `npm run build` builds all of them, `npm run build --
// apple` (or `node scripts/build.js apple fluent`) only the ones named.
//
//   material  src/index.scss                -> dist/m3x.css (+ dist/material.css)
//   <name>    src/themes/<name>/index.scss  -> dist/<name>.css
//
// and, from src/themes/<name>/core.scss, a core build without the Bootstrap
// layer: dist/<name>.core.css (Material's as dist/m3x.core.css and
// dist/material.core.css).
//
// Each theme gets an expanded and a minified file, both with source maps
// and both passed through scripts/optimize.js (which regroups Sass's output
// without changing what it does, and keeps the two files the same
// stylesheet), and a W3C design-token export (dist/<name>.tokens.json;
// Material's is dist/m3x.tokens.json). The Material build also regenerates
// the shape library first, since it is the one theme that ships it.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawn } = require('child_process');
const sass = require('sass');
const { optimize } = require('./optimize');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const THEMES = {
  material: { entry: 'src/index.scss', out: ['m3x', 'material'] },
  neutral: { entry: 'src/themes/neutral/index.scss', out: ['neutral'] },
  apple: { entry: 'src/themes/apple/index.scss', out: ['apple'] },
  bootstrap: { entry: 'src/themes/bootstrap/index.scss', out: ['bootstrap'] },
  carbon: { entry: 'src/themes/carbon/index.scss', out: ['carbon'] },
  fluent: { entry: 'src/themes/fluent/index.scss', out: ['fluent'] },
};

function compile(entry, style) {
  return sass.compile(path.join(ROOT, entry), {
    style,
    sourceMap: true,
    sourceMapIncludeSources: false,
    silenceDeprecations: ['if-function'],
  });
}

// Sass's expanded and compressed output of one entry, through the
// optimizer: { css, min } (and their source maps, with `maps`).
function finish(expanded, compressed, maps = false) {
  const out = optimize(
    { css: compressed.css, map: maps ? compressed.sourceMap : null },
    { css: expanded.css, map: maps ? expanded.sourceMap : null },
    { from: path.join(DIST, 'input.css'), to: path.join(DIST, 'output.css') },
  );
  return { css: out.expanded.css, min: out.min.css, maps: [out.expanded.map, out.min.map], stats: out.stats };
}

function write(name, css, map, min) {
  const file = `${name}${min ? '.min' : ''}.css`;
  map.sources = map.sources.map((s) => path.relative(DIST, s.startsWith('file://') ? new URL(s).pathname : path.resolve(DIST, s)));
  map.file = file;
  fs.writeFileSync(path.join(DIST, file), `${css}\n\n/*# sourceMappingURL=${file}.map */\n`);
  fs.writeFileSync(path.join(DIST, `${file}.map`), JSON.stringify(map));
}

// A theme's unoptimized outputs (npm run watch) leave this marker, so that
// --stale, which npm runs before a test and before packing, rebuilds them.
const fastMarker = (name) => path.join(DIST, `.${name}.fast`);

// With `fast`, Sass's output is written as it is: the same rules, not
// regrouped, in a little over half the time.
function build(name, { fast = false } = {}) {
  const theme = THEMES[name];
  if (!theme) throw new Error(`unknown theme "${name}"; one of ${Object.keys(THEMES).join(', ')}`);
  if (name === 'material') execFileSync('node', [path.join(__dirname, 'shapes.js')], { stdio: 'inherit' });
  const t0 = Date.now();
  const kb = (n) => `${Math.round(n / 1024)} KB`;
  const sizes = [];
  if (fast) fs.writeFileSync(fastMarker(name), '');
  for (const [entry, suffix] of [[theme.entry, ''], [`src/themes/${name}/core.scss`, '.core']]) {
    const expanded = compile(entry, 'expanded');
    const compressed = compile(entry, 'compressed');
    const built = fast
      ? { css: expanded.css, min: compressed.css, maps: [expanded.sourceMap, compressed.sourceMap] }
      : finish(expanded, compressed, true);
    for (const out of theme.out) {
      write(`${out}${suffix}`, built.css, structuredClone(built.maps[0]), false);
      write(`${out}${suffix}`, built.min, structuredClone(built.maps[1]), true);
    }
    sizes.push(kb(built.min.length));
  }
  execFileSync('node', [path.join(__dirname, 'tokens.js'), name], { stdio: 'inherit' });
  if (!fast) fs.rmSync(fastMarker(name), { force: true });
  console.log(`${name}: ${fast ? 'unoptimized ' : ''}${theme.out.map((o) => `dist/${o}.css`).join(', ')} (${sizes[0]} min; core ${sizes[1]}) in ${Date.now() - t0}ms`);
}

// Builds several themes, each in a process of its own, as many at a time as
// there are processors. Resolves with the names that failed.
async function buildAll(names, { fast = false } = {}) {
  const queue = [...names];
  const failed = [];
  const worker = async () => {
    while (queue.length) {
      const name = queue.shift();
      const args = [__filename, name, ...(fast ? ['--fast'] : [])];
      const code = await new Promise((resolve) => spawn(process.execPath, args, { stdio: 'inherit' }).on('close', resolve));
      if (code !== 0) failed.push(name);
    }
  };
  await Promise.all(Array.from({ length: Math.min(names.length, os.cpus().length) }, worker));
  return failed;
}

// Newest modification time of the build's inputs: the Sass sources, the
// build scripts (the optimizer among them) and package.json (the token
// exports carry its version).
function newestInput() {
  let newest = 0;
  const walk = (p) => {
    const st = fs.statSync(p);
    if (st.isDirectory()) for (const f of fs.readdirSync(p)) walk(path.join(p, f));
    else if (!p.endsWith('_shape-library.scss')) newest = Math.max(newest, st.mtimeMs);
  };
  for (const p of ['src', 'scripts/build.js', 'scripts/optimize.js', 'scripts/tokens.js', 'scripts/shapes.js', 'package.json']) walk(path.join(ROOT, p));
  return newest;
}

// A theme is stale when any of its outputs is missing, unoptimized or older
// than an input.
function stale(name) {
  if (fs.existsSync(fastMarker(name))) return true;
  const outs = [];
  for (const out of THEMES[name].out) for (const s of ['', '.min', '.core', '.core.min']) outs.push(`${out}${s}.css`);
  outs.push(`${name === 'material' ? 'm3x' : name}.tokens.json`);
  const input = newestInput();
  return outs.some((f) => {
    try {
      return fs.statSync(path.join(DIST, f)).mtimeMs < input;
    } catch {
      return true;
    }
  });
}

// node scripts/build.js [theme ...]   build the named themes (default: all)
// node scripts/build.js --stale       build only themes whose dist/ outputs
//                                     are missing or older than a source
//                                     (npm's prepare and pretest use this)
// node scripts/build.js --fast ...    skip the optimizer (npm run watch)
if (require.main === module) {
  fs.mkdirSync(DIST, { recursive: true });
  const names = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  let list = names.length ? names : Object.keys(THEMES);
  if (process.argv.includes('--stale')) list = list.filter(stale);
  for (const name of list) if (!THEMES[name]) throw new Error(`unknown theme "${name}"; one of ${Object.keys(THEMES).join(', ')}`);
  const fast = process.argv.includes('--fast');
  if (list.length === 1) build(list[0], { fast });
  else buildAll(list, { fast }).then((failed) => {
    if (!failed.length) return;
    console.error(`not built: ${failed.join(', ')}`);
    process.exitCode = 1;
  });
}

module.exports = { THEMES, compile, finish, build, buildAll };
