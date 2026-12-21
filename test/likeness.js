// Likeness: a theme against the design system it follows, rendered from that
// system's own published CSS, in headless Chromium.
//
//   bootstrap  the Bootstrap theme against stock Bootstrap 5.3 (the
//              `bootstrap` dev dependency's dist/css/bootstrap.css), light
//   carbon     the Carbon theme against IBM's @carbon/styles (compiled here
//              from its Sass: reset, theme, layout tokens, the components
//              compared), light (white) and dark (g100)
//
// Each pair renders the design system's element next to the theme's own
// component that plays the same part. Geometry and type must match within
// 1px; colours within a small distance, except the deviations each theme
// records (AA, or no equivalent), listed here with their reason.
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

const ROOT = path.resolve(__dirname, '..');

function carbonStyles() {
  const sass = require('sass');
  const parts = ['button', 'text-input', 'select', 'tag', 'tile'];
  const src = [
    '@use "@carbon/styles/scss/config" with ($css--font-face: false);',
    '@use "@carbon/styles/scss/reset";',
    '@use "@carbon/styles/scss/theme";',
    '@use "@carbon/styles/scss/zone";',
    '@use "@carbon/styles/scss/layout";',
    ...parts.map((p) => `@use "@carbon/styles/scss/components/${p}";`),
  ].join('\n');
  return sass.compileString(src, {
    loadPaths: [path.join(ROOT, 'node_modules')],
    quietDeps: true,
    silenceDeprecations: ['import', 'global-builtin', 'if-function', 'slash-div', 'color-functions'],
  }).css;
}

const SYSTEMS = [
  {
    name: 'bootstrap',
    title: 'stock Bootstrap 5.3',
    stock: () => fs.readFileSync(path.join(ROOT, 'node_modules/bootstrap/dist/css/bootstrap.css'), 'utf8'),
    schemes: { light: { bg: '#ffffff', stock: '', theme: '' } },
    geometry: ['height', 'padding-left', 'padding-right', 'border-top-left-radius', 'font-size'],
    // [label, stock markup, theme markup, selector inside each]
    pairs: [
      ['primary button', '<button class="btn btn-primary">Save</button>', '<button class="ui-btn ui-btn--filled">Save</button>', 'button'],
      ['outline button', '<button class="btn btn-outline-secondary">Save</button>', '<button class="ui-btn ui-btn--outlined">Save</button>', 'button'],
      ['text field', '<input class="form-control" value="Text">', '<div class="ui-field ui-field--outlined"><input class="ui-field__input" value="Text" aria-label="t"></div>', 'input'],
      // Bootstrap's own markup, drawn by the theme's compat layer: a page written
      // for stock Bootstrap must look like Bootstrap, not like an M3 field.
      ['form control', '<input class="form-control" value="Text" aria-label="t">', '<input class="form-control" value="Text" aria-label="t">', 'input'],
      ['form select', '<select class="form-select" aria-label="s"><option>One</option></select>', '<select class="form-select" aria-label="s"><option>One</option></select>', 'select'],
      ['floating control', '<div class="form-floating"><input class="form-control" id="f" placeholder=" " value="Text"><label for="f">Label</label></div>', '<div class="form-floating"><input class="form-control" id="f" placeholder=" " value="Text"><label for="f">Label</label></div>', 'input'],
      ['checkbox', '<input class="form-check-input" type="checkbox" checked aria-label="c">', '<input class="ui-checkbox" type="checkbox" checked aria-label="c">', 'input'],
      ['switch', '<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" checked aria-label="s"></div>', '<input class="ui-switch" type="checkbox" role="switch" checked aria-label="s">', 'input'],
      ['card', '<div class="card"><div class="card-body">Card</div></div>', '<div class="ui-card ui-card--outlined"><div class="ui-card__slot">Card</div></div>', '.card, .ui-card'],
      ['dropdown item', '<div class="dropdown-menu show" style="position:static"><button class="dropdown-item">Item</button></div>', '<div class="ui-menu ui-menu--static"><button class="ui-menu__item">Item</button></div>', 'button'],
    ],
    // Form controls carry no text: their font and text colour mean nothing.
    noText: ['checkbox', 'switch'],
    // Differences the theme makes on purpose: [pair, property, why, scheme].
    deviations: [
      ['primary button', 'background-color', 'AA: accent is $link-hover-color #0A58CA (4.5:1 on Bootstrap grays)'],
      ['checkbox', 'background-color', 'AA: accent is $link-hover-color #0A58CA'],
      ['checkbox', 'border-top-color', 'AA: accent is $link-hover-color #0A58CA'],
      ['switch', 'background-color', 'AA: accent is $link-hover-color #0A58CA'],
      ['switch', 'border-top-color', 'AA: accent is $link-hover-color #0A58CA'],
      ['outline button', 'color', 'the theme outlines in the accent, Bootstrap\'s secondary outline is gray'],
      ['outline button', 'border-top-color', 'as above'],
      ['card', 'border-top-color', 'one border role: $border-color #DEE2E6, where .card uses the translucent $border-color-translucent'],
    ],
  },
  {
    name: 'carbon',
    title: '@carbon/styles',
    stock: carbonStyles,
    schemes: {
      light: { bg: '#ffffff', stock: 'cds--white', theme: 'light' },
      dark: { bg: '#161616', stock: 'cds--g100', theme: 'dark' },
    },
    // Insets are where the label starts and ends inside the box (border and
    // padding, or the text itself where there is text): Carbon draws a 1px
    // transparent border inside its buttons' padding, and sets their label
    // at the start.
    geometry: ['height', 'inset-start', 'inset-end', 'border-top-left-radius', 'font-size', 'line-height'],
    pairs: [
      ['primary button', '<button class="cds--btn cds--btn--primary">Save</button>', '<button class="ui-btn ui-btn--filled">Save</button>', 'button'],
      ['secondary button', '<button class="cds--btn cds--btn--secondary">Save</button>', '<button class="ui-btn ui-btn--tonal">Save</button>', 'button'],
      ['tertiary button', '<button class="cds--btn cds--btn--tertiary">Save</button>', '<button class="ui-btn ui-btn--outlined">Save</button>', 'button'],
      ['ghost button', '<button class="cds--btn cds--btn--ghost">Save</button>', '<button class="ui-btn ui-btn--text">Save</button>', 'button'],
      ['small button', '<button class="cds--btn cds--btn--primary cds--btn--sm cds--layout--size-sm">Save</button>', '<button class="ui-btn ui-btn--filled ui-btn--xs">Save</button>', 'button'],
      ['text input', '<input class="cds--text-input" value="Text" aria-label="t">', '<input class="form-control" value="Text" aria-label="t">', 'input'],
      ['select', '<div class="cds--select-input__wrapper"><select class="cds--select-input" aria-label="s"><option>One</option></select></div>', '<select class="ui-select" aria-label="s"><option>One</option></select>', 'select'],
      ['form select', '<div class="cds--select-input__wrapper"><select class="cds--select-input" aria-label="s"><option>One</option></select></div>', '<select class="form-select" aria-label="s"><option>One</option></select>', 'select'],
      ['tag', '<span class="cds--tag cds--tag--gray">Tag</span>', '<button class="ui-chip ui-chip--assist">Tag</button>', '.cds--tag, .ui-chip'],
      ['tile', '<div class="cds--tile">Tile</div>', '<div class="ui-card ui-card--filled"><div class="ui-card__slot">Tile</div></div>', '.cds--tile, .ui-card'],
    ],
    noText: [],
    deviations: [
      // The AA deviations at the top of src/themes/carbon/_theme.scss.
      ['primary button', 'background-color', 'AA: g100\'s accent is $link-primary #78A9FF, not $button-primary #0F62FE (3.6:1 as text)', 'dark'],
      ['primary button', 'color', 'AA: $gray-100 labels on the lighter dark accent', 'dark'],
      ['small button', 'background-color', 'as the primary button', 'dark'],
      ['small button', 'color', 'as the primary button', 'dark'],
      ['secondary button', 'background-color', 'AA: g100\'s secondary is $text-secondary #C6C6C6, not $button-secondary #6F6F6F (3.6:1 as text)', 'dark'],
      ['secondary button', 'color', 'AA: $gray-100 labels on the lighter dark secondary', 'dark'],
      ['tertiary button', 'color', 'the theme outlines in the dark accent #78A9FF; g100\'s $button-tertiary is white', 'dark'],
      ['tertiary button', 'border-top-color', 'as above', 'dark'],
      ['tag', 'background-color', '~ the dark secondary container #393939; g100\'s $tag-background-gray is #525252', 'dark'],
      // Layout Carbon has and the base does not.
      ['tile', 'height', 'a .cds--tile keeps a 4rem minimum; a card is as tall as its content'],
      ['tile', 'line-height', 'tiles set body-compact-01 (18px), cards body-medium (20px) on their content'],
    ],
  },
];

function rgb(s) {
  const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s) || /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?/.exec(s);
  if (!m) return null;
  const f = s.startsWith('color(') ? 255 : 1;
  return [+m[1] * f, +m[2] * f, +m[3] * f, m[4] === undefined ? 1 : +m[4]];
}

// Over the page background, as the eye sees it.
function flat(c, bg) {
  return c && [0, 1, 2].map((i) => c[i] * c[3] + bg[i] * (1 - c[3])).concat(1);
}

function far(a, b, bg) {
  const x = flat(rgb(a), bg), y = flat(rgb(b), bg);
  if (!x || !y) return a !== b;
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) > 24;
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

async function system(sys, b) {
  const theme = themes.built().find((t) => t.name === sys.name);
  if (!theme) return { failures: [], ran: false };
  const colours = ['background-color', 'color', 'border-top-color'];
  const failures = [];
  const files = { '/stock.css': sys.stock(), '/theme.css': themes.css(theme) };
  for (const [scheme, s] of Object.entries(sys.schemes)) {
    const page = (css, side, cls, attr) => `<!doctype html><html${attr}><head><meta charset="utf-8"><link rel="stylesheet" href="/${css}"></head><body class="${cls}" style="padding:24px;background:${s.bg}">${sys.pairs.map((p, i) => `<div id="p${i}" style="margin:12px 0;width:320px">${p[side]}</div>`).join('')}</body></html>`;
    files[`/stock-${scheme}.html`] = page('stock.css', 1, s.stock, '');
    files[`/theme-${scheme}.html`] = page('theme.css', 2, '', s.theme ? ` data-theme="${s.theme}"` : '');
  }
  const server = await serve(ROOT, files);
  try {
    for (const [scheme, s] of Object.entries(sys.schemes)) {
      const read = async (url) => {
        const pg = await b.newPage({ colorScheme: scheme, reducedMotion: 'reduce' });
        await pg.goto(url);
        const out = await pg.evaluate(({ pairs, props }) => pairs.map((p, i) => {
          const el = document.querySelector(`#p${i}`).querySelector(p[3]);
          const cs = getComputedStyle(el);
          const box = el.getBoundingClientRect();
          const h = box.height;
          // The label's own box, where the element has text of its own.
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP) });
          const text = el.tagName === 'SELECT' ? null : walker.nextNode();
          let start = parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
          let end = parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight);
          if (text) {
            const range = document.createRange();
            range.selectNodeContents(text);
            const r = range.getBoundingClientRect();
            start = r.left - box.left;
            end = box.right - r.right;
          }
          const o = Object.fromEntries(props.map((k) => [k, k === 'height' ? h.toFixed(1) : cs.getPropertyValue(k)]));
          o['inset-start'] = start.toFixed(1);
          o['inset-end'] = end.toFixed(1);
          // A radius past half the height draws the same pill.
          o['border-top-left-radius'] = String(Math.min(parseFloat(o['border-top-left-radius']), h / 2));
          o.border = parseFloat(cs.borderTopWidth);
          return o;
        }), { pairs: sys.pairs, props: [...sys.geometry.filter((k) => !k.startsWith('inset')), ...colours] });
        await pg.close();
        return out;
      };
      const st = await read(`http://127.0.0.1:${server.port}/stock-${scheme}.html`);
      const th = await read(`http://127.0.0.1:${server.port}/theme-${scheme}.html`);
      const deviates = (pair, k) => sys.deviations.some(([p, prop, , sch]) => p === pair && prop === k && (!sch || sch === scheme));
      const label = (p) => `${sys.name} likeness${Object.keys(sys.schemes).length > 1 ? ` (${scheme})` : ''}: ${p}`;
      sys.pairs.forEach((p, i) => {
        for (const k of sys.geometry) {
          if (k === 'font-size' && sys.noText.includes(p[0])) continue;
          if (deviates(p[0], k)) continue;
          if (Math.abs(parseFloat(st[i][k]) - parseFloat(th[i][k])) > 1) failures.push(`${label(p[0])} ${k} ${th[i][k]}, ${sys.title} ${st[i][k]}`);
        }
        for (const k of colours) {
          if (k === 'color' && sys.noText.includes(p[0])) continue;
          // A border colour is only seen where both draw a border.
          if (k === 'border-top-color' && !(st[i].border > 0 && th[i].border > 0)) continue;
          if (deviates(p[0], k)) continue;
          if (far(st[i][k], th[i][k], hex(s.bg))) failures.push(`${label(p[0])} ${k} ${th[i][k]}, ${sys.title} ${st[i][k]}`);
        }
      });
    }
  } finally {
    server.close();
  }
  return { failures, ran: true };
}

async function run() {
  const failures = [];
  const b = await launch();
  try {
    for (const sys of SYSTEMS) {
      const r = await system(sys, b);
      failures.push(...r.failures);
      if (r.ran && !r.failures.length) console.log(`[likeness] ${sys.name} theme matches ${sys.title} on ${sys.pairs.length} paired components in ${Object.keys(sys.schemes).join(' and ')} (${sys.deviations.length} recorded deviations): ok`);
    }
  } finally {
    await b.close();
  }
  return failures;
}

module.exports = { run, SYSTEMS };
if (require.main === module) run().then((f) => { if (f.length) { console.error(f.join('\n')); process.exit(1); } });
