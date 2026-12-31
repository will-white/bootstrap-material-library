// Likeness: a theme against the design system it follows, rendered from that
// system's own published CSS, in headless Chromium.
//
//   bootstrap  the Bootstrap theme against stock Bootstrap 5.3 (the
//              `bootstrap` dev dependency's dist/css/bootstrap.css), light
//   carbon     the Carbon theme against IBM's @carbon/styles (compiled here
//              from its Sass: reset, theme, layout tokens, the components
//              compared), light (white) and dark (g100)
//   fluent     the Fluent 2 theme against Microsoft's Fluent 2 web components
//              (@fluentui/web-components v3, its self-contained ESM bundle
//              served from node_modules), themed with setTheme() and
//              @fluentui/tokens' webLightTheme / webDarkTheme, light and dark
//
// Each pair renders the design system's element next to the theme's own
// component that plays the same part. Geometry and type must match within
// 1px; colours within a small distance, except the deviations each theme
// records (AA, or no equivalent), listed here with their reason.
//
// What is measured on each element (the pair's selector; `a >> b` steps into
// a's shadow root, for web components that draw their box inside it):
//   height, radius, font-size, line-height, and the background, text, top
//     border (and, where a system lists it, bottom border) colours;
//   insets: where the label starts and ends inside the box -- the text
//     itself where there is text (slotted and shadow text included), else the
//     content box of the form control that holds the value (the element
//     itself, or the control inside it: a text input's <input>, the <button>
//     Fluent's dropdown slots in);
//   the text colour is the colour of the element that holds the text, or of
//     the value's control;
//   a stroke drawn as an inset 1px box-shadow over a transparent border
//     (Fluent's dropdown) reads as the border colour, and a bottom stroke
//     drawn as a thin absolutely positioned ::before/::after line (Fluent's
//     layered dropdown) as the bottom border colour.
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');
const { buildFor } = require('./lib/native');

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
      ['switch off', '<div class="form-check form-switch"><input class="form-check-input" type="checkbox" role="switch" aria-label="s"></div>', '<input class="ui-switch" type="checkbox" role="switch" aria-label="s">', 'input'],
      ['card', '<div class="card"><div class="card-body">Card</div></div>', '<div class="ui-card ui-card--outlined"><div class="ui-card__slot">Card</div></div>', '.card, .ui-card'],
      ['dropdown item', '<div class="dropdown-menu show" style="position:static"><button class="dropdown-item">Item</button></div>', '<div class="ui-menu ui-menu--static"><button class="ui-menu__item">Item</button></div>', 'button'],
    ],
    // Form controls carry no text: their font and text colour mean nothing.
    noText: ['checkbox', 'switch', 'switch off'],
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
  {
    name: 'fluent',
    title: '@fluentui/web-components',
    stock: () => '',
    // The package's self-contained bundle (no bundler needed), themed as
    // Fluent's docs say: setTheme() with @fluentui/tokens' web theme. The
    // page is read once every element on it is defined and has rendered.
    script: (scheme) => {
      const theme = scheme === 'dark' ? 'webDarkTheme' : 'webLightTheme';
      return `import { setTheme } from '/node_modules/@fluentui/web-components/dist/web-components-all.js';
import { ${theme} } from '/node_modules/@fluentui/tokens/lib/index.js';
setTheme(${theme});
await Promise.all([...new Set([...document.querySelectorAll(':not(:defined)')].map((e) => e.localName))].map((n) => customElements.whenDefined(n)));
// Read only once the theme's tokens resolve and every component has its
// styles attached: under load, defined is not the same as styled.
const styled = () => getComputedStyle(document.documentElement).getPropertyValue('--colorNeutralForeground1').trim() !== '' &&
  [...document.querySelectorAll('*')].filter((e) => e.localName.startsWith('fluent-')).every((e) => e.shadowRoot && (e.shadowRoot.adoptedStyleSheets.length || e.shadowRoot.querySelector('style')));
while (!styled()) await new Promise((r) => setTimeout(r, 20));
await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
window.likenessReady = true;`;
    },
    // Light on $colorNeutralBackground1 #FFFFFF; dark on the theme's page,
    // $colorNeutralBackground2 #1F1F1F (only translucent colours see it).
    schemes: {
      light: { bg: '#ffffff', stock: '', theme: 'light' },
      dark: { bg: '#1f1f1f', stock: '', theme: 'dark' },
    },
    geometry: ['height', 'inset-start', 'inset-end', 'border-top-left-radius', 'font-size', 'line-height'],
    // The layered stroke: Fluent's inputs end in the darker accessible stroke.
    colours: ['border-bottom-color'],
    // [label, Fluent markup, theme markup, selector or [Fluent, theme]]
    pairs: [
      // A label longer than Fluent's 96px (small: 64px) minimum width, so the
      // insets measure the padding; 'short button' measures the minimum.
      ['primary button', '<fluent-button appearance="primary">Save all changes</fluent-button>', '<button class="ui-btn ui-btn--filled">Save all changes</button>', ['fluent-button', 'button']],
      ['default button', '<fluent-button>Save all changes</fluent-button>', '<button class="ui-btn ui-btn--outlined">Save all changes</button>', ['fluent-button', 'button']],
      ['outline button', '<fluent-button appearance="outline">Save all changes</fluent-button>', '<button class="ui-btn ui-btn--outlined">Save all changes</button>', ['fluent-button', 'button']],
      ['subtle button', '<fluent-button appearance="subtle">Save all changes</fluent-button>', '<button class="ui-btn ui-btn--text">Save all changes</button>', ['fluent-button', 'button']],
      ['small button', '<fluent-button appearance="primary" size="small">Save all changes</fluent-button>', '<button class="ui-btn ui-btn--filled ui-btn--xs">Save all changes</button>', ['fluent-button', 'button']],
      ['short button', '<fluent-button appearance="primary">Save</fluent-button>', '<button class="ui-btn ui-btn--filled">Save</button>', ['fluent-button', 'button']],
      ['text input', '<fluent-text-input value="Text" aria-label="t"></fluent-text-input>', '<input class="form-control" value="Text" aria-label="t">', ['fluent-text-input >> .root', 'input']],
      ['dropdown', '<fluent-dropdown aria-label="s"><fluent-listbox><fluent-option value="1" selected>One</fluent-option></fluent-listbox></fluent-dropdown>', '<select class="ui-select" aria-label="s"><option>One</option></select>', ['fluent-dropdown >> .control', 'select']],
      ['form select', '<fluent-dropdown aria-label="s"><fluent-listbox><fluent-option value="1" selected>One</fluent-option></fluent-listbox></fluent-dropdown>', '<select class="form-select" aria-label="s"><option>One</option></select>', ['fluent-dropdown >> .control', 'select']],
      ['checkbox', '<fluent-checkbox checked aria-label="c"></fluent-checkbox>', '<input class="ui-checkbox" type="checkbox" checked aria-label="c">', ['fluent-checkbox', 'input']],
      ['switch', '<fluent-switch checked aria-label="s"></fluent-switch>', '<input class="ui-switch" type="checkbox" role="switch" checked aria-label="s">', ['fluent-switch', 'input']],
      ['switch off', '<fluent-switch aria-label="s"></fluent-switch>', '<input class="ui-switch" type="checkbox" role="switch" aria-label="s">', ['fluent-switch', 'input']],
      ['radio', '<fluent-radio checked aria-label="r"></fluent-radio>', '<input class="ui-radio" type="radio" checked aria-label="r">', ['fluent-radio', 'input']],
      ['counter badge', '<fluent-counter-badge count="3" color="danger"></fluent-counter-badge>', '<span class="ui-badge">3</span>', ['fluent-counter-badge', '.ui-badge']],
    ],
    noText: ['checkbox', 'switch', 'switch off', 'radio'],
    deviations: [
      // The AA deviation at the top of src/themes/fluent/_theme.scss: dark
      // accent fills are $colorCompoundBrandBackground #479EF5 with
      // $colorNeutralForegroundInverted labels, where Fluent's dark primary
      // button is $colorBrandBackground #115EA3 with white (the accent is
      // also the theme's link and text colour: #115EA3 is 2.5:1 on #1F1F1F).
      ['primary button', 'background-color', 'AA: the dark accent is $colorCompoundBrandBackground #479EF5', 'dark'],
      ['primary button', 'color', 'AA: $colorNeutralForegroundInverted #242424 labels on the lighter dark accent', 'dark'],
      ['small button', 'background-color', 'as the primary button', 'dark'],
      ['small button', 'color', 'as the primary button', 'dark'],
      ['short button', 'background-color', 'as the primary button', 'dark'],
      ['short button', 'color', 'as the primary button', 'dark'],
      // Read without text, a control's insets are its border and padding.
      // Fluent pads its switch 2px ($spacingHorizontalXXS) inside a 1px
      // border around a flex thumb; the base positions its handle inside the
      // 1px border with no padding. Both thumbs sit 3px in, either state.
      ['switch', 'inset-start', 'border and padding: Fluent pads 2px around its thumb, the base places its handle; both thumbs sit 3px in'],
      ['switch', 'inset-end', 'as above'],
      ['switch off', 'inset-start', 'as for the checked switch'],
      ['switch off', 'inset-end', 'as above'],
      ['subtle button', 'color', '~ $colorNeutralForeground1 #242424 (color-text), not Foreground2 #424242: the role token islands re-point, so a subtle button stays legible on an inverse island'],
      // One field-height and field-padding-inline for every single-line
      // control (docs/theming.md, Field heights): the theme takes them from
      // the text input, 32px with its value 13px in (1px border, 10px
      // $spacingHorizontalMNudge, the input's 2px), which v3 draws the same.
      // v3's dropdown pads 6px x 10px around the value (34px, value 11px in);
      // React v9's Dropdown is 32px with its value 13px in, as here
      // (@fluentui/react-combobox useDropdownStyles: 5px, MNudge + XXS).
      ['dropdown', 'height', 'one field-height for inputs and selects: 32px, the text input\'s and React v9 Dropdown\'s; the v3 web component is 34px'],
      ['dropdown', 'inset-start', 'one field-padding-inline for inputs and selects: the value 13px in, as the text input and React v9 Dropdown; v3\'s dropdown has 11px'],
      ['form select', 'height', 'as the dropdown'],
      ['form select', 'inset-start', 'as the dropdown'],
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

// In the page: what one pair's element measures. `side` is 1 for the design
// system's markup, 2 for the theme's.
function measure({ pairs, props, side }) {
  const pick = (root, sel) => sel.split(' >> ').reduce((n, s, j) => n && (j ? n.shadowRoot : n).querySelector(s), root);
  const alpha = (c) => { const m = /rgba\([^)]*,\s*([\d.]+)\)/.exec(c); return m ? +m[1] : (c === 'transparent' ? 0 : 1); };
  const controls = ['input', 'select', 'textarea', 'button'];
  // The first text the element shows, through shadow roots and slots, or the
  // form control inside it that shows its value (a field's input, the button
  // a web component's dropdown slots in).
  const content = (n, top) => {
    if (n.nodeType === Node.TEXT_NODE) return n.textContent.trim() ? { text: n } : null;
    if (n.nodeType !== Node.ELEMENT_NODE) return null;
    if (n !== top && controls.includes(n.localName)) return { value: n };
    if (['select', 'input', 'textarea', 'style', 'script', 'svg', 'template'].includes(n.localName)) return null;
    const kids = n.localName === 'slot' ? n.assignedNodes({ flatten: true }) : (n.shadowRoot || n).childNodes;
    for (const c of kids) {
      const t = content(c, top);
      if (t) return t;
    }
    return null;
  };
  return pairs.map((p, i) => {
    const el = pick(document.querySelector(`#p${i}`), Array.isArray(p[3]) ? p[3][side - 1] : p[3]);
    const cs = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const h = box.height;
    const found = content(el, el) || {};
    const text = found.text;
    const value = found.value || (el.matches('input, select, textarea') ? el : null);
    let start = parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
    let end = parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight);
    if (text) {
      // The label's own box.
      const range = document.createRange();
      range.selectNodeContents(text);
      const r = range.getBoundingClientRect();
      start = r.left - box.left;
      end = box.right - r.right;
    } else if (value && value !== el) {
      // The content box of the control inside the element.
      const vs = getComputedStyle(value);
      const r = value.getBoundingClientRect();
      start = r.left + parseFloat(vs.borderLeftWidth) + parseFloat(vs.paddingLeft) - box.left;
      end = box.right - r.right + parseFloat(vs.borderRightWidth) + parseFloat(vs.paddingRight);
    }
    const o = Object.fromEntries(props.map((k) => [k, k === 'height' ? h.toFixed(1) : cs.getPropertyValue(k)]));
    o['inset-start'] = start.toFixed(1);
    o['inset-end'] = end.toFixed(1);
    // A radius past half the height draws the same pill.
    o['border-top-left-radius'] = String(Math.min(parseFloat(o['border-top-left-radius']), h / 2));
    // The colour of the text, where the text is.
    const ink = text ? (text.parentElement || text.parentNode.host) : (value || el);
    o.color = getComputedStyle(ink).color;
    o.border = parseFloat(cs.borderTopWidth);
    o['border-bottom'] = parseFloat(cs.borderBottomWidth);
    // A stroke drawn as an inset box-shadow over a transparent border.
    const ring = /^(rgba?\([^)]*\)) 0px 0px 0px ([\d.]+)px inset$/.exec(cs.boxShadow);
    if (ring && !alpha(cs.borderTopColor)) {
      o['border-top-color'] = ring[1];
      if (!alpha(cs.borderBottomColor)) o['border-bottom-color'] = ring[1];
      o.border = o['border-bottom'] = parseFloat(ring[2]);
    }
    // A bottom stroke drawn as a thin line along the bottom edge.
    for (const ps of ['::before', '::after']) {
      const l = getComputedStyle(el, ps);
      if (l.content === 'none' || l.position !== 'absolute' || l.bottom !== '0px' || parseFloat(l.height) > 2) continue;
      if (/^0(px)?( |$)/.test(l.scale) || !alpha(l.backgroundColor)) continue;
      o['border-bottom-color'] = l.backgroundColor;
      o['border-bottom'] = parseFloat(l.height);
      break;
    }
    return o;
  });
}

async function system(sys, b) {
  const theme = themes.built(sys.build).find((t) => t.name === sys.name);
  if (!theme) return { failures: [], ran: false };
  const colours = ['background-color', 'color', 'border-top-color', ...(sys.colours || [])];
  // Where each border colour is seen: only where both draw that border.
  const edge = { 'border-top-color': 'border', 'border-bottom-color': 'border-bottom' };
  const failures = [];
  const files = { '/stock.css': sys.stock(), '/theme.css': themes.css(theme) };
  for (const [scheme, s] of Object.entries(sys.schemes)) {
    const script = (side) => (side === 1 && sys.script ? `<script>window.likenessReady = false;</script><script type="module">${sys.script(scheme)}</script>` : '');
    const page = (css, side, cls, attr) => `<!doctype html><html${attr}><head><meta charset="utf-8"><link rel="stylesheet" href="/${css}">${script(side)}</head><body class="${cls}" style="padding:24px;background:${s.bg}">${sys.pairs.map((p, i) => `<div id="p${i}" style="margin:12px 0;width:320px">${p[side]}</div>`).join('')}</body></html>`;
    files[`/stock-${scheme}.html`] = page('stock.css', 1, s.stock, '');
    files[`/theme-${scheme}.html`] = page('theme.css', 2, '', s.theme ? ` data-theme="${s.theme}"` : '');
  }
  const server = await serve(ROOT, files);
  try {
    for (const [scheme, s] of Object.entries(sys.schemes)) {
      const read = async (url, side) => {
        const pg = await b.newPage({ colorScheme: scheme, reducedMotion: 'reduce' });
        await pg.goto(url);
        await pg.waitForFunction(() => window.likenessReady !== false);
        // A reference that styles itself late (CI has caught Fluent's buttons
        // half-styled) is read only once two reads 200ms apart agree.
        const args = { pairs: sys.pairs, props: [...sys.geometry.filter((k) => !k.startsWith('inset')), ...colours], side };
        let out = await pg.evaluate(measure, args);
        for (let tries = 0; ; tries++) {
          await pg.waitForTimeout(200);
          const again = await pg.evaluate(measure, args);
          if (JSON.stringify(again) === JSON.stringify(out)) break;
          if (tries === 50) throw new Error(`${url}: still changing after 10s`);
          out = again;
        }
        if (side === 1 && sys.script) {
          // What each reference element had when read, printed with any
          // failure so a CI-only miss can be diagnosed from the log.
          out.diag = await pg.evaluate(() => [...document.body.children].map((d) => {
            const e = d.firstElementChild;
            const cs = getComputedStyle(e);
            const sr = e.shadowRoot;
            return `${e.localName}[${[...e.attributes].map((a) => a.name).join(' ')}] sheets ${sr ? sr.adoptedStyleSheets.length : '-'} padding ${cs.paddingInlineStart} color ${cs.color} display ${cs.display}`;
          }));
        }
        await pg.close();
        return out;
      };
      const st = await read(`http://127.0.0.1:${server.port}/stock-${scheme}.html`, 1);
      const th = await read(`http://127.0.0.1:${server.port}/theme-${scheme}.html`, 2);
      const deviates = (pair, k) => sys.deviations.some(([p, prop, , sch]) => p === pair && prop === k && (!sch || sch === scheme));
      const label = (p) => `${sys.name} likeness${Object.keys(sys.schemes).length > 1 ? ` (${scheme})` : ''}: ${p}`;
      const before = failures.length;
      sys.pairs.forEach((p, i) => {
        for (const k of sys.geometry) {
          if (k === 'font-size' && sys.noText.includes(p[0])) continue;
          if (deviates(p[0], k)) continue;
          if (Math.abs(parseFloat(st[i][k]) - parseFloat(th[i][k])) > 1) failures.push(`${label(p[0])} ${k} ${th[i][k]}, ${sys.title} ${st[i][k]}`);
        }
        for (const k of colours) {
          if (k === 'color' && sys.noText.includes(p[0])) continue;
          if (edge[k] && !(st[i][edge[k]] > 0 && th[i][edge[k]] > 0)) continue;
          if (deviates(p[0], k)) continue;
          if (far(st[i][k], th[i][k], hex(s.bg))) failures.push(`${label(p[0])} ${k} ${th[i][k]}, ${sys.title} ${st[i][k]}`);
        }
      });
      if (failures.length > before && st.diag) console.log(`[likeness] ${label('reference as read')}:\n${st.diag.map((d) => `    ${d}`).join('\n')}`);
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
      // Each pair under the build that draws the theme's side of it.
      let ran = false;
      const found = [];
      for (const build of themes.BUILDS) {
        const pairs = sys.pairs.filter((p) => buildFor(p[2]) === build);
        if (!pairs.length) continue;
        const r = await system({ ...sys, build, pairs }, b);
        found.push(...r.failures);
        ran = ran || r.ran;
      }
      failures.push(...found);
      if (ran && !found.length) console.log(`[likeness] ${sys.name} theme matches ${sys.title} on ${sys.pairs.length} paired components in ${Object.keys(sys.schemes).join(' and ')} (${sys.deviations.length} recorded deviations): ok`);
    }
  } finally {
    await b.close();
  }
  return failures;
}

module.exports = { run, SYSTEMS };
if (require.main === module) run().then((f) => { if (f.length) { console.error(f.join('\n')); process.exit(1); } });
