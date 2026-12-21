// Core builds (dist/<theme>.core.css, src/themes/<name>/core.scss): each theme
// without its Bootstrap layer.
//
//   bootstrap-free  no --bs-* property, and no class name stock Bootstrap 5.3
//                   defines, apart from the state classes the library's own
//                   components read (.active, .disabled, validation states);
//   smaller         the core build is smaller than the full one;
//   same layers     the same @layer order statement opens both builds;
//   same paint      every element of the one-of-everything fixture that is
//                   drawn by the library's own classes, with no Bootstrap
//                   markup around it or inside it, computes the same styles
//                   in the core build as in the full build, in light and
//                   dark. (A toolbar holding a .btn is laid out around that
//                   .btn, which core no longer draws, so it is not compared;
//                   a flex spacer beside one is compared on everything but
//                   its width and height, which its siblings decide.)
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

// Class names Bootstrap defines that the library's own components use for
// their own state, so a core build legitimately carries them.
const STATE = new Set(['active', 'disabled', 'show', 'is-valid', 'is-invalid', 'was-validated']);

// Differences that are the point of a core build, with the reason.
const EXPECTED = [
  // A motion pattern, not a paint: the class sets no colour, so a link
  // carrying it takes its colour from Bootstrap's reboot parity for classed
  // elements in the full build, and from the page (here the UA) in core.
  [/^a\.\w+-container-transform#/, /^(color|border-top-color)$/],
];

const PROPS = [
  'display', 'position', 'box-sizing', 'width', 'height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'border-top-width', 'border-bottom-width',
  'border-top-color', 'border-top-left-radius', 'background-color', 'background-image', 'color', 'opacity', 'box-shadow',
  'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'align-items', 'justify-content',
  'row-gap', 'column-gap', 'transition-property', 'transition-duration', 'clip-path', 'mask-image', 'cursor',
];

const OPEN = `<script>addEventListener('DOMContentLoaded',()=>{for(const p of document.querySelectorAll('[popover]')){try{p.showPopover()}catch{}}for(const d of document.querySelectorAll('dialog[data-modal]')){try{d.showModal()}catch{}}})<\/script>`;

function classNames(css) {
  return new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '').matchAll(/\.(-?[a-z_][\w-]*)/gi)].map((m) => m[1]));
}

async function run() {
  const failures = [];
  const stock = classNames(fs.readFileSync(require.resolve('bootstrap/dist/css/bootstrap.css'), 'utf8'));
  const list = themes.built().filter((t) => fs.existsSync(path.join(DIST, t.file.replace(/\.css$/, '.core.css'))));
  if (!list.length) return ['no core build in dist/: run npm run build'];

  const fixture = fs.readFileSync(path.join(ROOT, 'test/fixtures/sink.html'), 'utf8');
  const browser = await launch();
  const report = [];
  try {
    for (const theme of list) {
      const full = themes.css(theme);
      const coreFile = theme.file.replace(/\.css$/, '.core.css');
      const core = fs.readFileSync(path.join(DIST, coreFile), 'utf8');

      const bs = [...new Set(core.match(/--bs-[\w-]+/g) || [])];
      if (bs.length) failures.push(`${coreFile}: ${bs.length} --bs-* propert(ies), e.g. ${bs.slice(0, 3).join(', ')}`);
      const leaked = [...classNames(core)].filter((c) => stock.has(c) && !STATE.has(c));
      if (leaked.length) failures.push(`${coreFile}: Bootstrap class names ${leaked.slice(0, 8).map((c) => `.${c}`).join(' ')}${leaked.length > 8 ? ` and ${leaked.length - 8} more` : ''}`);
      const min = (f) => fs.statSync(path.join(DIST, f.replace(/\.css$/, '.min.css'))).size;
      if (min(coreFile) >= min(theme.file)) failures.push(`${coreFile}: not smaller than ${theme.file}`);
      const order = (css) => (css.match(/@layer [\w-]+(, ?[\w-]+)+;/) || [''])[0];
      if (order(core) !== order(full)) failures.push(`${coreFile}: layer order "${order(core)}" differs from "${order(full)}"`);

      // Paint: the same page under each build.
      const server = await serve(ROOT, {
        '/full.css': full,
        '/core.css': core,
        '/full.html': themes.adapt(fixture, theme).replace('<!--HEAD-->', `<style>@import url("/full.css");</style>${OPEN}`),
        '/core.html': themes.adapt(fixture, theme).replace('<!--HEAD-->', `<style>@import url("/core.css");</style>${OPEN}`),
      });
      let compared = 0;
      try {
        for (const scheme of ['light', 'dark']) {
          const shots = {};
          for (const build of ['full', 'core']) {
            const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', colorScheme: scheme });
            await page.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
            await page.goto(`http://127.0.0.1:${server.port}/${build}.html`, { waitUntil: 'load' });
            await settle(page);
            shots[build] = await page.evaluate(({ PROPS, prefix, stock }) => {
              const stockSet = new Set(stock);
              const ours = (el) => [...el.classList].some((c) => c.startsWith(`${prefix}-`));
              const isStock = (n) => [...n.classList].some((c) => stockSet.has(c));
              const inBootstrap = (el) => {
                for (let n = el; n && n.classList; n = n.parentElement) if (isStock(n)) return true;
                return [...el.querySelectorAll('[class]')].some(isStock);
              };
              const rows = [];
              let i = 0;
              for (const el of document.querySelectorAll('body *')) {
                const key = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}#${i++}`;
                if (!ours(el) || inBootstrap(el)) continue;
                const cs = getComputedStyle(el);
                const sized = el.parentElement && [...el.parentElement.querySelectorAll('[class]')].some(isStock);
                rows.push([key, PROPS.map((p) => (sized && (p === 'width' || p === 'height') ? 'sized by siblings' : cs.getPropertyValue(p)))]);
              }
              return rows;
            }, { PROPS, prefix: theme.prefix, stock: [...stock].filter((c) => !STATE.has(c)) });
            await page.close();
          }
          const fullRows = new Map(shots.full);
          const diffs = [];
          for (const [key, values] of shots.core) {
            const before = fullRows.get(key);
            if (!before) { diffs.push(`${key}: missing from the full build's page`); continue; }
            for (let p = 0; p < PROPS.length; p++) if (before[p] !== values[p] && !EXPECTED.some(([k, prop]) => k.test(key) && prop.test(PROPS[p]))) diffs.push(`${key} ${PROPS[p]}: ${before[p]} -> ${values[p]}`);
          }
          compared = shots.core.length;
          if (compared < 200) failures.push(`${theme.name} ${scheme}: only ${compared} library elements compared; the page may not have rendered`);
          if (diffs.length) {
            failures.push(`${coreFile} ${scheme}: ${diffs.length} computed value(s) differ from ${theme.file}`);
            for (const d of diffs.slice(0, 8)) failures.push(`    ${d}`);
            if (diffs.length > 8) failures.push(`    ... and ${diffs.length - 8} more`);
          }
        }
      } finally {
        server.close();
      }
      report.push(`${theme.name} ${Math.round((1 - min(coreFile) / min(theme.file)) * 100)}% smaller, ${compared} elements`);
    }
  } finally {
    await browser.close();
  }
  console.log(`[core] ${report.join('; ')}: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
