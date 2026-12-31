// Bootstrap's per-component custom properties (--bs-btn-bg, --bs-card-spacer-x,
// ...), read from the installed bootstrap package. Each is set, one at a time,
// where stock declares it, on stock and on every built theme, at rest and
// hovered, focused and pressed, on a wide and a narrow page:
//
//   works     whatever changes under stock, on the elements and for the
//             properties of the rules that read it, computes to the same
//             value under the theme
//   scope     set on an ancestor, one that stock resets on the component
//             does nothing, as in stock (a card in a card keeps its own look)
//   alone     with stock Bootstrap in the reserved `@layer bootstrap`, the
//             values stock gives these properties change nothing: only a
//             page's do
//   unset     a page that sets none looks as it does without the hooks
//   passed on what stock leaves to inheritance reaches the theme's parts
//
// The first two in Chromium for every theme; the first also in Firefox and
// WebKit for the Material theme, where those are installed.
//
// Known differences are in test/ledger/bs-vars.json (test/lib/ledger.js).
const fs = require('fs');
const path = require('path');
const pw = require('playwright-core');
const postcss = require('postcss');
const { launch } = require('./lib/browser');
const themes = require('./lib/themes');
const ledger = require('./lib/ledger');
const { normal } = require('./contract');

const STOCK = fs.readFileSync(path.join(path.dirname(require.resolve('bootstrap/package.json')), 'dist/css/bootstrap.css'), 'utf8');
const WIDTHS = [1500, 500];
const STATES = ['', 'hover', 'focus', 'active'];

// Stock's markup for every component that has properties: each part, and the
// active, disabled and shown form of each.
const btn = (cls, attrs = '') => `<button type="button" class="btn ${cls}" ${attrs}>Text</button>`;
const close = '<button type="button" class="btn-close" aria-label="Close"></button>';
const icon = '<svg class="bi" width="16" height="16"></svg>';
const accordion = (cls) => `<div class="accordion ${cls}">
  <div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button" type="button">A</button></h2><div class="accordion-collapse collapse show"><div class="accordion-body">Body</div></div></div>
  <div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button collapsed" type="button">B</button></h2><div class="accordion-collapse collapse show"><div class="accordion-body">Body</div></div></div>
</div>`;
const menu = `<ul class="dropdown-menu show" data-bs-popper="static"><li><h6 class="dropdown-header">Header</h6></li><li><a class="dropdown-item" href="#">A</a></li><li><a class="dropdown-item active" href="#">B</a></li><li><a class="dropdown-item disabled">C</a></li><li><hr class="dropdown-divider"></li><li><span class="dropdown-item-text">Text</span></li></ul>`;
const nav = (cls) => `<ul class="nav ${cls}"><li class="nav-item"><a class="nav-link" href="#">A</a></li><li class="nav-item"><a class="nav-link active" href="#">B</a></li><li class="nav-item"><a class="nav-link disabled">C</a></li><li class="nav-item dropdown show"><a class="nav-link" href="#">D</a>${menu}</li></ul>`;
const list = (cls) => `<div class="list-group ${cls}"><a href="#" class="list-group-item list-group-item-action">A</a><a href="#" class="list-group-item list-group-item-action active">B</a><a class="list-group-item list-group-item-action disabled">C</a><div class="list-group-item">D</div></div>`;
const card = `<div class="card"><img class="card-img-top" alt=""><div class="card-header">Header</div><div class="card-body"><h5 class="card-title">Title</h5><h6 class="card-subtitle">Sub</h6><p class="card-text">Text</p><a href="#" class="card-link">A</a><a href="#" class="card-link">B</a></div><img class="card-img-bottom" alt=""></div>`;
const dialog = (cls) => `<div class="modal show" style="display:block;position:static"><div class="modal-dialog ${cls}"><div class="modal-content"><div class="modal-header"><h5 class="modal-title">Title</h5>${close}</div><div class="modal-body">Body</div><div class="modal-footer">${btn('btn-primary')}</div></div></div></div>`;
const toast = `<div class="toast show"><div class="toast-header"><strong class="me-auto">Title</strong>${close}</div><div class="toast-body">Body</div></div>`;
const FIXTURES = {
  button: `${['', 'btn-primary', 'btn-outline-success', 'btn-link', 'btn-dark btn-lg', 'btn-primary active', 'btn-primary show'].map((c) => btn(c)).join('<i></i>')}<i></i>${btn('btn-primary', 'disabled')}<input type="checkbox" class="btn-check" checked id="k"><label class="btn btn-secondary" for="k">Check</label>`,
  group: `<div class="btn-group">${btn('btn-primary')}${btn('btn-primary')}${btn('btn-primary')}</div><div class="btn-group-vertical">${btn('btn-primary')}${btn('btn-primary')}</div><div class="btn-group-vertical"><input class="btn-check" type="radio">${btn('btn-primary')}<div class="btn-group">${btn('btn-primary dropdown-toggle')}<ul class="dropdown-menu"></ul></div></div>`,
  close: `${close}<button type="button" class="btn-close" disabled></button>`,
  badge: '<span class="badge">1</span><span class="badge text-bg-primary">1</span>',
  alert: `<div class="alert">A <a href="#" class="alert-link">link</a></div><div class="alert alert-primary alert-dismissible">A <a href="#" class="alert-link">link</a>${close}</div>`,
  breadcrumb: '<ol class="breadcrumb"><li class="breadcrumb-item"><a href="#">A</a></li><li class="breadcrumb-item active">B</li></ol>',
  card: `${card}<div class="card"><div class="card-header">${nav('nav-tabs card-header-tabs')}</div><div class="card-body">Body</div><div class="card-footer">Footer</div></div><div class="card"><div class="card-header">${nav('nav-pills card-header-pills')}</div></div><div class="card"><img class="card-img" alt=""><div class="card-img-overlay">Over</div></div><div class="card">${list('list-group-flush')}</div><div class="card-group">${card}${card}</div>`,
  accordion: accordion('') + accordion('accordion-flush'),
  coloured: ['', 'btn-close-white'].map((c) => `<button type="button" class="btn-close ${c}" aria-label="Close"></button>`).join('') + ['primary', 'dark'].map((n) => `<div class="list-group"><a href="#" class="list-group-item list-group-item-action list-group-item-${n}">A</a><a href="#" class="list-group-item list-group-item-action list-group-item-${n} active">B</a></div>`).join(''),
  list: list('') + list('list-group-flush') + list('list-group-horizontal') + ['-sm', '-md', '-lg', '-xl', '-xxl'].map((b) => list(`list-group-horizontal${b}`)).join(''),
  dropdown: ['dropdown', 'dropup', 'dropend', 'dropstart'].map((d) => `<div class="${d}">${menu}</div>`).join(''),
  nav: nav('') + nav('nav-tabs') + nav('nav-pills') + nav('nav-underline'),
  navbar: ['navbar-expand', 'navbar-expand-lg'].map((e) => `<nav class="navbar ${e}"><div class="container-fluid"><a class="navbar-brand" href="#">Brand</a><button class="navbar-toggler" type="button"><span class="navbar-toggler-icon"></span></button><div class="collapse navbar-collapse show"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link active" href="#">A</a></li><li class="nav-item"><a class="nav-link" href="#">B</a></li><li class="nav-item"><a class="nav-link disabled">C</a></li></ul><span class="navbar-text">Text <a href="#">link</a></span></div></div></nav>`).join(''),
  navbarPanel: ['', '-sm', '-md', '-lg', '-xl', '-xxl'].map((b) => `<nav class="navbar navbar-expand${b}"><div class="offcanvas offcanvas-end show"><div class="offcanvas-header"><h5 class="offcanvas-title">Title</h5>${close}</div><div class="offcanvas-body">Body</div></div></nav>`).join(''),
  modal: `${['', 'modal-dialog-centered', 'modal-dialog-scrollable', 'modal-fullscreen', ...['sm', 'md', 'lg', 'xl', 'xxl'].map((b) => `modal-fullscreen-${b}-down`)].map(dialog).join('')}<div class="modal-backdrop show"></div>`,
  offcanvas: ['offcanvas', ...['sm', 'md', 'lg', 'xl', 'xxl'].map((b) => `offcanvas-${b}`)].flatMap((c) => ['start', 'end', 'top', 'bottom'].map((s) => `<div class="${c} offcanvas-${s} show"><div class="offcanvas-header"><h5 class="offcanvas-title">Title</h5>${close}</div><div class="offcanvas-body">Body</div></div>`)).join(''),
  pagination: ['', 'pagination-lg', 'pagination-sm'].map((c) => `<ul class="pagination ${c}"><li class="page-item"><a class="page-link" href="#">1</a></li><li class="page-item active"><a class="page-link" href="#">2</a></li><li class="page-item disabled"><a class="page-link">3</a></li><li class="page-item"><a class="page-link" href="#">4</a></li></ul>`).join(''),
  tooltip: '<div class="tooltip bs-tooltip-top show"><div class="tooltip-arrow"></div><div class="tooltip-inner">Tip</div></div><div class="popover bs-popover-bottom show"><div class="popover-arrow"></div><h3 class="popover-header">Title</h3><div class="popover-body">Body</div></div>',
  progress: '<div class="progress"><div class="progress-bar" style="width:50%">50%</div></div><div class="progress-stacked"><div class="progress"><div class="progress-bar">1</div></div></div><div class="spinner-border"></div><div class="spinner-border spinner-border-sm"></div><div class="spinner-grow"></div>',
  toast: `<div class="toast-container">${toast}${toast}</div>`,
  carousel: '<div class="carousel slide"><div class="carousel-indicators"><button type="button" data-bs-target="#c" class="active"></button><button type="button" data-bs-target="#c"></button></div><div class="carousel-inner"><div class="carousel-item active"><div class="carousel-caption">Caption</div></div></div><button class="carousel-control-prev" type="button"><span class="carousel-control-prev-icon"></span></button><button class="carousel-control-next" type="button"><span class="carousel-control-next-icon"></span></button></div>',
  form: '<div class="form-check"><input class="form-check-input" type="checkbox"><input class="form-check-input" type="checkbox" checked><input class="form-check-input" type="radio"><input class="form-check-input" type="radio" checked></div><div class="form-check form-switch"><input class="form-check-input" type="checkbox"><input class="form-check-input" type="checkbox" checked></div><select class="form-select"><option>A</option></select><select class="form-select" multiple><option>A</option></select><a class="focus-ring" href="#">Ring</a>',
  icon: `<a class="icon-link icon-link-hover" href="#">${icon}Text</a>`,
};
// Read by both, but set by a component rather than by a page: what the grid,
// the utilities and the tables are made of (contract, spacing, components).
const NOT_COMPONENTS = /^--bs-(gutter|table|(bg|text|link|link-underline|border|focus-ring)-(opacity|x|y|blur|width|color)|aspect-ratio|breakpoint|position|scroll|columns|rows|gap|heading|btn-check|form|gradient|body)/;

// Bootstrap's arrows on tooltips and popovers, which no theme draws
// (docs/bootstrap-interop.md; also left out in test/interop.js).
const LEFT_OUT = /^\.(tooltip|popover)-arrow|^\.popover-header::before/;

// Where a theme moves by another property than stock's transform: the page's
// timing has to reach the one that moves, or the movement is lost.
const MOVES = { '--bs-offcanvas-transition': 'translate', '--bs-accordion-btn-icon-transition': 'rotate, transform' };

// A value of the right kind that no component has by itself.
function sentinel(name) {
  const px = '7px';
  const kinds = [
    [/-shadow-rgb$/, '1, 2, 3'],
    [/box-shadow$|focus-shadow$|active-shadow$/, 'rgb(1, 2, 3) 1px 2px 3px 4px'],
    [/filter$/, 'invert(0.5)'],
    [/icon-transform$|icon-link-transform$/, 'translate(7px, 7px)'],
    [/transition$/, 'transform 0.7s linear'],
    [/(icon|icon-bg|close-bg)$/, 'url("data:,x")'],
    [/animation-name$/, 'other'],
    [/animation-speed$/, '7s'],
    [/vertical-align$/, '7px'],
    [/opacity$/, '0.35'],
    [/zindex$/, '1234'],
    [/font-family$/, 'monospace'],
    [/font-weight$/, '850'],
    [/line-height$/, '33px'],
    [/alert-border$/, '7px dashed rgb(1, 2, 3)'],
    [/divider$/, '"x"'],
    [/inner-border-radius$/, '3px'],
    [/(?<!border|focus|arrow|icon)-(width|height)$/, '99px'],
    [/(color|bg|arrow-border)$/, 'rgb(1, 2, 3)'],
    [/tooltip-margin$/, px],
    [/(width|height|size|padding|padding-[xy]|padding-y|spacer|spacer-[xy]|spacing|gap|margin|margin-[xy]|margin-bottom|margin-end|radius)$/, px],
  ];
  return kinds.find(([re]) => re.test(name))?.[1];
}

// States as attributes, which weigh the same as the pseudo-classes: every
// element of a fixture is put in one at once.
const stated = (css) => css.replace(/:focus-visible|:focus(?![\w-])/g, '[data-state=focus]').replace(/:hover(?![\w-])/g, '[data-state=hover]').replace(/:active(?![\w-])/g, '[data-state=active]');

// In the stock page: what the stylesheet declares and reads.
function collect() {
  const declares = {}; // property -> selectors that set it
  const reads = []; // [selector, pseudo-element, longhands, properties read], one per declaration
  const feeds = {}; // property -> properties computed from it
  const scratch = document.createElement('i').style;
  const longhands = (prop) => { scratch.cssText = ''; scratch.setProperty(prop, 'var(--x)'); return [...scratch]; };
  const visit = (rules) => {
    for (const r of rules) {
      if (r.media) { if (matchMedia(r.media.mediaText).matches) visit(r.cssRules); continue; }
      if (!r.selectorText) continue;
      for (const p of [...r.style].filter((q) => q.startsWith('--bs-'))) {
        (declares[p] ??= []).push(r.selectorText);
        for (const m of r.style.getPropertyValue(p).matchAll(/var\((--bs-[\w-]+)/g)) (feeds[m[1]] ??= []).push(p);
      }
      const read = r.style.cssText.split(/;\s*/).map((d) => /^([\w-]+):\s*(.*)$/s.exec(d)).filter((d) => d && !d[1].startsWith('--') && /var\(--bs-/.test(d[2]))
        .map(([, prop, value]) => [longhands(prop), [...value.matchAll(/var\((--bs-[\w-]+)/g)].map((m) => m[1])]);
      for (const s of read.length ? r.selectorText.split(/,\s*(?![^(]*\))/) : []) {
        const m = /^(.*?)(::?(?:before|after))?$/.exec(s);
        for (const [props, used] of read) reads.push([m[1], m[2] ? m[2].replace(/^:+/, '::') : null, props, used]);
      }
    }
  };
  for (const s of document.styleSheets) visit(s.cssRules);
  return { declares, reads, feeds };
}

// In any page: set each property in turn, in each state, and return what the
// targets compute: { name|state|scope: { "i|pseudo|longhand": [value, changed] } }.
function measure({ jobs, states }) {
  const root = document.getElementById('root');
  const all = [root, ...root.querySelectorAll('*')];
  const out = {};
  // Values are read with nothing in transition; a transition's own, as it is.
  const still = document.getElementById('still').sheet;
  for (const state of states) {
    for (const el of all) { if (state) el.dataset.state = state; else delete el.dataset.state; }
    const read = (keys) => keys.map((k) => {
      const [i, pseudo, prop] = k.split('|');
      return getComputedStyle(all[i], pseudo || null).getPropertyValue(prop);
    });
    for (const { name, value, on, keys } of jobs) {
      still.disabled = name.endsWith('transition');
      const before = read(keys);
      for (const [scope, els] of [['works', on.map((i) => all[i])], ['scope', [root]]]) {
        if (scope === 'scope' && on.includes(0)) continue;
        for (const el of els) el.style.setProperty(name, value);
        const after = read(keys);
        for (const el of els) el.style.removeProperty(name);
        keys.forEach((k, n) => { (out[`${name}|${state}|${scope}`] ??= {})[k] = [after[n], after[n] !== before[n]]; });
      }
    }
  }
  return out;
}

// In the stock page: for each property of the fixture, the elements it is set
// on and the values that may answer.
function plan({ sheet, names }) {
  const root = document.getElementById('root');
  const all = [root, ...root.querySelectorAll('*')];
  const every = (sel) => { try { return all.filter((el) => el.matches(sel)); } catch { return []; } };
  const targets = sheet.reads.map(([sel, pseudo, props, used]) => [every(sel.replace(/\[data-state="?\w+"?\]/g, '') || '*'), pseudo, props, used]);
  const jobs = [];
  for (const { name, value } of names) {
    const setters = sheet.declares[name] || [];
    const on = new Set();
    for (const s of setters) for (const part of s.split(/,\s*(?![^(]*\))/)) for (const el of every(part)) on.add(all.indexOf(el));
    if (!on.size) {
      if (!setters.length || setters.some((s) => /:root|\[data-bs-theme/.test(s))) on.add(0); else continue;
    }
    const reach = new Set([name]);
    for (const n of reach) for (const f of sheet.feeds[n] || []) reach.add(f);
    const keys = new Set();
    for (const [els, pseudo, props, used] of targets) {
      if (!used.some((u) => reach.has(u))) continue;
      for (const el of els) for (const p of props) keys.add(`${all.indexOf(el)}|${pseudo || ''}|${p}`);
    }
    if (keys.size) jobs.push({ name, value, on: [...on], keys: [...keys] });
  }
  return jobs;
}

const describe = () => {
  const root = document.getElementById('root');
  return [root, ...root.querySelectorAll('*')].map((el) => (typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).join('.')}` : el.localName));
};

// What stock leaves to inheritance or to two properties together, and the
// theme has to pass on itself: { markup, what is set, where, what it gives }.
// `is: null`: what it was without the property.
const IMAGE = 'url("data:,x")';
const VIEW = { width: 700, height: 900 };
const OWN = [
  { html: FIXTURES.modal, set: { '--bs-modal-color': 'rgb(1, 2, 3)' }, on: '.modal', at: '.modal-body', prop: 'color', is: 'rgb(1, 2, 3)' },
  { html: FIXTURES.card, set: { '--bs-card-color': 'rgb(1, 2, 3)' }, on: '.card', at: '.card-text', prop: 'color', is: 'rgb(1, 2, 3)' },
  { html: FIXTURES.toast, set: { '--bs-toast-color': 'rgb(1, 2, 3)' }, on: '.toast', at: '.toast-body', prop: 'color', is: 'rgb(1, 2, 3)' },
  { html: FIXTURES.accordion, set: { '--bs-accordion-color': 'rgb(1, 2, 3)' }, on: '.accordion', at: '.accordion-body', prop: 'color', is: 'rgb(1, 2, 3)' },
  { html: '<div class="modal-backdrop show"></div>', set: { '--bs-backdrop-bg': 'rgb(1, 2, 3)', '--bs-backdrop-opacity': '0.5' }, on: '.modal-backdrop', at: '.modal-backdrop', prop: 'background-color', is: 'rgb(1, 2, 3)' },
  { html: '<div class="modal show"><div class="modal-dialog modal-dialog-scrollable"><div class="modal-content"></div></div></div>', set: { '--bs-modal-margin': '20px' }, on: '.modal', at: '.modal-dialog', prop: 'height', is: `${VIEW.height - 40}px` },
  // The colour nested controls are told they sit on, where the theme tells
  // them (no theme does on an alert, a popover or an accordion).
  ...[['modal', 'modal', '.modal-content'], ['dropdown', 'dropdown', '.dropdown-menu'], ['offcanvas', 'offcanvas', '.offcanvas'], ['offcanvas', 'offcanvas', '.offcanvas-lg'], ['toast', 'toast', '.toast']]
    .map(([fixture, name, at]) => ({ html: FIXTURES[fixture], set: { [`--bs-${name}-bg`]: 'rgb(1, 2, 3)' }, on: name === 'dropdown' ? '.dropdown-menu' : name === 'offcanvas' ? at : `.${name}`, at, prop: 'container', is: 'rgb(1, 2, 3)' })),
  // Form controls: what a page's colour or image replaces, and what stays.
  // Stock draws these with images, so the other suites' stock comparison
  // leaves them out (NOT_COMPONENTS).
  ...[
    ['check-bg', 'rgb(1, 2, 3)', '[type=checkbox]:not(:checked)', 'background-color', 'rgb(1, 2, 3)'],
    ['check-bg', 'rgb(1, 2, 3)', '[type=radio]:not(:checked)', 'background-color', 'rgb(1, 2, 3)'],
    ['check-bg', 'rgb(1, 2, 3)', '.form-switch [type=checkbox]:not(:checked)', 'background-color', 'rgb(1, 2, 3)'],
    ['check-bg', 'rgb(1, 2, 3)', '[type=checkbox]:checked', 'background-color', null],
    ['check-bg-image', IMAGE, '[type=checkbox]:checked', 'background-image', IMAGE],
    ['check-bg-image', IMAGE, '[type=checkbox]:checked', 'background-size', 'contain'],
    ['check-bg-image', IMAGE, '[type=checkbox]:checked', 'background-color', null],
    ['check-bg-image', IMAGE, '[type=checkbox]:checked', 'mask-size', '0px 0px', '::after'],
    ['check-bg-image', IMAGE, '[type=radio]:checked', 'background-image', IMAGE],
    ['check-bg-image', IMAGE, '[type=radio]:checked', 'mask-size', '0px 0px', '::after'],
    ['switch-bg', IMAGE, '.form-switch [type=checkbox]:not(:checked)', 'background-image', IMAGE],
    ['switch-bg', IMAGE, '.form-switch [type=checkbox]:not(:checked)', 'background-position', '0% 50%'],
    ['switch-bg', IMAGE, '.form-switch [type=checkbox]:checked', 'background-position', '100% 50%'],
    ['switch-bg', IMAGE, '.form-switch [type=checkbox]:checked', 'background-color', null],
    ['switch-bg', IMAGE, '.form-switch [type=checkbox]:checked', 'mask-size', '0px 0px', '::before'],
    ['switch-bg', IMAGE, '.form-switch [type=checkbox]:checked', 'mask-size', null, '::after'],
    ['select-bg-img', IMAGE, '.form-select:not([multiple])', 'background-image', `${IMAGE}, none`],
    ['select-bg-img', IMAGE, '.form-select:not([multiple])', 'background-color', null],
    ['select-bg-img', IMAGE, '.form-select[multiple]', 'background-image', 'none'],
  ].map(([name, value, at, prop, is, pseudo]) => ({ html: FIXTURES.form, set: { [`--bs-form-${name}`]: value }, on: at, at, prop, is, pseudo })),
  { html: FIXTURES.form, set: { '--bs-form-select-bg-img': IMAGE, '--bs-form-select-bg-icon': 'url("data:,y")' }, on: '.form-select', at: '.form-select', prop: 'background-image', is: `${IMAGE}, url("data:,y")` },
  // Any one of the three moves the focus ring from the outline to a shadow.
  ...[['x', '5px 0px 0px'], ['y', '0px 5px 0px'], ['blur', '0px 0px 5px']].flatMap(([name, at]) => [
    { prop: 'box-shadow', is: `rgb(1, 2, 3) ${at} 6px` }, { prop: 'outline-width', is: '0px' },
  ].map((c) => ({ ...c, html: FIXTURES.form, focus: true, set: { [`--bs-focus-ring-${name}`]: '5px', '--bs-focus-ring-width': '6px', '--bs-focus-ring-color': 'rgb(1, 2, 3)' }, on: '.focus-ring', at: '.focus-ring' }))),
  // A bare 0 is a length too: one ring, not two.
  ...['x', 'y', 'blur'].flatMap((name) => ['0', '-4px'].filter((v) => name !== 'blur' || v === '0').map((v) => ({ html: FIXTURES.form, focus: true, set: { [`--bs-focus-ring-${name}`]: v, '--bs-focus-ring-width': '6px' }, on: '.focus-ring', at: '.focus-ring', prop: 'outline-width', is: '0px' }))),
  { html: FIXTURES.form, focus: true, set: { '--bs-focus-ring-width': '0' }, on: '.focus-ring', at: '.focus-ring', prop: 'outline-width', is: '0px' },
  // A .shadow stays while its element has the focus, and so does the outline.
  { html: '<a class="focus-ring shadow" href="#">A</a>', focus: true, set: { '--bs-box-shadow': 'rgb(1, 2, 3) 1px 2px 3px 4px' }, on: 'a', at: 'a', prop: 'box-shadow', is: 'rgb(1, 2, 3) 1px 2px 3px 4px' },
  { html: '<a class="focus-ring shadow" href="#">A</a>', focus: true, set: { '--bs-focus-ring-x': '5px' }, on: 'a', at: 'a', prop: 'outline-width', is: null },
  ...['ltr', 'rtl'].map((dir) => ({ html: `<div class="form-check form-switch" dir="${dir}"><input class="form-check-input" type="checkbox"></div>`, indeterminate: true, set: { '--bs-form-check-bg': 'rgb(1, 2, 3)' }, on: 'input', at: 'input', prop: 'background-color', is: null })),
  { html: FIXTURES.form, focus: true, set: { '--bs-focus-ring-width': '6px' }, on: '.focus-ring', at: '.focus-ring', prop: 'outline-width', is: '6px' },
  { html: '<p>Text</p>', set: { '--bs-body-text-align': 'right' }, on: 'body', at: 'p', prop: 'text-align', is: 'right' },
];

async function passedOn(browser, theme, note) {
  const css = themes.css(theme);
  const container = /--(?:m3-sys|ui)-container-color(?=:)/.exec(css)?.[0];
  if (!container) throw new Error(`bs-vars: ${theme.name} has no container colour`);
  const page = await browser.newPage({ viewport: VIEW });
  await page.setContent(`<!doctype html><html><head><style>${css}</style><style>* { transition: none !important }</style></head><body><div id="root"></div></body></html>`);
  for (const c of OWN) {
    const prop = c.prop === 'container' ? container : c.prop;
    const [was, got] = await page.evaluate(([x, p]) => {
      document.getElementById('root').innerHTML = x.html;
      const at = document.querySelector(x.at);
      if (x.indeterminate) at.indeterminate = true;
      if (x.focus) at.focus({ focusVisible: true });
      const read = () => getComputedStyle(at, x.pseudo || null).getPropertyValue(p).trim();
      const before = read();
      const set = [...document.querySelectorAll(x.on)];
      for (const el of set) for (const [k, v] of Object.entries(x.set)) el.style.setProperty(k, v);
      const after = read();
      for (const el of set) for (const k of Object.keys(x.set)) el.style.removeProperty(k);
      return [before, after];
    }, [c, prop]);
    const want = c.is ?? was;
    if (c.is && normal(was) === normal(want) && want !== 'none') note(`${c.at} ${c.prop} is ${normal(want)} already: nothing is tested`);
    if (normal(got) !== normal(want)) note(`${Object.keys(c.set).join(' and ')} on ${c.on}: ${c.at}${c.pseudo || ''} ${c.prop} ${normal(got)}, not ${normal(want)}`);
  }
  await page.close();
}

// A page that sets none of them looks as it would without the hooks. Asked of
// every engine: Firefox once drew each button without a background.
async function unset(browser, theme, note) {
  const css = themes.css(theme);
  const root = postcss.parse(css);
  let layers = 0;
  root.walkAtRules('layer', (r) => { if (r.nodes && r.params === 'hooks') { layers++; r.remove(); } });
  if (!layers) throw new Error(`bs-vars: ${theme.name} has no hooks layer`);
  const pages = [];
  for (const sheet of [css, root.toString()]) {
    const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: 900 } });
    await page.setContent(`<!doctype html><html><head><style>${sheet}</style><style>* { transition: none !important; animation: none !important }</style></head><body><div id="root"></div></body></html>`);
    pages.push(page);
  }
  for (const html of Object.values(FIXTURES)) {
    const read = ([h]) => {
      document.getElementById('root').innerHTML = h;
      return [...document.querySelectorAll('#root *')].flatMap((el) => [null, '::before', '::after'].map((ps) => {
        const cs = getComputedStyle(el, ps);
        // A border of no width may have a style: it shows none.
        // The accordion's icon also names transform, for a page that turns it
        // that way; the theme turns it by rotate, and transform holds still.
        const skip = (p) => p.startsWith('--') || (p === 'transition-property' && ps === '::after' && el.matches('.accordion-button')) || (/^border-.*-style$/.test(p) && cs.getPropertyValue(p.replace(/style$/, 'width')) === '0px');
        return [`${el.localName}.${el.getAttribute('class') || ''}${ps || ''}`, Object.fromEntries([...cs].filter((p) => !skip(p)).map((p) => [p, cs.getPropertyValue(p)]))];
      }));
    };
    const a = await pages[0].evaluate(read, [html]);
    const b = await pages[1].evaluate(read, [html]);
    a.forEach(([label, props], i) => { for (const p of Object.keys(props)) if (p in b[i][1] && props[p] !== b[i][1][p]) note(`${label} ${p} ${normal(props[p])}, ${normal(b[i][1][p])} without`); });
  }
  await Promise.all(pages.map((p) => p.close()));
}

// Firefox takes a revert-layer that reaches a custom property through var()
// for an invalid value. Read from the stylesheet, so that a run with
// Chromium alone notices.
function reverted(theme, note) {
  postcss.parse(themes.css(theme)).walkDecls(/^--/, (d) => {
    if (/var\([^;]*revert-layer/.test(d.value)) note(`${d.parent.selector} { ${d.prop}: ${d.value} }`);
  });
}

// Every value stock's own values reach, with stock in its layer less them.
// Its lengths are tripled, so that one equal to the library's shows too.
async function alone(browser, theme, width, note) {
  const order = '@layer reset, bootstrap, tokens, bootstrap-compat, base, components, utilities, overrides;';
  const component = new RegExp(`--bs-(${[...new Set(Object.keys(FIXTURES).concat('btn', 'backdrop', 'popover', 'spinner', 'list-group'))].join('|')})[\\w-]*:[^;}]*(;|(?=}))`, 'g');
  const bare = STOCK.replace(/url\("[^"]*"\)/g, 'url("data:,stock")').replace(component, '');
  const loud = STOCK.replace(/url\("[^"]*"\)/g, 'url("data:,stock")').replace(component, (d) => d.replace(/([\d.]+)(px|rem|vh)/g, (_, n, unit) => `${n * 3}${unit}`));
  const pages = await Promise.all([loud, bare].map(async (stock) => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.setContent(`<!doctype html><html><head><style>${order} @layer bootstrap { ${stock.replace(/@charset[^;]*;/, '')} }</style><style>${themes.css(theme)}</style><style>* { transition: none !important; animation: none !important }</style></head><body><div id="root"></div></body></html>`);
    return page;
  }));
  let checked = 0;
  for (const html of Object.values(FIXTURES)) {
    for (const scheme of ['light', 'dark']) {
      const [a, b] = await Promise.all(pages.map((p) => p.evaluate(([h, mode]) => {
        const root = document.getElementById('root');
        root.dataset.bsTheme = mode;
        root.innerHTML = h;
        return [root, ...root.querySelectorAll('*')].flatMap((el) => [null, '::before', '::after'].map((ps) => {
          const cs = getComputedStyle(el, ps);
          return ps && cs.content === 'none' ? null : [`${el.localName}.${el.getAttribute('class') || ''}${ps || ''}`, Object.fromEntries([...cs].filter((p) => !p.startsWith('--')).map((p) => [p, cs.getPropertyValue(p)]))];
        }));
      }, [html, scheme])));
      a.forEach((x, i) => {
        if (!x) return;
        checked++;
        for (const p of Object.keys(x[1])) if (x[1][p] !== b[i]?.[1][p]) note(`${x[0]} ${p} ${normal(x[1][p])}, ${normal(b[i]?.[1][p] ?? 'none')} without`);
      });
    }
  }
  await Promise.all(pages.map((p) => p.close()));
  return checked;
}

// Whether this run looked at a ledger entry's theme (M3X_THEMES).
const tested = (key) => key.startsWith('--') || themes.built('bootstrap').some((t) => key.startsWith(`${t.name} `));

async function find() {
  const built = themes.built('bootstrap');
  const findings = new Map();
  const counts = { properties: 0, values: 0, alone: 0, engines: ['chromium'] };
  const browser = await launch();
  try {
    await compare(browser, built, findings, counts);
    await Promise.all(built.map(async (t) => {
      const leaks = new Set();
      for (const width of WIDTHS) counts.alone += await alone(browser, t, width, (text) => leaks.add(text));
      const lost = [];
      await passedOn(browser, t, (text) => lost.push(text));
      if (lost.length) findings.set(`${t.name} passed on`, lost.join('; '));
      const moved = new Set();
      await unset(browser, t, (text) => moved.add(text));
      if (moved.size) findings.set(`${t.name} unset`, `with nothing set: ${[...moved].join('; ')}`);
      const invalid = new Set();
      reverted(t, (text) => invalid.add(text));
      if (invalid.size) findings.set(`${t.name} revert-layer in a custom property`, [...invalid].join('; '));
      if (leaks.size) findings.set(`${t.name} alone`, `with stock Bootstrap in its layer: ${[...leaks].sort().join('; ')}`);
    }));
  } finally {
    await browser.close();
  }
  // Mutation testing asks only whether the suite fails (scripts/mutate.js):
  // once it has, the other engines cannot change the answer.
  if (process.env.M3X_FIRST_FAILURE && ledger.reconcile('bs-vars', findings, tested).length) return { findings, counts };
  const material = built.filter((t) => t.name === 'material');
  for (const engine of ['firefox', 'webkit'].filter((n) => material.length && fs.existsSync(pw[n].executablePath()))) {
    const other = await pw[engine].launch();
    try {
      const found = new Map();
      await compare(other, material, found, { properties: 0, values: 0 });
      const lost = [];
      await passedOn(other, material[0], (text) => lost.push(text));
      if (lost.length) found.set('material passed on', lost.join('; '));
      const moved = new Set();
      await unset(other, material[0], (text) => moved.add(text));
      if (moved.size) found.set('material unset', `with nothing set: ${[...moved].join('; ')}`);
      // The same differences as in Chromium are the ledger's.
      for (const [id, text] of found) if (!findings.has(id)) findings.set(`${id} in ${engine}`, text);
      counts.engines.push(engine);
    } finally {
      await other.close();
    }
  }
  return { findings, counts };
}

async function compare(browser, built, findings, counts) {
  const open = async (css, width) => {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.setContent(`<!doctype html><html><head><style>${stated(css)}</style><style id="still">*, ::before, ::after { transition-duration: 0s !important; transition-delay: 0s !important }</style></head><body><div id="root"></div></body></html>`);
    return page;
  };
  // Ones the library publishes on :root for a page to set once
  // (bootstrap-vars: --bs-modal-width) follow it there, unlike stock's.
  const published = built.map((t) => new Set([...themes.css(t).matchAll(/(?<=[{;}]\s*):root\s*\{([^}]*)\}/g)].flatMap((m) => [...m[1].matchAll(/(--bs-[\w-]+)\s*:/g)].map((d) => d[1]))));
  const known = new Set();
  const answered = new Set();
  const bad = new Map();
  await Promise.all(WIDTHS.map(async (width) => {
    const [stock, ...ours] = await Promise.all([open(STOCK, width), ...built.map((t) => open(themes.css(t), width))]);
    const sheet = await stock.evaluate(collect);
    const names = [...new Set(sheet.reads.flatMap((r) => r[3]).concat(Object.keys(sheet.feeds)))]
      .filter((n) => !NOT_COMPONENTS.test(n) && !(sheet.declares[n]?.every((s) => /^(:root|\[data-bs-theme)/.test(s) && !/carousel|close/.test(n))))
      .map((name) => ({ name, value: sentinel(name) }));
    for (const n of names) known.add(n.name);
    const unknown = names.filter((n) => !n.value);
    if (unknown.length) throw new Error(`bs-vars: no sentinel value for ${unknown.map((n) => n.name).join(', ')}`);
    for (const html of Object.values(FIXTURES)) {
      for (const p of [stock, ...ours]) await p.evaluate((h) => { document.getElementById('root').innerHTML = h; }, html);
      const jobs = await stock.evaluate(plan, { sheet, names });
      const [want, labels, ...got] = await Promise.all([stock.evaluate(measure, { jobs, states: STATES }), stock.evaluate(describe), ...ours.map((p) => p.evaluate(measure, { jobs, states: STATES }))]);
      for (const { name, value } of jobs) {
        for (const state of STATES) {
          const w = want[`${name}|${state}|works`];
          const rest = want[`${name}||works`];
          const fades = /px$/.test(value);
          built.forEach((t, n) => {
            const g = got[n][`${name}|${state}|works`];
            const note = (text) => { const id = `${t.name} ${name}`; if (!bad.has(id)) bad.set(id, new Set()); bad.get(id).add(text); };
            for (const [k, [v, changed]] of Object.entries(w)) {
              const [i, pseudo, prop] = k.split('|');
              if (prop === 'transition-property' && MOVES[name]) {
                if (g[k][0] !== MOVES[name]) note(`${labels[i]}${pseudo}${state && `:${state}`} moves by ${MOVES[name]}, but ${g[k][0]} takes the timing`);
                continue;
              }
              // Stock holds still (a joined corner, a fullscreen modal's
              // edge, a panel laid out in a navbar): so does the theme.
              // Not a border's colour: a state the theme gives none keeps the
              // page's, where stock has one for each state.
              if (!changed) {
                // A colour set for every state holds in each of them, where
                // stock's has its own; a disabled one takes no pointer.
                if (state && /color$/.test(prop) && rest[k][1] && normal(rest[k][0]) === normal(value)) continue;
                if (/hover|active/.test(state) && /\.disabled/.test(labels[i])) continue;
                if (g[k][1] && !/^border-\w+-color$|^background-size$/.test(prop) && normal(g[k][0]) !== normal(v)) note(`${labels[i]}${pseudo}${state && `:${state}`} ${prop} changes to ${normal(g[k][0])}, stock keeps ${normal(v)}`);
                continue;
              }
              answered.add(name);
              if (LEFT_OUT.test(labels[i] + pseudo)) continue;
              counts.values++;
              // A width in a shadow is a width: its colour is the theme's.
              const same = (x) => (fades && prop === 'box-shadow' ? normal(x).replace(/^(.*?\)|transparent) /, '') : normal(x));
              if (same(g[k][0]) === same(v)) continue;
              // A colour set for every state keeps the theme's state layer
              // over it; one set for this state is exact.
              if (state && prop === 'background-color' && g[k][1] && rest[k][1] && rest[k][0] === v) continue;
              note(`${labels[i]}${pseudo}${state && `:${state}`} ${prop} ${normal(g[k][0])}, stock ${normal(v)}`);
            }
            // Outside the component it only does what it does in stock.
            const leak = got[n][`${name}|${state}|scope`] || {};
            const stockLeak = want[`${name}|${state}|scope`] || {};
            for (const k of Object.keys(leak)) if (leak[k][1] && !stockLeak[k][1] && !published[n].has(name)) { const [i, pseudo, prop] = k.split('|'); note(`${labels[i]}${pseudo} ${prop} follows an ancestor's`); }
          });
        }
      }
    }
    await Promise.all([stock, ...ours].map((p) => p.close()));
  }));
  counts.properties = known.size;
  for (const n of known) if (!answered.has(n)) findings.set(n, 'changes nothing in stock with these fixtures: give it one');
  for (const id of [...bad.keys()].sort()) findings.set(id, [...bad.get(id)].sort().join('; '));
}

async function run() {
  const { findings, counts } = await find();
  const failures = counts.properties < 250 || counts.values < 5000 || counts.alone < 300 ? [`only ${JSON.stringify(counts)} read from stock Bootstrap: the comparison would be vacuous`] : [];
  failures.push(...ledger.reconcile('bs-vars', findings, tested));
  console.log(`[bs-vars] ${counts.properties} component properties of stock Bootstrap set on ${themes.built('bootstrap').length} theme(s), ${counts.values} values compared (${counts.engines.join(', ')}); ${ledger.summary('bs-vars')}`);
  return failures;
}

module.exports = { run, find };
if (require.main === module) ledger.main('bs-vars', module.exports);
