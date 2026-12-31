// Rendering equivalence: every element of the one-of-everything fixture and
// its ::before and ::after, every longhand that matters, compared against a baseline committed in
// test/fixtures/baseline.json. And, as the fixture cannot show every class,
// each class of the stylesheet alone on a <div> with a child, wide and at
// phone width: what it sets there, against a second part of that baseline.
//
// The other suites assert intent -- M3's numbers, the namespace contract, the
// cascade. This one asserts that nothing ELSE moved: a refactor that is meant
// to be behaviour-preserving either comes back clean or names exactly what it
// changed. Rewriting 802 token read sites is the sort of change it exists for.
//
// When a change is meant to alter rendering, review the reported differences
// and re-record:
//
//   npm run baseline
//
// The baseline is a string table plus per-element index arrays, so repeated
// values (most of them) cost two bytes.
//
// It also refuses to compare an unstyled page. An earlier ad-hoc version of
// this check swapped a <link> the fixture does not have, so both sides
// rendered bare and every comparison passed vacuously; the guard below is
// what makes a green result mean something.
const fs = require('fs');
const { settle } = require('./lib/settle');
const path = require('path');
const postcss = require('postcss');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

const ROOT = path.resolve(__dirname, '..');
const FIX = path.join(ROOT, 'test/fixtures');
const BASELINE = path.join(FIX, 'baseline.json');

const PROPS = [
  'display', 'position', 'box-sizing', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-bottom-style',
  'border-top-color', 'border-bottom-color',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
  'background-color', 'background-image', 'color', 'opacity', 'box-shadow', 'outline-width', 'outline-color', 'outline-offset',
  'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'text-align', 'text-decoration-line', 'text-transform', 'white-space',
  'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'row-gap', 'column-gap', 'order', 'flex-grow', 'flex-shrink', 'flex-basis',
  'grid-template-columns', 'overflow-x', 'overflow-y', 'visibility', 'pointer-events', 'cursor',
  'z-index', 'translate', 'rotate', 'scale', 'transform', 'inset-block-start', 'inset-inline-start', 'inset-inline-end',
  'transition-property', 'transition-duration', 'transition-timing-function', 'animation-name', 'animation-duration',
  'mask-image', 'clip-path', 'content', 'accent-color', 'caret-color', 'aspect-ratio', 'object-fit', 'list-style-type',
  'resize', 'vertical-align', 'border-right-color', 'border-left-color', 'border-right-style', 'border-left-style', 'inset-block-end',
  'text-overflow', 'text-decoration-color', 'justify-self', 'align-self', 'user-select', 'appearance', 'mask-size',
];

// The fixture's popovers and dialogs are opened so their surfaces render.
const OPEN = `<script>addEventListener('DOMContentLoaded',()=>{for(const p of document.querySelectorAll('[popover]')){try{p.showPopover()}catch{}}for(const d of document.querySelectorAll('dialog[data-modal]')){try{d.showModal()}catch{}}})<\/script>`;

const WIDTHS = { wide: 1280, phone: 400 };

// Every class alone, as what differs from a <div> with none:
// { wide: { "m3-fab": ["position: fixed", ...], "m3-fab > i": [...] } }
/* global document, getComputedStyle */
async function captureClasses(browser, css) {
  const names = new Set();
  postcss.parse(css).walkRules((r) => { for (const [, n] of r.selector.matchAll(/\.(-?[_a-zA-Z](?:[\w-]|\\.)*)/g)) names.add(n.replace(/\\/g, '')); });
  const out = {};
  for (const [name, width] of Object.entries(WIDTHS)) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await page.route('**://**', (r) => r.abort());
    // A block each, so that one class cannot move the next.
    await page.setContent(`<!doctype html><html lang="en"><head><style>${css}</style></head><body>${['', ...[...names].sort()].map((n) => `<section style="contain: layout"><div class="${n}"><i></i></div></section>`).join('')}</body></html>`);
    await settle(page);
    out[name] = await page.evaluate((PROPS) => {
      const read = (e, pseudo) => { const s = getComputedStyle(e, pseudo); return PROPS.map((p) => s.getPropertyValue(p)); };
      const all = [...document.querySelectorAll('body > section > div')];
      const plain = [read(all[0]), read(all[0].firstElementChild)];
      const rows = {};
      for (const e of all.slice(1)) {
        const parts = [['', e, null, plain[0]], [' > i', e.firstElementChild, null, plain[1]], ...['::before', '::after'].filter((p) => !/^(none|normal)$/.test(getComputedStyle(e, p).content)).map((p) => [p, e, p, plain[0]])];
        for (const [suffix, el, pseudo, base] of parts) {
          const own = read(el, pseudo).flatMap((v, i) => (v === base[i] ? [] : [`${PROPS[i]}: ${v}`]));
          if (own.length) rows[e.className + suffix] = own;
        }
      }
      return rows;
    }, PROPS);
    await page.close();
  }
  return out;
}

// The browser the last capture ran in. Computed values are serialised by the
// browser, and that changes between Chromium releases (flex-end once came
// back as flow-end), so the baseline records which one it was taken with.
let browserVersion = null;

async function capture() {
  const fixture = fs.readFileSync(path.join(FIX, 'sink.html'), 'utf8');
  if (!fixture.includes('<!--HEAD-->')) throw new Error('sink.html lost its <!--HEAD--> placeholder');
  const server = await serve(ROOT, {
    '/m3x.css': themes.css(themes.theme('material', 'bootstrap')),
    '/page.html': fixture.replace('<!--HEAD-->', `<style>@import url("/m3x.css");</style>${OPEN}`),
  });
  const browser = await launch();
  browserVersion = browser.version();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    // Nothing external: a font request that hangs would change metrics.
    await page.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
    await page.goto(`http://127.0.0.1:${server.port}/page.html`, { waitUntil: 'load' });
    await settle(page);
    const shot = await page.evaluate((PROPS) => {
      const rows = [];
      let i = 0;
      for (const el of document.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        const key = `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}#${i++}`;
        rows.push([key, PROPS.map((p) => cs.getPropertyValue(p))]);
        // Handles, checkmarks, state layers, crosses and chevrons are
        // generated boxes: half of what a control looks like.
        for (const pseudo of ['::before', '::after']) {
          const ps = getComputedStyle(el, pseudo);
          if (ps.content !== 'none' && ps.content !== 'normal') rows.push([key + pseudo, PROPS.map((p) => ps.getPropertyValue(p))]);
        }
      }
      return rows;
    }, PROPS);
    await page.close();
    return { shot, classes: await captureClasses(browser, fs.readFileSync(path.join(ROOT, 'dist/m3x.css'), 'utf8')) };
  } finally {
    await browser.close();
    server.close();
  }
}

// A page that failed to load the stylesheet is not a comparison.
function assertStyled(rows) {
  const bg = PROPS.indexOf('background-color');
  const radius = PROPS.indexOf('border-top-left-radius');
  const painted = rows.filter(([, v]) => v[bg] && v[bg] !== 'rgba(0, 0, 0, 0)').length;
  const rounded = rows.filter(([, v]) => v[radius] && v[radius] !== '0px').length;
  if (painted < 20 || rounded < 20) {
    throw new Error(`the fixture rendered unstyled (${painted} painted, ${rounded} rounded) -- the comparison would be vacuous`);
  }
}

function encode(rows) {
  const table = new Map();
  const idx = (v) => {
    if (!table.has(v)) table.set(v, table.size);
    return table.get(v);
  };
  const elements = rows.map(([key, values]) => [key, values.map(idx)]);
  return { props: PROPS, values: [...table.keys()], elements };
}

function decode(baseline) {
  return baseline.elements.map(([key, ids]) => [key, ids.map((i) => baseline.values[i])]);
}

// The class part, as indices into the same kind of string table.
function encodeClasses(views) {
  const table = new Map();
  const idx = (v) => table.get(v) ?? (table.set(v, table.size), table.size - 1);
  const rows = Object.fromEntries(Object.entries(views).map(([view, r]) => [view, Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.map(idx)]))]));
  return { values: [...table.keys()], ...rows };
}

function compareClasses(was, now) {
  const diffs = [];
  for (const view of Object.keys(WIDTHS)) {
    for (const name of new Set([...Object.keys(was[view]), ...Object.keys(now[view])])) {
      const before = (was[view][name] || []).map((i) => was.values[i]);
      const after = now[view][name] || [];
      const lost = before.filter((d) => !after.includes(d));
      const gained = after.filter((d) => !before.includes(d));
      if (lost.length || gained.length) diffs.push(`.${name} (${view}): ${lost.join('; ') || 'nothing'} -> ${gained.join('; ') || 'nothing'}`);
    }
  }
  return diffs;
}

async function record() {
  const { shot: rows, classes } = await capture();
  assertStyled(rows);
  fs.writeFileSync(BASELINE, JSON.stringify({ browser: browserVersion, ...encode(rows), classes: encodeClasses(classes) }));
  const kb = Math.round(fs.statSync(BASELINE).size / 1024);
  console.log(`recorded ${rows.length} elements and pseudo-elements x ${PROPS.length} properties and ${Object.keys(classes.wide).length} classes and parts -> test/fixtures/baseline.json (${kb} KB)`);
}

async function run() {
  if (!fs.existsSync(BASELINE)) {
    return ['no baseline recorded: run `npm run baseline` and commit test/fixtures/baseline.json'];
  }
  const baseline = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  const { shot: rows, classes } = await capture();
  assertStyled(rows);

  const failures = [];
  if (baseline.props.join() !== PROPS.join()) {
    return ['the baseline was recorded for a different property list: re-record with `npm run baseline`'];
  }
  const was = new Map(decode(baseline));
  const now = new Map(rows);
  if (was.size !== now.size) {
    failures.push(`element count changed: ${was.size} -> ${now.size} (the fixture itself changed; re-record)`);
  }

  const diffs = [];
  for (const [key, values] of now) {
    const before = was.get(key);
    if (!before) continue;
    for (let i = 0; i < PROPS.length; i++) {
      if (before[i] !== values[i]) diffs.push(`${key} ${PROPS[i]}: ${before[i]} -> ${values[i]}`);
    }
  }
  if (diffs.length) {
    failures.push(`${diffs.length} computed declaration(s) differ from the baseline across ${new Set(diffs.map((d) => d.split(' ')[0])).size} element(s); review, then re-record with \`npm run baseline\``);
    if (process.env.EQUIV_ALL) require('fs').writeFileSync(process.env.EQUIV_ALL, diffs.join('\n'));
    if (baseline.browser && baseline.browser !== browserVersion) {
      failures.push(`    the baseline was recorded in Chromium ${baseline.browser}, this run used ${browserVersion}: run in that Chrome (Chrome for Testing ${baseline.browser}, via CHROME_PATH) before reading these as regressions`);
    }
    for (const d of diffs.slice(0, 12)) failures.push(`    ${d}`);
    if (diffs.length > 12) failures.push(`    ... and ${diffs.length - 12} more`);
  }

  const changed = compareClasses(baseline.classes, classes);
  if (changed.length) {
    failures.push(`${changed.length} class(es), alone on a <div>, differ from the baseline; review, then re-record with \`npm run baseline\``);
    for (const d of changed.slice(0, 12)) failures.push(`    ${d.slice(0, 300)}`);
    if (changed.length > 12) failures.push(`    ... and ${changed.length - 12} more`);
    if (process.env.EQUIV_ALL) fs.appendFileSync(process.env.EQUIV_ALL, `\n${changed.join('\n')}`);
  }

  if (!failures.length) {
    console.log(`[equivalence] ${now.size} elements and pseudo-elements and ${Object.keys(classes.wide).length} classes and parts x ${PROPS.length} properties match the baseline`);
  }
  return failures;
}

module.exports = { run, record };
if (require.main === module) {
  const fn = process.argv.includes('--record') ? record().then(() => []) : run();
  fn.then((f) => { (f || []).forEach((x) => console.log('  ' + x)); process.exit((f || []).length ? 1 : 0); })
    .catch((e) => { console.error('  ' + e.message); process.exit(1); });
}
