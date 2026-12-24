// Component selection ($components, src/_catalog.scss): building only some
// components. For every built theme:
//
//   default      the build with no $components is byte-identical to
//                dist/<file> (and its core build to dist/<file>.core.css);
//   button only  ($components: ("button")) is much smaller than the full
//                build, carries the button's classes (and Bootstrap's .btn)
//                but no unrelated component's, opens with the same @layer
//                statement, and paints a page of buttons with the same
//                computed styles as the full build, in light and dark;
//   each alone   every catalog component builds on its own (with what it
//                depends on) without a Sass error, keeps the @layer
//                statement, and reads no custom property without a fallback
//                that the build does not declare (test/static.js deadVars).
//                Core builds in every theme, the strictest case (no --bs-*
//                declarations); with the Bootstrap layer in Neutral, whose
//                re-skin follows the selection;
//   unknown      a name the catalog does not have fails the build, and the
//                error lists the valid names.
//
// It also checks the catalog itself: one entry per src/components partial.
const fs = require('fs');
const path = require('path');
const sass = require('sass');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');
const { catalog, resolve } = require('./lib/catalog');
const { deadVars } = require('./static');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const entry = (theme, core) => (theme.name === 'material'
  ? (core ? 'src/themes/material/core' : 'src/index')
  : `src/themes/${theme.name}/${core ? 'core' : 'index'}`);

function build(theme, { components, core = false, style = 'expanded' } = {}) {
  const config = components ? ` with ($components: (${components.map((c) => `"${c}"`).join(', ')}${components.length === 1 ? ',' : ''}))` : '';
  return sass.compileString(`@use "${entry(theme, core)}"${config};`, {
    loadPaths: [ROOT],
    style,
    silenceDeprecations: ['if-function'],
  }).css;
}

// dist files end with a source-map comment the compiler does not write.
const dist = (file) => fs.readFileSync(path.join(DIST, file), 'utf8').replace(/\n*\/\*# sourceMappingURL=[^*]*\*\/\n*$/, '');
const order = (css) => (css.match(/@layer [\w-]+(, ?[\w-]+)+;/) || [''])[0];

function classNames(css) {
  return new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '').matchAll(/\.(-?[a-z_][\w-]*)/gi)].map((m) => m[1]));
}

// The paint fixture: every button the button component draws, with and
// without an icon, in every state that needs no interaction, and Bootstrap's.
const BUTTONS = `<!doctype html><html lang="en"><head><meta charset="utf-8"><!--HEAD--></head><body><main style="display:flex;flex-wrap:wrap;gap:8px;padding:16px">
<button class="m3-btn">Default</button>
<button class="m3-btn m3-btn--filled">Filled</button>
<button class="m3-btn m3-btn--tonal">Tonal</button>
<button class="m3-btn m3-btn--elevated">Elevated</button>
<button class="m3-btn m3-btn--outlined">Outlined</button>
<button class="m3-btn m3-btn--text">Text</button>
<button class="m3-btn m3-btn--filled m3-btn--xs">XS</button>
<button class="m3-btn m3-btn--filled m3-btn--small">Small</button>
<button class="m3-btn m3-btn--filled m3-btn--medium m3-btn--square">Medium square</button>
<button class="m3-btn m3-btn--filled m3-btn--large">Large</button>
<button class="m3-btn m3-btn--outlined m3-btn--xl">XL</button>
<button class="m3-btn m3-btn--filled"><span class="m3-icon">send</span>Send</button>
<button class="m3-btn m3-btn--tonal" aria-pressed="false">Italic</button>
<button class="m3-btn m3-btn--tonal" aria-pressed="true"><span class="m3-icon">star</span>Starred</button>
<button class="m3-btn m3-btn--outlined m3-btn--square m3-btn--medium" aria-pressed="true">Square selected</button>
<button class="m3-btn m3-btn--filled" disabled>Disabled</button>
<button class="m3-btn m3-btn--outlined" disabled>Disabled outlined</button>
<a class="m3-btn m3-btn--filled" href="#">Anchor</a>
<button class="btn btn-primary">BS primary</button>
<button class="btn btn-outline-secondary">BS outline</button>
<button class="btn btn-link">BS link</button>
<button class="btn btn-primary btn-lg">BS lg</button>
<input type="checkbox" class="btn-check" id="bc" checked><label class="btn btn-outline-primary" for="bc">BS check</label>
</main></body></html>`;

const PROPS = [
  'display', 'position', 'box-sizing', 'width', 'height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'border-top-width', 'border-bottom-width',
  'border-top-color', 'border-top-left-radius', 'background-color', 'background-image', 'color', 'opacity', 'box-shadow',
  'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'align-items', 'justify-content',
  'row-gap', 'column-gap', 'transition-property', 'transition-duration', 'cursor', 'font-variation-settings',
];
const PSEUDO = ['content', 'display', 'position', 'background-color', 'opacity', 'border-top-left-radius', 'inset', 'width', 'height'];

async function paint(browser, theme, full, small) {
  const failures = [];
  const page = themes.adapt(BUTTONS, theme);
  const server = await serve(ROOT, {
    '/full.css': full,
    '/small.css': small,
    '/full.html': page.replace('<!--HEAD-->', '<style>@import url("/full.css");</style>'),
    '/small.html': page.replace('<!--HEAD-->', '<style>@import url("/small.css");</style>'),
  });
  let compared = 0;
  try {
    for (const scheme of ['light', 'dark']) {
      const shots = {};
      for (const which of ['full', 'small']) {
        const tab = await browser.newPage({ viewport: { width: 1280, height: 600 }, reducedMotion: 'reduce', colorScheme: scheme });
        await tab.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
        await tab.goto(`http://127.0.0.1:${server.port}/${which}.html`, { waitUntil: 'load' });
        await settle(tab);
        shots[which] = await tab.evaluate(({ PROPS, PSEUDO }) => {
          const rows = [];
          let i = 0;
          for (const el of document.querySelectorAll('main, main *')) {
            const key = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}#${i++}`;
            const cs = getComputedStyle(el);
            rows.push([key, PROPS.map((p) => cs.getPropertyValue(p))]);
            for (const pseudo of ['::before', '::after']) {
              const ps = getComputedStyle(el, pseudo);
              rows.push([`${key}${pseudo}`, PSEUDO.map((p) => ps.getPropertyValue(p))]);
            }
          }
          return rows;
        }, { PROPS, PSEUDO });
        await tab.close();
      }
      const before = new Map(shots.full);
      const diffs = [];
      for (const [key, values] of shots.small) {
        const props = key.includes('::') ? PSEUDO : PROPS;
        const was = before.get(key);
        for (let p = 0; p < props.length; p++) if (was[p] !== values[p]) diffs.push(`${key} ${props[p]}: ${was[p]} -> ${values[p]}`);
      }
      compared = shots.small.length / 3;
      if (compared < 20) failures.push(`${theme.name} ${scheme}: only ${compared} elements compared; the page may not have rendered`);
      if (diffs.length) {
        failures.push(`${theme.name} button-only ${scheme}: ${diffs.length} computed value(s) differ from ${theme.file}`);
        for (const d of diffs.slice(0, 8)) failures.push(`    ${d}`);
        if (diffs.length > 8) failures.push(`    ... and ${diffs.length - 8} more`);
      }
    }
  } finally {
    server.close();
  }
  return { failures, compared };
}

async function run() {
  const failures = [];
  const list = themes.built();
  if (!list.length) return ['no theme in dist/: run npm run build'];

  // The catalog: one entry per component partial, every dependency known.
  const names = catalog().map((c) => c.name);
  const partials = fs.readdirSync(path.join(ROOT, 'src/components')).filter((f) => /^_.+\.scss$/.test(f)).map((f) => f.slice(1, -5));
  for (const p of partials) if (!names.includes(p)) failures.push(`src/components/_${p}.scss is not in the catalog (src/_catalog.scss)`);
  for (const n of names) if (!partials.includes(n)) failures.push(`catalog component "${n}" has no src/components/_${n}.scss`);
  for (const { name, deps } of catalog()) for (const d of deps) if (!names.includes(d)) failures.push(`catalog: "${name}" depends on unknown "${d}"`);

  const report = [];
  const browser = await launch();
  try {
    for (const theme of list) {
      const p = theme.prefix;
      const coreFile = theme.file.replace(/\.css$/, '.core.css');
      const full = dist(theme.file);
      const layers = order(full);

      // 1. Default selection: byte-identical to dist.
      if (build(theme) !== full) failures.push(`${theme.name}: the default build differs from dist/${theme.file} (run npm run build if src changed)`);
      if (fs.existsSync(path.join(DIST, coreFile)) && build(theme, { core: true }) !== dist(coreFile)) failures.push(`${theme.name}: the default core build differs from dist/${coreFile}`);

      // 2. Button only.
      const small = build(theme, { components: ['button'] });
      const smallMin = build(theme, { components: ['button'], style: 'compressed' }).length;
      const fullMin = fs.statSync(path.join(DIST, theme.file.replace(/\.css$/, '.min.css'))).size;
      if (smallMin > fullMin * 0.6) failures.push(`${theme.name}: the button-only build is ${smallMin} bytes minified, not much smaller than ${theme.file}'s ${fullMin}`);
      if (order(small) !== layers) failures.push(`${theme.name}: the button-only build's layer statement "${order(small)}" differs from "${layers}"`);
      const classes = classNames(small);
      for (const c of [`${p}-btn`, `${p}-icon`, 'btn', 'btn-primary', 'btn-check']) if (!classes.has(c)) failures.push(`${theme.name}: the button-only build has no .${c}`);
      for (const c of [`${p}-slider`, `${p}-chip`, `${p}-card`, `${p}-dialog`, `${p}-menu`, `${p}-field`, `${p}-tabs`, `${p}-icon-btn`, 'form-range', 'modal', 'dropdown-menu', 'card', 'nav-link']) {
        if (classes.has(c)) failures.push(`${theme.name}: the button-only build carries .${c}, which belongs to another component`);
      }
      const painted = await paint(browser, theme, full, small);
      failures.push(...painted.failures);

      // 3. Every component alone, without the Bootstrap layer; and with it
      //    in Neutral.
      let alone = 0;
      for (const name of names) {
        for (const core of theme.name === 'neutral' ? [true, false] : [true]) {
          const label = `${theme.name}${core ? ' core' : ''} with only "${name}"`;
          let css;
          try {
            css = build(theme, { components: [name], core });
          } catch (e) {
            failures.push(`${label}: ${e.message.split('\n')[0]}`);
            continue;
          }
          alone++;
          if (order(css) !== layers) failures.push(`${label}: layer statement "${order(css)}" differs from "${layers}"`);
          const dead = [...deadVars(css)];
          if (dead.length) failures.push(`${label} (${resolve([name]).join(', ')}): var() without a fallback of undeclared ${dead.slice(0, 4).join(', ')}${dead.length > 4 ? ` and ${dead.length - 4} more` : ''}`);
        }
      }

      // 4. An unknown name fails, listing the valid ones.
      try {
        build(theme, { components: ['button', 'no-such-component'], core: true });
        failures.push(`${theme.name}: $components with an unknown name builds`);
      } catch (e) {
        if (!/unknown component "no-such-component"/.test(e.message) || !e.message.includes(names.join(', '))) failures.push(`${theme.name}: the unknown-name error does not name it and list the valid names: ${e.message.split('\n')[0]}`);
      }

      report.push(`${theme.name} button-only ${Math.round(smallMin / 1024)} KB of ${Math.round(fullMin / 1024)} KB, ${painted.compared} elements, ${alone} single builds`);
    }
  } finally {
    await browser.close();
  }
  console.log(`[components] ${names.length} components; ${report.join('; ')}: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
