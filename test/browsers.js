// Cross-browser smoke test: every built theme renders the one-of-everything
// fixture (test/fixtures/sink.html) in Firefox and WebKit as it does in
// Chromium, the browser every other suite runs in.
//
// Compared, per library element, in light and dark: the values that do not
// depend on text metrics -- display, position, box-sizing, paddings, border
// widths and radius, colours, opacity, cursor -- and the block size of
// controls whose height the theme sets (anything whose height does not
// follow its text). Colours are compared in sRGB (each browser converts them
// with color-mix(in srgb, ...); channels clamped, within 1/255), so
// serialisation differences (rgb() vs oklch() vs color(srgb ...)) are not
// reported; lengths to 0.5px. A difference is a failure unless
// it is in EXPECTED with the reason.
//
// Firefox and WebKit come from Playwright (npx playwright-core install
// firefox webkit); a browser that is not installed is skipped with a note,
// and CI installs both.
const fs = require('fs');
const path = require('path');
const pw = require('playwright-core');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

const ROOT = themes.ROOT;
const OTHERS = ['firefox', 'webkit'];

const COLOURS = ['color', 'background-color', 'border-top-color', 'border-bottom-color', 'outline-color'];
const LENGTHS = [
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'border-top-width', 'border-right-width',
  'border-bottom-width', 'border-left-width', 'border-top-left-radius', 'border-bottom-right-radius', 'font-size',
];
const KEYWORDS = ['display', 'position', 'box-sizing', 'opacity', 'cursor', 'font-weight', 'visibility'];

// Differences that are the browsers', not the library's, with the reason.
// [element-key pattern, property pattern, browser pattern]
const EXPECTED = [
  // Chromium's UA stylesheet computes cursor: pointer on a link; WebKit's
  // computes auto and shows the hand at hit-test time. The library sets no
  // cursor on these links.
  [/^a\./, /^cursor$/, /^webkit$/],
];

const OPEN = `<script>addEventListener('DOMContentLoaded',()=>{for(const p of document.querySelectorAll('[popover]')){try{p.showPopover()}catch{}}for(const d of document.querySelectorAll('dialog[data-modal]')){try{d.showModal()}catch{}}})<\/script>`;
const STILL = '<style>*,*::before,*::after{transition:none!important;animation:none!important}</style>';

async function capture(browser, url, scheme, prefix) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce' });
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const rows = await page.evaluate(({ COLOURS, LENGTHS, KEYWORDS, prefix }) => {
    // Every engine serialises a color-mix() in srgb as color(srgb ...).
    const probe = document.createElement('i');
    document.body.append(probe);
    const colour = (v) => {
      probe.style.color = '';
      probe.style.color = `color-mix(in srgb, ${v} 100%, transparent)`;
      return getComputedStyle(probe).color;
    };
    const out = [];
    let i = 0;
    for (const el of document.querySelectorAll('body *')) {
      const key = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}#${i++}`;
      if (![...el.classList].some((c) => c.startsWith(`${prefix}-`))) continue;
      const cs = getComputedStyle(el);
      const v = {};
      for (const p of COLOURS) v[p] = colour(cs.getPropertyValue(p));
      for (const p of LENGTHS) v[p] = parseFloat(cs.getPropertyValue(p)) || 0;
      for (const p of KEYWORDS) v[p] = cs.getPropertyValue(p);
      // Block size only where the theme sets it: compare against the
      // element's own text-free height by checking a fixed (non-auto) value.
      const h = el.style.height;
      el.style.height = 'auto';
      const auto = el.getBoundingClientRect().height;
      el.style.height = h;
      const real = el.getBoundingClientRect().height;
      v.height = Math.round(real * 2) / 2;
      v.fixed = cs.display !== 'none' && Math.abs(real - auto) > 0.5;
      out.push([key, v]);
    }
    return out;
  }, { COLOURS, LENGTHS, KEYWORDS, prefix });
  await page.close();
  return rows;
}

// Colours as [r, g, b, a] on 0-255 (alpha 0-1), from the forms canvas
// serialisation produces: #rrggbb, rgb()/rgba(), color(srgb ...).
function rgba(v) {
  let m = /^#([0-9a-f]{6})$/i.exec(v);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
  m = /^rgba?\(([^)]*)\)$/.exec(v);
  if (m) {
    const n = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return [n[0], n[1], n[2], n[3] ?? 1];
  }
  m = /^color\(srgb ([^)]*)\)$/.exec(v);
  if (m) {
    const n = m[1].split(/[\s/]+/).filter(Boolean).map(Number);
    const c = (x) => Math.min(255, Math.max(0, x * 255));
    return [c(n[0]), c(n[1]), c(n[2]), n[3] ?? 1];
  }
  return null;
}

function same(p, a, b) {
  if (typeof a === 'number') return Math.abs(a - b) <= 0.5;
  if (COLOURS.includes(p)) {
    const x = rgba(a);
    const y = rgba(b);
    if (x && y) return (x[3] === 0 && y[3] === 0) || (x.slice(0, 3).every((c, i) => Math.abs(c - y[i]) <= 1) && Math.abs(x[3] - y[3]) <= 0.01);
  }
  return a === b;
}

function compare(base, other, name) {
  const want = new Map(base);
  const diffs = [];
  for (const [key, v] of other) {
    const w = want.get(key);
    if (!w) continue;
    for (const p of Object.keys(w)) {
      if (p === 'fixed' || (p === 'height' && !w.fixed && !v.fixed)) continue;
      const a = w[p];
      const b = v[p];
      if (b === undefined) continue;
      if (!same(p, a, b) && !EXPECTED.some(([k, prop, br]) => k.test(key) && prop.test(p) && br.test(name))) diffs.push(`${key} ${p}: chromium ${a}, ${name} ${b}`);
    }
  }
  return diffs;
}

async function run() {
  const failures = [];
  const notes = [];
  const available = [];
  for (const name of OTHERS) {
    try {
      if (fs.existsSync(pw[name].executablePath())) available.push(name);
      else notes.push(`${name} not installed (npx playwright-core install ${name})`);
    } catch {
      notes.push(`${name} not installed`);
    }
  }
  if (!available.length) {
    console.log(`[browsers] skipped: ${notes.join('; ')}`);
    return [];
  }
  const fixture = fs.readFileSync(path.join(ROOT, 'test/fixtures/sink.html'), 'utf8');
  const list = themes.built('bootstrap');
  const files = {};
  for (const t of list) {
    files[`/${t.name}.css`] = themes.css(t);
    files[`/${t.name}.html`] = themes.adapt(fixture, t).replace('<!--HEAD-->', `<style>@import url("/${t.name}.css");</style>${STILL}${OPEN}`);
  }
  const server = await serve(ROOT, files);
  const browsers = { chromium: await launch() };
  for (const name of available) browsers[name] = await pw[name].launch();
  const report = [];
  try {
    for (const t of list) {
      let n = 0;
      for (const scheme of ['light', 'dark']) {
        const url = `http://127.0.0.1:${server.port}/${t.name}.html`;
        const base = await capture(browsers.chromium, url, scheme, t.prefix);
        n = base.length;
        if (n < 200) failures.push(`${t.name} ${scheme}: only ${n} library elements in Chromium; the page may not have rendered`);
        for (const name of available) {
          const diffs = compare(base, await capture(browsers[name], url, scheme, t.prefix), name);
          if (diffs.length) {
            failures.push(`${t.name} ${scheme} ${name}: ${diffs.length} value(s) differ from Chromium`);
            for (const d of diffs.slice(0, 10)) failures.push(`    ${d}`);
            if (diffs.length > 10) failures.push(`    ... and ${diffs.length - 10} more`);
          }
        }
      }
      report.push(`${t.name} ${n}`);
    }
  } finally {
    for (const b of Object.values(browsers)) await b.close();
    server.close();
  }
  console.log(`[browsers] ${available.join(', ')} vs chromium, elements per theme: ${report.join(', ')}${notes.length ? ` (${notes.join('; ')})` : ''}: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run, compare, capture, EXPECTED };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
