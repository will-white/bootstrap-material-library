// Package surface: what a consumer reaches through `exports`, from a
// simulated install (a temporary node_modules/m3x linked to this checkout).
//
//   - every built theme resolves as m3x/<name>.css, m3x/<name>.min.css,
//     m3x/themes/<name> and their builds with the Bootstrap layer
//     (m3x/<name>.compat.css, m3x/themes/<name>/compat), to a file that exists;
//   - every file an export points at is in the published tarball (`files`);
//   - every documentation page (README.md, docs/*.md, docs/components/) is in
//     the tarball, so the README's links work inside node_modules;
//   - `@use "pkg:m3x/themes/<name>" with (...)` configures a theme through
//     Sass's Node package importer, as the README shows;
//   - the token exports carry the package version.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const sass = require('sass');
const { THEMES } = require('../scripts/build');
const { BUILDS, file } = require('../scripts/builds');
const { docFiles } = require('./lib/docs-files');

const ROOT = path.resolve(__dirname, '..');
const pkg = require('../package.json');

async function run() {
  const failures = [];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm3x-consumer-'));
  try {
    fs.mkdirSync(path.join(dir, 'node_modules'));
    fs.symlinkSync(ROOT, path.join(dir, 'node_modules', 'm3x'), 'dir');
    fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"consumer","private":true}\n');
    const resolve = (id) => require.resolve(id, { paths: [dir] });

    // npm pack runs the prepare script (a build when dist/ is stale) even with
    // --ignore-scripts, so its JSON can follow the build's output.
    const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const packed = new Set(JSON.parse(out.slice(out.search(/^\[/m)))[0].files.map((f) => f.path));
    for (const f of docFiles()) if (!packed.has(f)) failures.push(`${f} is documentation npm pack leaves out (package.json "files")`);
    const check = (id, sassToo) => {
      let file;
      try {
        file = resolve(id);
      } catch (e) {
        failures.push(`${id} does not resolve (${e.code})`);
        return;
      }
      const rel = path.relative(ROOT, fs.realpathSync(file)).split(path.sep).join('/');
      if (!fs.existsSync(file)) failures.push(`${id} resolves to missing ${rel}`);
      else if (!packed.has(rel)) failures.push(`${id} resolves to ${rel}, which npm pack leaves out`);
      if (sassToo) {
        const entry = path.join(ROOT, sassToo);
        if (!fs.existsSync(entry)) failures.push(`${id}: Sass entry ${sassToo} is missing`);
        else if (!packed.has(sassToo)) failures.push(`${id}: Sass entry ${sassToo} is left out of the tarball`);
      }
    };

    check('m3x');
    for (const [name, theme] of Object.entries(THEMES)) {
      if (!fs.existsSync(path.join(ROOT, 'dist', file(theme.out[0], 'core')))) continue;
      for (const out of theme.out) {
        for (const build of Object.keys(BUILDS)) for (const min of [false, true]) check(`m3x/${file(out, build, min)}`);
      }
      check(`m3x/themes/${name}`, `src/themes/${name}/index.scss`);
      check(`m3x/themes/${name}/compat`, `src/themes/${name}/compat.scss`);
      // "./themes/*/compat" must win over "./themes/*" (which would read it as
      // a theme called "<name>/compat").
      const compatFiles = theme.out.map((o) => path.join(ROOT, 'dist', file(o, 'bootstrap')));
      if (!compatFiles.includes(fs.realpathSync(resolve(`m3x/themes/${name}/compat`)))) failures.push(`m3x/themes/${name}/compat does not resolve to dist/${file(theme.out[0], 'bootstrap')}`);
      if (name !== 'material') {
        check(`m3x/${name}.tokens.json`);
        const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', `${name}.tokens.json`), 'utf8'));
        if (tokens.$extensions.m3x.version !== pkg.version) failures.push(`dist/${name}.tokens.json says ${tokens.$extensions.m3x.version}, package.json ${pkg.version}; run npm run build`);
      }
    }
    check('m3x/m3x.tokens.json');

    // One compile is enough to prove the importer path; Carbon is quick.
    const importer = new sass.NodePackageImporter(dir);
    try {
      const out = sass.compileString('@use "pkg:m3x/themes/carbon" with ($prefix: "acme");', { importers: [importer], silenceDeprecations: ['if-function'] }).css;
      if (!/\.acme-btn\b/.test(out)) failures.push('pkg:m3x/themes/carbon with ($prefix: "acme") emits no .acme-btn');
      if (/\.ui-btn\b/.test(out)) failures.push('pkg:m3x/themes/carbon with ($prefix: "acme") still emits .ui-btn');
      if (/--bs-|\.form-control\b/.test(out)) failures.push('pkg:m3x/themes/carbon carries the Bootstrap layer, which is /compat\'s');
      const compat = sass.compileString('@use "pkg:m3x/themes/carbon/compat" with ($prefix: "acme");', { importers: [importer], silenceDeprecations: ['if-function'] }).css;
      if (!/\.acme-btn\b/.test(compat) || !/--bs-/.test(compat) || !/\.form-control\b/.test(compat)) failures.push('pkg:m3x/themes/carbon/compat with ($prefix: "acme") is not a configured build with the Bootstrap layer');
      // Building only some components through the package (test/components.js
      // checks the selection itself).
      const button = sass.compileString('@use "pkg:m3x/themes/carbon" with ($components: ("button"));', { importers: [importer], silenceDeprecations: ['if-function'] }).css;
      if (!/\.ui-btn\b/.test(button) || /\.ui-slider\b|\.ui-chip\b/.test(button)) failures.push('pkg:m3x/themes/carbon with ($components: ("button")) is not a button-only build');
      if (button.length >= out.length / 2) failures.push(`pkg:m3x/themes/carbon with ($components: ("button")) is ${button.length} bytes, not much smaller than the full ${out.length}`);
    } catch (e) {
      failures.push(`pkg:m3x/themes/carbon: ${e.message.split('\n')[0]}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`package: ${failures.length ? `${failures.length} failure(s)` : 'OK'} (${Object.keys(THEMES).length} themes through exports, pkg: importer)`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
