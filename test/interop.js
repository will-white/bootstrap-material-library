// Bootstrap interop: every class Bootstrap 5.3 defines is one this library
// styles, in every built theme (no browser).
//
// The README offers the library as a replacement for bootstrap.css, so a
// class of Bootstrap's that no theme styles is a page that silently loses
// something. The class list is read from the `bootstrap` dev dependency's own
// stylesheet, so a Bootstrap upgrade that adds a class fails here until the
// class is styled or listed below.
//
//   missing  a Bootstrap class absent from a theme's stylesheet and from both
//            lists below;
//   stale    a listed class that every theme now styles, or that Bootstrap no
//            longer has: remove it from the list.
//
// Presence is all this asks. That a class does what Bootstrap's does is
// test/likeness.js, test/anatomy.js and test/bootstrap-js.js.
const fs = require('fs');
const themes = require('./lib/themes');

// Left out on purpose, with the reason the README gives.
const LEFT_OUT = [
  { why: 'Bootstrap\'s arrow placement; tooltips and popovers have no arrow (README, Interop table)', classes: ['auto', 'top', 'end', 'bottom', 'start'].flatMap((d) => [`bs-tooltip-${d}`, `bs-popover-${d}`]) },
  { why: 'placeholder sizes are not shipped (README, Interop table)', classes: ['placeholder-xs', 'placeholder-sm', 'placeholder-lg'] },
];

// Gaps: Bootstrap's classes that do nothing here yet. Style one and the
// suite asks for its line to go. Do not add to this list to pass.
const UP = ['sm', 'md', 'lg', 'xl', 'xxl'];
const GAPS = [
  { what: 'heading sizes on other elements', classes: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] },
  { what: 'tables that scroll below a breakpoint', classes: UP.map((b) => `table-responsive-${b}`) },
  { what: 'dialogs that fill the screen below a breakpoint', classes: UP.map((b) => `modal-fullscreen-${b}-down`) },
  { what: 'menu alignment from a breakpoint up', classes: UP.flatMap((b) => [`dropdown-menu-${b}-start`, `dropdown-menu-${b}-end`]) },
  { what: 'label alignment in horizontal forms', classes: ['col-form-label', 'col-form-label-sm', 'col-form-label-lg'] },
  { what: 'component sizes', classes: ['input-group-sm', 'input-group-lg', 'pagination-sm', 'pagination-lg'] },
  { what: 'tabs and pills in a card header', classes: ['card-header-tabs', 'card-header-pills'] },
  { what: 'the scrolling navbar', classes: ['navbar-nav-scroll'] },
  { what: 'dark variants', classes: ['dropdown-menu-dark', 'carousel-dark'] },
  { what: 'the nudge of a static backdrop', classes: ['modal-static'] },
  { what: 'half-opaque text', classes: ['text-black-50', 'text-white-50'] },
  { what: 'link offset on hover, and an underline at 0', classes: ['link-offset-1-hover', 'link-offset-2-hover', 'link-offset-3-hover', 'link-underline-opacity-0', 'link-underline-opacity-0-hover'] },
];

function classNames(css) {
  return new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '').matchAll(/\.(-?[a-z_][\w-]*)/gi)].map((m) => m[1]));
}

async function run() {
  const failures = [];
  const stock = classNames(fs.readFileSync(require.resolve('bootstrap/dist/css/bootstrap.css'), 'utf8'));
  if (stock.size < 1500) return [`only ${stock.size} classes read from bootstrap.css: the reader is broken`];
  const list = themes.built();
  const styled = new Map(list.map((t) => [t.name, classNames(themes.css(t))]));
  const listed = new Set([...LEFT_OUT, ...GAPS].flatMap((g) => g.classes));

  for (const [name, own] of styled) {
    const missing = [...stock].filter((c) => !own.has(c) && !listed.has(c));
    if (missing.length) failures.push(`${name}: does not style Bootstrap's ${missing.map((c) => `.${c}`).join(' ')}`);
  }
  for (const c of listed) {
    if (!stock.has(c)) failures.push(`.${c} is listed in test/interop.js but Bootstrap does not define it: remove it`);
    else if ([...styled.values()].every((own) => own.has(c))) failures.push(`.${c} is listed in test/interop.js as missing, and every theme now styles it: remove it`);
  }
  if (!failures.length) {
    const gaps = GAPS.reduce((n, g) => n + g.classes.length, 0);
    console.log(`[interop] ${stock.size} Bootstrap classes in ${list.length} themes: ${stock.size - listed.size} styled, ${listed.size - gaps} left out on purpose, ${gaps} known gaps (${GAPS.map((g) => g.what).join('; ')})`);
  }
  return failures;
}

module.exports = { run };
if (require.main === module) {
  run().then((f) => { f.forEach((x) => console.log(`  ${x}`)); process.exit(f.length ? 1 : 0); });
}
