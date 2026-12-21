// Bootstrap likeness: the Bootstrap theme against stock Bootstrap 5.3 (the
// `bootstrap` dev dependency), in headless Chromium.
//
// Each pair renders a stock Bootstrap element (stock bootstrap.css, nothing
// else) next to the theme's own component that plays the same part
// (dist/bootstrap.css). Geometry and type must match within 1px; colours
// within a small distance, except the AA deviations recorded at the top of
// src/themes/bootstrap/_theme.scss, which are listed here with their reason.
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

const ROOT = path.resolve(__dirname, '..');

// [label, stock markup, theme markup, selector inside each]
const PAIRS = [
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
];

const GEOMETRY = ['height', 'padding-left', 'padding-right', 'border-top-left-radius', 'font-size'];
const COLOURS = ['background-color', 'color', 'border-top-color'];
// Form controls carry no text: their font and text colour mean nothing.
const NO_TEXT = ['checkbox', 'switch'];

// Differences the theme makes on purpose: [pair, property, why].
const DEVIATIONS = [
  ['primary button', 'background-color', 'AA: accent is $link-hover-color #0A58CA (4.5:1 on Bootstrap grays)'],
  ['checkbox', 'background-color', 'AA: accent is $link-hover-color #0A58CA'],
  ['checkbox', 'border-top-color', 'AA: accent is $link-hover-color #0A58CA'],
  ['switch', 'background-color', 'AA: accent is $link-hover-color #0A58CA'],
  ['switch', 'border-top-color', 'AA: accent is $link-hover-color #0A58CA'],
  ['outline button', 'color', 'the theme outlines in the accent, Bootstrap\'s secondary outline is gray'],
  ['outline button', 'border-top-color', 'as above'],
  ['card', 'border-top-color', 'one border role: $border-color #DEE2E6, where .card uses the translucent $border-color-translucent'],
];

function rgb(s) {
  const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s) || /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?/.exec(s);
  if (!m) return null;
  const f = s.startsWith('color(') ? 255 : 1;
  return [+m[1] * f, +m[2] * f, +m[3] * f, m[4] === undefined ? 1 : +m[4]];
}

// Over the page's white background, as the eye sees it.
function flat(c) {
  return c && [0, 1, 2].map((i) => c[i] * c[3] + 255 * (1 - c[3])).concat(1);
}

function far(a, b) {
  const x = flat(rgb(a)), y = flat(rgb(b));
  if (!x || !y) return a !== b;
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) > 24;
}

async function run() {
  const theme = themes.built().find((t) => t.name === 'bootstrap');
  if (!theme) return [];
  const stock = fs.readFileSync(path.join(ROOT, 'node_modules/bootstrap/dist/css/bootstrap.css'), 'utf8');
  const page = (css, side) => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/${css}"></head><body style="padding:24px">${PAIRS.map((p, i) => `<div id="p${i}" style="margin:12px 0;width:320px">${p[side]}</div>`).join('')}</body></html>`;
  const server = await serve(ROOT, {
    '/stock.css': stock,
    '/theme.css': themes.css(theme),
    '/stock.html': page('stock.css', 1),
    '/theme.html': page('theme.css', 2),
  });
  const failures = [];
  const b = await launch();
  try {
    const read = async (url, scheme) => {
      const pg = await b.newPage({ colorScheme: scheme, reducedMotion: 'reduce' });
      await pg.goto(url);
      const out = await pg.evaluate(({ pairs, props }) => pairs.map((p, i) => {
        const el = document.querySelector(`#p${i}`).querySelector(p[3]);
        const cs = getComputedStyle(el);
        const h = el.getBoundingClientRect().height;
        const o = Object.fromEntries(props.map((k) => [k, k === 'height' ? h.toFixed(1) : cs.getPropertyValue(k)]));
        // A radius past half the height draws the same pill.
        o['border-top-left-radius'] = String(Math.min(parseFloat(o['border-top-left-radius']), h / 2));
        o.border = parseFloat(cs.borderTopWidth);
        return o;
      }), { pairs: PAIRS, props: [...GEOMETRY, ...COLOURS] });
      await pg.close();
      return out;
    };
    const s = await read(`http://127.0.0.1:${server.port}/stock.html`, 'light');
    const t = await read(`http://127.0.0.1:${server.port}/theme.html`, 'light');
    PAIRS.forEach((p, i) => {
      for (const k of GEOMETRY) {
        if (k === 'font-size' && NO_TEXT.includes(p[0])) continue;
        if (Math.abs(parseFloat(s[i][k]) - parseFloat(t[i][k])) > 1) failures.push(`bootstrap likeness: ${p[0]} ${k} ${t[i][k]}, Bootstrap ${s[i][k]}`);
      }
      for (const k of COLOURS) {
        if (k === 'color' && NO_TEXT.includes(p[0])) continue;
        // A border colour is only seen where both draw a border.
        if (k === 'border-top-color' && !(s[i].border > 0 && t[i].border > 0)) continue;
        if (DEVIATIONS.some(([pair, prop]) => pair === p[0] && prop === k)) continue;
        if (far(s[i][k], t[i][k])) failures.push(`bootstrap likeness: ${p[0]} ${k} ${t[i][k]}, Bootstrap ${s[i][k]}`);
      }
    });
  } finally {
    await b.close();
    server.close();
  }
  if (!failures.length) console.log(`[likeness] Bootstrap theme matches stock Bootstrap 5.3 on ${PAIRS.length} paired components (${DEVIATIONS.length} recorded AA/design deviations): ok`);
  return failures;
}

module.exports = { run, PAIRS, DEVIATIONS };
if (require.main === module) run().then((f) => { if (f.length) { console.error(f.join('\n')); process.exit(1); } });
