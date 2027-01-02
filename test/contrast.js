// Contrast, in three passes (the third is at faintest(), below).
//
// 1. The built scheme's role pairs meet M3's minimums in both modes, at the
//    configured level and at high contrast, read straight from dist/m3x.css
//    (static sRGB tier, i.e. what a tier-1 browser paints).
//
// 2. What a browser actually paints on the one-of-everything fixture: every
//    element carrying its own text, against the nearest opaque background
//    behind it. Pass 1 asserts that the pairs M3 names are sound; it cannot
//    see a component that reaches for the WRONG pair. .m3-surface-inverse
//    re-pointed --md-sys-color-primary to inverse-primary and left
//    --md-sys-color-on-primary alone, so a filled button inside one painted
//    a near-white label on a light purple container -- 1.6:1, and every role
//    pair involved was individually fine. The core build's native markup,
//    and the whole fixture with the Bootstrap layer.
const fs = require('fs');
const { settle } = require('./lib/settle');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');
const { fixtures } = require('./lib/native');

const ROOT = path.resolve(__dirname, '..');

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

function parse(css) {
  const hex = {};
  for (const m of css.matchAll(/--md-ref-palette-([a-z-]+?)(\d+): (#[0-9a-f]{6})/g)) hex[`${m[1]}${m[2]}`] ??= m[3];
  const pairs = (text) => {
    const out = {};
    for (const m of text.matchAll(/--md-(?:sys|extended)-color-([a-z-]+): light-dark\(var\(--md-ref-palette-([a-z0-9-]+)\), var\(--md-ref-palette-([a-z0-9-]+)\)\)/g)) out[m[1]] ??= [m[2], m[3]];
    return out;
  };
  const base = pairs(css);
  // The roles' forced-high blocks: other tokens (the chart's series) have
  // blocks of their own under the same selector, later in the file.
  const blocks = [...css.matchAll(/\[data-contrast=high\] \{[^}]*\}/g)].map(([text]) => pairs(text)).filter((b) => Object.keys(b).length);
  const high = blocks.pop() || {};
  return { hex, base, high: { ...base, ...high } };
}

function check(scheme, hex, level, mins) {
  const failures = [];
  const color = (role, mode) => { const p = scheme[role]; if (!p) throw new Error(`no role ${role}`); const h = hex[p[mode]]; if (!h) throw new Error(`no palette step ${p[mode]}`); return h; };
  const need = (a, b, min, mode) => {
    const r = ratio(color(a, mode), color(b, mode));
    if (r < min) failures.push(`${level} ${mode ? 'dark' : 'light'}: ${a} on ${b} = ${r.toFixed(2)} < ${min}`);
  };
  for (const mode of [0, 1]) {
    for (const accent of ['primary', 'secondary', 'tertiary', 'error', 'success', 'warning', 'info']) {
      need(`on-${accent}`, accent, mins.onAccent, mode);
      need(`on-${accent}-container`, `${accent}-container`, mins.onContainer, mode);
      need(accent, 'surface', mins.accent, mode);
    }
    for (const surface of ['surface', 'surface-dim', 'surface-bright', 'surface-container-lowest', 'surface-container-low', 'surface-container', 'surface-container-high', 'surface-container-highest']) {
      need('on-surface', surface, mins.onSurface, mode);
      need('on-surface-variant', surface, mins.onSurfaceVariant, mode);
    }
    need('outline', 'surface', mins.outline, mode);
    need('inverse-on-surface', 'inverse-surface', mins.onSurface, mode);
    need('inverse-primary', 'inverse-surface', mins.accent, mode);
    for (const fixed of ['primary', 'secondary', 'tertiary']) {
      need(`on-${fixed}-fixed`, `${fixed}-fixed`, mins.onContainer, mode);
      need(`on-${fixed}-fixed-variant`, `${fixed}-fixed-dim`, mins.onContainer, mode);
    }
  }
  return failures;
}

// --- pass 2: rendered -------------------------------------------------------

// Text that is meant to be muted: M3 mixes disabled content to 38% and
// placeholders sit on the same footing, so neither is held to 4.5:1.
const RENDERED_SKIP = ':disabled, [aria-disabled="true"], .disabled, .m3-date-picker__day--outside, .visually-hidden, .placeholder';

function rendered(SKIP) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  // getComputedStyle hands back oklch(); rasterising one pixel is the shortest
  // honest path to the sRGB the screen gets.
  const px = (c) => {
    if (cache.has(c)) return cache.get(c);
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = '#000';
    cx.fillStyle = c;
    cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    const v = [d[0], d[1], d[2], d[3] / 255];
    cache.set(c, v);
    return v;
  };
  const lin = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // The nearest opaque paint behind the text: the element's own ::before
  // when it is a box at least as large as the text (a range band or a
  // filled circle drawn behind a date-picker day), otherwise the nearest
  // ancestor background.
  const behind = (el) => {
    const r = el.getBoundingClientRect();
    for (let n = el; n; n = n.parentElement) {
      const b = getComputedStyle(n, '::before');
      const own = getComputedStyle(n);
      // With a negative z-index it lies under n's own background, unless n
      // holds it in a stacking context.
      const under = parseInt(b.zIndex, 10) < 0 && own.isolation !== 'isolate' && own.zIndex === 'auto' && own.transform === 'none' && own.opacity === '1' && px(own.backgroundColor)[3] > 0.9;
      if (!under && b.content !== 'none' && b.display !== 'none' && parseFloat(b.width) >= r.width * 0.6 && parseFloat(b.height) >= r.height * 0.6) {
        const c = px(b.backgroundColor);
        if (c[3] > 0.9 && parseFloat(b.opacity) > 0.9) return c;
      }
      const c = px(getComputedStyle(n).backgroundColor);
      if (c[3] > 0.9) return c;
    }
    return [255, 255, 255, 1];
  };

  const out = [];
  for (const el of document.querySelectorAll('#sink *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.35) continue;
    if (el.closest(SKIP)) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    const fg = px(cs.color), bg = behind(el);
    const got = cr(fg, bg);
    const size = parseFloat(cs.fontSize);
    const min = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700) ? 3 : 4.5;
    if (got < min) {
      const id = el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
      out.push(`${id} "${el.textContent.trim().slice(0, 22)}": ${Math.round(got * 100) / 100}:1, needs ${min}:1`);
    }
  }
  return out;
}

// Every built theme, light and dark, at standard and high contrast
// ([data-contrast="high"] on the root). WCAG 2.2 AA minimums throughout.
async function renderedPass() {
  const browser = await launch();
  const failures = [];
  let checked = 0;
  const done = [];
  try {
    const fixture = await fixtures(browser);
    for (const theme of themes.BUILDS.flatMap((b) => themes.built(b))) {
      const server = await serve(ROOT, {
        '/theme.css': themes.css(theme),
        '/page.html': themes.adapt(fixture[theme.build], theme).replace('<!--HEAD-->', '<style>@import url("/theme.css");</style>'),
      });
      try {
        for (const contrast of ['standard', 'high']) {
          for (const colorScheme of ['light', 'dark']) {
            const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, colorScheme, reducedMotion: 'reduce' });
            await page.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
            await page.goto(`http://127.0.0.1:${server.port}/page.html`, { waitUntil: 'load' });
            if (contrast === 'high') await page.evaluate(() => document.documentElement.setAttribute('data-contrast', 'high'));
            await settle(page);
            const bad = await page.evaluate(rendered, themes.adapt(RENDERED_SKIP, theme));
            checked += await page.evaluate(() => document.querySelectorAll('#sink *').length);
            for (const b of bad) failures.push(`${theme.label} ${contrast} ${colorScheme}: ${b}`);
            await page.close();
          }
        }
        done.push(theme.label);
      } finally {
        server.close();
      }
    }
  } finally {
    await browser.close();
  }
  return { failures, checked, done };
}

// 3. Bootstrap's faintest text, .text-body-tertiary, on the page and in each
//    coloured surface, in every theme. Stock's is 3.1:1, so 3:1 is the floor, and 4.5:1 at high contrast,
//    where a theme has one. A theme whose border colour stood in for it had
//    text at 1.5:1, and no fixture used the class.
async function faintest() {
  const failures = [];
  const built = themes.built('bootstrap');
  const browser = await launch();
  let checked = 0;
  try {
    for (const t of built) {
      const page = await browser.newPage();
      await page.setContent(`<!doctype html><html><head><style>${themes.css(t)}</style></head><body>${['page', 'surface-inverse', 'surface-accent', 'surface-tertiary'].map((i) => `<div class="m3-${i} ui-${i}" data-on="${i}"><p class="text-body-tertiary">Text</p></div>`).join('')}</body></html>`);
      const got = await page.evaluate(() => {
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        const out = [];
        // 'unset' names no scheme and, at standard contrast, no contrast either:
        // either attribute declares the --bs-* aliases again, over :root's own.
        for (const scheme of ['unset', 'light', 'dark']) for (const contrast of ['standard', 'high']) {
          if (scheme !== 'unset') Object.assign(document.documentElement.dataset, { bsTheme: scheme, theme: scheme });
          if (scheme !== 'unset' || contrast !== 'standard') document.documentElement.dataset.contrast = contrast;
          // The text over the page, as painted: it may be translucent.
          for (const on of document.querySelectorAll('[data-on]')) {
            const bytes = [document.body, on, on.firstElementChild].map((el, i) => {
              ctx.fillStyle = getComputedStyle(el)[i < 2 ? 'backgroundColor' : 'color'];
              ctx.fillRect(0, 0, 1, 1);
              return [...ctx.getImageData(0, 0, 1, 1).data];
            }).slice(1);
            out.push([scheme, contrast, on.dataset.on, ...bytes.map((b) => `#${b.slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join('')}`)]);
          }
        }
        return out;
      });
      for (const [scheme, contrast, on, page_, text] of got) {
        checked++;
        const min = contrast === 'high' ? 4.5 : 3;
        const r = ratio(page_, text);
        if (r < min) failures.push(`${t.name} ${scheme}, ${contrast} contrast, ${on}: .text-body-tertiary ${text} on ${page_} = ${r.toFixed(2)} < ${min}`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  if (checked < built.length * 24) failures.push(`.text-body-tertiary: only ${checked} checked`);
  if (!failures.length) console.log(`[contrast] .text-body-tertiary on the page and on surfaces, ${built.length} themes, no scheme set, light and dark, standard and high contrast: ok`);
  return failures;
}

async function run() {
  const css = themes.css(themes.theme('material'));
  const { hex, base, high } = parse(css);
  const failures = [
    ...check(base, hex, 'standard', { onAccent: 4.5, onContainer: 4.5, accent: 4.5, onSurface: 4.5, onSurfaceVariant: 4.5, outline: 3 }),
    ...check(high, hex, 'high', { onAccent: 7, onContainer: 4.5, accent: 7, onSurface: 7, onSurfaceVariant: 7, outline: 4.5 }),
  ];
  console.log(`[contrast] ${Object.keys(base).length} roles, ${Object.keys(hex).length} palette steps: ${failures.length ? failures.length + ' failures' : 'ok'}`);
  for (const f of failures) console.log('  ' + f);

  const r = await renderedPass();
  console.log(`[contrast rendered] ${r.checked} elements in ${r.done.join(', ')}, light and dark, standard and high contrast (surfaces and forced-contrast subtrees included): ${r.failures.length ? r.failures.length + ' failures' : 'ok'}`);
  for (const f of r.failures) console.log('  ' + f);
  const faint = await faintest();
  for (const f of faint) console.log('  ' + f);
  return failures.concat(r.failures, faint);
}

module.exports = { run };
if (require.main === module) run().then((f) => { if (f.length) process.exit(1); });
