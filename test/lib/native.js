// Native markup and Bootstrap's, told apart, for suites that ask the core
// build about the first and the build with the Bootstrap layer about the
// second (lib/themes.js).
//
// A Bootstrap class is one stock bootstrap.css defines, apart from the state
// classes the library's own components still read (STATE).
//
//   buildFor(html)     the build that draws a piece of markup: 'bootstrap'
//                      when it names a Bootstrap class, or else 'core'
//   fixtures(browser)  the one-of-everything fixture, as
//     .core            its native markup alone: a Bootstrap control (.btn,
//                      .form-control) goes, whole; any other Bootstrap
//                      element goes too, unless library elements are inside
//                      it: then it stays as a plain box round them; and a
//                      library element that also carries a Bootstrap class
//                      (.d-none on a .m3-card) keeps its own classes only
//     .bootstrap       all of it
//
// In both, an element that is, holds or stands beside Bootstrap markup in one
// specimen is marked data-near (a section only gathers specimens, so it does
// not count). test/core.js proves that everything else is styled alike in
// both builds, in every state, so a slow suite looks at all of the core page
// and only at the marked part of the other.
//
// Both are in Material's vocabulary: themes.adapt() rewrites them.
const fs = require('fs');
const path = require('path');
const ledger = require('./ledger');

const ROOT = path.resolve(__dirname, '../..');

// Unprefixed classes the library's own components still read as state
// (.active, .disabled): test/ledger/independence.json lists them until they
// are gone, and until then they are native markup too.
const STATE = new Set(ledger.read('independence').flatMap((g) => Object.keys(g.entries)).filter((k) => k.startsWith('.')).map((k) => k.slice(1)));

// Every class name a stylesheet's text mentions in a selector.
function classNames(css) {
  return new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '').matchAll(/\.(-?[a-z_][\w-]*)/gi)].map((m) => m[1]));
}

let stock;
function stockClasses() {
  if (!stock) stock = classNames(fs.readFileSync(require.resolve('bootstrap/dist/css/bootstrap.css'), 'utf8'));
  return stock;
}

// The build that draws `html`.
function buildFor(html) {
  const set = stockClasses();
  const names = [...html.matchAll(/\sclass=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].flatMap((m) => (m[1] ?? m[2] ?? m[3]).split(/\s+/));
  return names.some((c) => set.has(c) && !STATE.has(c)) ? 'bootstrap' : 'core';
}

function split([stockList, prefix]) {
  const set = new Set(stockList);
  const own = (el) => [...el.classList].some((c) => c.startsWith(`${prefix}-`));
  const CONTROL = 'button, a, input, select, textarea, label, summary, details';
  for (const el of document.body.querySelectorAll('[class]')) {
    if (![...el.classList].some((c) => set.has(c))) continue;
    let top = el;
    while (top.parentElement && !top.parentElement.matches('section, #sink, body')) top = top.parentElement;
    for (const n of [top, ...top.querySelectorAll('*')]) n.setAttribute('data-near', '');
  }
  const mixed = document.body.innerHTML;
  let removed = 0;
  for (const el of [...document.body.querySelectorAll('[class]')]) {
    if (!el.isConnected) continue;
    const theirs = [...el.classList].filter((c) => set.has(c));
    if (!theirs.length) continue;
    if (!own(el) && (el.matches(CONTROL) || !el.querySelector(`[class*="${prefix}-"]`))) { el.remove(); removed++; continue; }
    el.classList.remove(...theirs);
    if (!el.classList.length) el.removeAttribute('class');
  }
  return { mixed, native: document.body.innerHTML, removed, kept: document.querySelectorAll(`#sink [class*="${prefix}-"]`).length };
}

// Parsed with scripts off, and with what it asks for from elsewhere refused.
let cached;
async function fixtures(browser) {
  if (cached) return cached;
  const text = fs.readFileSync(path.join(ROOT, 'test/fixtures/sink.html'), 'utf8');
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.route('**://**', (r) => r.abort());
    await page.setContent(text, { waitUntil: 'domcontentloaded' });
    const got = await page.evaluate(split, [[...stockClasses()].filter((c) => !STATE.has(c)), 'm3']);
    if (got.removed < 50 || got.kept < 300) throw new Error(`the fixture is not what it should be: ${got.removed} Bootstrap elements, ${got.kept} library elements`);
    const whole = (body) => `${text.slice(0, text.indexOf('<body>') + 6)}${body}</body></html>`;
    cached = { core: whole(got.native), bootstrap: whole(got.mixed) };
  } finally {
    await context.close();
  }
  return cached;
}

module.exports = { STATE, classNames, stockClasses, buildFor, fixtures };
