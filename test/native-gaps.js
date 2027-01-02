// What native lacks: everything the Bootstrap layer provides, against the
// library's own classes (no browser).
//
// The layer can hide a missing native component: the page works, on
// Bootstrap's class. So every class the layer adds to a build is put in a
// family below, and each family names the native classes that do its job.
// They are looked up in the core builds, in every theme:
//
//   unknown   a class of the layer's that no family takes fails: give it one;
//   gap       a family none of whose native classes is built is a gap in
//             test/ledger/native-gaps.json. An unlisted one fails;
//   closed    a listed gap whose native class is now built fails until its
//             entry goes: node test/native-gaps.js --prune;
//   dead      a family no class falls in fails: remove it.
//
// It says that something native does the job, not how well: that is the other
// suites'. "accepted" in the ledger is what native leaves out on purpose.
//
//   node test/native-gaps.js --list    every family, and what covers it
const postcss = require('postcss');
const ledger = require('./lib/ledger');
const themes = require('./lib/themes');
const { classNames } = require('./lib/native');

const BP = '(-(sm|md|lg|xl|xxl))?';
const COLOUR = '(success|danger|warning|info|light|dark)';
const re = (s) => new RegExp(`^(${s})$`);
// A rule of the core build's own, for a class whose job an element does.
const element = (selector) => ({ element: selector });
// An attribute the core build's own rules read, for a class that says what
// state a control is in.
const attribute = (name) => ({ attribute: name });

// [family, the layer's classes, native: any one of these covers it]. A
// native class is written without its prefix; a pattern stands for a group.
// The first family that takes a class has it, so the narrow ones come first.
// Name a class that does not exist yet by what it is likely to be called:
// the entry closes when it arrives, and is corrected here if the name differs.
const FAMILIES = [
  // Components.
  ['accordion', re('accordion(-.*)?'), ['disclosure']],
  ['collapse', re('collapse|collapse-horizontal'), ['disclosure']],
  ['alert', re('alert(-.*)?'), ['alert', 'banner']],
  ['breadcrumb', re('breadcrumb(-.*)?'), ['breadcrumb', 'breadcrumbs']],
  ['button colours', re(`btn-(outline-)?${COLOUR}`), [/^btn--(danger|error)$/, /^tone-/]],
  ['button group', re('btn-group(-.*)?|btn-toolbar'), ['button-group']],
  ['close button', re('btn-close(-white)?'), ['icon-btn']],
  ['toggle button', re('btn-check'), ['button-group']],
  ['button', re('btn(-.*)?'), ['btn']],
  ['badge colours', re('text-bg-.*'), [/^badge--(success|tone)/, /^tone-/]],
  ['badge', re('badge'), ['badge']],
  ['card group', re('card-group'), ['auto-grid']],
  ['card', re('card(-.*)?'), ['card']],
  ['carousel', re('carousel|carousel-(inner|item|indicators|caption)'), ['carousel']],
  ['carousel controls', re('carousel-control-.*'), ['carousel__control', 'carousel__nav']],
  ['menu', re('drop(down|up|end|start)(-.*)?'), ['menu']],
  ['list', re('list-group(?!-item-(primary|secondary|success|danger|warning|info|light|dark)).*'), ['list']],
  ['list item colours', re('list-group-item-.*'), [/^list-item--(success|danger|error)$/, /^tone-/]],
  ['dialog', re('modal(-(dialog|dialog-centered|dialog-scrollable|content|header|title|body|footer|backdrop|sm|lg|xl|fullscreen.*))?'), ['dialog']],
  ['tabs', re('nav(-(link|item|tabs|underline|fill|justified))?|tab-(content|pane)'), ['tabs']],
  ['navigation pills', re('nav-pills'), ['tabs--pills', 'nav-pills']],
  ['app bar', re('navbar(-.*)?'), ['top-app-bar']],
  ['sheet', re('offcanvas(-.*)?'), [/^sheet--/]],
  ['pagination', re('pagination(-.*)?|page-(link|item)'), ['pagination']],
  ['skeleton', re('placeholder(-.*)?'), ['skeleton']],
  ['popover', re('popover(-.*)?'), ['tooltip--rich']],
  ['tooltip', re('tooltip(-.*)?'), ['tooltip']],
  ['stacked progress', re('progress-stacked'), ['progress--stacked', 'progress-group']],
  ['striped progress', re('progress-bar-(striped|animated)'), ['progress--striped', 'progress--indeterminate']],
  ['progress', re('progress(-.*)?'), ['progress']],
  ['spinner', re('spinner-.*'), ['spinner']],
  ['snackbar region', re('toast-container'), ['snackbar--fixed', 'snackbar-region']],
  ['snackbar', re('toast(-.*)?'), ['snackbar']],
  ['table', re('table(-.*)?|caption-top'), ['table', 'data-table']],
  ['stretched link', re('stretched-link'), ['card--interactive']],
  ['icon with a link', re('icon-link(-.*)?|bi'), ['icon-link', 'link']],

  // Forms.
  ['read-only value', re('form-control-plaintext'), ['field--plaintext', 'field--readonly']],
  ['colour input', re('form-control-color'), ['color-palette']],
  ['field sizes', re('form-(control|select)-(sm|lg)|input-group-(sm|lg)|col-form-label-(sm|lg)'), [/^field--(small|large|compact)$/]],
  ['text field', re('form-control'), ['field']],
  ['select', re('form-select'), ['select']],
  ['selection control beside its label', re('form-check(-(label|inline|reverse))?'), [/^(choice|control-label|check-field|selection-row|labelled)/]],
  ['checkbox, radio and switch', re('form-check-input|form-switch'), ['checkbox']],
  ['slider', re('form-range'), ['slider']],
  ['field label', re('form-label|col-form-label|form-floating'), ['field__label']],
  ['field help', re('form-text'), ['field__supporting']],
  ['field with an add-on', re('input-group(-text)?|has-validation'), ['field__prefix']],
  ['field message', re('(in)?valid-(feedback|tooltip)'), ['field__supporting']],

  // Layout.
  ['page container', re(`container(-fluid|${BP})`), ['container', 'page', 'content-width']],
  ['columns', re('row|grid|col(-auto|-(sm|md|lg|xl|xxl)(-auto)?)?|row-cols-.*'), [/^auto-grid/, /^grid(-|$)/]],
  ['column spans, offsets and order', re('(col|g-col|g-start|offset|order)-.*'), [/^(span|col-span|grid-item)/]],
  ['gaps', re('(g|gx|gy|gap|row-gap|column-gap)-.*'), [/^gap-/]],
  ['stack', re('vstack'), [/^stack(-|$)/]],
  ['row of items', re('hstack'), ['cluster']],
  ['media ratio', re('ratio(-.*)?'), ['ratio', /^aspect-/]],
  ['pinned element', re(`fixed-(top|bottom)|sticky${BP}-(top|bottom)`), ['sticky', /^(sticky|pinned)-/, 'top-app-bar--sticky']],
  ['clearfix', re('clearfix'), ['clearfix']],
  ['vertical rule', re('vr'), ['divider--vertical']],
  ['show and hide by window size', re('d-(.*-)?none'), [/^hide-/]],
  ['print display', re('d-print-.*'), [/^(hide|only)-print$/]],
  ['display', re('d-.*'), [/^(block|inline|flex|contents)$/]],
  ['flex and grid alignment', re('(flex|justify-content|align-(items|content|self))-.*'), [/^(align|justify)-/, /^(stack|cluster)--/]],
  ['margins', re('m[tbsexy]?-.*'), [/^margin-/]],
  ['padding', re('p[tbsexy]?-.*'), [/^(pad|padding|inset)-/]],
  ['size', re('[wh]-.*|m[wh]-100|(min-)?v[wh]-100'), [/^(width|size|measure)-/]],
  ['position', re('position-.*|(top|bottom|start|end)-\\d+|translate-middle.*|z-.*'), [/^(position|layer)-/]],
  ['overflow', re('overflow-.*'), [/^(overflow|scroll)-/]],
  ['float', re('float-.*'), [/^float-/]],
  ['object fit', re('object-fit-.*'), [/^(object-)?fit-/]],
  ['vertical alignment', re('align-(baseline|top|middle|bottom|text-.*)'), [/^align-/]],

  // Text and colour.
  ['text on a surface', re('bg-.*'), [/^surface-(?!tint)/]],
  ['text colour', re('text-(primary|secondary|success|danger|warning|info|light|dark|body|muted|black|white|reset|opacity)(-.*)?'), [/^text-/, /^tone-/]],
  ['text alignment', re(`text${BP}-(start|end|center)`), [/^text-(start|center|end)$/, /^align-text-/]],
  ['truncated text', re('text-truncate'), ['truncate', 'text-truncate', /^(truncate|clamp)-/]],
  ['wrapping', re('text-(wrap|nowrap|break)'), ['nowrap', /^text-(wrap|nowrap|break)$/]],
  ['text case and decoration', re('text-(lowercase|uppercase|capitalize|decoration-.*)|initialism'), [/^text-(uppercase|case)/]],
  ['headings and display text', re('h[1-6]|display-\\d|lead|small'), [/^headline-/]],
  ['quotation', re('blockquote(-footer)?'), [element('blockquote'), 'quote']],
  ['highlighted text', re('mark'), [element('mark')]],
  ['figure and image', re('figure(-.*)?|img-(fluid|thumbnail)'), ['figure', 'image']],
  ['bare and inline lists', re('list-(unstyled|inline)(-item)?'), ['list--plain', /^list-(plain|bare|inline)/]],
  ['font weight and style', re('f(w|st)-.*'), [/^weight-/, /-emphasized$/]],
  ['font size and line height', re('fs-.*|lh-.*'), [/^body-/]],
  ['monospace text', re('font-monospace'), ['mono', 'code', /^(font|text)-mono/]],
  ['link colour and underline', re('link-.*'), ['link', /^link-/, /^tone-/]],
  ['visually hidden', re('visually-hidden(-focusable)?'), ['visually-hidden']],

  // Decoration.
  ['border', re('border(-.*)?'), ['outlined', /^(border|outline)-/]],
  ['rounded corners', re('rounded(-.*)?'), [/^(shape|radius)-(small|sm)$/]],
  ['shadow', re('shadow(-.*)?'), ['elevation-1']],
  ['opacity', re('opacity-.*'), [/^(opacity|muted)/]],
  ['visibility', re('(in)?visible'), [/^(in)?visible$/]],
  ['focus ring', re('focus-ring(-.*)?'), ['focus-ring']],
  ['selection and pointer', re('user-select-.*|pe-(none|auto)'), [/^(user-select|pointer-events)-/]],

  // State, which native reads from the browser and from ARIA.
  ['current item', re('active'), [attribute('aria-current')]],
  ['disabled link', re('disabled'), [attribute('aria-disabled')]],
  ['field error', re('is-invalid|was-validated'), [attribute('aria-invalid')]],
  ['field accepted', re('is-valid'), ['field--valid']],

  // Bootstrap's own machinery.
  ['script states', re('fade|show|showing|hiding|collapsing|collapsed|carousel-(fade|item-.*)|modal-static|pointer-event'), []],
  ['dark variants', re('carousel-dark'), []],
];

// pe-none and pe-auto would read as padding.
const familyOf = (c) => (/^pe-(none|auto)$/.test(c) ? FAMILIES.find(([n]) => n === 'selection and pointer') : FAMILIES.find(([, match]) => match.test(c)));

// The type selectors a stylesheet has rules for.
function elementRules(css) {
  const out = new Set();
  postcss.parse(css).walkRules((r) => { for (const s of r.selectors) { const m = /^([a-z][a-z0-9]*)(?![\w-])/.exec(s.trim()); if (m) out.add(m[1]); } });
  return out;
}

async function find() {
  const findings = new Map();
  const broken = [];
  const full = themes.built('bootstrap');
  const members = new Map(FAMILIES.map(([name]) => [name, new Set()]));
  const covered = new Map(FAMILIES.map(([name]) => [name, []]));
  const unknown = new Set();
  for (const theme of full) {
    const css = themes.css(themes.theme(theme.name));
    const own = [...classNames(css)].filter((c) => c.startsWith(`${theme.prefix}-`));
    const names = own.map((c) => c.slice(theme.prefix.length + 1));
    const tags = elementRules(css);
    const has = (n) => (n.attribute ? css.includes(`[${n.attribute}`) && `[${n.attribute}]` : n.element ? tags.has(n.element) && n.element : names.find((x) => (n instanceof RegExp ? n.test(x) : x === n)));
    for (const [name, , native] of FAMILIES) covered.get(name).push(native.map(has).find(Boolean) || null);
    const core = new Set(classNames(css));
    for (const c of classNames(themes.css(theme))) {
      if (core.has(c) || c.startsWith(`${theme.prefix}-`)) continue;
      const f = familyOf(c);
      if (f) members.get(f[0]).add(c);
      else unknown.add(c);
    }
  }
  if (!full.length) return { findings, broken: ['no build with the Bootstrap layer in dist/: run npm run build'], members, covered };
  if (unknown.size) broken.push(`the Bootstrap layer has ${[...unknown].slice(0, 12).map((c) => `.${c}`).join(' ')}${unknown.size > 12 ? ` and ${unknown.size - 12} more` : ''}, in no family of test/native-gaps.js: say what does its job natively`);
  for (const [name, , native] of FAMILIES) {
    if (!members.get(name).size) broken.push(`family "${name}" takes no class of the Bootstrap layer: remove it`);
    else if (covered.get(name).some((x) => !x)) findings.set(name, `nothing native for ${name}: ${native.map((n) => (n.attribute ? `[${n.attribute}]` : n.element ? `<${n.element}>` : n instanceof RegExp ? n.source : `.${n}`)).join(', ') || 'none planned'}`);
  }
  return { findings, broken, members, covered };
}

async function run() {
  const { findings, broken, members, covered } = await find();
  if (process.argv.includes('--list')) for (const [name] of FAMILIES) console.log(`  ${findings.has(name) ? 'GAP ' : 'ok  '} ${name} (${members.get(name).size}: ${[...members.get(name)].slice(0, 4).map((c) => `.${c}`).join(' ')}) ${findings.has(name) ? '' : `<- ${covered.get(name)[0]}`}`);
  const failures = [...broken, ...ledger.reconcile('native-gaps', findings)];
  const n = [...members.values()].reduce((sum, s) => sum + s.size, 0);
  console.log(`[native-gaps] ${n} classes of the Bootstrap layer in ${FAMILIES.length} families, ${FAMILIES.length - findings.size} with a native equivalent; ${ledger.summary('native-gaps')}: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run, FAMILIES, familyOf };
if (require.main === module) ledger.main('native-gaps', { run, find });
