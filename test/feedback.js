// Feedback: every interactive control on the one-of-everything fixture,
// hovered and pressed, keeps its label readable on what it paints in that
// state.
//
// test/contrast.js reads the fixture at rest. A state layer changes the
// container under the label -- and a tint of the content colour moves the
// container TOWARD the label: white mixed into a blue fill, blue mixed into
// a white one -- so a pair that is 5:1 at rest can be 3.6:1 while pressed,
// and no resting check can see it. Here each control is hovered (the mouse
// over it) and pressed (the button held down), and every element of
// it that carries its own text is measured against the colour composited
// behind it: the backgrounds of it and its ancestors, and their ::before and
// ::after where they cover it, down to the first opaque one.
//
// Minimums are WCAG 2.2 AA at standard contrast: 4.5:1 for text, 3:1 for
// large text (24px, or 18.66px bold) and for an icon-only control's glyph
// (the control's colour, SC 1.4.11), or a theme's stateFloor where its
// design system's state layer asks less (test/lib/themes.js, docs/theming.md
// "State contrast"). Every built theme, light and dark.
// Transitions and animations are stopped so a state reads at its end value.
// A control that repeats one already measured (same classes, same colours
// at rest, same place) is measured once. The fixture is loaded one
// <section> per page, so each hover restyles a small document. Clicks are
// cancelled, so no checkbox toggles and no link navigates, and a press does
// not move focus.
//
// The core build is asked about the fixture's native markup, and the build with
// the Bootstrap layer about Bootstrap's and what stands beside it: test/core.js
// proves every other control is styled alike in both, hovered and pressed too.
const path = require('path');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');
const { fixtures } = require('./lib/native');

const ROOT = path.resolve(__dirname, '..');

const CONTROLS = 'button, a[href], summary, select, label:has(> input), [role="button"], [role="tab"], [role="menuitem"], [role="option"]';
// Muted on purpose (as in test/contrast.js), or not a control of its own.
const SKIP = ':disabled, [aria-disabled="true"], .disabled, [inert], .visually-hidden, .m3-date-picker__day--outside, .placeholder';

// An icon: held to 3:1 (non-text), and what an icon-only control draws.
const GLYPH = 'svg, .m3-icon';

// The page side, installed once per page as window.__states.
function install([sel, skip, glyph]) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  // getComputedStyle hands back oklch() and color-mix(); rasterising one
  // pixel is the shortest honest path to the sRGB the screen gets.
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
  const over = (top, a, under) => under.map((u, k) => (k < 3 ? top[k] * a + u * (1 - a) : 1));
  // What is painted behind el: its own and its ancestors' backgrounds, and
  // the ::before / ::after that cover it, composited up from the first
  // opaque layer. One with a negative z-index lies under the element's own
  // background, unless the element holds it in a stacking context.
  const behind = (el) => {
    const r = el.getBoundingClientRect();
    const layers = [];
    for (let n = el; n; n = n.parentElement) {
      const own = getComputedStyle(n);
      const holds = own.isolation === 'isolate' || own.zIndex !== 'auto' || own.transform !== 'none' || own.opacity !== '1';
      const under = [];
      for (const p of ['::after', '::before']) {
        const b = getComputedStyle(n, p);
        if (b.content === 'none' || b.display === 'none' || b.visibility === 'hidden') continue;
        if (!(parseFloat(b.width) >= r.width * 0.6 && parseFloat(b.height) >= r.height * 0.6)) continue;
        const c = px(b.backgroundColor);
        const a = c[3] * parseFloat(b.opacity);
        if (a > 0.01) (parseInt(b.zIndex, 10) < 0 && !holds ? under : layers).push([c, a]);
      }
      const c = px(own.backgroundColor);
      if (c[3] > 0.01) layers.push([c, c[3]]);
      layers.push(...under);
      if (c[3] > 0.99) break;
    }
    let out = [255, 255, 255, 1];
    for (const [c, a] of layers.reverse()) out = over(c, a, out);
    return out;
  };

  const controls = [...document.querySelectorAll(`#sink :is(${sel})`)].filter((el) => {
    if (el.closest(skip)) return false;
    // A nested control is measured as part of the one that holds it.
    if (el.parentElement && el.parentElement.closest(sel)) return false;
    const r = el.getBoundingClientRect();
    return getComputedStyle(el).visibility !== 'hidden' && r.width >= 8 && r.height >= 8;
  });
  document.addEventListener('click', (e) => e.preventDefault(), true);
  document.addEventListener('mousedown', (e) => e.preventDefault(), true);
  // Only controls take the pointer: a fixed surface in the fixture (an open
  // modal, an offcanvas) would otherwise cover controls it does not hold.
  for (const el of controls) for (const n of [el, ...el.querySelectorAll('*')]) n.setAttribute('data-state-c', '');

  // Every text-bearing part of a control, and its contrast now.
  const measure = (control) => {
    const parts = [control, ...control.querySelectorAll('*')].filter((el) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.35) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return false;
      if (el.tagName === 'SELECT') return true;
      return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
    });
    const out = parts.map((el) => {
      const cs = getComputedStyle(el);
      const size = parseFloat(cs.fontSize);
      const min = el.matches(glyph) || size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700) ? 3 : 4.5;
      return { text: el.textContent.trim().slice(0, 20), ratio: cr(px(cs.color), behind(el)), min };
    });
    // An icon-only control: its glyph is drawn in the control's colour.
    if (!parts.length && control.querySelector(glyph)) {
      out.push({ text: control.getAttribute('aria-label') || '(icon)', ratio: cr(px(getComputedStyle(control).color), behind(control)), min: 3 });
    }
    return out;
  };

  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  // Where a control sits, when that changes its colours: a surface, a
  // contrast or scheme scope, or the component that holds it.
  const where = (el) => {
    const scope = el.parentElement && el.parentElement.closest('[class*="-surface-"], [data-contrast], [data-theme], [class*="snackbar"], [class*="dialog"], [class*="card"], [class*="toolbar"], [class*="picker"], [class*="menu"], [class*="group"]');
    return scope ? ` in ${name(scope)}${scope.dataset.contrast ? `[data-contrast=${scope.dataset.contrast}]` : ''}` : '';
  };

  const seen = new Set();
  window.__states = {
    count: controls.length,
    // Aim at control i: its centre in the viewport and its parts at rest;
    // { skip } when it repeats a control already measured, null when
    // another control covers it.
    aim(i) {
      const el = controls[i];
      let r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) {
        el.scrollIntoView({ block: 'center', inline: 'center' });
        r = el.getBoundingClientRect();
      }
      const rest = measure(el);
      const key = `${name(el)}|${el.getAttribute('aria-pressed')}|${el.matches(':has(:checked)')}|${where(el)}|${rest.map((o) => o.ratio.toFixed(2)).join()}`;
      if (seen.has(key)) return { skip: true };
      seen.add(key);
      // The centre, or failing that another point inside the control that
      // no other control lies over (the fixture packs some tightly).
      const points = [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5], [0.5, 0.25], [0.5, 0.75], [0.15, 0.15], [0.85, 0.85]];
      const hits = ([fx, fy]) => {
        const at = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy);
        return at && (el.contains(at) || el.control === at);
      };
      const point = points.find(hits);
      if (!point) {
        const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { covered: `${name(el)}${where(el)} (under ${at ? name(at) : 'nothing'})` };
      }
      const x = r.left + r.width * point[0], y = r.top + r.height * point[1];
      return { x, y, rest, id: name(el) + where(el) };
    },
    measure(i) { return measure(controls[i]); },
  };
  return controls.length;
}

// A tab per worker and scheme, reused from page to page: a new document
// starts with no hover, focus or press, and the pointer is parked outside
// the viewport between pages (as in a fresh tab, it is over nothing).
async function tab(browser, tabs, colorScheme) {
  if (!tabs[colorScheme]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme });
    const page = await context.newPage();
    await page.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
    tabs[colorScheme] = page;
  }
  const page = tabs[colorScheme];
  await page.mouse.move(-1, -1);
  return page;
}

async function pass(page, theme, server, colorScheme, url) {
  await page.goto(`http://127.0.0.1:${server.port}${url}`, { waitUntil: 'load' });
  const n = await page.evaluate(install, [themes.adapt(theme.build === 'core' ? CONTROLS : `:is(${CONTROLS})[data-near]`, theme), themes.adapt(SKIP, theme), themes.adapt(GLYPH, theme)]);
  const failures = [];
  let measured = 0;
  const unreachable = [];
  const r2 = (v) => Math.round(v * 100) / 100;
  for (let i = 0; i < n; i++) {
    const at = await page.evaluate((k) => window.__states.aim(k), i);
    if (at.skip) continue;
    if (at.covered) { unreachable.push(at.covered); continue; }
    await page.mouse.move(at.x, at.y);
    const hover = await page.evaluate((k) => window.__states.measure(k), i);
    await page.mouse.down();
    const press = await page.evaluate((k) => window.__states.measure(k), i);
    await page.mouse.up();
    measured++;
    for (const [state, out] of [['hover', hover], ['pressed', press]]) {
      out.forEach((o, k) => {
        if (o.ratio >= Math.min(o.min, theme.stateFloor || Infinity)) return;
        const was = at.rest[k] && at.rest[k].text === o.text ? ` (${r2(at.rest[k].ratio)}:1 at rest)` : '';
        failures.push(`${theme.label} ${colorScheme} ${state}: ${at.id} "${o.text}": ${r2(o.ratio)}:1${was}, needs ${o.min}:1`);
      });
    }
  }
  return { failures, measured, unreachable };
}

// The fixture, one page per <section>: a control is styled and measured in
// its own section (a surface, a contrast scope, a dialog), and a small page
// restyles in a fraction of the time the whole fixture takes on every
// hover and press.
function sections(fixture) {
  const open = fixture.indexOf('<div id="sink">') + '<div id="sink">'.length;
  const close = fixture.lastIndexOf('</div>');
  const body = fixture.slice(open, close);
  const parts = body.split(/(?=<section[\s>])/).filter((p) => p.trim());
  return parts.map((part) => fixture.slice(0, open) + part + fixture.slice(close));
}

async function run() {
  const still = '<style>*, *::before, *::after { transition: none !important; animation: none !important; } html { scroll-behavior: auto !important; } #sink :not([data-state-c]) { pointer-events: none !important; } #sink [data-state-c] { pointer-events: auto !important; }</style>';
  const browser = await launch();
  const fixture = await fixtures(browser);
  const pages = { core: sections(fixture.core), bootstrap: sections(fixture.bootstrap).filter((p) => p.includes(' data-near')) };
  const servers = [];
  const failures = [];
  const counts = [];
  const covered = new Set();
  try {
    const jobs = [];
    for (const theme of themes.BUILDS.flatMap((b) => themes.built(b))) {
      const files = { '/theme.css': themes.css(theme) };
      pages[theme.build].forEach((page, k) => {
        files[`/s${k}.html`] = themes.adapt(page, theme).replace('<!--HEAD-->', `<style>@import url("/theme.css");</style>${still}`);
      });
      const server = await serve(ROOT, files);
      servers.push(server);
      for (const colorScheme of ['light', 'dark']) {
        pages[theme.build].forEach((_, k) => jobs.push({ theme, server, colorScheme, url: `/s${k}.html` }));
      }
    }
    // Six pages at once: each pass waits on input events about half the
    // time (measured, one machine: 29s with three, 23s with six, the same
    // CPU).
    const results = new Array(jobs.length);
    let next = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
      const tabs = {};
      try {
        while (next < jobs.length) {
          const k = next++;
          const j = jobs[k];
          results[k] = await pass(await tab(browser, tabs, j.colorScheme), j.theme, j.server, j.colorScheme, j.url);
        }
      } finally {
        for (const page of Object.values(tabs)) await page.context().close();
      }
    }));
    const tally = new Map();
    results.forEach((r, k) => {
      failures.push(...r.failures);
      for (const u of r.unreachable) covered.add(u);
      const key = `${jobs[k].theme.label} ${jobs[k].colorScheme}`;
      tally.set(key, (tally.get(key) || 0) + r.measured);
    });
    for (const [key, n] of tally) {
      counts.push(`${key} ${n}`);
      if (n < 100) failures.push(`${key}: only ${n} controls hovered; the page may not have rendered`);
    }
  } finally {
    await browser.close();
    for (const s of servers) s.close();
  }
  console.log(`[feedback] controls hovered and pressed: ${counts.join(', ')}: ${failures.length ? failures.length + ' failures' : 'ok'}`);
  // Where the fixture lays one control entirely under another, the pointer
  // cannot reach it; the same control is measured wherever else it appears.
  if (covered.size) console.log(`  (not reachable by the pointer in the fixture, any theme: ${[...covered].join('; ')})`);
  for (const f of failures) console.log('  ' + f);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { if (f.length) process.exit(1); });
