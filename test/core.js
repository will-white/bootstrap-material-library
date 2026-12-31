// Core builds: each theme without its Bootstrap layer, against the build with
// it. (What a core build may not contain is test/independence.js.)
//
//   smaller         the core build is smaller than the other;
//   same layers     the same @layer order statement opens both;
//   same states     the fixture's native markup (lib/native.js), nothing of
//                   Bootstrap's on the page, computes every CSS longhand the
//                   same in both builds, ::before, ::after, ::marker and
//                   ::placeholder included: light and dark, and with every
//                   :hover, every focus and every :active rule made to match.
//                   So the layer lends native nothing, and what a suite finds
//                   about native markup under one build holds under the other;
//   same paint      with Bootstrap's markup on the page too, every element
//                   drawn by the library's own classes, with none of it
//                   around or inside it, computes the same in both. (A
//                   toolbar holding a .btn is laid out around that .btn,
//                   which core does not draw, so it is not compared; a flex
//                   spacer beside one is compared on everything but its width
//                   and height, which its siblings decide.)
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');
const { STATE, stockClasses, fixtures } = require('./lib/native');
const { capture, STATES, always } = require('./optimize');

const ROOT = path.resolve(__dirname, '..');

// Differences that are the point of a core build, with the reason.
const EXPECTED = [
  // A motion pattern, not a paint: the class sets no colour, so a link
  // carrying it takes its colour from Bootstrap's reboot parity for classed
  // elements in the full build, and from the page (here the UA) in core.
  [/^a\.\w+-container-transform#/, /^(color|caret-color|-webkit-text-(fill|stroke)-color|(border-\w+|border-(block|inline)-(start|end)|column-rule|row-rule|outline|text-decoration|text-emphasis)-color)$/],
];

const PROPS = [
  'display', 'position', 'box-sizing', 'width', 'height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'border-top-width', 'border-bottom-width',
  'border-top-color', 'border-top-left-radius', 'background-color', 'background-image', 'color', 'opacity', 'box-shadow',
  'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'align-items', 'justify-content',
  'row-gap', 'column-gap', 'transition-property', 'transition-duration', 'clip-path', 'mask-image', 'cursor',
];

const OPEN = `<script>addEventListener('DOMContentLoaded',()=>{for(const p of document.querySelectorAll('[popover]')){try{p.showPopover()}catch{}}for(const d of document.querySelectorAll('dialog[data-modal]')){try{d.showModal()}catch{}}})<\/script>`;

const STATE_PAGES = [['rest', 'light'], ['rest', 'dark'], ['hover', 'light'], ['focus', 'light'], ['active', 'light']];

// The native page in each state under both builds; returns the boxes compared.
async function states(browser, full, core, fixture, failures) {
  const memory = {};
  for (const t of [full, core]) {
    for (const [state, list] of Object.entries(STATES)) {
      memory[`/${t.build}-${state}.css`] = always(themes.css(t), list);
      memory[`/${t.build}-${state}.html`] = themes.adapt(fixture, t).replace('<!--HEAD-->', `<style>@import url("/${t.build}-${state}.css");</style>${OPEN}`);
    }
  }
  const server = await serve(ROOT, memory);
  let boxes = Infinity;
  const shoot = async (build, state, colorScheme) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', colorScheme });
    try {
      await page.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
      await page.goto(`http://127.0.0.1:${server.port}/${build}-${state}.html`, { waitUntil: 'load' });
      return await page.evaluate(capture);
    } finally {
      await page.close();
    }
  };
  try {
    await Promise.all(STATE_PAGES.map(async ([state, scheme]) => {
      const [a, b] = await Promise.all([shoot(full.build, state, scheme), shoot(core.build, state, scheme)]);
      const label = `${core.file} ${state} ${scheme}, native markup`;
      boxes = Math.min(boxes, b.rows.length / 2);
      if (a.rows.length !== b.rows.length) { failures.push(`${label}: ${b.rows.length / 2} boxes, ${a.rows.length / 2} with the Bootstrap layer`); return; }
      if (b.rows.length < 1600) { failures.push(`${label}: only ${b.rows.length / 2} boxes; the page may not have rendered`); return; }
      const diffs = [];
      for (let i = 0; i < a.rows.length; i += 2) {
        if (a.rows[i + 1] === b.rows[i + 1]) continue;
        const x = a.rows[i + 1].split('\u0001');
        const y = b.rows[i + 1].split('\u0001');
        a.props.forEach((p, k) => { if (x[k] !== y[k] && !EXPECTED.some(([key, prop]) => key.test(a.rows[i]) && prop.test(p))) diffs.push(`${a.rows[i]} ${p}: ${y[k]}, with the Bootstrap layer ${x[k]}`); });
      }
      if (diffs.length) {
        failures.push(`${label}: ${diffs.length} computed value(s) depend on the Bootstrap layer`);
        for (const d of diffs.slice(0, 8)) failures.push(`    ${d}`);
      }
    }));
  } finally {
    server.close();
  }
  return boxes;
}

async function run() {
  const failures = [];
  const stock = stockClasses();
  const list = themes.built('bootstrap');
  if (!list.length) return ['no core build in dist/: run npm run build'];

  const fixture = fs.readFileSync(path.join(ROOT, 'test/fixtures/sink.html'), 'utf8');
  const browser = await launch();
  const report = [];
  try {
    const native = (await fixtures(browser)).core;
    for (const theme of list) {
      const coreTheme = themes.theme(theme.name);
      const coreFile = coreTheme.file;
      const full = themes.css(theme);
      const core = themes.css(coreTheme);
      const min = (t) => fs.statSync(themes.minified(t)).size;
      if (min(coreTheme) >= min(theme)) failures.push(`${coreFile}: not smaller than ${theme.file}`);
      const order = (css) => (css.match(/@layer [\w-]+(, ?[\w-]+)+;/) || [''])[0];
      if (order(core) !== order(full)) failures.push(`${coreFile}: layer order "${order(core)}" differs from "${order(full)}"`);

      const boxes = await states(browser, theme, coreTheme, native, failures);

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
      report.push(`${theme.name} ${Math.round((1 - min(coreTheme) / min(theme)) * 100)}% smaller, ${boxes} native boxes in ${STATE_PAGES.length} states, ${compared} beside Bootstrap's`);
    }
  } finally {
    await browser.close();
  }
  console.log(`[core] ${report.join('; ')}: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
