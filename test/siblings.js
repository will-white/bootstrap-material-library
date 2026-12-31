// The themes are siblings: one base, dressed differently. What a theme does
// not get to choose -- how a part is laid out, what it does under the
// pointer, whether its text wraps -- is the same in all of them, so every
// theme is held to the Material build, property by property, on
//
//   sink.html and states.html, popovers and dialogs open
//   every markup example in the docs and the component partials
//   every class of the stylesheet, alone on a <div>
//
// wide and at phone width, light and dark. test/equivalence.js holds the
// Material build itself to a recorded baseline; this one gives the others
// that reference without a baseline of their own.
//
// A difference a theme makes on purpose is listed in CHOICES with its reason.
// One that no longer shows fails, so the list cannot rot.
const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const { launch } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');
const { examples } = require('./aria');

// Structure and behaviour only: sizes, colours, type and shape are the
// theme's own.
const PROPS = [
  'display', 'position', 'box-sizing', 'float', 'clear', 'visibility', 'isolation', 'z-index', 'order',
  'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'align-items', 'align-content', 'align-self', 'justify-content', 'justify-items', 'justify-self',
  'grid-auto-flow', 'grid-row-start', 'grid-row-end', 'grid-column-start', 'grid-column-end',
  'overflow-x', 'overflow-y', 'text-overflow', 'overflow-wrap', 'word-break', 'white-space',
  'text-align', 'text-decoration-line', 'vertical-align', 'list-style-type', 'direction',
  'cursor', 'pointer-events', 'user-select', 'touch-action', 'appearance', 'resize', 'color-scheme',
  'object-fit', 'table-layout', 'border-collapse', 'caption-side', 'scroll-snap-type', 'scroll-snap-align', 'field-sizing', 'container-type', 'print-color-adjust',
];

// What a child takes from its parent is said once, at the parent.
const INHERITED = ['visibility', 'overflow-wrap', 'word-break', 'white-space', 'text-align', 'list-style-type', 'direction', 'cursor', 'pointer-events', 'color-scheme', 'border-collapse', 'caption-side', 'print-color-adjust'];

// [theme, element (matched against its classes), properties, why]
const CHOICES = [
  ['carbon', /(^|[.-])btn\b|\.ui-toolbar__dropdown|\.ui-date-picker__menu|\.ui-split-button|\.dropdown-toggle/, ['justify-content', 'text-align'], 'a label starts at the button\'s leading edge'],
  ['apple', /\.ui-segmented(__segment|__label)?\b/, ['display', 'position', 'grid-auto-flow', 'z-index', 'content'], 'one thumb slides under equal segments'],
  ['apple', /\.ui-dialog__(title|content|actions)\b/, ['text-align', 'display', 'grid-auto-flow'], 'an alert is centred, its actions share the row'],
  ['fluent', /(^|[.-])btn\b/, ['overflow-wrap'], 'a button has a minimum width, and a longer word breaks at it'],
];

const HTML = (theme, attrs, body, script = '') => `<!doctype html><html lang="en" ${attrs}><head><meta charset="utf-8"><style>${themes.css(theme)}</style>${script}</head><body>${body}</body></html>`;
const OPEN = `<script>addEventListener('DOMContentLoaded',()=>{for(const p of document.querySelectorAll('[popover]')){try{p.showPopover()}catch{}}for(const d of document.querySelectorAll('dialog[data-modal]')){try{d.showModal()}catch{}}})<\/script>`;

// Material's class names; adapt() turns them into the theme's.
function classes(theme) {
  const names = new Set();
  postcss.parse(themes.css(theme)).walkRules((r) => { for (const [, n] of r.selector.matchAll(/\.(-?[_a-zA-Z](?:[\w-]|\\.)*)/g)) names.add(n.replace(/\\/g, '')); });
  return [...names].sort();
}

const VIEWS = [
  { name: 'wide', viewport: { width: 1280, height: 900 }, attrs: '' },
  { name: 'phone, dark', viewport: { width: 400, height: 900 }, attrs: 'data-theme="dark"' },
];

/* global document, getComputedStyle */
function read(props) {
  const all = [...document.body.querySelectorAll('*')];
  const index = new Map(all.map((e, i) => [e, i * 3]));
  return all.flatMap((e) => ['', '::before', '::after'].map((pseudo) => {
    const parent = pseudo ? index.get(e) : index.get(e.parentElement);
    const s = getComputedStyle(e, pseudo || null);
    const at = `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}${pseudo}`;
    return pseudo && /^(none|normal)$/.test(s.content) ? [at, null] : [at, props.map((p) => s.getPropertyValue(p)), parent];
  })).concat([['html', props.map((p) => getComputedStyle(document.documentElement).getPropertyValue(p))]]);
}

async function capture(browser, theme, pages) {
  return Promise.all(VIEWS.map(async (view) => {
    const page = await browser.newPage({ viewport: view.viewport, reducedMotion: 'reduce' });
    await page.route('**://**', (r) => r.abort());
    const out = [];
    for (const [name, body] of pages) {
      await page.setContent(HTML(theme, view.attrs, themes.adapt(body, theme), OPEN));
      await settle(page);
      out.push([`${name}, ${view.name}`, await page.evaluate(read, PROPS)]);
    }
    await page.close();
    return out;
  })).then((v) => v.flat());
}

async function run() {
  const material = themes.THEMES.find((t) => t.material);
  const others = themes.built().filter((t) => !t.material);
  if (!others.length) return [];
  const fixture = (f) => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8').replace(/^[\s\S]*?<body[^>]*>|<\/body>[\s\S]*$/g, '');
  const names = classes(material);
  const pages = [
    ['sink.html', fixture('sink.html')],
    ['states.html', fixture('states.html')],
    ['the examples', examples().map((e) => `<section>${e.html}</section>`).join('')],
    ['a class alone', names.map((n) => `<div class="${n}"></div>`).join('')],
  ];
  const failures = [];
  const used = new Set();
  const browser = await launch();
  try {
    const reference = await capture(browser, material, pages);
    const seen = reference.reduce((n, [, rows]) => n + rows.filter(([, v]) => v).length, 0);
    // A page without its stylesheet has no flex boxes to speak of.
    if (reference[0][1].filter(([, v]) => v && /flex/.test(v[0])).length < 100) throw new Error('the fixture rendered unstyled: the comparison would be vacuous');
    for (const theme of others) {
      const own = await capture(browser, theme, pages);
      const wrong = new Map();
      const add = (what, at) => { if (!wrong.has(what)) wrong.set(what, []); wrong.get(what).push(at); };
      own.forEach(([name, rows], p) => {
        if (rows.length !== reference[p][1].length) { failures.push(`${theme.name}: ${name} has ${rows.length} boxes, material ${reference[p][1].length}`); return; }
        rows.forEach(([at, values, parent], i) => {
          const want = reference[p][1][i][1];
          const taken = (k) => parent !== undefined && INHERITED.includes(PROPS[k]) && rows[parent][1][k] === values[k] && reference[p][1][parent][1][k] === want[k];
          const chosen = (prop) => {
            const c = CHOICES.findIndex(([t, where, list]) => t === theme.name && where.test(at) && list.includes(prop));
            if (c >= 0) used.add(c);
            return c >= 0;
          };
          if (!want !== !values) { if (!chosen('content')) add(`${values ? 'is drawn' : 'is not drawn'}, unlike material's`, at); return; }
          if (!want) return;
          values.forEach((v, k) => { if (v !== want[k] && !taken(k) && !chosen(PROPS[k])) add(`${PROPS[k]} is ${v}, material ${want[k]} (${name})`, at); });
        });
      });
      for (const [what, at] of wrong) failures.push(`${theme.name}: ${at[0]} ${what}${at.length > 1 ? `, and ${at.length - 1} more` : ''}`);
      if (!wrong.size) console.log(`[siblings] ${theme.name}: ${seen} boxes of the fixtures, the examples and ${names.length} classes are built as material's, ${PROPS.length} properties, wide and on a phone, light and dark`);
    }
  } finally {
    await browser.close();
  }
  CHOICES.forEach(([t, where], i) => { if (!used.has(i) && others.some((o) => o.name === t)) failures.push(`CHOICES entry ${t} ${where} matched nothing: remove it`); });
  return failures;
}

module.exports = { run };

if (require.main === module) {
  run().then((f) => {
    for (const x of f) console.log(`  ${x}`);
    process.exit(f.length ? 1 : 0);
  });
}
