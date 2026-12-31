// Print: every built theme printed to PDF by Chromium (page.pdf(), the print
// path a user's Print command takes) and the PDF rasterised with poppler's
// pdftoppm, light and dark, and five questions asked of what comes out:
//
//   paper     A dark page prints light. Browsers print with
//             print-color-adjust: economy by default: backgrounds are not
//             printed (Blink paints any box that has one plain white), so a
//             dark scheme's light text lands on white paper, and with
//             "Background graphics" on it prints a black sheet. In every
//             scheme context -- the light page, prefers-color-scheme: dark,
//             [data-theme="dark"] and [data-bs-theme="dark"] on the root --
//             body text, headings, a link, a card's title and a list
//             headline must print at 4.5:1 or more on the paper, and with
//             backgrounds on, the page must print on a light surface (under
//             1.25:1 from white). What light-dark() cannot carry (a schemed
//             shadow, Bootstrap's --bs-*-rgb triplets) prints as on the
//             light page.
//   state     A control's state survives economy printing: each control
//             printed on and off (a checkbox, radio, switch and Bootstrap's
//             .form-check-input, linear and circular progress at two values,
//             a slider, a selected filter chip) must print differently, must
//             print at all, and the label text either side of it must still
//             print (at 4.5:1): Blink's white stand-in for a background
//             image covers whatever the box overlaps.
//   pinned    A viewport-pinned component (the --fixed FAB, navigation bar,
//             rail, bottom app bar, toolbar and snackbar, and
//             .m3-adaptive-nav)
//             prints once, where it sits in the document, not on every page
//             over the text: CSS 2.1 9.6.1 repeats a fixed box on every page.
//   modal     A modal dialog open while printing prints once, and no scrim
//             prints: every page after the first prints exactly as it does
//             with the dialog closed, with backgrounds off and on.
//   breaks    A card or a list item that falls across a page boundary moves
//             whole to the next page (break-inside: avoid).
//   utilities Bootstrap's .d-print-* utilities hide and show library
//             components in print, and only in print.
//
// Needs pdftoppm, pdftotext and pdfinfo (poppler-utils), which CI installs. The
// prints are economy prints (backgrounds off, the browsers' default) unless
// a check says otherwise.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { PNG } = require('pngjs');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

const ROOT = path.resolve(__dirname, '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'm3x-print-'));

const INK = 4.5; // WCAG 1.4.3 for text, against the paper
const PAPER = 1.25; // the printed page surface against white
const DPI = 192; // 2 raster pixels per CSS px

const lum = ([r, g, b]) => {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const onWhite = (rgb) => 1.05 / (lum(rgb) + 0.05);

function tools() {
  for (const t of ['pdftoppm', 'pdftotext', 'pdfinfo']) {
    try { execFileSync(t, ['-v'], { stdio: 'ignore' }); } catch (e) {
      if (e.code === 'ENOENT') return `${t} is not installed (poppler-utils); the print suite rasterises the PDFs Chromium prints`;
    }
  }
  return null;
}

let seq = 0;
// Prints the page to PDF and returns { pages: [PNG], text: [string per page] }
// (pages rasterised at `dpi`, none when it is 0).
async function print(pg, { width, height, background = false, dpi = DPI }) {
  const file = path.join(TMP, `p${seq++}`);
  await pg.pdf({ path: `${file}.pdf`, width: `${width}px`, height: `${height}px`, printBackground: background, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  if (dpi) execFileSync('pdftoppm', ['-r', String(dpi), '-png', `${file}.pdf`, file], { stdio: 'ignore' });
  else {
    const n = +execFileSync('pdfinfo', [`${file}.pdf`], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().match(/Pages:\s+(\d+)/)[1];
    return { pages: Array(n).fill(null), text: Array.from({ length: n }, (_, i) => pdftext(file, i)) };
  }
  const pngs = fs.readdirSync(TMP).filter((f) => f.startsWith(`${path.basename(file)}-`) && f.endsWith('.png')).sort();
  const pages = pngs.map((f) => PNG.sync.read(fs.readFileSync(path.join(TMP, f))));
  return { pages, text: pages.map((_, i) => pdftext(file, i)) };
}
const pdftext = (file, i) => execFileSync('pdftotext', ['-f', String(i + 1), '-l', String(i + 1), '-layout', `${file}.pdf`, '-'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString();

const S = DPI / 96;
function pixel(png, x, y) {
  const i = (y * png.width + x) * 4;
  return [png.data[i], png.data[i + 1], png.data[i + 2]];
}
// The darkest pixel in a CSS-px rect, as its contrast against white.
function ink(png, r) {
  let best = 1;
  for (let y = Math.max(0, Math.floor(r.t * S)); y < Math.min(png.height, Math.ceil(r.b * S)); y++) {
    for (let x = Math.max(0, Math.floor(r.l * S)); x < Math.min(png.width, Math.ceil(r.r * S)); x++) {
      best = Math.max(best, onWhite(pixel(png, x, y)));
    }
  }
  return best;
}
// The share of pixels that differ between two same-size rects.
function differ(png, a, b) {
  const w = Math.floor((a.r - a.l) * S);
  const h = Math.floor((a.b - a.t) * S);
  let n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = pixel(png, Math.floor(a.l * S) + x, Math.floor(a.t * S) + y);
      const q = pixel(png, Math.floor(b.l * S) + x, Math.floor(b.t * S) + y);
      if (Math.abs(lum(p) - lum(q)) > 0.05) n++;
    }
  }
  return n / (w * h);
}
function samePage(a, b) {
  if (a.width !== b.width || a.height !== b.height) return false;
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 24) n++;
  }
  return n / (a.width * a.height) < 0.0005;
}

const doc = (theme, body, { attrs = '' } = {}) => `<!doctype html><html lang="en" ${attrs}><head><meta charset="utf-8">
<link rel="stylesheet" href="/dist/${theme.file}">
<style>body{margin:0;padding:24px} .cell{display:flex;align-items:center;gap:12px;margin-block:20px;min-height:48px}
.lbl{font-size:16px} .tag{font-size:12px}</style></head><body>${themes.adapt(body, theme)}</body></html>`;

async function open(browser, srv, theme, html, { width = 800, height = 1100, colorScheme = 'light' } = {}) {
  const pg = await browser.newPage({ viewport: { width, height }, colorScheme, reducedMotion: 'reduce' });
  const name = `/print-${seq++}.html`;
  await pg.route(`**${name}`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await pg.goto(`http://127.0.0.1:${srv.port}${name}`);
  await pg.evaluate(() => document.fonts.ready);
  await pg.emulateMedia({ media: 'print' });
  return pg;
}

// --- paper -------------------------------------------------------------------
const TEXT = `
<h2 class="probe" data-k="heading">Heading text</h2>
<p><span class="probe" data-k="body text">Body text on the page</span></p>
<p><a class="probe" data-k="link" href="#x">A link in the text</a></p>
<div class="m3-card m3-card--elevated probe-card" style="padding:16px;max-width:360px"><h3 class="m3-card__title"><span class="probe" data-k="card title">Card title</span></h3></div>
<ul class="m3-list" style="max-width:360px"><li class="m3-list-item"><span class="m3-list-item__body"><span class="m3-list-item__headline probe" data-k="list headline">List headline</span></span></li></ul>
<div style="height:200px" class="blank"></div>`;

const CONTEXTS = [
  { name: 'light page', colorScheme: 'light', attrs: '' },
  { name: 'prefers-color-scheme: dark', colorScheme: 'dark', attrs: '' },
  { name: '[data-theme="dark"]', colorScheme: 'light', attrs: 'data-theme="dark"' },
  { name: '[data-bs-theme="dark"]', colorScheme: 'light', attrs: 'data-bs-theme="dark"' },
];

// What light-dark() cannot carry, read in print: an elevated card's shadow
// (a schemed role in Neutral, Fluent 2 and Carbon) and Bootstrap's
// --bs-*-rgb triplets, which must print as on the light page.
const TRIPLETS = [...new Set([...require('fs').readFileSync(require.resolve('bootstrap/dist/css/bootstrap.css'), 'utf8').matchAll(/(--bs-[\w-]+-rgb)\s*:/g)].map((m) => m[1]))];
const SCHEMED = async (pg) => pg.evaluate((triplets) => {
  const root = getComputedStyle(document.documentElement);
  return {
    'an elevated card\'s shadow': getComputedStyle(document.querySelector('.probe-card')).boxShadow,
    ...Object.fromEntries(triplets.map((n) => [n, root.getPropertyValue(n).trim()])),
  };
}, TRIPLETS);

async function paper(browser, srv, theme, failures) {
  let light;
  for (const ctx of CONTEXTS) {
    const pg = await open(browser, srv, theme, doc(theme, TEXT, ctx), { colorScheme: ctx.colorScheme });
    const schemed = await SCHEMED(pg);
    if (!light) light = schemed;
    for (const [k, v] of Object.entries(schemed)) {
      if (v !== light[k]) failures.push(`${theme.name} ${ctx.name}: ${k} prints as ${v || '(none)'}, not as on the light page (${light[k] || '(none)'})`);
    }
    const rects = await pg.$$eval('.probe', (els) => els.map((e) => {
      const r = e.getBoundingClientRect();
      return { k: e.dataset.k, l: r.left, t: r.top, r: r.right, b: r.bottom };
    }));
    const blank = await pg.$eval('.blank', (e) => { const r = e.getBoundingClientRect(); return { l: r.left + 20, t: r.top + 20, r: r.left + 60, b: r.top + 60 }; });
    const economy = await print(pg, { width: 800, height: 1100 });
    for (const r of rects) {
      const c = ink(economy.pages[0], r);
      if (c < INK) failures.push(`${theme.name} ${ctx.name}: ${r.k} prints at ${c.toFixed(2)}:1 on the paper, under ${INK}:1`);
    }
    const full = await print(pg, { width: 800, height: 1100, background: true });
    const surface = pixel(full.pages[0], Math.round(blank.l * S), Math.round(blank.t * S));
    const c = onWhite(surface);
    if (c > PAPER) failures.push(`${theme.name} ${ctx.name}: with backgrounds on, the page prints on rgb(${surface.join(', ')}), ${c.toFixed(2)}:1 from white -- a dark sheet`);
    await pg.close();
  }
}

// --- state -------------------------------------------------------------------
// [name, on, off]; each is wrapped in a cell with label text either side.
const STATES = [
  ['checkbox', '<input type="checkbox" class="m3-checkbox" checked aria-label="x">', '<input type="checkbox" class="m3-checkbox" aria-label="x">'],
  ['radio', '<input type="radio" class="m3-radio" checked aria-label="x">', '<input type="radio" class="m3-radio" aria-label="x">'],
  ['switch', '<input type="checkbox" role="switch" class="m3-switch" checked aria-label="x">', '<input type="checkbox" role="switch" class="m3-switch" aria-label="x">'],
  ['.form-check-input checkbox', '<input class="form-check-input" type="checkbox" checked aria-label="x">', '<input class="form-check-input" type="checkbox" aria-label="x">'],
  ['.form-check-input radio', '<input class="form-check-input" type="radio" checked aria-label="x">', '<input class="form-check-input" type="radio" aria-label="x">'],
  ['.form-switch', '<span class="form-check form-switch" style="display:inline-block;margin:0;padding:0"><input class="form-check-input" style="margin:0;float:none" type="checkbox" role="switch" checked aria-label="x"></span>', '<span class="form-check form-switch" style="display:inline-block;margin:0;padding:0"><input class="form-check-input" style="margin:0;float:none" type="checkbox" role="switch" aria-label="x"></span>'],
  ['linear progress', '<div class="m3-progress" role="progressbar" aria-label="x" style="--m3-progress-value: 80; width:200px"><div class="m3-progress__bar"></div></div>', '<div class="m3-progress" role="progressbar" aria-label="x" style="--m3-progress-value: 20; width:200px"><div class="m3-progress__bar"></div></div>'],
  ['circular progress', '<div class="m3-progress-circle" role="progressbar" aria-label="x" style="--m3-progress-value: 80"></div>', '<div class="m3-progress-circle" role="progressbar" aria-label="x" style="--m3-progress-value: 20"></div>'],
  ['slider', '<input type="range" class="m3-slider" aria-label="x" value="80" style="--m3-slider-value: 80; width:200px">', '<input type="range" class="m3-slider" aria-label="x" value="20" style="--m3-slider-value: 20; width:200px">'],
  ['filter chip', '<label class="m3-chip m3-chip--filter"><input class="m3-chip__input" type="checkbox" checked><span class="m3-chip__label">Chip</span></label>', '<label class="m3-chip m3-chip--filter"><input class="m3-chip__input" type="checkbox"><span class="m3-chip__label">Chip</span></label>'],
];

async function state(browser, srv, theme, failures) {
  const cells = STATES.map(([k, on, off]) => ['on', 'off'].map((s) => `<div class="cell" data-k="${k}" data-s="${s}"><span class="lbl before">Wi</span><span class="ctl">${s === 'on' ? on : off}</span><span class="lbl after">Fi</span></div>`).join('')).join('');
  const pg = await open(browser, srv, theme, doc(theme, `<div style="columns:2;column-gap:40px">${cells}</div>`), { height: 1100 });
  const rects = await pg.$$eval('.cell', (cs) => cs.map((c) => {
    const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const ctl = c.querySelector('.ctl').firstElementChild;
    return { k: c.dataset.k, s: c.dataset.s, ctl: box(ctl), before: box(c.querySelector('.before')), after: box(c.querySelector('.after')) };
  }));
  const out = await print(pg, { width: 800, height: 1100 });
  if (out.pages.length !== 1) failures.push(`${theme.name}: the state page printed ${out.pages.length} pages`);
  const png = out.pages[0];
  for (const [k] of STATES) {
    const on = rects.find((r) => r.k === k && r.s === 'on');
    const off = rects.find((r) => r.k === k && r.s === 'off');
    for (const r of [on, off]) {
      for (const side of ['before', 'after']) {
        const c = ink(png, r[side]);
        if (c < INK) failures.push(`${theme.name}: ${k} (${r.s}) prints over its label: the text ${side} it is ${c.toFixed(2)}:1 on the paper`);
      }
    }
    const pad = 2;
    const grow = (r) => ({ l: r.l - pad, t: r.t - pad, r: r.r + pad, b: r.b + pad });
    if (ink(png, on.ctl) < 1.5) failures.push(`${theme.name}: ${k} (on) does not print`);
    const d = differ(png, grow(on.ctl), { ...grow(off.ctl), r: grow(off.ctl).l + (on.ctl.r - on.ctl.l) + 2 * pad, b: grow(off.ctl).t + (on.ctl.b - on.ctl.t) + 2 * pad });
    if (d < 0.02) failures.push(`${theme.name}: ${k} prints the same on and off (${(d * 100).toFixed(1)}% of its pixels differ) -- its state is a background the printer drops`);
  }
  await pg.close();
}

// --- pinned ------------------------------------------------------------------
const FILLER = Array.from({ length: 70 }, (_, i) => `<p>Paragraph ${i + 1}: the quick brown fox jumps over the lazy dog, again and again.</p>`).join('');
const PINNED = {
  'FAB (--fixed)': '<button class="m3-fab m3-fab--extended m3-fab--fixed"><span class="m3-fab__label">PinFab</span></button>',
  'navigation bar (--fixed)': '<nav class="m3-nav-bar m3-nav-bar--fixed"><a class="m3-nav-bar__item" href="#n"><span class="m3-nav-bar__label">PinNav</span></a></nav>',
  'bottom app bar (--fixed)': '<div class="m3-bottom-app-bar m3-bottom-app-bar--fixed"><span>PinBottom</span></div>',
  'toolbar (--fixed)': '<div class="m3-toolbar m3-toolbar--fixed"><button class="m3-btn m3-btn--text">PinToolbar</button></div>',
  'snackbar (--fixed)': '<div class="m3-snackbar m3-snackbar--fixed"><span class="m3-snackbar__text">PinSnack</span></div>',
  'navigation rail (--fixed)': '<nav class="m3-rail m3-rail--fixed"><a class="m3-rail__item" href="#r">PinRail</a></nav>',
  'adaptive navigation': '<nav class="m3-adaptive-nav"><a class="m3-adaptive-nav__item" href="#a"><span class="m3-adaptive-nav__label">PinAdaptive</span></a></nav>',
};

async function pinned(browser, srv, theme, failures) {
  for (const [k, html] of Object.entries(PINNED)) {
    const label = html.match(/>(Pin\w+)</)[1];
    const pg = await open(browser, srv, theme, doc(theme, `${FILLER.slice(0, FILLER.length / 2)}${html}${FILLER.slice(FILLER.length / 2)}`), { width: 600, height: 800 });
    const out = await print(pg, { width: 600, height: 800, dpi: 0 });
    const n = out.text.join('\n').split(label).length - 1;
    if (out.pages.length < 3) failures.push(`${theme.name}: the pinned page printed ${out.pages.length} page(s), too few to tell`);
    if (n !== 1) failures.push(`${theme.name}: ${k} prints ${n} times on ${out.pages.length} pages, not once`);
    await pg.close();
  }
}

// --- modal -------------------------------------------------------------------
const MODALS = {
  dialog: '<dialog class="m3-dialog" id="m"><h2 class="m3-dialog__title">ModalTitle</h2><div class="m3-dialog__content">Body</div></dialog>',
  'bottom sheet': '<dialog class="m3-sheet--bottom" id="m"><p>ModalTitle</p></dialog>',
  'side sheet': '<dialog class="m3-sheet--side" id="m"><p>ModalTitle</p></dialog>',
  'modal drawer': '<dialog class="m3-drawer m3-drawer--modal" id="m"><p>ModalTitle</p></dialog>',
  'modal rail': '<dialog class="m3-rail m3-rail--modal" id="m"><p>ModalTitle</p></dialog>',
};

async function modal(browser, srv, theme, failures) {
  for (const [k, html] of Object.entries(MODALS)) {
    const pg = await open(browser, srv, theme, doc(theme, `${html}${FILLER}`), { width: 600, height: 800 });
    for (const background of [false, true]) {
      const closed = await print(pg, { width: 600, height: 800, background, dpi: 48 });
      // Printed once it has finished opening.
      await pg.evaluate(async () => {
        document.getElementById('m').showModal();
        await Promise.all(document.getAnimations().map((a) => a.finished));
      });
      const shown = await print(pg, { width: 600, height: 800, background, dpi: 48 });
      await pg.evaluate(() => document.getElementById('m').close());
      const bg = background ? 'with backgrounds on' : 'with backgrounds off';
      const n = shown.text.join('\n').split('ModalTitle').length - 1;
      if (n !== 1) failures.push(`${theme.name}: an open modal ${k} prints ${n} times on ${shown.pages.length} pages (${bg}), not once`);
      if (shown.pages.length !== closed.pages.length) {
        failures.push(`${theme.name}: an open modal ${k} prints ${shown.pages.length} pages where the page prints ${closed.pages.length} (${bg})`);
        continue;
      }
      const covered = [];
      for (let i = 1; i < shown.pages.length; i++) if (!samePage(shown.pages[i], closed.pages[i])) covered.push(i + 1);
      if (covered.length) failures.push(`${theme.name}: an open modal ${k} (${bg}) changes page(s) ${covered.join(', ')} of ${shown.pages.length} -- a scrim or the surface repeated over the document`);
    }
    await pg.close();
  }
}

// --- breaks ------------------------------------------------------------------
async function breaks(browser, srv, theme, failures) {
  // Cards and list items stacked down three pages, tall enough that some
  // must fall across a page boundary.
  const cards = Array.from({ length: 9 }, (_, i) => `<div class="m3-card m3-card--outlined" style="padding:16px;margin-block:12px"><p>CardStart${i}</p>${'<p>line</p>'.repeat(6)}<p>CardEnd${i}</p></div>`).join('');
  const items = Array.from({ length: 14 }, (_, i) => `<li class="m3-list-item m3-list-item--three-line"><span class="m3-list-item__body"><span class="m3-list-item__headline">ItemStart${i}</span><span class="m3-list-item__supporting">${'supporting text '.repeat(6)}<br>ItemEnd${i}</span></span></li>`).join('');
  const pg = await open(browser, srv, theme, doc(theme, `${cards}<ul class="m3-list">${items}</ul>`), { width: 600, height: 700 });
  const out = await print(pg, { width: 600, height: 700, dpi: 0 });
  const pageOf = (s) => out.text.findIndex((t) => t.includes(s));
  const split = [];
  for (let i = 0; i < 9; i++) if (pageOf(`CardStart${i}`) !== pageOf(`CardEnd${i}`)) split.push(`card ${i}`);
  for (let i = 0; i < 14; i++) if (pageOf(`ItemStart${i}`) !== pageOf(`ItemEnd${i}`)) split.push(`list item ${i}`);
  if (split.length) failures.push(`${theme.name}: ${split.join(', ')} print(s) split across a page break`);
  await pg.close();
}

// --- utilities ---------------------------------------------------------------
async function utilities(browser, srv, theme, failures) {
  const body = `<div class="m3-card m3-card--outlined d-print-none" style="padding:8px">HiddenCard</div>
<button class="m3-btn m3-btn--filled d-print-none">HiddenButton</button>
<div class="d-none d-print-block">PrintOnly</div>
<div class="m3-card m3-card--outlined d-none d-print-flex" style="padding:8px">PrintCard</div>`;
  const pg = await open(browser, srv, theme, doc(theme, body), { width: 600, height: 400 });
  const out = (await print(pg, { width: 600, height: 400, dpi: 0 })).text.join('\n');
  for (const s of ['HiddenCard', 'HiddenButton']) if (out.includes(s)) failures.push(`${theme.name}: .d-print-none does not hide ${s} in print`);
  for (const s of ['PrintOnly', 'PrintCard']) if (!out.includes(s)) failures.push(`${theme.name}: .d-print-* does not show ${s} in print`);
  await pg.emulateMedia({ media: 'screen' });
  const screen = await pg.evaluate(() => [...document.body.children].map((e) => getComputedStyle(e).display === 'none'));
  if (screen.join() !== 'false,false,true,true') failures.push(`${theme.name}: .d-print-* changes the screen (hidden: ${screen.join(', ')})`);
  await pg.close();
}

async function run() {
  const failures = [];
  const missing = tools();
  if (missing) return [missing];
  const srv = await serve(ROOT);
  const browser = await launch();
  try {
    for (const theme of themes.built('bootstrap')) {
      const before = failures.length;
      await paper(browser, srv, theme, failures);
      await state(browser, srv, theme, failures);
      await pinned(browser, srv, theme, failures);
      await modal(browser, srv, theme, failures);
      await breaks(browser, srv, theme, failures);
      await utilities(browser, srv, theme, failures);
      console.log(`  ${theme.name}: ${failures.length - before ? `${failures.length - before} failure(s)` : 'prints'}`);
    }
  } finally {
    await browser.close();
    srv.close();
    fs.rmSync(TMP, { recursive: true, force: true });
  }
  return failures;
}

module.exports = { run };

if (require.main === module) {
  run().then((failures) => {
    if (failures.length) {
      console.error(`\n${failures.length} failure(s):\n  ${failures.join('\n  ')}`);
      process.exit(1);
    }
    console.log('print: ok');
  });
}
