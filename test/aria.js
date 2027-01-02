// ARIA: the markup the library documents is its accessibility contract.
//
// m3x ships CSS only, so what a screen reader announces is whatever markup a
// consumer copies from the documentation. This suite holds that markup to
// the WAI-ARIA Authoring Practices (APG) and HTML-AAM, with axe-core (a
// devDependency) and with the library's own checks below, in every theme,
// light and dark:
//
//   pages     test/fixtures/sink.html, demo/index.html, demo/catalog.html
//             (Material; the other theme sees its component sections through
//             the theme demo) and the theme demo, demo/themes.html#<theme>
//   examples  every ```html block in README.md and the pages under docs/, and
//             every markup example in the comment header of a
//             src/components/ partial, each rendered alone on a page of its
//             own, closed dialogs and popovers opened
//
// Each page and example runs axe's full rule set (WCAG 2.x A and AA and best
// practices; colour contrast stays on, though test/contrast.js owns it for
// the fixture) and these, which axe does not make:
//
//   m3x-dialog-name        a dialog has an accessible name (APG Dialog:
//                          aria-labelledby on its title)
//   m3x-tooltip-described  a role="tooltip" is referenced by its trigger's
//                          aria-describedby (APG Tooltip)
//   m3x-tab                a role="tab" sits in a tablist, states
//                          aria-selected and names its role="tabpanel" with
//                          aria-controls (APG Tabs)
//   m3x-scripted-role      no menu, menubar, menuitem, grid, listbox, tree or
//                          treegrid role: each promises arrow-key focus
//                          management (APG) that a CSS library cannot ship.
//                          A popover of buttons is the disclosure pattern
//   m3x-icon-hidden        a ligature icon (.m3-icon) is aria-hidden: its
//                          text ("search") is not a name
//   m3x-label-content      a control named by a wrapping <label> does not
//                          take in a nested control's name or the label's
//                          supporting text and counter (HTML-AAM's name from
//                          the label's whole content); name it with
//                          aria-labelledby and describe it with
//                          aria-describedby instead
//   m3x-live-region        a snackbar or toast is a status or alert region
//   m3x-value              a progress indicator's announced value is the one
//                          it draws (aria-valuenow equals
//                          --m3-progress-value); an indeterminate one states
//                          no value
//   m3x-group-name         a fieldset, group, radiogroup or toolbar has a
//                          name (APG Radio Group, Toolbar)
//   m3x-nav-landmark       a navigation rail, drawer or bar in the page is a
//                          navigation landmark (<nav>), not a complementary
//                          <aside> (a modal one is a named <dialog>)
//   m3x-switch-role        a checkbox drawn as a switch is announced as one,
//                          role="switch" (APG Switch)
//
// And state parity, so what is drawn and what is announced cannot disagree:
//
//   state-parity           two ways to state the same thing are drawn alike,
//                          in every computed style of the specimen, its parts
//                          and pseudo-elements, and unlike the resting one:
//                          aria-invalid="true" as :user-invalid (a refused
//                          form submission), aria-disabled="true" as
//                          :disabled, each ARIA form of a current or selected
//                          item as the others, an error in a field marked
//                          valid as an error; and in Bootstrap's markup, a
//                          current item that states aria-current or
//                          aria-selected as one with .active, and a control
//                          in .was-validated as one with .is-valid or
//                          .is-invalid
//   disabled-press         an aria-disabled control still takes keyboard
//                          focus: its focus ring shows, and holding Space on
//                          it changes nothing
//
// A finding is fixed in the markup (or in the CSS that causes it) or listed
// in ALLOW below with its reason. An ALLOW entry that matches nothing in a
// full run fails too, so the list cannot outlive its exceptions.
//
//   node test/aria.js [--verbose]   print every finding (and every node)
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');
const { buildFor } = require('./lib/native');
const { docFiles } = require('./lib/docs-files');

const ROOT = themes.ROOT;
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const THEMES = themes.built('bootstrap').map((t) => t.name);
// Themes checked at a time, each in pages of its own.
const AT_ONCE = 2;
const SCHEMES = ['light', 'dark'];

// Documented, justified exceptions. `where` matches the context
// ("<theme> <scheme> <page or example>"), `rule` the finding's id, and
// `target` (optional) a selector every reported node must match.
const ALLOW = [
  // The fixture is a specimen sheet for the computed-style suites, not a
  // page: it has no landmarks, no page heading and Bootstrap's own heading
  // levels (h5 card and modal titles) out of order.
  { where: / sink$/, rule: 'region', why: 'the fixture is a specimen sheet, not a page' },
  { where: / sink$/, rule: 'heading-order', why: 'the fixture is a specimen sheet; its headings are Bootstrap\'s own levels (h5 titles), not an outline' },
  // The fixture keeps <aside> rails and drawers and the <li>/<a>/<button>
  // mix in its lists, because test/fixtures/baseline.json keys every
  // element by tag and position: a changed tag would drop it from
  // test/equivalence.js until the baseline is re-recorded. The documented
  // markup (docs/, partials, demos) uses <nav>.
  { where: / sink$/, rule: 'm3x-nav-landmark', target: 'aside', why: 'baseline keys (tag and position) in test/fixtures/baseline.json' },
  { where: / sink$/, rule: 'list', target: 'ul.m3-list, ul.ui-list, ul.list-group', why: 'baseline keys: the fixture exercises .m3-list-item on <a> and <button> directly inside the list for the computed-style suites' },
  // Bootstrap's tooltip and popover specimens: Bootstrap's JS wires the
  // trigger's aria-describedby when it creates them; the fixture renders the
  // surfaces alone.
  { where: / sink$/, rule: 'm3x-tooltip-described', target: '.tooltip, .popover', why: 'Bootstrap\'s JS sets aria-describedby on the trigger it creates the tooltip for' },
  // One element carries twenty utility classes at once (text-primary on
  // bg-primary at 50%, opacity-50) to exercise the utilities in the
  // computed-style suites; it is not a pattern anyone would ship.
  { where: / sink$/, rule: 'color-contrast', target: '.shadow.opacity-50', why: 'a utility stress specimen, text-primary on bg-primary' },
  // Examples are fragments, not pages.
  { where: / (README\.md|docs\/|src\/components\/)/, rule: 'region', why: 'an example is a fragment of a page, not a page' },
  { where: / (README\.md|docs\/|src\/components\/)/, rule: 'landmark-one-main', why: 'an example is a fragment of a page, not a page' },
  { where: / (README\.md|docs\/|src\/components\/)/, rule: 'page-has-heading-one', why: 'an example is a fragment of a page, not a page' },
];

// --- what to check --------------------------------------------------------

// The fixture, as contrast.js renders it, with its popovers and modal
// dialogs open (as test/equivalence.js opens them) so their content is
// checked; the modal ones open non-modally, so the rest of the page is not
// made inert under them.
const OPEN = `<script>addEventListener('DOMContentLoaded',()=>{for(const p of document.querySelectorAll('[popover]')){try{p.showPopover()}catch{}}for(const d of document.querySelectorAll('dialog:not([open])')){try{d.show()}catch{}}})<\/script>`;

function sinkPage(theme) {
  const fixture = fs.readFileSync(path.join(ROOT, 'test/fixtures/sink.html'), 'utf8');
  return themes.adapt(fixture, theme).replace('<!--HEAD-->', `<title>m3x fixture</title><style>@import url("/theme.css");</style>${OPEN}`);
}

function demoPage(theme, file) {
  const html = fs.readFileSync(path.join(ROOT, 'demo', file), 'utf8').replace(/href="\.\.\/dist\/[\w.]+\.css"/, 'href="/theme.css"');
  return themes.adapt(html, theme);
}

// Every ```html block in README.md and docs/, and every markup example in a partial's
// comment header: an indented comment line that starts with a tag, and the
// more-indented lines under it.
function examples() {
  const out = [];
  for (const file of docFiles()) {
    const text = fs.readFileSync(path.join(ROOT, file), 'utf8').split('\n');
    for (let i = 0; i < text.length; i++) {
      if (text[i].trim() !== '```html') continue;
      const start = i + 1;
      const body = [];
      for (i++; i < text.length && text[i].trim() !== '```'; i++) body.push(text[i]);
      out.push({ id: `${file}:${start}`, html: body.join('\n') });
    }
  }
  const dir = path.join(ROOT, 'src/components');
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.scss')).sort()) {
    const lines = fs.readFileSync(path.join(dir, file), 'utf8').split('\n');
    const header = [];
    for (const l of lines) { if (!l.startsWith('//')) break; header.push(l.slice(2)); }
    for (let i = 0; i < header.length; i++) {
      const m = header[i].match(/^(\s{2,})</);
      if (!m) continue;
      const indent = m[1].length;
      const body = [header[i]];
      const line = i + 1;
      for (i++; i < header.length; i++) {
        const n = header[i].match(/^(\s*)\S/);
        if (!n || n[1].length < indent || (n[1].length === indent && !/^\s*</.test(header[i]))) break;
        body.push(header[i]);
      }
      i--;
      out.push({ id: `src/components/${file}:${line}`, html: body.join('\n') });
    }
  }
  return out;
}

// An example under the build that draws it; the fixture and the demo pages
// hold Bootstrap's markup too.
function examplePage(theme, html) {
  return themes.adapt(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>m3x example</title>
<link rel="stylesheet" href="/${buildFor(html)}.css">${OPEN}</head>
<body class="m3-body-medium"><div id="example" style="padding: 24px">
${html}
</div></body></html>`, theme);
}

// --- the library's own checks (run in the page, after axe is injected) ----

const FIELD = (p, variant, attrs) => `<label class="${p}-field ${p}-field--${variant}"><input class="${p}-field__input" placeholder=" " aria-describedby="s" ${attrs}><span class="${p}-field__label">Name</span><span class="${p}-field__supporting" id="s">Required</span></label>`;

// Bootstrap components whose current item is .active, each stated
// as Bootstrap's documentation states it for assistive tech.
const CURRENT = {
  'nav-link': (c, a) => `<ul class="nav"><li class="nav-item"><a class="nav-link${c}" ${a} href="#">x</a></li></ul>`,
  'nav-tabs link': (c, a) => `<ul class="nav nav-tabs"><li class="nav-item"><button class="nav-link${c}" ${a} type="button">x</button></li></ul>`,
  'nav-pills link': (c, a) => `<ul class="nav nav-pills"><li class="nav-item"><a class="nav-link${c}" ${a} href="#">x</a></li></ul>`,
  'nav-underline link': (c, a) => `<ul class="nav nav-underline"><li class="nav-item"><a class="nav-link${c}" ${a} href="#">x</a></li></ul>`,
  'navbar link': (c, a) => `<nav class="navbar navbar-expand"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link${c}" ${a} href="#">x</a></li></ul></nav>`,
  'page-item': (c, a) => `<ul class="pagination"><li class="page-item${c}" ${a}><a class="page-link" href="#">x</a></li></ul>`,
  'page-link': (c, a) => `<ul class="pagination"><li class="page-item${c}"><a class="page-link" ${a} href="#">x</a></li></ul>`,
  'list-group-item': (c, a) => `<div class="list-group"><a class="list-group-item list-group-item-action${c}" ${a} href="#">x</a></div>`,
  'dropdown-item': (c, a) => `<ul class="dropdown-menu show" style="position: static"><li><a class="dropdown-item${c}" ${a} href="#">x</a></li></ul>`,
  'breadcrumb-item': (c, a) => `<ol class="breadcrumb"><li class="breadcrumb-item${c}" ${a}>x</li></ol>`,
  'carousel indicator': (c, a) => `<div class="carousel"><div class="carousel-indicators"><button type="button" data-bs-target="#c" class="${c.trim()}" ${a} aria-label="1"></button></div></div>`,
};
const STATED = { 'nav-tabs link': 'aria-selected="true"', 'list-group-item': 'aria-current="true"', 'dropdown-item': 'aria-current="true"', 'carousel indicator': 'aria-current="true"' };
// .nav-link alone draws no current state, in stock Bootstrap either.
const STATELESS = new Set(['nav-link']);

// The library's own current or selected items, with each ARIA form.
const OWN_CURRENT = (p) => ({
  'nav bar item': [(a) => `<nav class="${p}-nav-bar"><a class="${p}-nav-bar__item" ${a} href="#"><span class="${p}-nav-bar__icon"></span>x</a></nav>`, 'aria-current="page"'],
  'rail item': [(a) => `<nav class="${p}-rail"><a class="${p}-rail__item" ${a} href="#"><span class="${p}-rail__icon"></span>x</a></nav>`, 'aria-current="page"'],
  'expanded rail item': [(a) => `<nav class="${p}-rail ${p}-rail--expanded"><a class="${p}-rail__item" ${a} href="#"><span class="${p}-rail__icon"></span>x</a></nav>`, 'aria-current="page"'],
  'drawer item': [(a) => `<nav class="${p}-drawer"><a class="${p}-drawer__item" ${a} href="#">x <span class="${p}-drawer__badge">1</span></a></nav>`, 'aria-current="page"'],
  'adaptive nav item': [(a) => `<nav class="${p}-adaptive-nav" style="position: static"><a class="${p}-adaptive-nav__item" ${a} href="#"><span class="${p}-adaptive-nav__icon"></span><span class="${p}-adaptive-nav__label">x</span></a></nav>`, 'aria-current="page"'],
  'tab': [(a) => `<div class="${p}-tabs"><a class="${p}-tabs__tab" ${a} href="#">x</a></div>`, 'aria-current="page"', 'aria-selected="true"'],
  'secondary tab': [(a) => `<div class="${p}-tabs ${p}-tabs--secondary"><a class="${p}-tabs__tab" ${a} href="#">x</a></div>`, 'aria-current="page"', 'aria-selected="true"'],
  'list item': [(a) => `<div class="${p}-list"><a class="${p}-list-item" ${a} href="#"><span class="${p}-list-item__body"><span class="${p}-list-item__headline">x</span></span></a></div>`, 'aria-current="page"', 'aria-current="true"', 'aria-selected="true"'],
  'menu item': [(a) => `<div class="${p}-menu ${p}-menu--static"><a class="${p}-menu__item" ${a} href="#">x</a></div>`, 'aria-current="page"', 'aria-current="true"', 'aria-checked="true"', 'aria-selected="true"'],
  'button group member': [(a) => `<div class="${p}-button-group ${p}-button-group--connected"><a class="${p}-btn ${p}-btn--outlined" ${a} href="#">x</a><a class="${p}-btn ${p}-btn--outlined" href="#">y</a></div>`, 'aria-current="page"', 'aria-current="true"'],
  'carousel indicator': [(a) => `<div class="${p}-carousel__indicators"><a class="${p}-carousel__indicator" ${a} href="#" aria-label="1"></a></div>`, 'aria-current="true"'],
});

// Every control with a disabled look that can be a link, or a button kept
// focusable: buttons here, so that Space presses them.
const DISABLED = (p) => {
  const one = (cls, before = '', after = '', inner = 'x') => (a) => `${before}<button type="button" class="${cls}" ${a}>${inner}</button>${after}`;
  const out = {};
  for (const v of ['', 'filled', 'tonal', 'elevated', 'outlined', 'text']) out[`button ${v}`] = one(`${p}-btn${v && ` ${p}-btn--${v}`}`);
  for (const v of ['', 'filled', 'tonal', 'outlined']) out[`icon button ${v}`] = one(`${p}-icon-btn${v && ` ${p}-icon-btn--${v}`}`);
  for (const v of ['', 'tonal', 'outlined', 'elevated']) {
    for (const part of ['action', 'toggle']) out[`split button ${v} ${part}`] = one(`${p}-btn ${p}-split-button__${part}`, `<div class="${p}-split-button${v && ` ${p}-split-button--${v}`}">`, '</div>');
  }
  return {
    ...out,
    'fab': one(`${p}-fab`),
    'fab menu item': one(`${p}-fab-menu__item`),
    'assist chip': one(`${p}-chip ${p}-chip--assist`),
    'suggestion chip': one(`${p}-chip ${p}-chip--suggestion`),
    'list item': one(`${p}-list-item`, `<div class="${p}-list">`, '</div>', ['overline', 'headline', 'supporting'].map((s) => `<span class="${p}-list-item__${s}">x</span>`).join('')),
    'menu item': one(`${p}-menu__item`, `<div class="${p}-menu ${p}-menu--static">`, '</div>', `x <span class="${p}-menu__shortcut">y</span>`),
    'snackbar action': one(`${p}-snackbar__action`, `<div class="${p}-snackbar">`, '</div>'),
    'snackbar close': one(`${p}-snackbar__close`, `<div class="${p}-snackbar">`, '</div>', ''),
    'date picker day': one(`${p}-date-picker__day`),
    'nav bar item': one(`${p}-nav-bar__item`, `<nav class="${p}-nav-bar">`, '</nav>', `<span class="${p}-nav-bar__icon"></span>x`),
    'rail item': one(`${p}-rail__item`, `<nav class="${p}-rail">`, '</nav>', `<span class="${p}-rail__icon"></span>x`),
    'expanded rail item': one(`${p}-rail__item`, `<nav class="${p}-rail ${p}-rail--expanded">`, '</nav>', `<span class="${p}-rail__icon"></span>x`),
    'adaptive nav item': one(`${p}-adaptive-nav__item`, `<nav class="${p}-adaptive-nav" style="position: static">`, '</nav>', `<span class="${p}-adaptive-nav__icon"></span><span class="${p}-adaptive-nav__label">x</span>`),
    'drawer item': one(`${p}-drawer__item`, `<nav class="${p}-drawer">`, '</nav>'),
    'tab': one(`${p}-tabs__tab`, `<div class="${p}-tabs">`, '</div>'),
    'pagination page': one(`${p}-pagination__page`, `<nav class="${p}-pagination"><ol class="${p}-pagination__list"><li>`, '</li></ol></nav>'),
    'toolbar dropdown': one(`${p}-toolbar__dropdown`, `<div class="${p}-toolbar ${p}-toolbar--dense">`, '</div>'),
    'selected group member': (a) => `<div class="${p}-button-group"><button type="button" class="${p}-btn ${p}-btn--outlined" aria-pressed="true" ${a}>x</button></div>`,
  };
};

// Fields and controls that take the error look, required and left empty: the
// same markup is refused by the browser (kind 1) or says aria-invalid (kind 2).
const ERRORS = (p) => {
  const inField = (control) => `<div class="${p}-field">${control}<span class="${p}-field__supporting">x</span></div>`;
  const select = (cls, a) => `<select class="${p}-select${cls}" aria-label="x" required ${a}><option value="">None</option></select>`;
  const date = (cls, a) => `<input type="date" class="${p}-datetime${cls}" aria-label="x" required ${a}>`;
  return {
    'filled field': (a) => FIELD(p, 'filled', `required ${a}`),
    'outlined field': (a) => FIELD(p, 'outlined', `required ${a}`),
    'select': (a) => select('', a),
    'filled select': (a) => select(` ${p}-select--filled`, a),
    'select in a field': (a) => inField(select('', a)),
    'date input': (a) => date('', a),
    'filled date input': (a) => date(` ${p}-datetime--filled`, a),
    'date input in a field': (a) => inField(date('', a)),
    'time picker input': (a) => `<label class="${p}-time-picker__field"><input class="${p}-time-picker__input" required ${a}><span class="${p}-time-picker__hint">Hour</span></label>`,
    'checkbox': (a) => `<input type="checkbox" class="${p}-checkbox" aria-label="x" required ${a}>`,
    'radio': (a, i) => `<div role="radiogroup" aria-label="x" ${a}><input type="radio" class="${p}-radio" name="e${i}" aria-label="x" required></div>`,
  };
};

// Each specimen three times: plain, stated one way, stated the other. A
// SUBMIT case is submitted, so that what is invalid in it is :user-invalid.
const SUBMIT = '<!-- submit -->';
const VALIDATED = '<!-- validated -->';
function parityCases(p) {
  const cases = {};
  for (const [name, [html, ...states]] of Object.entries(OWN_CURRENT(p))) {
    for (const s of states) cases[`${name}, ${s.replace(/"/g, '')}`] = [html(''), html(states[0]), html(s)];
  }
  for (const [name, html] of Object.entries(DISABLED(p))) cases[`disabled ${name}`] = [html(''), html('disabled'), html('aria-disabled="true"')];
  for (const [name, html] of Object.entries(ERRORS(p))) cases[`invalid ${name}`] = [html('', 0), SUBMIT + html('', 1), html('aria-invalid="true"', 2)];
  for (const v of ['filled', 'outlined']) {
    const error = FIELD(p, v, 'aria-invalid="true"');
    cases[`error in a valid field ${v}`] = [FIELD(p, v, ''), error, error.replace(`${p}-field--${v}`, `${p}-field--${v} ${p}-field--valid`)];
  }
  // Bootstrap's own two ways: the class on the control, or on the form.
  for (const [name, html] of Object.entries({
    'form-control': (c, value) => `<div><input class="form-control${c}" aria-label="x" required value="${value}"></div>`,
    'form-select': (c, value) => `<div><select class="form-select${c}" aria-label="x" required><option value="${value}">x</option></select></div>`,
    'form-floating textarea': (c, value) => `<div class="form-floating"><textarea class="form-control${c}" placeholder="x" required>${value}</textarea><label>x</label></div>`,
  })) {
    for (const [state, value] of [['invalid', ''], ['valid', 'x']]) cases[`${name}, ${state}`] = [html('', value), html(` is-${state}`, value), VALIDATED + html('', value)];
  }
  for (const [name, html] of Object.entries(CURRENT)) cases[name] = [html('', ''), html(' active', ''), html('', STATED[name] || 'aria-current="page"')];
  return cases;
}

function parityPage(theme) {
  const body = Object.entries(parityCases(theme.prefix)).flatMap(([name, kinds]) => kinds.map((html, i) => { const tag = html.startsWith(SUBMIT) ? 'form' : 'div'; return `<${tag}${html.startsWith(VALIDATED) ? ' class="was-validated"' : ''} data-v="${name}" data-k="${i}">${html}</${tag}>`; })).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="/theme.css"></head><body><main>${body}</main></body></html>`;
}

// Computed styles of every element (and its ::before and ::after) of each
// specimen, keyed by name and kind: 0 plain, 1 and 2 the two ways.
function parityStyles() {
  for (const form of document.querySelectorAll('form')) form.requestSubmit();
  document.activeElement.blur();
  for (const a of document.getAnimations()) if (Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish();
  const out = {};
  for (const box of document.querySelectorAll('[data-v]')) {
    const rows = [];
    for (const el of box.querySelectorAll('*')) {
      for (const pseudo of [null, '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo);
        const row = {};
        for (let i = 0; i < cs.length; i++) row[cs[i]] = cs.getPropertyValue(cs[i]);
        rows.push({ el: `${el.className.split(' ')[0] || el.tagName.toLowerCase()}${pseudo || ''}`, row });
      }
    }
    out[`${box.dataset.v}:${box.dataset.k}`] = rows;
  }
  return out;
}

function parity(styles, where) {
  const failures = [];
  for (const v of new Set(Object.keys(styles).map((k) => k.slice(0, k.lastIndexOf(':'))))) {
    const [plain, one, two] = [0, 1, 2].map((k) => styles[`${v}:${k}`]);
    const diff = (a, b) => a.flatMap((r, i) => Object.keys(r.row).filter((k) => r.row[k] !== b[i].row[k]).map((k) => `${r.el} ${k}: ${r.row[k]} vs ${b[i].row[k]}`));
    const off = diff(one, two);
    if (off.length) failures.push(`${where}: state-parity: ${v} is not drawn alike both ways it is stated (${off.length}): ${off.slice(0, 3).join('; ')}`);
    if (!STATELESS.has(v) && !diff(plain, one).length) failures.push(`${where}: state-parity: ${v} is drawn the same with and without its state, so the check proves nothing`);
  }
  return failures;
}

// Every aria-disabled specimen, focused by keyboard and then pressed with
// Space held down.
async function disabledPress(page, where) {
  const failures = [];
  let active = 0;
  // Motion on, so a theme's press scale would show, and settled at once.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  await page.keyboard.press('Tab');
  const paint = () => page.evaluate(() => {
    const el = document.activeElement;
    return { active: el.matches(':active'), rows: [el, ...el.querySelectorAll('*')].flatMap((n) => [null, '::before', '::after'].flatMap((ps) => { const cs = getComputedStyle(n, ps); return [...cs].filter((k) => !k.startsWith('--')).map((k) => `${ps || ''} ${k}: ${cs.getPropertyValue(k).replace(/\d+\.\d{4,}/g, (x) => (+x).toFixed(3))}`); })) };
  });
  for (const box of await page.$$('[data-v^="disabled "][data-k="2"]')) {
    const name = await box.evaluate((b) => b.dataset.v);
    const ring = await box.evaluate((b) => {
      const el = b.querySelector('[aria-disabled="true"]');
      el.focus();
      const cs = getComputedStyle(el);
      return document.activeElement === el && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 1;
    });
    if (!ring) { failures.push(`${where}: disabled-press: ${name} shows no focus ring`); continue; }
    const rest = await paint();
    await page.keyboard.down('Space');
    const down = await paint();
    await page.keyboard.up('Space');
    if (down.active) active++;
    const off = rest.rows.map((r, i) => (r === down.rows[i] ? null : `${r} -> ${down.rows[i]}`)).filter(Boolean);
    if (off.length) failures.push(`${where}: disabled-press: ${name} answers a press (${off.length}): ${off.slice(0, 3).join('; ')}`);
  }
  if (!active) failures.push(`${where}: disabled-press: Space pressed nothing, so the check proves nothing`);
  return failures;
}

function ownChecks(p) {
  const out = [];
  const nameOf = (el) => window.axe.commons.text.accessibleText(el).trim();
  // The name an element declares, read without rendering it (a closed
  // dialog or a group in a closed popover has no computed name to read).
  const declared = (el) => (el.getAttribute('aria-label') || '').trim()
    || ids(el, 'aria-labelledby').map((id) => (document.getElementById(id) || {}).textContent || '').join(' ').trim()
    || (el.matches('fieldset') && el.querySelector(':scope > legend') ? el.querySelector(':scope > legend').textContent.trim() : '')
    || nameOf(el);
  const sel = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && n !== document.body && parts.length < 3; n = n.parentElement) {
      parts.unshift(n.tagName.toLowerCase() + (n.id ? `#${n.id}` : '') + (typeof n.className === 'string' && n.className.trim() ? `.${n.className.trim().split(/\s+/).slice(0, 2).join('.')}` : ''));
    }
    return parts.join(' > ');
  };
  const add = (id, el, message) => out.push({ id, node: sel(el), html: el.outerHTML.slice(0, 160), el, message });
  const hidden = (el) => !!el.closest('[aria-hidden="true"]');
  const ids = (el, attr) => (el.getAttribute(attr) || '').split(/\s+/).filter(Boolean);

  for (const el of document.querySelectorAll('dialog, [role="dialog"], [role="alertdialog"]')) {
    if (!(el.getAttribute('aria-label') || '').trim() && !el.hasAttribute('aria-labelledby') || !declared(el)) add('m3x-dialog-name', el, 'a dialog needs a name: aria-labelledby on its title (APG Dialog)');
  }
  const describedBy = new Set([...document.querySelectorAll('[aria-describedby], [aria-labelledby]')].flatMap((el) => [...ids(el, 'aria-describedby'), ...ids(el, 'aria-labelledby')]));
  for (const el of document.querySelectorAll('[role="tooltip"]')) {
    if (!el.id || !describedBy.has(el.id)) add('m3x-tooltip-described', el, 'a tooltip is referenced by its trigger\'s aria-describedby (APG Tooltip)');
  }
  for (const el of document.querySelectorAll('[role="tab"]')) {
    if (!el.closest('[role="tablist"]')) add('m3x-tab', el, 'a tab sits in a role="tablist" (APG Tabs)');
    if (!/^(true|false)$/.test(el.getAttribute('aria-selected') || '')) add('m3x-tab', el, 'a tab states aria-selected="true" or "false" (APG Tabs)');
    const panel = document.getElementById(el.getAttribute('aria-controls') || '');
    if (!panel || panel.getAttribute('role') !== 'tabpanel') add('m3x-tab', el, 'a tab names its role="tabpanel" with aria-controls (APG Tabs)');
  }
  for (const el of document.querySelectorAll('[role~="menu"], [role~="menubar"], [role~="menuitem"], [role~="menuitemcheckbox"], [role~="menuitemradio"], [role~="grid"], [role~="treegrid"], [role~="tree"], [role~="listbox"]')) {
    add('m3x-scripted-role', el, `role="${el.getAttribute('role')}" promises arrow-key focus management a CSS library does not ship; a popover of buttons is the disclosure pattern`);
  }
  for (const el of document.querySelectorAll(`.${p}-icon`)) {
    if (el.textContent.trim() && !hidden(el) && !(el.getAttribute('role') === 'img' && el.hasAttribute('aria-label'))) add('m3x-icon-hidden', el, `ligature icon "${el.textContent.trim()}" is read as text: aria-hidden="true"`);
  }
  const CONTROL = 'button, a[href], input:not([type="hidden"]), select, textarea, summary';
  for (const el of document.querySelectorAll('input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]), select, textarea')) {
    if (el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby')) continue;
    const label = el.closest('label');
    if (!label || hidden(el)) continue;
    const nested = [...label.querySelectorAll(CONTROL)].filter((c) => c !== el);
    const extra = [...label.querySelectorAll('[class]')].filter((c) => /__(supporting|counter)\b/.test(c.className));
    if (nested.length) add('m3x-label-content', el, `its name ("${nameOf(el)}") takes in the nested ${nested[0].tagName.toLowerCase()}'s: name it with aria-labelledby`);
    else if (extra.length) add('m3x-label-content', el, `its name ("${nameOf(el)}") takes in the label's supporting text: aria-labelledby for the name, aria-describedby for the rest`);
  }
  for (const el of document.querySelectorAll(`.${p}-snackbar, .toast`)) {
    if (!el.closest('[role="status"], [role="alert"], [role="log"], [aria-live]:not([aria-live="off"])')) add('m3x-live-region', el, 'a snackbar or toast is announced: role="status" (or "alert" when it needs attention)');
  }
  for (const el of document.querySelectorAll(`.${p}-progress, .${p}-progress-circle, .progress`)) {
    const indeterminate = el.classList.contains(`${p}-progress--indeterminate`);
    const drawn = el.style.getPropertyValue(`--${p}-progress-value`).trim() || ((el.querySelector('.progress-bar') || {}).style || {}).width;
    const now = el.getAttribute('aria-valuenow');
    if (el.getAttribute('role') !== 'progressbar') { add('m3x-value', el, 'a progress indicator has role="progressbar"'); continue; }
    if (indeterminate && now !== null) add('m3x-value', el, 'an indeterminate progress indicator states no aria-valuenow');
    else if (!indeterminate && drawn && parseFloat(drawn) !== parseFloat(now)) add('m3x-value', el, `it draws ${parseFloat(drawn)} and announces ${now === null ? 'no value' : now}: aria-valuenow="${parseFloat(drawn)}"`);
  }
  for (const el of document.querySelectorAll('fieldset, [role="group"], [role="radiogroup"], [role="toolbar"]')) {
    if (!declared(el)) add('m3x-group-name', el, `a ${el.getAttribute('role') || el.tagName.toLowerCase()} of controls has a name (a <legend>, aria-label or aria-labelledby)`);
  }
  // A modal rail or drawer is a <dialog>, named by m3x-dialog-name; its
  // destinations are direct children the layout places, and focus moves
  // into it, so it is not asked to hold a landmark.
  for (const el of document.querySelectorAll(`:is(.${p}-rail, .${p}-drawer, .${p}-nav-bar, .${p}-adaptive-nav):not(dialog)`)) {
    if (!el.closest('nav, [role="navigation"]') && el.querySelector('a[href]')) {
      add('m3x-nav-landmark', el, `a rail, drawer or bar of destinations is a <nav> landmark, not ${el.tagName.toLowerCase() === 'aside' ? 'a complementary <aside>' : `a <${el.tagName.toLowerCase()}>`}`);
    }
  }
  for (const el of document.querySelectorAll(`input.${p}-switch, .form-switch > .form-check-input`)) {
    if (el.getAttribute('role') !== 'switch') add('m3x-switch-role', el, 'a checkbox drawn as a switch is announced as one: role="switch" (APG Switch)');
  }
  return out;
}

// Runs in the page: axe and the checks above, as [{ id, impact, nodes:
// [{ node, html, message, allowedBy }] }], allowedBy[i] saying whether the
// node matches ALLOW[i]'s target.
async function audit({ p, targets }) {
  const r = await window.axe.run(document, { resultTypes: ['violations'] });
  const matching = (el) => targets.map((t) => !!el && el.matches(t));
  const pick = (target) => { try { return typeof target[0] === 'string' ? document.querySelector(target[0]) : null; } catch (e) { return null; } };
  const found = r.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.map((n) => ({ node: n.target.join(' '), html: n.html.slice(0, 160), message: v.help, allowedBy: matching(pick(n.target)) })),
  }));
  // axe's name computation reads its own tree of the page, which a run
  // tears down when it ends.
  window.axe.setup(document);
  let own;
  try { own = window.__own(p); } finally { window.axe.teardown(); }
  for (const f of own) {
    let g = found.find((x) => x.id === f.id);
    if (!g) found.push((g = { id: f.id, impact: 'serious', nodes: [] }));
    g.nodes.push({ node: f.node, html: f.html, message: f.message, allowedBy: matching(f.el) });
  }
  return found;
}

// --- running --------------------------------------------------------------

async function inspect(page, url, prefix, wait) {
  await page.goto(url, { waitUntil: 'load' });
  // The page fetches its sections: slow on a busy machine, not wrong.
  if (wait) await page.waitForSelector(wait, { timeout: 60000 });
  await settle(page);
  await page.addScriptTag({ content: AXE });
  await page.evaluate(`window.__own = ${ownChecks.toString()}`);
  return page.evaluate(audit, { p: prefix, targets: ALLOW.map((a) => a.target || '*') });
}

async function run(opts = {}) {
  const verbose = opts.verbose || process.argv.includes('--verbose');
  const browser = await launch();
  const failures = [];
  const used = new Set();
  const counts = {};
  const list = examples();
  try {
    const queue = themes.built('bootstrap');
    const check = async (theme) => {
      const memory = { '/theme.css': themes.css(theme), '/bootstrap.css': themes.css(theme), '/core.css': themes.css(themes.theme(theme.name)), '/sink.html': sinkPage(theme), '/demo/index-aria.html': demoPage(theme, 'index.html'), '/parity.html': parityPage(theme) };
      list.forEach((e, i) => { memory[`/example/${i}.html`] = examplePage(theme, e.html); });
      const server = await serve(ROOT, memory);
      const base = `http://127.0.0.1:${server.port}`;
      const targets = [
        { id: 'sink', url: `${base}/sink.html` },
        { id: 'demo/index.html', url: `${base}/demo/index-aria.html` },
        ...(theme.material ? [{ id: 'demo/catalog.html', url: `${base}/demo/catalog.html` }] : []),
        ...SCHEMES.map((s) => ({ id: `demo/themes.html#${theme.name}-${s}`, url: `${base}/demo/themes.html#${theme.name}-${s}`, wait: '#stage section', scheme: s })),
        ...list.map((e, i) => ({ id: e.id, url: `${base}/example/${i}.html` })),
      ];
      try {
        for (const scheme of SCHEMES) {
          const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce', locale: 'en-US' });
          await context.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
          const page = await context.newPage();
          let checked = 0;
          for (const t of targets) {
            if (t.scheme && t.scheme !== scheme) continue;
            const where = `${theme.name} ${scheme} ${t.id}`;
            let found;
            try {
              found = await inspect(page, t.url, theme.prefix, t.wait);
            } catch (e) {
              failures.push(`${where}: could not be checked: ${e.message.split('\n')[0]}`);
              continue;
            }
            checked++;
            for (const f of found) {
              const left = f.nodes.filter((n) => {
                const i = ALLOW.findIndex((a, k) => a.rule === f.id && a.where.test(where) && n.allowedBy[k]);
                if (i >= 0) used.add(i);
                return i < 0;
              });
              if (!left.length) continue;
              counts[f.id] = (counts[f.id] || 0) + left.length;
              failures.push(`${where}: ${f.id} (${f.impact}, ${left.length}): ${left[0].message}`);
              for (const n of left.slice(0, verbose ? Infinity : 3)) failures.push(`    ${n.node}${verbose ? `  ${n.html}` : ''}`);
              if (!verbose && left.length > 3) failures.push(`    ... and ${left.length - 3} more`);
            }
          }
          await page.goto(`${base}/parity.html`);
          await settle(page);
          failures.push(...parity(await page.evaluate(parityStyles), `${theme.name} ${scheme}`));
          if (scheme === 'light') failures.push(...await disabledPress(page, `${theme.name} ${scheme}`));
          console.log(`[aria] ${theme.name} ${scheme}: ${checked} pages and examples checked, state parity checked`);
          await context.close();
        }
      } finally {
        server.close();
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (queue.length) await check(queue.shift()); }));
  } finally {
    await browser.close();
  }
  // Not when only some themes ran: an entry may belong to another.
  if (THEMES.length === themes.THEMES.length) ALLOW.forEach((a, i) => { if (!used.has(i)) failures.push(`ALLOW entry ${a.rule} for ${a.where} matched nothing: remove it`); });
  if (Object.keys(counts).length) console.log(`[aria] findings by rule: ${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  else console.log(`[aria] ${list.length} examples and the demo pages pass axe and the APG checks in ${THEMES.join(' and ')}, light and dark`);
  return failures;
}

module.exports = { run, examples, ALLOW };

if (require.main === module) {
  run().then((f) => {
    for (const x of f) console.log(`  ${x}`);
    process.exit(f.length ? 1 : 0);
  });
}
