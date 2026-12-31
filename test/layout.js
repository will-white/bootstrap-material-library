// Bootstrap's grid and responsive utilities, measured against stock
// Bootstrap on both sides of every breakpoint, ltr and rtl, in every theme.
//
//   classes   every class that exists at a breakpoint (.col-md-4, .d-lg-none,
//             .me-xl-auto, .container-sm ...) and its plain counterpart
//             (.col-4, .d-none). The list is read from the installed
//             Bootstrap's stylesheet, so one it adds is asked for here. Each
//             is worn by an element of its own, and the layout properties it
//             computes to must be stock's.
//   layouts   pages that use the classes together, where what matters is
//             where things land: every box within a pixel of stock's.
//   parts     components inside an alignment class, and validation feedback
//             beside its field: every part is on or off, and its text at the
//             side, that stock gives it, and in a filled card (.text-bg-*)
//             in the card's colour, as in stock.
//   stacks    vertical button groups: the corners stock squares are the
//             theme's joined ones, the others a lone button's.
//   shares    button groups, toolbars, tabs and placeholders in a box of a fixed
//             width: whether the parts fill it, stay inside it, share a row and
//             are one height.
//   groups    list groups (plain, flush, horizontal from each breakpoint) and
//             flush accordions, on their own and in a card: how many lines
//             are drawn between two neighbours and around the group, which
//             corners are round, and which items share a row.
//
// Stock is bootstrap.css, in rtl its own bootstrap.rtl.css: the library
// serves both directions from one stylesheet with logical properties. The
// CSS grid (.grid, .g-col-*) is opt-in in stock and compiled in here.
//
//   node test/layout.js [theme ...]
const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const sass = require('sass');
const { launch } = require('./lib/browser');
const themes = require('./lib/themes');

const BOOTSTRAP = path.dirname(require.resolve('bootstrap/package.json'));
const BREAKPOINTS = { sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1400 };
const WIDTHS = [360, ...Object.values(BREAKPOINTS).flatMap((w) => [w - 1, w])];
const DIRECTIONS = ['ltr', 'rtl'];

// What a layout class may set. Colour and type are the theme's own.
const PROPERTIES = [
  'display', 'position', 'float', 'width', 'max-width', 'object-fit', 'text-align', 'order',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'justify-content', 'align-items', 'align-content', 'align-self',
  'row-gap', 'column-gap', 'grid-column-start', 'grid-column-end',
];

// Classes with a breakpoint in the name that are a component's, not the
// layout's: test/variants.js and test/bootstrap-js.js use them.
const COMPONENTS = /^(navbar|offcanvas|modal|dropdown|table|list-group|sticky)-/;

// Where a theme means to differ: [theme, class, property, why]. An entry that
// no longer matches fails, so the list cannot outlive its reasons.
const EXCEPTIONS = [];

// --- stock ----------------------------------------------------------------

function cssGrid() {
  const scss = '@import "functions"; $enable-cssgrid: true; @import "variables"; @import "variables-dark"; @import "maps"; @import "mixins"; @import "grid";';
  const root = postcss.parse(sass.compileString(scss, { loadPaths: [path.join(BOOTSTRAP, 'scss')], quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function'], logger: sass.Logger.silent }).css);
  root.walkRules((r) => { if (!/^\.(grid|g-col|g-start)/.test(r.selector)) r.remove(); });
  root.walkAtRules((a) => { if (!a.nodes || !a.nodes.length) a.remove(); });
  return root.toString();
}

function stock(dir, grid) {
  return fs.readFileSync(path.join(BOOTSTRAP, 'dist/css', dir === 'rtl' ? 'bootstrap.rtl.css' : 'bootstrap.css'), 'utf8') + grid;
}

// Every class with a breakpoint in its name, and the same one without.
function classes(css) {
  const all = new Set();
  postcss.parse(css).walkRules((r) => { for (const m of r.selector.matchAll(/\.([a-z][\w-]*)/gi)) all.add(m[1]); });
  const out = new Set(['container']);
  for (const name of all) {
    const plain = name.replace(/-(sm|md|lg|xl|xxl)(?=-|$)/, '');
    if (plain === name || COMPONENTS.test(name)) continue;
    // .btn-sm and .form-select-lg are sizes: a breakpoint class comes in all five.
    if (!Object.keys(BREAKPOINTS).every((bp) => all.has(name.replace(/-(sm|md|lg|xl|xxl)(?=-|$)/, `-${bp}`)))) continue;
    out.add(name);
    if (all.has(plain)) out.add(plain);
  }
  return [...out].sort();
}

// --- the pages ------------------------------------------------------------

const RESET = 'html,body{margin:0;padding:0}html{scrollbar-width:none}*{transition:none!important}';

// The parent each kind of class works in. The probe is empty, so nothing the
// theme says about text reaches its size.
function specimen(name) {
  if (/^row-cols/.test(name)) return `<div class="row ${name}"><i data-c="${name}"></i></div>`;
  if (/^g[xy]?-/.test(name) && !/^g-(col|start)/.test(name)) return `<div class="row ${name}" data-c="${name}"><i data-c="${name}|child"></i></div>`;
  if (/^(col|offset)(-|$)/.test(name)) return `<div class="row"><div class="${name}" data-c="${name}"></div></div>`;
  if (/^g-(col|start)/.test(name)) return `<div class="grid"><div class="${name}" data-c="${name}"></div></div>`;
  if (/^(gap|row-gap|column-gap)/.test(name)) return `<div style="display:grid" class="${name}" data-c="${name}"></div>`;
  return `<div class="${name}" data-c="${name}"></div>`;
}

const box = (cls, content = '', h = 20) => `<div class="${cls}" data-b="${cls}"><div data-b="${cls} content" style="height:${h}px">${content}</div></div>`;
const LAYOUTS = {
  'equal columns': `<div class="container" data-b="container"><div class="row" data-b="row">${box('col')}${box('col')}${box('col')}</div></div>`,
  'columns that stack below a breakpoint': ['sm', 'md', 'lg', 'xl', 'xxl'].map((bp) => `<div class="container" data-b="container"><div class="row">${box(`col-${bp}-8`)}${box(`col-${bp}-4`)}</div></div>`).join(''),
  'mixed sizes': `<div class="container"><div class="row">${box('col-12 col-sm-6 col-lg-3')}${box('col-6 col-sm-6 col-lg-3')}${box('col-6 col-md-8 col-lg-3')}${box('col-md-4 col-lg-3')}</div></div>`,
  'columns that wrap': `<div class="container"><div class="row">${box('col-9')}${box('col-4')}${box('col-6')}</div></div>`,
  'one sized, the rest equal': `<div class="container"><div class="row">${box('col')}${box('col-6')}${box('col')}</div></div>`,
  'as wide as its content': `<div class="container"><div class="row justify-content-md-center">${box('col col-lg-2')}${box('col-md-auto', '<i style="display:block;width:137px"></i>')}${box('col col-lg-2')}</div></div>`,
  offsets: `<div class="container"><div class="row">${box('col-md-4')}${box('col-md-4 offset-md-4')}</div><div class="row">${box('col-sm-5 col-md-6')}${box('col-sm-5 offset-sm-2 col-md-6 offset-md-0')}</div><div class="row">${box('col-md-3 ms-md-auto')}${box('col-md-3 ms-md-auto')}</div></div>`,
  order: `<div class="container"><div class="row">${box('col order-last')}${box('col')}${box('col order-first')}</div><div class="row">${box('col-md order-md-3')}${box('col-md order-md-1')}${box('col-md order-md-2')}</div></div>`,
  'nested rows': `<div class="container"><div class="row"><div class="col-sm-9" data-b="outer"><div class="row">${box('col-8 col-sm-6')}${box('col-4 col-sm-6')}</div></div>${box('col-sm-3')}</div></div>`,
  gutters: ['g-0', 'g-2', 'gx-5', 'gy-5', 'g-2 g-lg-3', 'gx-md-5 gy-1'].map((g) => `<div class="container overflow-hidden"><div class="row ${g}" data-b="row ${g}">${box('col-6')}${box('col-6')}${box('col-6')}${box('col-6')}</div></div>`).join(''),
  'row columns': ['row-cols-2', 'row-cols-auto', 'row-cols-1 row-cols-sm-2 row-cols-md-4', 'row-cols-2 row-cols-lg-5 g-2 g-lg-3'].map((r) => `<div class="container"><div class="row ${r}">${Array.from({ length: 5 }, () => box('col', '<i style="display:block;width:40px"></i>')).join('')}</div></div>`).join(''),
  'alignment in a row': `<div class="container">${['align-items-start', 'align-items-center', 'align-items-end'].map((a) => `<div class="row ${a}" style="min-height:100px">${box('col', '', 20)}${box('col', '', 50)}${box('col align-self-end')}</div>`).join('')}${['start', 'center', 'end', 'around', 'between', 'evenly'].map((j) => `<div class="row justify-content-${j}">${box('col-4')}${box('col-4')}</div>`).join('')}</div>`,
  'column break': `<div class="container"><div class="row">${box('col-6 col-sm-3')}${box('col-6 col-sm-3')}<div class="w-100 d-none d-md-block"></div>${box('col-6 col-sm-3')}</div></div>`,
  containers: ['container', 'container-sm', 'container-md', 'container-lg', 'container-xl', 'container-xxl', 'container-fluid'].map((c) => box(c)).join(''),
  'CSS grid': `<div class="grid" data-b="grid">${box('g-col-6 g-col-md-4')}${box('g-col-6 g-col-md-4')}${box('g-col-6 g-col-md-4')}</div><div class="grid" style="--bs-columns:10;--bs-gap:1rem">${box('g-col-3 g-start-2')}${box('g-col-4 g-start-6')}</div>`,
  'side by side from a breakpoint': `<div class="d-flex flex-column flex-md-row gap-2 gap-md-4 p-3 p-lg-5" data-b="flex">${box('flex-fill')}${box('me-md-auto')}${box('order-md-first ms-lg-3')}</div>`,
  'shown and hidden': `<div>${box('d-none d-md-block')}${box('d-md-none')}${box('d-block d-lg-none')}${box('d-none d-sm-inline-block d-xl-none w-50')}</div>`,
  floats: `<div class="clearfix" data-b="clearfix">${box('float-sm-start w-25')}${box('float-sm-end w-25')}${box('float-md-start w-25')}</div><div class="clearfix">${box('float-start float-md-none w-25')}${box('float-end float-lg-start w-25')}</div>`,
};

// Parts of components, each marked data-c with a name of its own. The parts
// own their alignment (m.emit-ownership) and take a class's around them.
const part = (tag, cls, inner = 'x') => `<${tag} class="${cls}" data-c="PLACE ${cls}">${inner}</${tag}>`;
const FAMILIES = [
  part('div', 'card', part('div', 'card-header') + part('div', 'card-body', part('h5', 'card-title') + part('h6', 'card-subtitle') + part('p', 'card-text')) + part('div', 'card-footer')),
  part('div', 'alert alert-info', part('h4', 'alert-heading')),
  part('ul', 'list-group', part('li', 'list-group-item')),
  part('div', 'dropdown', part('ul', 'dropdown-menu', `<li>${part('h6', 'dropdown-header')}</li><li>${part('a', 'dropdown-item')}</li>`)),
  part('div', 'tooltip', 'x'),
  part('div', 'popover', part('h3', 'popover-header') + part('div', 'popover-body')),
  part('div', 'toast show', part('div', 'toast-header') + part('div', 'toast-body')),
  part('div', 'modal-content', `<div class="modal-header">${part('h5', 'modal-title')}</div>${part('div', 'modal-body')}`),
  part('nav', 'nav flex-column', part('a', 'nav-link')) + part('nav', 'nav nav-pills flex-column', part('a', 'nav-link active')),
].join('');
// A filled card's text is all in the colour that reads on the fill.
const FILLS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'light', 'dark'];
const PARTS = [
  ...FILLS.map((f) => `<div class="card text-bg-${f}" data-ink>${[['div', 'card-header'], ['div', 'card-body'], ['h5', 'card-title'], ['h6', 'card-subtitle'], ['p', 'card-text'], ['div', 'card-footer']].map(([t, c]) => part(t, c).replaceAll('PLACE', `card text-bg-${f},`)).join('')}</div>`),
  ...['', 'text-start', 'text-center', 'text-end', 'text-md-center', 'text-center text-lg-end'].map((c) => `<div class="${c}">${FAMILIES.replaceAll('PLACE', c || 'no class')}</div>`),
  ...['nav-fill', 'nav-justified'].map((c) => `<ul class="nav nav-pills ${c}">${`<li class="nav-item">${part('a', 'nav-link')}</li>`.replaceAll('PLACE', c)}</ul>`),
  ...['nav-fill', 'nav-justified'].map((c) => `<nav class="nav nav-pills ${c}">${part('a', 'nav-link').replaceAll('PLACE', `bare ${c}`)}</nav>`),
  ...[['a plain field', ''], ['a valid field', 'is-valid'], ['an invalid field', 'is-invalid']].map(([w, c]) => `<div><input class="form-control ${c}">${['valid-feedback', 'invalid-feedback', 'valid-tooltip', 'invalid-tooltip'].map((f) => part('div', f)).join('').replaceAll('PLACE', w)}</div>`),
  ...[['valid', ''], ['invalid', 'required']].map(([w, a]) => `<form class="was-validated"><input class="form-control" ${a}>${['valid-feedback', 'invalid-feedback'].map((f) => part('div', f)).join('').replaceAll('PLACE', `was-validated, ${w}`)}</form>`),
].join('');

// Vertical button groups: plain, of inputs with labels, with dropdowns inside.
const button = (name, cls = '') => `<button type="button" class="btn btn-primary ${cls}" data-c="${name}">x</button>`;
const check = (name) => `<input type="radio" class="btn-check" name="stack" id="${name}"><label class="btn btn-primary" for="${name}" data-c="${name}">x</label>`;
const drop = (name) => `<div class="btn-group">${button(name, 'dropdown-toggle')}<ul class="dropdown-menu"></ul></div>`;
const STACKS = `${button('lone')}${[
  ['first', 'middle', 'last'].map((n) => button(n)).join(''),
  button('only'),
  ['first check', 'middle check', 'last check'].map(check).join(''),
  drop('first dropdown') + button('between dropdowns') + drop('middle dropdown') + drop('last dropdown'),
  button('before a toggle') + button('toggle', 'dropdown-toggle') + '<ul class="dropdown-menu"></ul>',
].map((s) => `<div class="btn-group-vertical">${s}</div>`).join('')}`;

function corners() {
  return [...document.querySelectorAll('[data-c]')].map((e) => {
    const s = getComputedStyle(e);
    return [e.dataset.c, ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => [c, s.getPropertyValue(`border-${c}-radius`)])];
  });
}

const LONG = 'A label with enough words in it to wrap';
const buttons = (...labels) => labels.map((l) => `<button type="button" class="btn btn-primary" data-f>${l}</button>`).join('');
const navLinks = (cls) => `<ul class="nav ${cls}">${['One', 'Two', 'A longer third'].map((l) => `<li class="nav-item"><a class="nav-link" href="#" data-f>${l}</a></li>`).join('')}</ul>`;
const SHARES = Object.entries({
  'button group': `<div class="btn-group">${buttons('L', 'M', 'R')}</div>`,
  'full-width button group': `<div class="btn-group w-100">${buttons('L', 'M', 'R')}</div>`,
  'full-width button group of inputs': `<div class="btn-group w-100">${['f1', 'f2'].map((n) => check(n).replace('data-c', 'data-f')).join('')}</div>`,
  'button group with a long label': `<div class="btn-group" style="width:240px">${buttons('L', LONG, 'R')}</div>`,
  'button group of words in a phone': `<div style="width:240px"><div class="btn-group">${buttons('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday')}</div></div>`,
  'button group of long labels in a phone': `<div style="width:300px"><div class="btn-group">${buttons('Save and go on', 'Save as a draft', 'Drop changes')}</div></div>`,
  'full-width split button': `<div class="btn-group w-100">${buttons('Split')}<button type="button" class="btn btn-primary dropdown-toggle dropdown-toggle-split" data-f></button></div>`,
  'toolbar with an input group': '<div class="btn-toolbar"><div class="btn-group" data-f><button type="button" class="btn btn-primary">1</button></div><div class="input-group" data-f><span class="input-group-text">@</span><input class="form-control"></div></div>',
  ...Object.fromEntries(['nav-tabs', 'nav-pills', 'nav-underline'].flatMap((c) => ['', ' nav-fill', ' nav-justified'].map((f) => [`.${c}${f.replace(' ', '.')}`, navLinks(c + f)]))),
  'list item with a heading and paragraphs': '<div class="list-group"><a class="list-group-item list-group-item-action" href="#"><div class="d-flex w-100 justify-content-between" data-f><h5>H</h5><small>1</small></div><p data-f>x</p><p data-f>y</p></a></div>',
  'list item with an icon': '<div class="list-group"><a class="list-group-item" href="#"><svg width="16" height="16" class="me-2" data-f></svg> <span data-f>x</span></a></div>',
  'list item with a picture': '<div class="list-group"><li class="list-group-item"><img alt="" width="32" height="32" class="me-2" data-f> <span data-f>x</span></li></div>',
  'list item with a checkbox': '<div class="list-group"><li class="list-group-item"><input type="checkbox" class="form-check-input me-1" data-f> <label class="form-check-label" data-f>x</label></li></div>',
  'quarter-width buttons': `<div class="d-flex" style="width:320px">${buttons('Mon', 'Tue', 'All the time', 'Any day').replaceAll('btn-primary', 'btn-primary w-25')}</div>`,
  'buttons in a phone-width row': `<div class="d-flex" style="width:300px">${buttons('Save and go on to the next', 'Save as a draft for later', 'Discard every change')}</div>`,
  'buttons in a grid': `<div style="display:grid;grid-template-columns:repeat(3,1fr);width:320px">${buttons('Save and go on', 'Save as a draft', 'Drop it all')}</div>`,
  'button in a narrow column': `<div style="width:130px">${buttons('Save and go on to the next').replace('btn-primary', 'btn-primary w-100')}</div>`,
  'shortened button': `<div style="width:120px">${buttons('Save and go on to the next').replace('btn-primary', 'btn-primary text-truncate w-100')}</div>`,
  'list item with two lines': '<div class="list-group"><li class="list-group-item"><strong data-f>x</strong><br><small data-f>y</small></li></div>',
  'list item with an icon after a paragraph': '<div class="list-group"><li class="list-group-item"><p data-f>x</p><svg width="16" height="16" data-f></svg> <small data-f>y</small></li></div>',
  'collapsed list items': '<div class="list-group"><li class="list-group-item" data-f>x</li><li class="list-group-item collapse" data-f><p>x</p></li><div class="list-group-item collapse" data-f><div>x</div><div>y</div></div></div>',
  'one paragraph in a list item': '<div class="list-group"><li class="list-group-item"><p class="mb-0" data-f>x</p></li></div>',
  ...Object.fromEntries(Object.entries({
    'field, long button': buttons('Subscribe to our monthly newsletter'), 'field, two long buttons': buttons('Search it all', 'Clear every filter'),
    'field, full-width button': buttons('Go').replace('btn-primary', 'btn-primary w-100'), 'field, dropdown': `<div class="dropdown">${buttons('Choose a filter')}</div>`,
  }).flatMap(([n, b]) => [[n, `<div class="d-flex" style="width:320px"><input class="form-control" data-f>${b}</div>`], [`${n}, the other way round`, `<div class="d-flex" style="width:320px">${b}<input class="form-control" data-f></div>`]])),
  'radio group in a horizontal form': '<fieldset class="row"><legend class="col-form-label col-sm-2" data-f>L</legend><div class="col-sm-10" data-f>x</div></fieldset>',
  'loading paragraphs': ['glow', 'wave'].map((c) => `<p class="placeholder-${c}" data-f><span class="placeholder col-6"></span></p>`).join(''),
}).map(([name, html]) => `<div data-shares="${name}" style="display:flow-root;width:600px">${html}</div>`).join('');

function shares() {
  return [...document.querySelectorAll('[data-shares]')].map((s) => {
    const box = (s.firstElementChild.style.width ? s.firstElementChild : s).getBoundingClientRect();
    const r = [...s.querySelectorAll('[data-f]')].map((e) => e.getBoundingClientRect());
    const nav = s.querySelector('.nav');
    const covered = r.reduce((n, b) => n + b.width, nav ? (r.length - 1) * (parseFloat(getComputedStyle(nav).columnGap) || 0) : 0);
    return [s.dataset.shares, {
      'fill the width': covered > box.width * 0.97,
      'stay inside': r.every((b) => b.right < box.right + 1 && b.left > box.left - 1),
      shown: r.filter((b) => b.height > 0).length,
      rows: r.filter((b, i) => !i || b.top >= r[i - 1].bottom - 1).length,
      // Beside buttons, a field is still wide enough to type in.
      'keep the field': [...s.querySelectorAll('input.form-control[data-f]')].every((e) => e.getBoundingClientRect().width > 60),
      'in the middle': !/^one /.test(s.dataset.shares) || Math.abs(r[0].top + r[0].bottom - s.querySelector('.list-group-item').getBoundingClientRect().top - s.querySelector('.list-group-item').getBoundingClientRect().bottom) < 3,
      'one height': /^(toolbar|radio|list|field|collapsed)/.test(s.dataset.shares) || r.every((b) => Math.abs(b.height - r[0].height) < 1),
    }];
  });
}

const ITEMS = {
  three: ['', '', ''], one: [''], two: ['', ''], 'active in the middle': ['', 'active', ''], 'disabled first': ['disabled', '', ''],
  action: Array(3).fill('list-group-item-action'), 'active action': ['', 'active', ''].map((c) => `list-group-item-action ${c}`), status: Array(3).fill('list-group-item-danger'),
};
const listGroup = (cls, items, attrs = '') => `<div class="list-group ${cls}" ${attrs}>${items.map((c) => `<a href="#" class="list-group-item ${c}">x</a>`).join('')}</div>`;
const accordionItem = '<div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button collapsed" type="button">x</button></h2></div>';
const GROUPS = [
  ...['', 'list-group-flush', 'list-group-horizontal', ...Object.keys(BREAKPOINTS).map((bp) => `list-group-horizontal-${bp}`)]
    .flatMap((cls) => Object.entries(ITEMS).map(([name, items]) => listGroup(cls, items, `data-g=".list-group${cls && `.${cls}`}, ${name}"`))),
  ...[1, 3].map((n) => `<div class="accordion accordion-flush" data-g=".accordion-flush of ${n}">${accordionItem.repeat(n)}</div>`),
  ...['accordion', 'list-group'].map((kind) => { const inner = kind === 'accordion' ? `<div class="accordion" data-g="an accordion in a flush one">${accordionItem.repeat(2)}</div>` : listGroup('', ['', ''], 'data-g="a list group in a flush one"'); return kind === 'accordion' ? `<div class="accordion accordion-flush"><div class="accordion-item"><div class="accordion-body">${inner}</div></div></div>` : `<div class="list-group list-group-flush"><div class="list-group-item">${inner}</div></div>`; }),
  `<div class="card border-0" data-g="borderless card of body, list, body"><div class="card-body">x</div>${listGroup('list-group-flush', ['', ''])}<div class="card-body">x</div></div>`,
  // The card's own children are the neighbours here.
  ...[['body, list, body', 'bLb'], ['list, body', 'Lb'], ['body, list', 'bL'], ['header, list, footer', 'hLf'], ['list alone', 'L']].map(([name, parts]) => `<div class="card" data-g="card of ${name}">${
    [...parts].map((p) => ({ b: '<div class="card-body">x</div>', h: '<div class="card-header">x</div>', f: '<div class="card-footer">x</div>', L: listGroup('list-group-flush', ['', '']) }[p])).join('')}</div>`),
].join('');

function edges() {
  const drawn = (e, side) => { const s = getComputedStyle(e); return parseFloat(s[`border-${side}-width`]) > 0 && s[`border-${side}-style`] !== 'none' && !/(, 0\)|\/ 0\)|^transparent)$/.test(s[`border-${side}-color`]) ? 1 : 0; };
  // The lines at a side of a box: its own, and those of the list item in it
  // that lies along that side.
  const lines = (e, side) => drawn(e, side) + (e.matches('.list-group') ? drawn(side === 'top' ? e.firstElementChild : e.lastElementChild, side) : 0);
  return [...document.querySelectorAll('[data-g]')].map((g) => {
    const items = [...g.children];
    const inCard = g.matches('.card');
    const out = {};
    items.forEach((e, i) => {
      const name = `item ${i + 1}`;
      const r = e.getBoundingClientRect();
      const before = i && items[i - 1].getBoundingClientRect();
      const beside = i > 0 && Math.abs(r.top - before.top) < 2;
      if (i) {
        const [end, start] = !beside ? ['bottom', 'top'] : r.left > before.left ? ['right', 'left'] : ['left', 'right'];
        out[`${name} is`] = beside ? 'beside the one before' : 'below the one before';
        // An active item laid over its neighbour's line is one line.
        const over = beside ? before.width + r.width - (Math.max(r.right, before.right) - Math.min(r.left, before.left)) : before.bottom - r.top;
        const n = lines(items[i - 1], end) + lines(e, start);
        out[`lines before ${name}`] = n > 1 && over > 0.5 ? 1 : n;
      }
      if (inCard) return;
      const alone = (side) => ({ top: !i || beside, bottom: i === items.length - 1 || Math.abs(items[i + 1].getBoundingClientRect().top - r.top) < 2 }[side]);
      for (const side of ['top', 'bottom']) if (alone(side)) out[`line at the ${side} of ${name}`] = drawn(e, side);
      if (!g.matches('.accordion')) for (const c of ['top-left', 'top-right', 'bottom-right', 'bottom-left']) out[`${name} ${c}`] = parseFloat(getComputedStyle(e)[`border-${c}-radius`]) > 0 ? 'round' : 'square';
    });
    if (!inCard) for (const [i, side] of [[0, 'left'], [items.length - 1, 'right']]) out[`line at the ${side}`] = drawn(items[document.dir === 'rtl' ? items.length - 1 - i : i], side);
    return [g.dataset.g, out];
  });
}

// On screen or not, rather than which display: that is the theme's.
function sides(dir) {
  return [...document.querySelectorAll('[data-c]')].map((e) => {
    const s = getComputedStyle(e);
    const v = s.textAlign;
    const fill = e.closest('[data-ink]');
    return [e.dataset.c, s.display === 'none' ? 'hidden' : 'shown', /^(left|right|center)$/.test(v) ? v : (/start$/.test(v)) === (dir === 'ltr') ? 'left' : 'right', !fill || s.color === getComputedStyle(fill).color];
  });
}

function page(css, dir, body) {
  return `<!doctype html><html lang="en" dir="${dir}"><head><meta charset="utf-8"><style>${css}</style><style>${RESET}</style></head><body>${body}</body></html>`;
}

/* global document, getComputedStyle */
function computed({ props, dir }) {
  // start and end, as the side they mean here.
  const side = (v) => (/^(inline-)?(start|end)$/.test(v) ? ((/start$/.test(v)) === (dir === 'ltr') ? 'left' : 'right') : v);
  return [...document.querySelectorAll('[data-c]')].map((e) => {
    const s = getComputedStyle(e);
    return [e.dataset.c, props.map((p) => (p === 'float' || p === 'text-align' ? side(s.getPropertyValue(p)) : s.getPropertyValue(p)))];
  });
}

function boxes() {
  return [...document.querySelectorAll('[data-layout]')].map((l) => {
    const o = l.getBoundingClientRect();
    return [l.dataset.layout, [...l.querySelectorAll('[data-b]')].map((e) => {
      const r = e.getBoundingClientRect();
      return [e.dataset.b, r.width || r.height ? [r.x - o.x, r.y - o.y, r.width, r.height] : null];
    })];
  });
}

async function measure(browser, css, dir, names) {
  const read = async (body, fn, arg) => {
    const p = await browser.newPage({ viewport: { width: WIDTHS[0], height: 900 }, reducedMotion: 'reduce' });
    await p.setContent(page(css, dir, body));
    const out = {};
    for (const width of WIDTHS) {
      await p.setViewportSize({ width, height: 900 });
      out[width] = await p.evaluate(fn, arg);
    }
    await p.close();
    return out;
  };
  const [styles, layouts, parts, stacks, groups, fills] = await Promise.all([
    read(names.map(specimen).join(''), computed, { props: PROPERTIES, dir }),
    read(Object.entries(LAYOUTS).map(([k, v]) => `<section data-layout="${k}" style="display:flow-root;overflow:hidden">${v}</section>`).join(''), boxes),
    read(PARTS, sides, dir),
    read(STACKS, corners),
    read(GROUPS, edges),
    read(SHARES, shares),
  ]);
  return { styles, layouts, parts, stacks, groups, fills };
}

// "12px" and "12.0001px" are one width.
const near = (a, b) => a === b || (/^-?[\d.]+px$/.test(a) && /^-?[\d.]+px$/.test(b) && Math.abs(parseFloat(a) - parseFloat(b)) < 0.1);
const list = (b) => (b ? b.map((n) => Math.round(n * 10) / 10).join(' ') : 'not rendered');

async function run(opts = {}) {
  const wanted = opts.themes || (require.main === module ? process.argv.slice(2) : []);
  const failures = [];
  const used = new Set();
  const grid = cssGrid();
  const names = classes(stock('ltr', grid));
  const built = themes.built('bootstrap').filter((t) => !wanted.length || wanted.includes(t.name));
  const browser = await launch();
  try {
    for (const dir of DIRECTIONS) {
      const control = await measure(browser, stock(dir, grid), dir, names);
      for (const theme of built) {
        const own = await measure(browser, themes.css(theme), dir, names);
        // One line for a class or a layout, however many widths it is wrong at.
        const wrong = new Map();
        const add = (key, width, detail) => { if (!wrong.has(key)) wrong.set(key, { detail, widths: [] }); if (!wrong.get(key).widths.includes(width)) wrong.get(key).widths.push(width); };
        for (const width of WIDTHS) {
          control.styles[width].forEach(([name, values], i) => values.forEach((v, p) => {
            const mine = own.styles[width][i][1][p];
            if (near(v, mine)) return;
            const e = EXCEPTIONS.findIndex((x) => x[0] === theme.name && x[1] === name && x[2] === PROPERTIES[p]);
            if (e >= 0) used.add(e);
            else add(`.${name} ${PROPERTIES[p]}`, width, `is ${mine}, stock ${v}`);
          }));
          control.parts[width].forEach(([name, on, side, ink], i) => {
            const [, onHere, sideHere, inkHere] = own.parts[width][i];
            if (on !== onHere) add(`part "${name}"`, width, `is ${onHere}, stock ${on}`);
            else if (ink !== inkHere) add(`part "${name}"`, width, `text is ${inkHere ? '' : 'not '}in its card's colour, unlike stock's`);
            else if (side !== sideHere) add(`part "${name}"`, width, `text is at the ${sideHere}, stock ${side}`);
          });
          const at = Object.fromEntries(own.stacks[width].map(([name, c]) => [name, Object.fromEntries(c)]));
          control.stacks[width].forEach(([name, c]) => c.forEach(([corner, v]) => {
            const joined = v === '0px';
            const want = at[joined ? 'middle' : 'lone'][corner];
            if (!near(want, at[name][corner])) add(`stacked button "${name}" ${corner}`, width, `is ${at[name][corner]}, ${joined ? 'joined' : 'outer'} corners are ${want}`);
          }));
          // Held to itself above: joined is squarer than a lone button, which
          // a theme may have square already.
          for (const [corner, v] of Object.entries(at.middle)) if (parseFloat(at.lone[corner]) && parseFloat(v) >= parseFloat(at.lone[corner])) add(`stacked button "middle" ${corner}`, width, `is ${v}, as round as a lone button's ${at.lone[corner]}`);
          control.fills[width].forEach(([name, want], i) => {
            for (const [what, v] of Object.entries(want)) if (v !== own.fills[width][i][1][what]) add(`${name}: ${what}`, width, `is ${own.fills[width][i][1][what]}, stock ${v}`);
          });
          // Carbon's corners are all square.
          const squareTheme = theme.name === 'carbon';
          control.groups[width].forEach(([name, want], i) => {
            for (const [what, v] of Object.entries(want)) {
              const mine = own.groups[width][i][1][what];
              if (v !== mine && !(squareTheme && v === 'round')) add(`${name}: ${what}`, width, `is ${mine}, stock ${v}`);
            }
          });
          control.layouts[width].forEach(([layout, parts], i) => parts.forEach(([part, b], k) => {
            const mine = own.layouts[width][i][1][k][1];
            if (!b && !mine) return;
            if (!b || !mine || b.some((n, x) => Math.abs(n - mine[x]) > 1)) add(`layout "${layout}": ${part}`, width, `lands at ${list(mine)}, stock ${list(b)} (x y width height)`);
          }));
        }
        for (const [key, w] of wrong) failures.push(`${theme.name} ${dir}: ${key} ${w.detail} (${w.widths.length === WIDTHS.length ? 'every width' : `at ${w.widths.join(', ')}px`})`);
      }
    }
  } finally {
    await browser.close();
  }
  if (!wanted.length) EXCEPTIONS.forEach((e, i) => { if (!used.has(i)) failures.push(`EXCEPTIONS: ${e.slice(0, 3).join(' ')} matched nothing: remove it`); });
  if (!failures.length) console.log(`[layout] ${built.length} themes: ${names.length} layout classes and ${Object.keys(LAYOUTS).length} layouts, and the corners of stacked buttons, match stock Bootstrap at ${WIDTHS.length} widths, ltr and rtl`);
  return failures;
}

module.exports = { run };

if (require.main === module) {
  run().then((f) => {
    for (const x of f) console.log(`  ${x}`);
    process.exit(f.length ? 1 : 0);
  });
}
