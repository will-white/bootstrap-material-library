// Elevation: every raised surface -- a card, menu, dialog, rich tooltip,
// snackbar, FAB and Bootstrap's .dropdown-menu, .modal-content and .popover
// -- rendered in every built theme, and three questions asked of it:
//
//   raised    In light and dark, the surface must be told apart from the
//             page it sits on: the strongest contrast along its edge (its
//             fill, its border or ring, or the shadow just outside it)
//             against the page must reach the theme's floor. A shadow on a
//             near-black page does not show, so each design system answers
//             dark mode its own way (M3 and Apple with lighter surfaces,
//             Carbon with layer colours, Fluent 2 with its surfaces and
//             doubled shadow alphas, Bootstrap with its translucent border,
//             Neutral with a hairline ring), and this measures the answer.
//             The floor for the themes that follow a published system is
//             what those systems' own surfaces reach (M3's elevated card on
//             its dark surface, surface-container-low #1D1B20 on #141218, is
//             1.09:1); Neutral has no system to defer to and is held to
//             1.25:1, a hairline in the weight of a light border.
//   forced    Under forced colours box-shadow is dropped and fills are
//             repainted to Canvas, so every raised surface must draw an edge
//             there: 3:1 against the page (WCAG 1.4.11), light and dark.
//   sources   Where the design system publishes the shadow a component
//             draws, the rendered box-shadow (and Bootstrap's border) is
//             that value, read from the system's own package:
//               Fluent 2   @fluentui/tokens shadow4 / 8 / 16 / 64, light and
//                          dark (react-card, react-toast, react-popover,
//                          web-components menu-list and dialog)
//               Carbon     @carbon/styles utilities/_box-shadow.scss over
//                          @carbon/themes $shadow (white, g100); modals and
//                          tiles flat
//               Bootstrap  bootstrap/scss/_variables.scss $box-shadow-sm,
//                          $box-shadow, $box-shadow-lg and $border-width
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');
const { buildFor } = require('./lib/native');

const ROOT = path.resolve(__dirname, '..');

const FLOOR = { neutral: 1.25 };
const SYSTEM_FLOOR = 1.08;
const FORCED_FLOOR = 3;

// Material vocabulary; adapted per theme. Sizes are fixed so the edge is
// sampled away from text.
const SAMPLES = {
  card: '<div class="m3-card m3-card--elevated" style="width:200px;height:100px"></div>',
  'card (filled)': '<div class="m3-card m3-card--filled" style="width:200px;height:100px"></div>',
  'interactive card': '<a class="m3-card m3-card--interactive" href="#" style="width:200px;height:100px"></a>',
  menu: '<div class="m3-menu m3-menu--static" style="width:200px"><button class="m3-menu__item">Item</button><button class="m3-menu__item">Item</button></div>',
  dialog: '<dialog class="m3-dialog" open style="position:static;margin:0;width:240px;height:120px"><h2 class="m3-dialog__title">T</h2></dialog>',
  'rich tooltip': '<span class="m3-tooltip m3-tooltip--rich" style="position:static;display:block;opacity:1;visibility:visible;width:200px;height:60px;transform:none;translate:none;scale:none"></span>',
  snackbar: '<div class="m3-snackbar" style="width:240px"><span class="m3-snackbar__text">Saved</span></div>',
  fab: '<button class="m3-fab" aria-label="f" style="width:56px"></button>',
  '.dropdown-menu': '<ul class="dropdown-menu show" style="position:static;width:200px"><li><button class="dropdown-item">Item</button></li></ul>',
  '.modal-content': '<div class="modal-content" style="width:240px;height:120px"></div>',
  '.popover': '<div class="popover show" style="position:static;width:200px;height:60px"></div>',
  '.shadow-sm': '<div class="shadow-sm" style="width:200px;height:60px"></div>',
  '.shadow': '<div class="shadow" style="width:200px;height:60px"></div>',
  '.shadow-lg': '<div class="shadow-lg" style="width:200px;height:60px"></div>',
};
// The surfaces measured for `raised` (the utilities paint no fill of their
// own, and an interactive card is a card). A filled card is not raised -- it
// sits at level 0 and is told apart by its fill -- but under forced colours
// that fill is gone too, so it is measured there.
const RAISED = ['card', 'menu', 'dialog', 'rich tooltip', 'snackbar', 'fab', '.dropdown-menu', '.modal-content', '.popover'];
const FORCED = [...RAISED, 'card (filled)'];

function page(theme, keys) {
  const cells = keys.map((k) => `<div class="cell" data-k="${k}">${SAMPLES[k]}</div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/dist/${theme.file}">
<style>body{margin:0;display:grid;grid-template-columns:repeat(4,max-content)} .cell{padding:110px 70px;display:flow-root}</style>
</head><body>${themes.adapt(cells, theme)}</body></html>`;
}

const lum = ([r, g, b]) => {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// The strongest contrast with the page along a surface's bottom and start
// edges: its fill at the centre, the pixel just inside each edge (a border
// or ring), and the pixels up to 8px outside (a shadow).
async function edges(pg) {
  // The viewport holds the whole page: a full-page capture resizes it, and
  // Chromium then paints without its forced-colours emulation.
  const png = PNG.sync.read(await pg.screenshot());
  const px = (x, y) => { const i = (Math.round(y) * png.width + Math.round(x)) * 4; return [png.data[i], png.data[i + 1], png.data[i + 2]]; };
  const rects = await pg.$$eval('.cell', (cs) => cs.map((c) => {
    const r = c.firstElementChild.getBoundingClientRect();
    const cr = c.getBoundingClientRect();
    return { k: c.dataset.k, l: r.left, t: r.top, r: r.right, b: r.bottom, cl: cr.left, ct: cr.top };
  }));
  const out = {};
  for (const r of rects) {
    if (r.r - r.l < 4 || r.b - r.t < 4) { out[r.k] = null; continue; }
    const bg = px(r.cl + 2, r.ct + 2);
    const cx = (r.l + r.r) / 2;
    const cy = (r.t + r.b) / 2;
    let best = ratio(px(cx, cy), bg);
    for (let d = -1; d <= 8; d++) best = Math.max(best, ratio(px(cx, r.b + d - 0.5), bg));
    for (let d = -1; d <= 8; d++) best = Math.max(best, ratio(px(r.l - d - 0.5, cy), bg));
    out[r.k] = best;
  }
  return out;
}

// --- published values -------------------------------------------------------
function bootstrapShadows() {
  const src = fs.readFileSync(path.join(ROOT, 'node_modules/bootstrap/scss/_variables.scss'), 'utf8');
  const get = (name) => {
    const m = src.match(new RegExp(`^\\$${name}:\\s*(.+?)\\s*!default;`, 'm'));
    if (!m) throw new Error(`bootstrap _variables.scss has no $${name}`);
    return m[1].replace(/rgba\(\$black,\s*([\d.]+)\)/g, 'rgba(0, 0, 0, $1)');
  };
  return { sm: get('box-shadow-sm'), md: get('box-shadow'), lg: get('box-shadow-lg'), border: get('border-width') };
}

function carbonShadow(scheme) {
  const util = fs.readFileSync(path.join(ROOT, 'node_modules/@carbon/styles/scss/utilities/_box-shadow.scss'), 'utf8');
  const m = util.match(/@mixin box-shadow\s*\{\s*box-shadow:\s*([^;]+);/);
  if (!m) throw new Error('@carbon/styles utilities/_box-shadow.scss has no box-shadow mixin');
  const t = require('@carbon/themes')[scheme === 'dark' ? 'g100' : 'white'];
  return m[1].replace('theme.$shadow', t.shadow);
}

// theme -> scheme -> sample -> { 'box-shadow': value, 'border-top-width': value }
function expected(theme, scheme) {
  if (theme.name === 'fluent') {
    const t = require('@fluentui/tokens')[scheme === 'dark' ? 'webDarkTheme' : 'webLightTheme'];
    const s = (tok) => ({ 'box-shadow': [t[tok], tok] });
    return {
      card: s('shadow4'), // react-card filled
      'interactive card:hover': s('shadow8'), // react-card filledInteractive :hover
      menu: s('shadow16'), // web-components menu-list
      '.dropdown-menu': s('shadow16'),
      'rich tooltip': s('shadow16'), // react-popover PopoverSurface
      '.popover': s('shadow16'),
      snackbar: s('shadow8'), // react-toast
      dialog: s('shadow64'), // web-components dialog
      '.modal-content': s('shadow64'),
    };
  }
  if (theme.name === 'carbon') {
    const float = { 'box-shadow': [carbonShadow(scheme), `box-shadow mixin, $shadow (${scheme === 'dark' ? 'g100' : 'white'})`] };
    const flat = { 'box-shadow': ['none', 'flat'] };
    return {
      menu: float, '.dropdown-menu': float,
      dialog: flat, '.modal-content': flat, // .cds--modal-container
      card: flat, 'interactive card:hover': flat, // .cds--tile, $layer-hover only
    };
  }
  if (theme.name === 'bootstrap') {
    const b = bootstrapShadows();
    const sh = (v, n) => ({ 'box-shadow': [v, n] });
    const framed = (v, n) => ({ 'box-shadow': [v, n], 'border-top-width': [b.border, '$border-width'] });
    return {
      '.shadow-sm': sh(b.sm, '$box-shadow-sm'),
      '.shadow': sh(b.md, '$box-shadow'),
      '.shadow-lg': sh(b.lg, '$box-shadow-lg'),
      '.dropdown-menu': framed(b.md, '$dropdown-box-shadow'),
      '.modal-content': framed(b.md, '$modal-content-box-shadow-sm-up'),
      '.popover': framed(b.md, '$popover-box-shadow'),
    };
  }
  return {};
}

async function run() {
  const failures = [];
  // Each surface under the build that draws it.
  const built = themes.BUILDS.flatMap((b) => themes.built(b));
  const samples = Object.keys(SAMPLES);
  const srv = await serve(ROOT);
  const browser = await launch();
  const notes = [];
  try {
    for (const theme of built) {
      const floor = FLOOR[theme.name] || SYSTEM_FLOOR;
      const keys = samples.filter((k) => buildFor(SAMPLES[k]) === theme.build);
      for (const scheme of ['light', 'dark']) {
        for (const forced of [false, true]) {
          const pg = await browser.newPage({ viewport: { width: 1600, height: 1500 }, colorScheme: scheme, reducedMotion: 'reduce', forcedColors: forced ? 'active' : 'none' });
          const html = page(theme, keys);
          await pg.route('**/elevation.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
          await pg.goto(`http://127.0.0.1:${srv.port}/elevation.html`);
          await pg.evaluate(() => document.fonts.ready);
          await pg.waitForTimeout(250);
          const [w, h] = await pg.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
          if (w > 1600 || h > 1500) failures.push(`${theme.label}: the elevation page is ${w}x${h}, larger than its viewport`);
          const got = await edges(pg);
          const want = forced ? FORCED_FLOOR : floor;
          let low = Infinity;
          for (const k of (forced ? FORCED : RAISED).filter((x) => keys.includes(x))) {
            const c = got[k];
            if (c == null) { failures.push(`${theme.label} ${scheme}${forced ? ' forced colours' : ''}: ${k} did not render`); continue; }
            low = Math.min(low, c);
            if (c < want) failures.push(`${theme.label} ${scheme}${forced ? ' forced colours' : ''}: ${k} is ${c.toFixed(2)}:1 against the page at its edge, under ${want}:1 -- ${forced ? 'no edge drawn where shadows and fills are dropped' : 'it does not read as raised'}`);
          }
          if (!forced) notes.push(`${theme.label} ${scheme} ${low.toFixed(2)}`);

          if (!forced) {
            const exp = expected(theme, scheme);
            for (const [k, props] of Object.entries(exp)) {
              const [sample, state] = k.split(':');
              if (!keys.includes(sample)) continue;
              const sel = `.cell[data-k="${sample}"] > *`;
              if (state === 'hover') {
                await pg.hover(sel);
                await pg.waitForTimeout(400);
              }
              for (const [prop, [value, source]] of Object.entries(props)) {
                const [actual, wanted] = await pg.evaluate(({ sel, prop, value }) => {
                  const probe = document.createElement('div');
                  probe.style.setProperty(prop === 'border-top-width' ? 'border-top' : prop, prop === 'border-top-width' ? `${value} solid` : value);
                  document.body.append(probe);
                  const w = getComputedStyle(probe).getPropertyValue(prop);
                  probe.remove();
                  return [getComputedStyle(document.querySelector(sel)).getPropertyValue(prop), w];
                }, { sel, prop, value });
                if (actual !== wanted) failures.push(`${theme.label} ${scheme}: ${k} ${prop} is ${actual}, ${source} is ${wanted}`);
              }
              if (state === 'hover') await pg.mouse.move(0, 0);
            }
          }
          await pg.close();
        }
      }
    }
  } finally {
    await browser.close();
    srv.close();
  }
  console.log(`[elevation] ${RAISED.length} raised surfaces (${FORCED.length} under forced colours) in ${built.length / 2} themes, light and dark: weakest edge ${notes.join(', ')}; forced colours >= ${FORCED_FLOOR}:1; Fluent 2, Carbon and Bootstrap shadows against their sources: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
