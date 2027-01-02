// Variants: the states, sizes and contents a component is used in, each told
// apart from the others.
//
// Design systems' visual suites photograph every component in a matrix of
// cases: checked, mixed and disabled; each size; a label that wraps; a body
// too long for the screen; a value at either end. A photograph only says
// that something changed. What those cases are FOR can be asked directly, so
// this suite asks it, on every built theme, with no baseline to re-record:
//
//   distinct  states a person must tell apart are drawn apart: on and off,
//             mixed, disabled, invalid, each variant of a component, the
//             ends of a scale (light and dark);
//   steady    and changing state does not change a control's size;
//   sizes     a size scale rises, step by step, and never doubles back;
//   aligned   every kind of input is one height and fills its column;
//   wrapped   beside a label of several lines, a control, icon or button
//             keeps its shape and stays with the first line;
//   long      a dialog, menu, sheet or drawer with more than fits stays on a
//             short screen, scrolls, and keeps its title and actions in view;
//   from      a class with a breakpoint in its name does what the plain one
//             does on its side of the breakpoint and nothing on the other;
//   windows   .m3-only-* and .m3-hide-* show and hide in the window size
//             class they name and no other, and keep the element's display;
//   paired    a label beside a field is level with its value, tabs meet the
//             edge of a card header, a heading class looks like the heading,
//             a dark menu is the theme's own dark menu;
//   plain     without a class, a link is a classed one's colour at rest and
//             hovered, a heading that wraps does not leave a word alone on
//             its last line, and in forced colours a field takes the ring
//             the library's own select and a .form-control have;
//   optional  a dialog without a title or actions still pads its text; a
//             dialog over a dialog is on top.
//
// test/text.js asks whether long text is cut; test/contrast.js whether it can
// be read; test/visual.js whether a pixel moved.
//
//   node test/variants.js [theme ...]
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');
const { buildFor } = require('./lib/native');

const FREEZE = '*, *::before, *::after, ::backdrop { transition: none !important; animation: none !important; caret-color: transparent !important; }';
const ICON = '<svg class="ico" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 4h16v16H4z"/></svg>';
const LONG = 'A label with enough words in it that it has to wrap onto a second and then a third line';
const paragraphs = (n) => Array.from({ length: n }, (_, i) => `<p>Paragraph ${i + 1}.</p>`).join('');
const check = (cls, type, attrs) => `<input class="${cls}" type="${type}" aria-label="x" ${attrs}>`;

// [name, { case: html }]: the first element of each case is photographed on
// the page's own background, and no two of a group may look the same. In a
// `steady` group they are one size too.
const toggles = (cls, type, mixed) => ({
  off: check(cls, type, ''), on: check(cls, type, 'checked'), ...(mixed ? { mixed: check(cls, type, 'data-mixed') } : {}),
  'off, disabled': check(cls, type, 'disabled'), 'on, disabled': check(cls, type, 'checked disabled'), ...(mixed ? { 'mixed, disabled': check(cls, type, 'data-mixed disabled') } : {}),
});
const field = (variant, attrs, area) => `<label class="m3-field m3-field--${variant}" style="inline-size:240px">${area ? `<textarea class="m3-field__input" rows="2" placeholder=" " ${attrs}>Value</textarea>` : `<input class="m3-field__input" value="Value" placeholder=" " ${attrs}>`}<span class="m3-field__label">Label</span></label>`;
const fields = (variant, area) => ({ enabled: field(variant, '', area), disabled: field(variant, 'disabled', area), invalid: field(variant, 'aria-invalid="true"', area) });
const each = (names, html) => Object.fromEntries(names.map((n) => [n, html(n)]));
const enabledAndDisabled = (names, html) => Object.fromEntries(names.flatMap((n) => [[n, html(n, '')], [`${n}, disabled`, html(n, 'disabled')]]));
const scale = (html) => each(['0', '50', '100'], html);

const DISTINCT = [
  ['checkbox', toggles('m3-checkbox', 'checkbox', true), 'steady'],
  ['radio', toggles('m3-radio', 'radio'), 'steady'],
  ['switch', toggles('m3-switch', 'checkbox'), 'steady'],
  ['.form-check-input checkbox', toggles('form-check-input', 'checkbox', true), 'steady'],
  ['.form-check-input radio', toggles('form-check-input', 'radio'), 'steady'],
  ['.form-switch', Object.fromEntries(Object.entries(toggles('form-check-input', 'checkbox')).map(([k, h]) => [k, `<div class="form-check form-switch" style="inline-size:80px">${h}</div>`])), 'steady'],
  ['button', enabledAndDisabled(['filled', 'tonal', 'outlined', 'text'], (v, d) => `<button class="m3-btn m3-btn--${v}" type="button" ${d}>Label</button>`), 'steady'],
  ['icon button', enabledAndDisabled(['', 'filled', 'tonal', 'outlined'], (v, d) => `<button class="m3-icon-btn ${v && `m3-icon-btn--${v}`}" type="button" aria-label="x" ${d}>${ICON}</button>`), 'steady'],
  ...['', 'filled', 'tonal', 'outlined'].map((v) => [`${v || 'standard'} toggle icon button`, each(['false', 'true'], (on) => `<button class="m3-icon-btn ${v && `m3-icon-btn--${v}`}" type="button" aria-label="x" aria-pressed="${on}">${ICON}</button>`), 'steady']),
  ...['filled', 'tonal', 'outlined'].map((v) => [`${v} toggle button`, each(['', 'checked'], (on) => `<span style="display:inline-block"><input class="m3-toggle-input" type="checkbox" id="tb-${v}-${on}" ${on}><label class="m3-btn m3-btn--${v}" for="tb-${v}-${on}">Label</label></span>`)]),
  ...['filled', 'tonal', 'outlined', 'text'].map((v) => [`${v} button, aria-pressed`, each(['false', 'true'], (on) => `<button class="m3-btn m3-btn--${v}" type="button" aria-pressed="${on}">Label</button>`)]),
  ...['', 'filled', 'tonal', 'outlined'].map((v) => [`${v || 'standard'} toggle icon label`, each(['', 'checked', 'checked disabled'], (on) => `<span style="display:inline-block"><input class="m3-toggle-input" type="checkbox" id="ti-${v}-${on.replace(' ', '-')}" ${on}><label class="m3-icon-btn ${v && `m3-icon-btn--${v}`}" for="ti-${v}-${on.replace(' ', '-')}" aria-label="x">${ICON}</label></span>`)]),
  ...['primary', 'secondary', 'outline-primary'].map((v) => [`.btn-${v} toggle`, each(['', 'active'], (on) => `<button class="btn btn-${v} ${on}" type="button" aria-pressed="${on === 'active'}">Label</button>`)]),
  ['.btn', enabledAndDisabled(['primary', 'secondary', 'danger', 'outline-primary', 'link'], (v, d) => `<button class="btn btn-${v}" type="button" ${d}>Label</button>`), 'steady'],
  ['card', each(['elevated', 'filled', 'outlined'], (v) => `<div class="m3-card m3-card--${v}" style="inline-size:200px;margin:12px"><div class="m3-card__slot">Body</div></div>`)],
  ['outlined field', fields('outlined'), 'steady'],
  ['filled field', fields('filled'), 'steady'],
  ['outlined text area', fields('outlined', true), 'steady'],
  ['select', { enabled: '<select class="m3-select" aria-label="x"><option>One</option></select>', disabled: '<select class="m3-select" aria-label="x" disabled><option>One</option></select>', invalid: '<select class="m3-select" aria-label="x" aria-invalid="true"><option>One</option></select>' }, 'steady'],
  ...['outlined', 'filled'].map((v) => [`${v} field, valid`, { enabled: field(v, ''), valid: field(v, '').replace(`m3-field--${v}`, `m3-field--${v} m3-field--valid`), invalid: field(v, 'aria-invalid="true"') }, 'steady']),
  ['date input', { enabled: '<input type="date" class="m3-datetime" aria-label="x">', valid: '<input type="date" class="m3-datetime m3-datetime--valid" aria-label="x">', invalid: '<input type="date" class="m3-datetime" aria-label="x" aria-invalid="true">' }, 'steady'],
  ['text under a select', each(['', 'aria-invalid="true"'], (a) => `<div class="m3-field"><select style="appearance:none;border:0" aria-label="x" ${a}><option>One</option></select><span class="m3-field__supporting">Text</span></div>`), 'steady'],
  ['text in a valid field', each(['', 'm3-field--valid'], (c) => `<div class="m3-field ${c}"><select style="appearance:none;border:0;background:none;box-shadow:none" aria-label="x"><option>One</option></select><span class="m3-field__supporting">Text</span></div>`), 'steady'],
  ['checkbox, invalid', { off: '<input type="checkbox" class="m3-checkbox" aria-label="x">', 'off, invalid': '<input type="checkbox" class="m3-checkbox" aria-invalid="true" aria-label="x">', on: '<input type="checkbox" class="m3-checkbox" checked aria-label="x">', 'on, invalid': '<input type="checkbox" class="m3-checkbox" checked aria-invalid="true" aria-label="x">' }, 'steady'],
  ['radio, invalid', Object.fromEntries(['', 'aria-invalid="true"'].flatMap((a) => ['', 'checked'].map((on) => [`${a} ${on}`.trim(), `<div role="radiogroup" aria-label="x" ${a}><input type="radio" class="m3-radio" name="ri-${a.length}-${on}" ${on} aria-label="x"></div>`]))), 'steady'],
  ['time picker input', each(['', 'aria-invalid="true"', 'disabled'], (a) => `<label class="m3-time-picker__field"><input class="m3-time-picker__input" value="07" aria-label="x" ${a}><span class="m3-time-picker__hint">Hour</span></label>`), 'steady'],
  ['list item', enabledAndDisabled(['item'], (v, d) => `<div class="m3-list" style="inline-size:200px"><button class="m3-list-item" type="button" ${d}><span class="m3-list-item__body"><span class="m3-list-item__headline">Label</span></span></button></div>`), 'steady'],
  ['selected group member', enabledAndDisabled(['member'], (v, d) => `<div class="m3-button-group"><button class="m3-btn m3-btn--outlined" type="button" aria-pressed="true" ${d}>Label</button></div>`), 'steady'],
  ['.form-control', { enabled: '<input class="form-control" value="V" aria-label="x">', disabled: '<input class="form-control" value="V" aria-label="x" disabled>', invalid: '<input class="form-control is-invalid" value="V" aria-label="x">', valid: '<input class="form-control is-valid" value="V" aria-label="x">' }, 'steady'],
  ['.form-select', { enabled: '<select class="form-select" aria-label="x"><option>One</option></select>', disabled: '<select class="form-select" aria-label="x" disabled><option>One</option></select>', invalid: '<select class="form-select is-invalid" aria-label="x"><option>One</option></select>' }, 'steady'],
  ['filter chip', { off: '<label class="m3-chip m3-chip--filter"><input class="m3-chip__input" type="checkbox"><span class="m3-chip__label">Label</span></label>', on: '<label class="m3-chip m3-chip--filter"><input class="m3-chip__input" type="checkbox" checked><span class="m3-chip__label">Label</span></label>', disabled: '<label class="m3-chip m3-chip--filter"><input class="m3-chip__input" type="checkbox" disabled><span class="m3-chip__label">Label</span></label>' }],
  ['tab', each(['', 'aria-current="page"'], (v) => `<nav class="m3-tabs" style="inline-size:120px"><button class="m3-tabs__tab" ${v} type="button">Label</button></nav>`), 'steady'],
  ['disabled tab', enabledAndDisabled(['tab'], (v, d) => `<nav class="m3-tabs" style="inline-size:120px"><button class="m3-tabs__tab" type="button" ${d}>Label</button></nav>`), 'steady'],
  ['disabled tab of an input', enabledAndDisabled(['tab'], (v, d) => `<div class="m3-tabs" style="inline-size:120px"><input class="m3-tabs__input" type="radio" id="dt-${d}" ${d}><label class="m3-tabs__tab" for="dt-${d}">Label</label></div>`), 'steady'],
  ['navigation bar item', enabledAndDisabled(['item'], (v, d) => `<nav class="m3-nav-bar" style="inline-size:120px;position:static"><button class="m3-nav-bar__item" type="button" ${d}><span class="m3-nav-bar__icon">${ICON}</span>Label</button></nav>`), 'steady'],
  ['search field', enabledAndDisabled(['', 'Text'], (v, d) => `<div class="m3-search" style="inline-size:240px"><input class="m3-search__input" type="search" placeholder="Find" aria-label="x" value="${v}" ${d}></div>`)],
  ['menu item', enabledAndDisabled(['item'], (v, d) => `<div class="m3-menu m3-menu--static" style="inline-size:200px"><button class="m3-menu__item" type="button" ${d}>Label</button></div>`), 'steady'],
  ['slider', { ...scale((v) => `<div style="inline-size:240px"><input class="m3-slider" type="range" min="0" max="100" value="${v}" style="--m3-slider-value:${v}" aria-label="x"></div>`), '50, disabled': '<div style="inline-size:240px"><input class="m3-slider" type="range" value="50" style="--m3-slider-value:50" aria-label="x" disabled></div>' }, 'steady'],
  ['.form-range', scale((v) => `<div style="inline-size:240px"><input class="form-range" type="range" min="0" max="100" value="${v}" aria-label="x"></div>`), 'steady'],
  ['progress bar', scale((v) => `<div style="inline-size:240px"><div class="m3-progress" role="progressbar" style="--m3-progress-value:${v}"><div class="m3-progress__bar"></div></div></div>`), 'steady'],
  ['progress circle', scale((v) => `<div class="m3-progress-circle" role="progressbar" style="--m3-progress-value:${v}"></div>`), 'steady'],
  ['.progress', scale((v) => `<div class="progress" style="inline-size:240px"><div class="progress-bar" style="inline-size:${v}%"></div></div>`), 'steady'],
  ['.alert', each(['primary', 'success', 'warning', 'danger'], (v) => `<div class="alert alert-${v}" style="inline-size:240px">Note</div>`), 'steady'],
  ['.badge', each(['primary', 'success', 'warning', 'danger'], (v) => `<span class="badge text-bg-${v}">3</span>`), 'steady'],
  ['.page-link', { plain: '<ul class="pagination"><li class="page-item"><a class="page-link" href="#">1</a></li></ul>', active: '<ul class="pagination"><li class="page-item active"><a class="page-link" href="#">1</a></li></ul>', disabled: '<ul class="pagination"><li class="page-item disabled"><a class="page-link">1</a></li></ul>' }, 'steady'],
  ...['nav', 'nav nav-tabs', 'nav nav-pills', 'nav nav-underline', 'navbar navbar-nav'].map((c) => [`.${c.split(' ').pop()} .nav-link`, each(['', 'disabled', ...(c === 'nav' ? [] : ['active'])], (v) => `<div class="${c}" style="inline-size:240px"><a class="nav-link ${v}" href="#">Link</a></div>`)]),
  ['.list-group-item', each(['', 'active', 'disabled'], (v) => `<div class="list-group" style="inline-size:240px"><a class="list-group-item list-group-item-action ${v}" href="#">Item</a></div>`), 'steady'],
];

// Groups that hold several variants of one component, not states of one.
const VARIANTS = /^(button|icon button|\.btn)$/;

// Size scales, smallest first: heights rise, or (`<=`) may repeat a step.
const RAMP = ['xs', '', 'medium', 'large', 'xl'];
const SIZES = [
  ['button', '<', RAMP.map((s) => `<button class="m3-btn m3-btn--filled ${s && `m3-btn--${s}`}" type="button">Label</button>`)],
  ['icon button', '<', RAMP.map((s) => `<button class="m3-icon-btn m3-icon-btn--filled ${s && `m3-icon-btn--${s}`}" type="button" aria-label="x">${ICON}</button>`)],
  ['split button', '<', RAMP.map((s) => `<div class="m3-split-button ${s && `m3-split-button--${s}`}"><button class="m3-btn m3-split-button__action" type="button">Label</button><button class="m3-btn m3-split-button__toggle" type="button" aria-label="More"></button></div>`)],
  ['FAB', '<=', ['small', '', 'medium', 'large'].map((s) => `<button class="m3-fab ${s && `m3-fab--${s}`}" type="button" aria-label="x">${ICON}</button>`)],
  ['loading indicator', '<', ['small', '', 'large'].map((s) => `<div class="m3-loading-indicator ${s && `m3-loading-indicator--${s}`}"></div>`)],
  ['badge', '<', ['<span class="m3-badge m3-badge--dot"></span>', '<span class="m3-badge">3</span>']],
  ['list item', '<', ['', '<span class="m3-list-item__supporting">Second line</span>'].map((x, i) => `<ul class="m3-list" style="inline-size:240px"><li class="m3-list-item ${i ? 'm3-list-item--two-line' : ''}"><span class="m3-list-item__body"><span class="m3-list-item__headline">One</span>${x}</span></li></ul>`)],
  ['top app bar', '<', ['', 'medium', 'large'].map((s) => `<header class="m3-top-app-bar ${s && `m3-top-app-bar--${s}`}"><h2 class="m3-top-app-bar__title">Title</h2></header>`)],
  ['.btn', '<', ['btn-sm', '', 'btn-lg'].map((s) => `<button class="btn btn-primary ${s}" type="button">Label</button>`)],
  ['.form-control', '<', ['form-control-sm', '', 'form-control-lg'].map((s) => `<input class="form-control ${s}" aria-label="x">`)],
  ['.input-group', '<', ['input-group-sm', '', 'input-group-lg'].map((s) => `<div class="input-group ${s}"><span class="input-group-text">@</span><input class="form-control" aria-label="x"><button class="btn btn-primary" type="button">Go</button></div>`)],
  ['.pagination', '<', ['pagination-sm', '', 'pagination-lg'].map((s) => `<ul class="pagination ${s}"><li class="page-item"><a class="page-link" href="#">1</a></li></ul>`)],
  ['heading classes', '<=', ['h6', 'h5', 'h4', 'h3', 'h2', 'h1'].map((s) => `<p class="${s}">Text</p>`)],
  ['.form-select', '<', ['form-select-sm', '', 'form-select-lg'].map((s) => `<select class="form-select ${s}" aria-label="x"><option>One</option></select>`)],
  ['.table', '<', ['table-sm', ''].map((s) => `<table class="table ${s}"><tbody><tr><td>Cell</td></tr></tbody></table>`)],
  ['.spinner-border', '<', ['spinner-border-sm', ''].map((s) => `<div class="spinner-border ${s}"></div>`)],
];

// One-line inputs, whatever the browser draws inside them.
const TYPES = ['text', 'password', 'email', 'number', 'url', 'search', 'tel', 'date', 'datetime-local', 'month', 'week', 'time', 'file'];
const INPUTS = { alone: (i) => i, 'in a grid column': (i) => `<div class="row"><div class="col">${i}</div></div>`, 'in a flex row': (i) => `<div class="d-flex"><div class="flex-fill" style="min-inline-size:0">${i}</div></div>` };

// Controls beside a label that wraps: [name, html, the control's selector,
// the text's selector]. The control must be as large as it is beside one
// word, inside the specimen, and (`first`) level with the first line.
const WRAPPED = [
  ['checkbox', (t) => `<label style="display:flex;align-items:flex-start"><input class="m3-checkbox" type="checkbox"><span>${t}</span></label>`, 'input'],
  ['radio', (t) => `<label style="display:flex;align-items:flex-start"><input class="m3-radio" type="radio"><span>${t}</span></label>`, 'input'],
  ['switch', (t) => `<label style="display:flex;align-items:flex-start"><input class="m3-switch" type="checkbox"><span>${t}</span></label>`, 'input'],
  ['.form-check', (t) => `<div class="form-check"><input class="form-check-input" type="checkbox" id="fc"><label class="form-check-label" for="fc">${t}</label></div>`, 'input', 'label'],
  ['.form-switch', (t) => `<div class="form-check form-switch"><input class="form-check-input" type="checkbox" id="fs"><label class="form-check-label" for="fs">${t}</label></div>`, 'input', 'label'],
  ['button icon', (t) => `<button class="m3-btn m3-btn--filled" type="button">${ICON}<span>${t}</span></button>`, 'svg'],
  ['.btn icon', (t) => `<button class="btn btn-primary" type="button">${ICON}<span>${t}</span></button>`, 'svg'],
  ['extended FAB icon', (t) => `<button class="m3-fab m3-fab--extended" type="button">${ICON}<span class="m3-fab__label">${t}</span></button>`, 'svg'],
  ['menu item icon', (t) => `<div class="m3-menu m3-menu--static"><button class="m3-menu__item" type="button">${ICON}<span>${t}</span></button></div>`, 'svg'],
  ['list item icon', (t) => `<ul class="m3-list"><li class="m3-list-item"><span class="m3-list-item__leading">${ICON}</span><span class="m3-list-item__body"><span class="m3-list-item__headline">${t}</span></span></li></ul>`, 'svg'],
  ['drawer item icon', (t) => `<nav class="m3-drawer" style="position:static;inline-size:100%"><a class="m3-drawer__item" href="#">${ICON}<span>${t}</span></a></nav>`, 'svg'],
  ['snackbar close button', (t) => `<div class="m3-snackbar"><span class="m3-snackbar__text">${t}</span><button class="m3-snackbar__close" type="button" aria-label="Close"></button></div>`, '.m3-snackbar__close'],
  ['.alert close button', (t) => `<div class="alert alert-warning alert-dismissible">${t}<button class="btn-close" type="button" aria-label="Close"></button></div>`, '.btn-close'],
  ['.toast close button', (t) => `<div class="toast show"><div class="d-flex"><div class="toast-body">${t}</div><button class="btn-close me-2 m-auto" type="button" aria-label="Close"></button></div></div>`, '.btn-close'],
  ['.modal-header close button', (t) => `<div class="modal-content"><div class="modal-header"><h1 class="modal-title fs-5">${t}</h1><button class="btn-close" type="button" aria-label="Close"></button></div></div>`, '.btn-close'],
];

// Surfaces with more in them than a short screen holds: [name, html, how to
// open it, what must be on screen with it].
const ITEMS = Array.from({ length: 40 }, (_, i) => `<button class="m3-menu__item" type="button">Item ${i + 1}</button>`).join('');
const LINKS = Array.from({ length: 40 }, (_, i) => `<a class="m3-drawer__item" href="#">Item ${i + 1}</a>`).join('');
const dialog = (title, body, actions, id = 'd') => `<dialog class="m3-dialog" id="${id}">${title && `<h2 class="m3-dialog__title">${title}</h2>`}<div class="m3-dialog__content">${body}</div>${actions && '<div class="m3-dialog__actions"><button class="m3-btn m3-btn--text" type="button">OK</button></div>'}</dialog>`;
const LONGS = [
  ['dialog', dialog('Title', paragraphs(40), true), 'd.showModal()', ['.m3-dialog__title', '.m3-dialog__actions']],
  ['full-screen dialog', dialog('Title', paragraphs(40), true).replace('"m3-dialog"', '"m3-dialog m3-dialog--fullscreen"'), 'd.showModal()', ['.m3-dialog__title', '.m3-dialog__actions']],
  ['menu', `<button class="m3-btn m3-btn--text" type="button" popovertarget="d">Open</button><div class="m3-menu" id="d" popover>${ITEMS}</div>`, 'd.showPopover()', []],
  ['bottom sheet', `<dialog class="m3-sheet--bottom" id="d"><div class="m3-sheet__slot">${paragraphs(40)}</div></dialog>`, 'd.showModal()', []],
  ['side sheet', `<dialog class="m3-sheet--side" id="d"><div class="m3-sheet__slot">${paragraphs(40)}</div></dialog>`, 'd.showModal()', []],
  ['modal drawer', `<dialog class="m3-drawer m3-drawer--modal" id="d">${LINKS}</dialog>`, 'd.showModal()', []],
];

const shell = (body, scheme = 'light', extra = '') => `<!doctype html><html lang="en" data-theme="${scheme}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/theme.css"><style>${FREEZE}
body { margin: 0; padding: 16px; } .shot { display: flow-root; inline-size: max-content; min-inline-size: 48px; padding: 8px; } .narrow { inline-size: 220px; margin-block-end: 16px; } .wide { inline-size: 400px; }</style>${extra}</head><body>${body}
<script>for (const i of document.querySelectorAll('[data-mixed]')) i.indeterminate = true;</script></body></html>`;

// The design system's own choices: findings that are right as they are.
// `themes`: the theme names, or all of them when left out. `find`: a pattern of the finding.
const BY_DESIGN = [
  // Carbon's default button is its large one (48px); it has no step between
  // that and extra large, so ours and Bootstrap's next size up stay on it.
  { themes: ['carbon'], find: /^(button: its sizes do not rise \(32, 48, 48, |\.btn: its sizes do not rise \(32, 48, 48px)/ },
  // Carbon's tiles are flat: it has no raised card to tell from a filled one.
  { themes: ['carbon'], find: /^card: "filled" looks exactly like "elevated"/ },
  // iOS has one large-title bar, which medium and large both draw.
  { themes: ['apple'], find: /^top app bar: its sizes do not rise \(44, 96, 96px\)/ },
  // M3's text button is not a toggle (its toggles are filled, tonal,
  // outlined and elevated): with no container, its shape morph shows nothing.
  { themes: ['material'], find: /^text button, aria-pressed: / },
];

// Faults this suite finds that are left for a change of their own. Fix one and
// the suite asks for its line to go. Do not add to this list to pass.
const FAULTS = [];
const LISTED = [...BY_DESIGN, ...FAULTS];

async function distinct(browser, port, add) {
  for (const scheme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 1, colorScheme: scheme, reducedMotion: 'reduce' });
    try {
      await page.goto(`http://127.0.0.1:${port}/distinct-${scheme}.html`);
      await settle(page);
      for (const [g, [name, cases, steady]] of DISTINCT.entries()) {
        const seen = [];
        for (const [c, label] of Object.keys(cases).entries()) {
          const shot = page.locator(`[data-shot="${g}-${c}"]`);
          const png = (await shot.screenshot({ animations: 'disabled' })).toString('base64');
          const { width, height } = await shot.evaluate((el) => { const r = el.firstElementChild.getBoundingClientRect(); return { width: r.width, height: r.height }; });
          if (width < 1 || height < 1) add(`${name} (${label || 'default'}) has no size`);
          for (const s of seen) {
            // Disabled, the variants of a button may share one look: what matters
            // then is that it is off (each is still told from itself enabled).
            if (s.png === png && !(VARIANTS.test(name) && /disabled/.test(label) && /disabled/.test(s.label))) add(`${name}: "${label || 'default'}" looks exactly like "${s.label || 'default'}" (${scheme})`);
            // Variants of a button differ in padding by design; states of one do not.
            const sameThing = steady && (label.split(',')[0] === s.label.split(',')[0] || !VARIANTS.test(name));
            if (sameThing && scheme === 'light' && (Math.abs(s.width - width) > 0.5 || Math.abs(s.height - height) > 0.5)) add(`${name}: "${label || 'default'}" is ${width.toFixed(1)}x${height.toFixed(1)} and "${s.label || 'default'}" ${s.width.toFixed(1)}x${s.height.toFixed(1)}`);
          }
          seen.push({ label, png, width, height });
        }
      }
    } finally {
      await page.close();
    }
  }
}

async function geometry(browser, port, prefix, add) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce' });
  try {
    await page.goto(`http://127.0.0.1:${port}/geometry.html`);
    await settle(page);
    const found = await page.evaluate(({ sizes, inputs, wrapped, types, prefix }) => {
      const out = [];
      const box = (el) => el.getBoundingClientRect();
      sizes.forEach(([name, op, n], i) => {
        const h = Array.from({ length: n }, (_, k) => box(document.querySelector(`[data-size="${i}-${k}"]`).firstElementChild).height);
        if (h.some((x, k) => k && (op === '<' ? x <= h[k - 1] + 0.5 : x < h[k - 1] - 0.5))) out.push(`${name}: its sizes do not rise (${h.map((x) => Math.round(x)).join(', ')}px)`);
      });
      for (const group of document.querySelectorAll('[data-size] > .input-group')) {
        const h = [...group.children].map((el) => Math.round(box(el).height));
        if (new Set(h).size > 1) out.push(`.${group.className.trim().replace(/ +/g, '.')}: its members differ in height (${h.join(', ')}px)`);
      }
      inputs.forEach((where, i) => {
        const r = types.map((t) => box(document.querySelector(`[data-input="${i}-${t}"]`)));
        types.forEach((t, k) => {
          if (Math.abs(r[k].height - r[0].height) > 1) out.push(`.form-control ${where}: type="${t}" is ${r[k].height.toFixed(1)}px high and type="text" ${r[0].height.toFixed(1)}px`);
          if (Math.abs(r[k].width - r[0].width) > 1) out.push(`.form-control ${where}: type="${t}" is ${Math.round(r[k].width)}px wide and type="text" ${Math.round(r[0].width)}px`);
        });
      });
      wrapped.forEach(([name, sel, text], i) => {
        const css = sel.replace('.m3-', `.${prefix}-`);
        const one = document.querySelector(`[data-wrap="${i}-0"]`);
        const many = document.querySelector(`[data-wrap="${i}-1"]`);
        const [a, b, host] = [box(one.querySelector(css)), box(many.querySelector(css)), box(many)];
        if (box(many).height <= box(one).height + 8) return; // a one-line part: test/text.js holds its ellipsis
        if (Math.abs(a.width - b.width) > 0.5 || Math.abs(a.height - b.height) > 0.5) out.push(`${name}: ${a.width.toFixed(1)}x${a.height.toFixed(1)} beside one word, ${b.width.toFixed(1)}x${b.height.toFixed(1)} beside a label that wraps`);
        if (b.left < host.left - 1 || b.right > host.right + 1 || b.top < host.top - 1 || b.bottom > host.bottom + 1) out.push(`${name}: leaves its container beside a label that wraps`);
        if (text) {
          const range = document.createRange();
          range.selectNodeContents(many.querySelector(text));
          const line = range.getClientRects()[0];
          const mid = b.top + b.height / 2;
          if (mid < line.top - 2 || mid > line.bottom + 2) out.push(`${name}: is not level with the first line of its label`);
          if (b.right > line.left + 0.5) out.push(`${name}: runs into its label`);
        }
      });
      return out;
    }, { sizes: SIZES.map(([n, op, l]) => [n, op, l.length]), inputs: Object.keys(INPUTS), wrapped: WRAPPED.map(([n, , s, t]) => [n, s, t]), types: TYPES, prefix });
    found.forEach(add);
  } finally {
    await page.close();
  }
}

async function surfaces(browser, port, prefix, add) {
  const page = await browser.newPage({ viewport: { width: 800, height: 400 }, reducedMotion: 'reduce' });
  try {
    for (const [i, [name, , open, keep]] of LONGS.entries()) {
      await page.goto(`http://127.0.0.1:${port}/long-${i}.html`);
      const found = await page.evaluate(async ({ open, keep }) => {
        const d = document.getElementById('d');
        new Function('d', open)(d);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        for (const a of document.getAnimations()) { try { a.finish(); } catch { /* endless */ } }
        const out = [];
        const r = d.getBoundingClientRect();
        if (r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1) out.push(`leaves the screen (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)} of ${innerWidth}x${innerHeight})`);
        const scroller = [d, ...d.querySelectorAll('*')].find((el) => el.scrollHeight > el.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(el).overflowY));
        if (!scroller) out.push('does not scroll');
        const inView = (el) => { const b = el.getBoundingClientRect(); return b.height > 0 && b.top >= r.top - 1 && b.bottom <= Math.min(r.bottom, innerHeight) + 1; };
        for (const s of keep) if (!inView(d.querySelector(s))) out.push(`opens with its ${s} out of view`);
        if (scroller) {
          scroller.scrollTop = 0;
          for (const s of keep) if (!inView(d.querySelector(s))) out.push(`scrolls its ${s} out of view`);
          scroller.scrollTop = scroller.scrollHeight;
          await new Promise((x) => requestAnimationFrame(x));
          const last = [...scroller.querySelectorAll('p, button, a')].filter((el) => scroller !== d || !el.closest('[class*="__actions"]')).pop();
          if (!inView(last)) out.push('cannot be scrolled to its end');
          for (const s of keep) if (!inView(d.querySelector(s))) out.push(`scrolls its ${s} out of view`);
        }
        return out;
      }, { open, keep: keep.map((s) => s.replace('.m3-', `.${prefix}-`)) });
      [...new Set(found)].forEach((f) => add(`a long ${name} ${f}`));
    }

    await page.goto(`http://127.0.0.1:${port}/optional.html`);
    const found = await page.evaluate((prefix) => {
      const out = [];
      for (const [id, name] of [['no-title', 'no title'], ['no-actions', 'no actions'], ['bare', 'neither title nor actions']]) {
        const d = document.getElementById(id);
        d.showModal();
        const r = d.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(d.querySelector(`.${prefix}-dialog__content`));
        const t = range.getBoundingClientRect();
        const gap = { above: t.top - r.top, below: r.bottom - t.bottom, before: t.left - r.left };
        for (const [side, px] of Object.entries(gap)) if (px < 8) out.push(`a dialog with ${name} has ${Math.round(px)}px ${side} its text`);
        d.close();
      }
      const [a, b] = ['under', 'over'].map((id) => document.getElementById(id));
      a.showModal();
      b.showModal();
      const r = b.getBoundingClientRect();
      if (!b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) out.push('a dialog opened over a dialog is not on top');
      const dim = getComputedStyle(b, '::backdrop').backgroundColor;
      if (/^transparent$|, 0\)$|\/ 0\)$/.test(dim)) out.push(`a dialog opened over a dialog does not dim it (${dim})`);
      return out;
    }, prefix);
    found.forEach(add);
  } finally {
    await page.close();
  }
}

// [name, html of a class list, the class that always applies, the class with a
// breakpoint, which side of the breakpoint it applies on].
const BREAKPOINTS = { sm: 576, md: 768, lg: 992, xl: 1200, xxl: 1400 };
const RESPONSIVE = [
  ['.table-responsive-*', (c) => `<div class="${c}"><table class="table"><tbody><tr><td>Cell</td></tr></tbody></table></div>`, 'table-responsive', (b) => `table-responsive-${b}`, 'below'],
  ['.modal-fullscreen-*-down', (c) => `<div class="modal-dialog ${c}"><div class="modal-content"><div class="modal-body">Body</div></div></div>`, 'modal-fullscreen', (b) => `modal-fullscreen-${b}-down`, 'below'],
  ['.dropdown-menu-*-end', (c) => `<div class="dropdown"><ul class="dropdown-menu show ${c}"><li>Item</li></ul></div>`, 'dropdown-menu-end', (b) => `dropdown-menu-${b}-end`, 'above'],
  ['.dropdown-menu-end.dropdown-menu-*-start', (c) => `<div class="dropdown"><ul class="dropdown-menu show dropdown-menu-end ${c}"><li>Item</li></ul></div>`, 'dropdown-menu-start force-start', (b) => `dropdown-menu-${b}-start`, 'above'],
];

async function responsive(browser, port, add) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce' });
  try {
    await page.goto(`http://127.0.0.1:${port}/responsive.html`);
    await settle(page);
    for (const width of Object.values(BREAKPOINTS).flatMap((w) => [w - 1, w])) {
      await page.setViewportSize({ width, height: 800 });
      const found = await page.evaluate(({ list, bps, width }) => {
        const look = (key) => [...document.querySelector(`[data-resp="${key}"]`).querySelectorAll('*')].map((el) => { const c = getComputedStyle(el); return ['display', 'width', 'height', 'maxWidth', 'marginTop', 'overflowX', 'overflowY', 'left', 'right', 'borderTopLeftRadius'].map((p) => c[p]).concat(c.getPropertyValue('--bs-position')).join(); }).join('|');
        const out = [];
        list.forEach(([name, side], i) => {
          const [off, on] = [look(`${i}-off`), look(`${i}-on`)];
          if (off === on) out.push(`${name}: the plain class changes nothing at ${width}px`);
          for (const [b, w] of Object.entries(bps)) {
            const applies = side === 'below' ? width < w : width >= w;
            if (look(`${i}-${b}`) !== (applies ? on : off)) out.push(`${name.replace('*', b)} ${applies ? 'does not apply' : 'applies'} at ${width}px`);
          }
        });
        return out;
      }, { list: RESPONSIVE.map(([n, , , , side]) => [n, side]), bps: BREAKPOINTS, width });
      found.forEach(add);
    }
  } finally {
    await page.close();
  }
}

// The library's own size classes: M3's window size classes, by the width each
// starts at (m3.material.io, Layout: applying layout, window size classes).
const WINDOWS = { compact: 0, medium: 600, expanded: 840, large: 1200, 'extra-large': 1600 };

async function windows(browser, port, prefix, add) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce' });
  try {
    await page.goto(`http://127.0.0.1:${port}/windows.html`);
    const starts = Object.entries(WINDOWS);
    for (const width of [320, ...starts.slice(1).flatMap(([, w]) => [w - 1, w]), 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const now = starts.findLast(([, w]) => width >= w)[0];
      const shown = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-window]')].map((e) => [e.dataset.window, getComputedStyle(e).display])));
      for (const [name] of starts) {
        for (const [tag, own] of [['div', 'block'], ['span', 'inline']]) {
          for (const kind of ['only', 'hide']) {
            const want = (kind === 'only') === (name === now) ? own : 'none';
            const got = shown[`${tag}-${kind}-${name}`];
            if (got !== want) add(`.${prefix}-${kind}-${name} on a ${tag} is display: ${got} at ${width}px, a ${now} window: should be ${want}`);
          }
        }
      }
    }
  } finally {
    await page.close();
  }
}

const FIELDS = { input: '<input data-field="input">', select: '<select data-field="select"><option>One</option></select>', textarea: '<textarea data-field="textarea"></textarea>', checkbox: '<input type="checkbox" data-field="checkbox">', range: '<input type="range" data-field="range">' };
const PLAIN = `<p><a href="#" id="link">Link</a> <a class="x" href="#" id="classed">Link</a></p>
  ${[1, 2, 3, 4, 5, 6].map((n) => `<h${n} data-heading>A heading with a few words in it</h${n}>`).join('')}
  <select class="m3-select" data-field="own"><option>One</option></select><input class="form-control" data-field="form-control">${Object.values(FIELDS).join('')}`;

async function plain(browser, port, add) {
  const url = `http://127.0.0.1:${port}/plain.html`;
  const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, reducedMotion: 'reduce' });
  const forced = await browser.newPage({ viewport: { width: 1000, height: 1000 }, reducedMotion: 'reduce', forcedColors: 'active' });
  try {
    await Promise.all([page.goto(url), forced.goto(url)]);
    const colour = (id) => page.evaluate((i) => getComputedStyle(document.getElementById(i)).color, id);
    const rest = [await colour('link'), await colour('classed')];
    if (rest[0] !== rest[1]) add(`a link is ${rest[0]}, one with a class ${rest[1]}`);
    await page.hover('#link');
    const over = await colour('link');
    await page.hover('#classed');
    const classed = await colour('classed');
    if (over === rest[0]) add('a link without a class does not change when it is hovered');
    else if (over !== classed) add(`a hovered link is ${over}, one with a class ${classed}`);
    // Set just too narrow for one line, where filling it leaves a word over.
    for (const { tag, even, filled } of await page.evaluate(() => [...document.querySelectorAll('[data-heading]')].map((h) => {
      h.style.inlineSize = 'max-content';
      h.style.inlineSize = `${h.getBoundingClientRect().width * 0.95}px`;
      const share = () => {
        const range = document.createRange();
        range.selectNodeContents(h);
        const lines = [...range.getClientRects()].map((r) => r.width);
        return lines.length < 2 ? 0 : Math.min(...lines) / Math.max(...lines);
      };
      const even = share();
      h.style.textWrap = 'wrap';
      return { tag: h.localName, even, filled: share() || 1 };
    }))) {
      if (filled > 0.5) add(`<${tag}> would not leave a word over: the check is vacuous`);
      if (even < 0.6) add(even ? `<${tag}> wraps with a last line ${Math.round(even * 100)}% as long as its longest` : `<${tag}> does not wrap`);
    }
    const ring = async (name) => {
      await forced.focus(`[data-field="${name}"]`);
      await forced.keyboard.press('Shift+Tab');
      await forced.keyboard.press('Tab');
      return forced.evaluate((n) => {
        const e = document.querySelector(`[data-field="${n}"]`);
        const c = getComputedStyle(e);
        return e.matches(':focus-visible') ? `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}, ${c.outlineOffset} away` : 'nothing: it has no focus';
      }, name);
    };
    const want = await ring('own');
    if (!/^solid/.test(want)) add(`in forced colours the library's focused select draws ${want}`);
    for (const name of ['form-control', ...Object.keys(FIELDS)]) {
      const got = await ring(name);
      if (got !== want) add(`in forced colours a focused ${name === 'form-control' ? '.form-control' : `${name} without a class`} draws ${got}; the library's select ${want}`);
    }
  } finally {
    await Promise.all([page.close(), forced.close()]);
  }
}

const LABELS = ['-sm', '', '-lg'];
const PAIRED = [
  ...LABELS.map((s) => `<div class="row" data-label="${s}"><label class="col-3 col-form-label ${s && `col-form-label${s}`}" for="cl${s}">Label</label><div class="col-9"><input class="form-control ${s && `form-control${s}`}" id="cl${s}"></div></div>`),
  ...[1, 2, 3, 4, 5, 6].map((n) => `<h${n} data-real="${n}">Text</h${n}><p class="h${n}" data-like="${n}">Text</p>`),
  '<div class="card" style="inline-size:400px"><div class="card-header" id="ch"><ul class="nav nav-tabs card-header-tabs"><li class="nav-item"><a class="nav-link active" id="ct" href="#">Tab</a></li></ul></div></div>',
  '<div class="card" style="inline-size:400px"><div class="card-header"><ul class="nav nav-pills card-header-pills" id="cp"><li class="nav-item"><a class="nav-link active" href="#">Pill</a></li></ul></div></div>',
  ...['', 'dropdown-menu-dark'].map((c) => `<div ${c ? '' : 'data-bs-theme="dark"'} style="position:relative;block-size:80px"><ul class="dropdown-menu show ${c}" data-dark="${c ? 'class' : 'scope'}"><li><a class="dropdown-item active" href="#">One</a></li><li><a class="dropdown-item" href="#">Two</a></li></ul></div>`),
  ...['navbar', 'navbar navbar-expand'].map((c, i) => `<nav class="${c}"><div class="navbar-collapse"><ul class="navbar-nav navbar-nav-scroll" id="ns${i}" style="--bs-scroll-height:60px">${'<li class="nav-item"><a class="nav-link" href="#">Link</a></li>'.repeat(5)}</ul></div></nav>`),
  '<a class="link-primary link-underline link-underline-opacity-0" id="u0" href="#">Link</a> <a class="link-primary link-underline" id="u1" href="#">Link</a> <a class="link-offset-1 link-offset-3-hover link-primary link-underline-opacity-0-hover" id="uh" href="#">Link</a>',
  ...['', 'carousel-dark'].map((c) => `<div class="carousel ${c}" id="${c || 'carousel-light'}" style="block-size:120px"><button class="carousel-control-next" type="button"><span class="carousel-control-next-icon"></span></button><div class="carousel-caption"><h5>Title</h5><p>Text</p></div></div>`),
];

async function paired(browser, port, add) {
  for (const scheme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, colorScheme: scheme, reducedMotion: 'reduce' });
    try {
      await page.goto(`http://127.0.0.1:${port}/paired-${scheme}.html`);
      await settle(page);
      const found = await page.evaluate(({ labels, scheme }) => {
        const out = [];
        const $ = (s) => document.querySelector(s);
        const css = (el) => getComputedStyle(el);
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const light = (color) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data; return (r * 3 + g * 6 + b) / 10; };
        for (const s of labels) {
          const row = $(`[data-label="${s}"]`);
          const range = document.createRange();
          range.selectNodeContents(row.querySelector('label'));
          const [a, b] = [range.getBoundingClientRect(), row.querySelector('input').getBoundingClientRect()];
          const off = a.top + a.height / 2 - (b.top + b.height / 2);
          if (Math.abs(off) > 1.5) out.push(`.col-form-label${s} is ${off.toFixed(1)}px off its field's middle`);
        }
        for (let n = 1; n <= 6; n++) for (const p of ['fontSize', 'lineHeight', 'fontWeight', 'fontFamily', 'letterSpacing', 'color']) {
          const [a, b] = [css($(`[data-like="${n}"]`))[p], css($(`[data-real="${n}"]`))[p]];
          if (a !== b) out.push(`.h${n} has ${p} ${a}, and <h${n}> ${b}`);
        }
        const [head, tab] = [$('#ch').getBoundingClientRect(), $('#ct').getBoundingClientRect()];
        if (Math.abs(head.bottom - tab.bottom) > 2) out.push(`.card-header-tabs ends ${(head.bottom - tab.bottom).toFixed(1)}px above its header's edge`);
        if (parseFloat(css($('#cp')).marginLeft) >= 0) out.push('.card-header-pills is not pulled toward the edge');
        const [cls, scope] = ['class', 'scope'].map((k) => $(`[data-dark="${k}"]`));
        const looks = (menu) => [menu, ...menu.querySelectorAll('a')].map((el) => `${css(el).backgroundColor} ${css(el).color}`).join('; ');
        if (looks(cls) !== looks(scope)) out.push(`.dropdown-menu-dark is not the theme's dark menu (${looks(cls)}, not ${looks(scope)})`);
        if (light(css(cls).backgroundColor) > light(css(cls).color)) out.push('.dropdown-menu-dark is not dark');
        const [phone, bar] = [$('#ns0'), $('#ns1')];
        if (phone.clientHeight > 61 || phone.scrollHeight <= phone.clientHeight || css(phone).overflowY !== 'auto') out.push('.navbar-nav-scroll does not scroll when collapsed');
        if (css(bar).overflowY !== 'visible') out.push('.navbar-nav-scroll scrolls in an expanded bar');
        if (!/(, 0\)|\/ 0\))$/.test(css($('#u0')).textDecorationColor)) out.push(`.link-underline-opacity-0 leaves an underline (${css($('#u0')).textDecorationColor})`);
        if (/(, 0\)|\/ 0\))$/.test(css($('#u1')).textDecorationColor)) out.push('.link-underline has no underline');
        const dark = $('#carousel-dark');
        const caption = dark.querySelector('.carousel-caption');
        if (light(css(dark.querySelector('.carousel-control-next')).color) > 110) out.push('.carousel-dark controls are not dark');
        if (light(css(caption).backgroundColor) < light(css(caption.querySelector('p')).color) + 100) out.push('.carousel-dark caption is not dark on light');
        return out;
      }, { labels: LABELS, scheme });
      found.forEach((f) => add(`${f} (${scheme})`));
      const offset = () => page.evaluate(() => { const c = getComputedStyle(document.querySelector('#uh')); return `${c.textUnderlineOffset} ${c.textDecorationColor}`; });
      const before = await offset();
      await page.hover('#uh');
      const [after, was] = [(await offset()).split(' '), before.split(' ')];
      if (!(parseFloat(after[0]) > parseFloat(was[0]))) add(`.link-offset-3-hover does not move the underline (${scheme})`);
      if (!/(, 0\)|\/ 0\))$/.test(after.join(' '))) add(`.link-underline-opacity-0-hover leaves an underline (${scheme})`);
    } finally {
      await page.close();
    }
  }
}

// Each page under the build that draws it: one of native markup alone, under
// the core build; one that compares it with Bootstrap's, or holds only that,
// with the Bootstrap layer.
function pages(theme) {
  const m = Object.fromEntries(themes.BUILDS.map((b) => [`/${b}.css`, themes.css(themes.theme(theme.name, b))]));
  const put = (name, html) => { m[`/${name}.html`] = themes.adapt(html.replace('/theme.css', `/${buildFor(html)}.css`), theme); };
  for (const scheme of ['light', 'dark']) put(`distinct-${scheme}`, shell(DISTINCT.map(([, cases], g) => Object.values(cases).map((h, c) => `<div class="shot" data-shot="${g}-${c}">${h}</div>`).join('')).join(''), scheme));
  put('geometry', shell([
    ...SIZES.map(([, , list], i) => list.map((h, k) => `<div class="wide" data-size="${i}-${k}">${h}</div>`).join('')),
    ...Object.values(INPUTS).map((wrap, i) => TYPES.map((t) => `<div class="wide">${wrap(`<input class="form-control" type="${t}" data-input="${i}-${t}" aria-label="x">`)}</div>`).join('')),
    ...WRAPPED.map(([, html], i) => ['Word', LONG].map((t, k) => `<div class="narrow" data-wrap="${i}-${k}">${html(t).replace(/(id|for)="(\w+)"/g, `$1="$2${k}"`)}</div>`).join('')),
  ].join('')));
  put('responsive', shell(RESPONSIVE.map(([, html, always, at], i) => [['off', ''], ['on', always], ...Object.keys(BREAKPOINTS).map((b) => [b, at(b)])].map(([k, c]) => `<div data-resp="${i}-${k}" style="position:relative;block-size:120px">${html(c)}</div>`).join('')).join('').replace(/dropdown-menu-end dropdown-menu-start force-start/g, 'dropdown-menu-start')));
  put('windows', shell(Object.keys(WINDOWS).flatMap((w) => ['div', 'span'].flatMap((t) => ['only', 'hide'].map((k) => `<${t} class="m3-${k}-${w}" data-window="${t}-${k}-${w}">x</${t}>`))).join('')));
  put('plain', shell(PLAIN));
  for (const scheme of ['light', 'dark']) put(`paired-${scheme}`, shell(PAIRED.join(''), scheme));
  LONGS.forEach(([, html], i) => put(`long-${i}`, shell(html)));
  put('optional', shell(dialog('', 'Body', true, 'no-title') + dialog('Title', 'Body', false, 'no-actions') + dialog('', 'Body', false, 'bare') + dialog('Under', paragraphs(5), true, 'under') + dialog('Over', 'Body', true, 'over')));
  return m;
}

async function run(names = []) {
  const list = themes.built().filter((t) => !names.length || names.includes(t.name));
  const browser = await launch();
  const failures = [];
  const used = new Set();
  try {
    await Promise.all(list.map(async (theme) => {
      const server = await serve(themes.ROOT, pages(theme));
      const add = (f) => {
        const k = LISTED.find((x) => (!x.themes || x.themes.includes(theme.name)) && x.find.test(f));
        if (k) used.add(k);
        else failures.push(`${theme.name}: ${f}`);
      };
      try {
        await Promise.all([distinct(browser, server.port, add), geometry(browser, server.port, theme.prefix, add), surfaces(browser, server.port, theme.prefix, add), responsive(browser, server.port, add), windows(browser, server.port, theme.prefix, add), paired(browser, server.port, add), plain(browser, server.port, add)]);
      } finally {
        server.close();
      }
    }));
  } finally {
    await browser.close();
  }
  for (const k of LISTED) if (list.some((t) => !k.themes || k.themes.includes(t.name)) && !used.has(k)) failures.push(`${k.find} is listed in test/variants.js${k.themes ? ` for ${k.themes.join(', ')}` : ''} and no longer happens: remove it`);
  if (!failures.length) console.log(`[variants] ${list.length} themes: ${DISTINCT.reduce((n, [, c]) => n + Object.keys(c).length, 0)} states and variants of ${DISTINCT.length} components told apart in light and dark, ${SIZES.length} size scales rise, ${TYPES.length} input types line up, ${WRAPPED.length} controls keep their shape beside wrapped text, ${LONGS.length} long surfaces on a short screen${FAULTS.length ? `; ${FAULTS.length} listed fault(s) left to fix` : ''}`);
  return failures.sort();
}

module.exports = { run };
if (require.main === module) {
  run(process.argv.slice(2)).then((f) => { f.forEach((x) => console.log(`  ${x}`)); process.exit(f.length ? 1 : 0); })
    .catch((e) => { console.error(e); process.exit(1); });
}
