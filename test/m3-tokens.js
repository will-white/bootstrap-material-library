// The Material theme against Google's own published tokens: the generated
// Sass in @material/web (tokens/versions/latest/sass), read at test time, so
// a Renovate bump of that package is what a revision of M3 looks like here.
// test/spec.js holds the numbers this library typed in; this suite holds
// them to their source.
//
//   colour    every md.sys.color role, light and dark, as painted (read back
//             from a pixel, not from the declaration: the runtime palette
//             can clip where the declared one does not). The library
//             approximates HCT in OKLCH, so a role may sit TONE away in tone
//             (HCT tone is CIELAB L*) and DELTA away in CIELAB overall.
//   system    shape, typescale, emphasized typescale, state-layer opacities,
//             easings and durations
//   component the container sizes, shapes, paddings and icon sizes of the
//             components both sides draw, as computed on real markup
//
// Known differences are in test/ledger/m3-tokens.json (test/lib/ledger.js).
const path = require('path');
const sass = require('sass');
const { launch } = require('./lib/browser');
const themes = require('./lib/themes');
const ledger = require('./lib/ledger');

const DIR = path.join(path.dirname(require.resolve('@material/web/package.json')), 'tokens/versions/latest/sass');
const TONE = 2.3; // one just-noticeable difference in CIELAB
const DELTA = 10;

const TYPE = ['display', 'headline', 'title', 'body', 'label'].flatMap((r) => ['large', 'medium', 'small'].map((s) => `${r}-${s}`));

const icon = '<span class="m3-icon">home</span>';
// [token file, markup (the first element is measured, or the one with
// data-m), { css property: token }]
const button = (size, file) => [`comp-button-${file}`, `<button class="m3-btn m3-btn--filled${size ? ` m3-btn--${size}` : ''}">${icon}Label</button>`, {
  height: 'container-height', 'padding-inline-start': 'leading-space', 'padding-inline-end': 'trailing-space', 'column-gap': 'icon-label-space',
}];
const iconOf = (size, file) => [`comp-button-${file}`, `<button class="m3-btn m3-btn--filled${size ? ` m3-btn--${size}` : ''}"><span class="m3-icon" data-m>home</span>Label</button>`, { height: 'icon-size' }];
const outline = (size, file) => [`comp-button-${file}`, `<button class="m3-btn m3-btn--outlined m3-btn--${size}">Label</button>`, { 'border-top-width': 'outlined-outline-width' }];
const square = (size, file) => [`comp-button-${file}`, `<button class="m3-btn m3-btn--square${size ? ` m3-btn--${size}` : ''}">Label</button>`, { 'border-top-left-radius': 'container-shape-square' }];
const RAMP = [['xs', 'xsmall'], ['', 'small'], ['medium', 'medium'], ['large', 'large'], ['xl', 'xlarge']];
const box = { height: 'container-height', width: 'container-width', 'border-top-left-radius': 'container-shape' };
const field = (kind) => [`comp-${kind}-text-field`, `<div class="m3-field m3-field--${kind}"><input class="m3-field__input" data-m placeholder=" "><label class="m3-field__label">L</label></div>`, { height: 'container-height' }];

const COMPONENTS = [
  ...RAMP.flatMap(([s, f]) => [button(s, f), iconOf(s, f), square(s, f), ...(s ? [outline(s, f)] : [])]),
  ...RAMP.map(([s, f]) => [`comp-icon-button-${f}`, `<button class="m3-icon-btn${s ? ` m3-icon-btn--${s}` : ''}" aria-label="x">${icon}</button>`, { height: 'container-height' }]),
  ...RAMP.map(([s, f]) => [`comp-icon-button-${f}`, `<button class="m3-icon-btn${s ? ` m3-icon-btn--${s}` : ''}" aria-label="x"><span class="m3-icon" data-m>home</span></button>`, { height: 'icon-size' }]),
  ...[['small', 'small'], ['', ''], ['medium', 'medium'], ['large', 'large']].flatMap(([s, f]) => [
    [`comp-fab${f ? `-${f}` : ''}`, `<button class="m3-fab${s ? ` m3-fab--${s}` : ''}" aria-label="x">${icon}</button>`, box],
    [`comp-fab${f ? `-${f}` : ''}`, `<button class="m3-fab${s ? ` m3-fab--${s}` : ''}" aria-label="x"><span class="m3-icon" data-m>home</span></button>`, { height: 'icon-size' }],
  ]),
  ['comp-switch', '<input type="checkbox" class="m3-switch">', { width: 'track-width', height: 'track-height', 'border-top-width': 'track-outline-width' }],
  ['comp-checkbox', '<input type="checkbox" class="m3-checkbox">', { width: 'container-width', height: 'container-height', 'border-top-width': 'unselected-outline-width', 'border-top-left-radius': 'container-shape' }],
  ['comp-radio-button', '<input type="radio" class="m3-radio">', { width: 'icon-size', height: 'icon-size' }],
  ['comp-assist-chip', '<button class="m3-chip m3-chip--assist">Assist</button>', { height: 'container-height', 'border-top-left-radius': 'container-shape', 'border-top-width': 'flat-outline-width' }],
  ['comp-suggestion-chip', '<button class="m3-chip m3-chip--suggestion">Suggest</button>', { height: 'container-height', 'border-top-left-radius': 'container-shape' }],
  ['comp-dialog', '<dialog class="m3-dialog" open style="position:static">Body</dialog>', { 'border-top-left-radius': 'container-shape' }],
  ['comp-elevated-card', '<div class="m3-card m3-card--elevated">Card</div>', { 'border-top-left-radius': 'container-shape' }],
  ['comp-filled-card', '<div class="m3-card m3-card--filled">Card</div>', { 'border-top-left-radius': 'container-shape' }],
  ['comp-outlined-card', '<div class="m3-card m3-card--outlined">Card</div>', { 'border-top-left-radius': 'container-shape', 'border-top-width': 'outline-width' }],
  ['comp-plain-tooltip', '<div class="m3-tooltip" role="tooltip">Tip</div>', { 'border-top-left-radius': 'container-shape' }],
  ['comp-rich-tooltip', '<div class="m3-tooltip m3-tooltip--rich" role="tooltip">Tip</div>', { 'border-top-left-radius': 'container-shape' }],
  ['comp-snackbar', '<div class="m3-snackbar" role="status"><span class="m3-snackbar__text">Saved</span></div>', { height: 'with-single-line-container-height', 'border-top-left-radius': 'container-shape' }],
  ['comp-badge', '<span class="m3-badge m3-badge--dot"></span>', { width: 'size', height: 'size' }],
  ['comp-badge', '<span class="m3-badge">3</span>', { height: 'large-size' }],
  ['comp-app-bar-small', '<header class="m3-top-app-bar">Title</header>', { height: 'container-height' }],
  ['comp-nav-bar', '<nav class="m3-nav-bar"><a class="m3-nav-bar__item" href="#">A</a></nav>', { height: 'container-height' }],
  ['comp-nav-rail-collapsed', `<nav class="m3-rail"><a class="m3-rail__item" href="#">${icon}A</a></nav>`, { width: 'container-width' }],
  ['comp-search-bar', '<form class="m3-search"><input type="search" class="m3-search__input"></form>', { height: 'container-height' }],
  ['comp-list', '<ul class="m3-list"><li class="m3-list-item" data-m><span class="m3-list-item__body"><span class="m3-list-item__headline">H</span></span></li></ul>', { height: 'list-item-one-line-container-height', 'padding-inline-start': 'list-item-leading-space' }],
  ['comp-progress-indicator-linear', '<div class="m3-progress" style="--m3-progress-value:60"><div class="m3-progress__bar"></div></div>', { height: 'height' }],
  ['comp-loading-indicator', '<div class="m3-loading-indicator" role="progressbar" aria-label="x"></div>', { width: 'container-width', height: 'container-height' }],
  field('filled'), field('outlined'),
];

// Every variable of the token modules used here: "file" -> { name: value }.
function tokens(files) {
  const src = `@use "sass:meta";\n${files.map((f, i) => `@use "md-${f}" as t${i};`).join('\n')}\n${files
    .map((_, i) => `t${i} { @each $k, $v in meta.module-variables("t${i}") { @if $v { --#{$k}: #{meta.inspect($v)}; } } }`)
    .join('\n')}`;
  const css = sass.compileString(src, { loadPaths: [DIR], logger: sass.Logger.silent }).css;
  const out = {};
  for (const m of css.matchAll(/^t(\d+) \{([\s\S]*?)^\}/gm)) {
    out[files[m[1]]] = Object.fromEntries([...m[2].matchAll(/^\s*--([\w-]+): ?(.*);$/gm)].map((x) => [x[1], x[2]]));
  }
  return out;
}

function lab([r, g, b]) {
  const [R, G, B] = [r, g, b].map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4));
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [x, y, z] = [(0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, 0.2126 * R + 0.7152 * G + 0.0722 * B, (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883].map(f);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const px = (v) => (/^-?[\d.]+rem$/.test(v) ? parseFloat(v) * 16 : /^-?[\d.]+(px)?$/.test(v) ? parseFloat(v) : v);
const same = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 0.051 : a === b);

async function find() {
  const findings = new Map();
  const counts = { colour: 0, system: 0, component: 0 };
  const theme = themes.THEMES.find((t) => t.material);
  const files = [...new Set(COMPONENTS.map(([f]) => f))];
  const t = tokens(['sys-color', 'sys-color__dark', 'sys-shape', 'sys-typescale', 'sys-typescale-emphasized', 'sys-state', 'sys-motion', ...files]);
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await page.setContent(`<!doctype html><html><head><style>${themes.css(theme)}</style></head><body><div id="host" style="width:600px"></div></body></html>`);

    // Colours, painted.
    for (const [scheme, file] of [['light', 'sys-color'], ['dark', 'sys-color__dark']]) {
      await page.emulateMedia({ colorScheme: scheme });
      const rows = await page.evaluate((roles) => {
        const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const paint = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const probe = document.createElement('i');
        document.body.append(probe);
        const root = getComputedStyle(document.documentElement);
        return roles.map(([k, v]) => {
          if (!root.getPropertyValue(`--md-sys-color-${k}`)) return [k, null, paint(v)];
          probe.style.color = `var(--md-sys-color-${k})`;
          return [k, paint(getComputedStyle(probe).color), paint(v)];
        });
      }, Object.entries(t[file]).filter(([, v]) => /^(#|rgb|white|black)/.test(v)));
      for (const [k, ours, google] of rows) {
        counts.colour++;
        const id = `colour ${scheme} ${k}`;
        if (k === 'surface-tint-color') continue; // an alias of surface-tint
        if (!ours) { findings.set(id, `--md-sys-color-${k} is not declared; M3 ${google}`); continue; }
        const [a, b] = [lab(ours), lab(google)];
        const tone = Math.abs(a[0] - b[0]);
        const delta = Math.hypot(...a.map((n, i) => n - b[i]));
        if (tone > TONE || delta > DELTA) findings.set(id, `paints rgb(${ours}), M3 rgb(${google}): ${tone.toFixed(1)} in tone, ${delta.toFixed(1)} overall`);
      }
    }

    // System tokens, each through a property that resolves it.
    const system = [];
    const add = (id, css, prop, want) => system.push({ id, css, prop, want: px(want) });
    for (const [k, v] of Object.entries(t['sys-shape'])) {
      const m = /^corner-([a-z-]+)$/.exec(k);
      if (m && /^[\d.]+px$/.test(v) && !/^value-/.test(m[1])) add(`shape corner-${m[1]}`, `border-top-left-radius:var(--md-sys-shape-corner-${m[1]})`, 'border-top-left-radius', v);
    }
    for (const [file, suffix] of [['sys-typescale', ''], ['sys-typescale-emphasized', '-emphasized']]) {
      for (const role of TYPE) {
        const at = `--md-sys-typescale-${role}${suffix}`;
        add(`type ${role}${suffix} size`, `font-size:var(${at}-size)`, 'font-size', t[file][`${role}-size`]);
        add(`type ${role}${suffix} line-height`, `line-height:var(${at}-line-height)`, 'line-height', t[file][`${role}-line-height`]);
        add(`type ${role}${suffix} weight`, `font-weight:var(${at}-weight)`, 'font-weight', t[file][`${role}-weight`]);
        add(`type ${role}${suffix} tracking`, `letter-spacing:var(${at}-tracking)`, 'letter-spacing', t[file][`${role}-tracking`]);
      }
    }
    for (const s of ['hover', 'focus', 'pressed', 'dragged']) add(`state ${s}`, `opacity:var(--md-sys-state-${s}-state-layer-opacity)`, 'opacity', t['sys-state'][`${s}-state-layer-opacity`]);
    for (const [k, v] of Object.entries(t['sys-motion'])) {
      if (/^duration-/.test(k)) add(`motion ${k}`, `transition-duration:var(--md-sys-motion-${k})`, 'transition-duration', `${parseFloat(v) / 1000}s`);
      if (/^easing-(standard|emphasized)/.test(k) && /^cubic/.test(v)) add(`motion ${k}`, `transition-timing-function:var(--md-sys-motion-${k})`, 'transition-timing-function', v);
    }
    const got = await page.evaluate((list) => list.map(({ css, prop }) => {
      const el = document.createElement('i');
      el.style.cssText = css;
      document.getElementById('host').append(el);
      return getComputedStyle(el).getPropertyValue(prop);
    }), system);
    system.forEach((s, i) => {
      counts.system++;
      const v = got[i] === 'normal' ? 0 : px(got[i]);
      if (!same(v, s.want)) findings.set(s.id, `is ${v}, M3 ${s.want}`);
    });

    // Components.
    const measured = await page.evaluate((list) => list.map(([html, props]) => {
      const host = document.createElement('div');
      host.innerHTML = html;
      document.getElementById('host').append(host);
      const cs = getComputedStyle(host.querySelector('[data-m]') || host.firstElementChild);
      return props.map((p) => cs.getPropertyValue(p));
    }), COMPONENTS.map(([, html, map]) => [html, Object.keys(map)]));
    COMPONENTS.forEach(([file, html, map], i) => {
      Object.entries(map).forEach(([prop, token], j) => {
        counts.component++;
        const want = t[file][token];
        const id = `${file} ${token}`;
        if (want === undefined) throw new Error(`@material/web has no $${token} in _md-${file}.scss: the package moved it; update COMPONENTS`);
        const v = px(measured[i][j]);
        if (!same(v, px(want.split(' ')[0]))) findings.set(id, `${prop} is ${v}, M3 ${want} (${html.slice(0, 60)}...)`);
      });
    });
  } finally {
    await browser.close();
  }
  return { findings, counts };
}

async function run() {
  if (!themes.built().some((t) => t.material)) { console.log('[m3-tokens] Material is not built or not selected: skipped'); return []; }
  const { findings, counts } = await find();
  const failures = counts.colour < 90 || counts.system < 150 || counts.component < 60 ? [`only ${JSON.stringify(counts)} compared: the comparison would be vacuous`] : [];
  failures.push(...ledger.reconcile('m3-tokens', findings));
  console.log(`[m3-tokens] @material/web: ${counts.colour} painted colours, ${counts.system} system tokens, ${counts.component} component values; ${ledger.summary('m3-tokens')}`);
  return failures;
}

module.exports = { run, find };
if (require.main === module) ledger.main('m3-tokens', module.exports);
