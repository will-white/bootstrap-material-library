// Visual regression: pixel snapshots of the theme demo for every theme, light
// and dark, compared against PNG baselines in test/fixtures/visual/.
//
// test/equivalence.js gives Material a computed-style baseline; this gives
// every theme a rendered one. The fixture is what the theme demo shows
// (demo/themes.html): the component sections of demo/catalog.html, laid out
// by the demo's own shell CSS and rewritten for each theme's prefix. Each
// section is its own page and its own PNG, so a change to one component
// group does not shift the others, and a failure names the section and the
// catalog items (their <h3>) the differing pixels fall in.
//
//   node test/visual.js                     compare every built theme
//   node test/visual.js --record [theme...] re-record (all, or the named themes)
//   npm run visual:record                   the same, every theme
//
// An intended change to a theme is a re-record, with the reason in the
// commit message (CLAUDE.md). On a failure the actual and diff images go to
// test/.visual-out/ (gitignored; CI uploads it as an artifact).
//
// Rendering is made deterministic rather than compared loosely: a fixed
// viewport at deviceScaleFactor 1, transitions, animations and the caret
// off, a fixed locale and time zone, no network but the local server, and
// glyph rasterisation pinned through fontconfig (test/fixtures/fonts/visual.conf). Pixels also depend on the browser build and
// the fonts, so the manifest records the browser (a different one is
// reported as such, not as pixel diffs), and every glyph on the page must
// come from a font CI installs (.github/workflows/test.yml).
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pixelmatchModule = require('pixelmatch');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');

const pixelmatch = pixelmatchModule.default || pixelmatchModule;

const ROOT = themes.ROOT;
const DIR = path.join(ROOT, 'test/fixtures/visual');
const MANIFEST = path.join(DIR, 'manifest.json');
const OUT = path.join(ROOT, 'test/.visual-out');

// The catalog sections the theme demo renders (demo/themes.html SECTIONS).
const SECTIONS = ['actions', 'communication', 'containment', 'navigation', 'selection', 'inputs'];
const SCHEMES = ['light', 'dark'];
const VIEWPORT = { width: 1200, height: 800 };
// pixelmatch's per-pixel colour threshold (0..1, YIQ distance). Anti-aliased
// pixels are not excused: the rendering is deterministic, so any differing
// pixel is a change.
const THRESHOLD = 0.1;
const MAX_DIFF_PIXELS = 0;

// The font families CI installs (.github/workflows/test.yml: fonts-inter,
// fonts-liberation, fonts-dejavu-core and its fonts-dejavu-mono). A glyph
// drawn from anything else would render differently, or not at all, there.
const CI_FONTS = /^(Inter|Liberation (Sans|Serif|Mono)|DejaVu (Sans|Serif|Sans Mono))\b/;

// Chromium on Linux takes antialiasing, hinting and sub-pixel order from
// fontconfig, whose defaults differ between machines (its own switches,
// such as --font-render-hinting, change nothing in this build). The browser
// gets a fontconfig file that keeps the machine's fonts and pins those.
const FONTCONFIG = path.join(ROOT, 'test/fixtures/fonts/visual.conf');

function launchPinned() {
  return launch({ env: { ...process.env, FONTCONFIG_FILE: FONTCONFIG } });
}

// The baselines are Linux renders; another platform rasterises differently
// whatever the browser version.
function platformProblem() {
  if (process.platform !== 'linux') return `the visual baselines are Linux renders and this is ${process.platform}; run the suite on Linux (CI does)`;
  if (!fs.existsSync('/etc/fonts/fonts.conf')) return 'no /etc/fonts/fonts.conf: install fontconfig and the fonts CI installs (.github/workflows/test.yml)';
  return null;
}

// Everything that moves is stopped, and the text caret hidden. Applied after
// the theme, so it wins. The catalog's prose (section ledes and item notes)
// describes the components rather than being one, and is most of the bytes in
// a snapshot, so it is not drawn; the item titles stay, to name the items.
const FREEZE = `*, *::before, *::after, ::backdrop, ::placeholder, ::marker {
  transition: none !important; animation: none !important; caret-color: transparent !important; }
.cat-lede, .cat-note { display: none !important; }`;

// The catalog markup is in Material's vocabulary. The demo maps the library
// globals (--m3-sys-space-2) to the theme's (--ui-space-2) before the general
// prefix rewrite (test/lib/themes.js adapt()), so this does too.
function adapt(html, theme) {
  if (theme.material) return html;
  return themes.adapt(html.replace(/--m3-sys-/g, '--m3-'), theme);
}

function readFixture() {
  const catalog = fs.readFileSync(path.join(ROOT, 'demo/catalog.html'), 'utf8');
  const demo = fs.readFileSync(path.join(ROOT, 'demo/themes.html'), 'utf8');
  const shell = demo.match(/<style>([\s\S]*?)<\/style>/);
  if (!shell) throw new Error('demo/themes.html has no <style> block to lay the sections out with');
  const sections = {};
  for (const id of SECTIONS) {
    // Sections are not nested, so the first closing tag ends the section.
    const m = catalog.match(new RegExp(`<section class="cat-section" id="${id}">[\\s\\S]*?\\n</section>`));
    if (!m) throw new Error(`demo/catalog.html has no section #${id}`);
    sections[id] = m[0];
  }
  return { shell: shell[1], sections };
}

function pageHtml(fixture, theme, scheme, id) {
  return adapt(`<!doctype html><html lang="en" data-theme="${scheme}"><head><meta charset="utf-8">
<link rel="stylesheet" href="/theme.css"><style>${fixture.shell}</style><style>${FREEZE}</style></head>
<body class="m3-body-medium"><main class="demo-main" id="stage">${fixture.sections[id]}</main>
<script>for (const i of document.querySelectorAll('[data-indeterminate]')) i.indeterminate = true;</script>
</body></html>`, theme);
}

function file(theme, scheme, id) {
  return path.join(DIR, theme, scheme, `${id}.png`);
}

const rel = (p) => path.relative(ROOT, p);

// The platform fonts glyphs were drawn from, through DevTools: every element with text of its own,
// shadow trees (form-control values, placeholders) included.
async function platformFonts(page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
    const owners = new Set();
    const walk = (n) => {
      for (const c of [...(n.children || []), ...(n.shadowRoots || []), ...(n.pseudoElements || [])]) {
        if (c.nodeType === 3 && c.nodeValue.trim() && n.nodeType === 1 && !/^(SCRIPT|STYLE)$/.test(n.nodeName)) owners.add(n.nodeId);
        walk(c);
      }
      if (n.contentDocument) walk(n.contentDocument);
    };
    walk(root);
    const used = new Set();
    for (const nodeId of owners) {
      const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
      // A web font comes with the page (the icon contract's embedded blank
      // face); only the platform fonts depend on the machine.
      for (const f of fonts) if (!f.isCustomFont) used.add(f.familyName);
    }
    return [...used].sort();
  } finally {
    await cdp.detach();
  }
}

// Renders every section of one theme in both schemes. Returns
// { [scheme]: { [id]: { png, items } } } and the font families used.
async function capture(browser, theme, fixture) {
  const memory = { '/theme.css': themes.css(theme) };
  for (const scheme of SCHEMES) for (const id of SECTIONS) memory[`/${scheme}-${id}.html`] = pageHtml(fixture, theme, scheme, id);
  const server = await serve(ROOT, memory);
  const shots = {};
  const fonts = new Set();
  try {
    for (const scheme of SCHEMES) {
      shots[scheme] = {};
      const context = await browser.newContext({
        viewport: VIEWPORT, deviceScaleFactor: 1, colorScheme: scheme, reducedMotion: 'reduce',
        locale: 'en-US', timezoneId: 'UTC',
      });
      // Nothing external: the catalog's icon font, for one, is not loaded,
      // so icons render as the library renders them without it.
      await context.route('**/*', (r) => (r.request().url().startsWith(`http://127.0.0.1:${server.port}/`) ? r.continue() : r.abort()));
      const page = await context.newPage();
      try {
        for (const id of SECTIONS) {
          await page.goto(`http://127.0.0.1:${server.port}/${scheme}-${id}.html`, { waitUntil: 'load' });
          await page.evaluate(() => document.fonts.ready);
          await settle(page);
          const info = await page.evaluate(() => {
            const sheet = [...document.styleSheets].find((s) => s.href && s.href.endsWith('/theme.css'));
            const painted = [...document.querySelectorAll('#stage *')].filter((el) => {
              const bg = getComputedStyle(el).backgroundColor;
              return bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent';
            }).length;
            const items = [...document.querySelectorAll('.cat-item')].map((el) => {
              const r = el.getBoundingClientRect();
              const h = el.querySelector('h3');
              return { name: h ? h.innerText.replace(/\s+/g, ' ').trim() : '(untitled item)', x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
            });
            const count = (rules) => [...rules].reduce((n, r) => n + 1 + (r.cssRules ? count(r.cssRules) : 0), 0);
            return { rules: sheet ? count(sheet.cssRules) : 0, painted, items };
          });
          // A page that lost its stylesheet would be a vacuous comparison.
          if (info.rules < 100 || info.painted < 10) {
            throw new Error(`${theme.name} ${scheme} #${id} rendered unstyled (${info.rules} rules, ${info.painted} painted elements)`);
          }
          if (scheme === SCHEMES[0]) for (const f of await platformFonts(page)) fonts.add(f);
          const buf = await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide', scale: 'css' });
          shots[scheme][id] = { png: PNG.sync.read(buf), items: info.items };
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    server.close();
  }
  return { shots, fonts: [...fonts].sort() };
}

function foreignFonts(theme, fonts) {
  const bad = fonts.filter((f) => !CI_FONTS.test(f));
  return bad.length
    ? [`${theme.name}: text rendered in ${bad.join(', ')}, which CI does not install (.github/workflows/test.yml); the snapshot would not match there. Remove the glyphs or font from the fixture, or install the same fonts as CI`]
    : [];
}

function readManifest() {
  return fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : null;
}

function selected(names) {
  const built = themes.built();
  const unknown = names.filter((n) => !built.some((t) => t.name === n));
  if (unknown.length) throw new Error(`no built theme named ${unknown.join(', ')} (built: ${built.map((t) => t.name).join(', ')})`);
  return names.length ? built.filter((t) => names.includes(t.name)) : built;
}

async function record(names = []) {
  const list = selected(names);
  const problem = platformProblem();
  if (problem) throw new Error(problem);
  const fixture = readFixture();
  const browser = await launchPinned();
  const version = browser.version();
  const prior = readManifest();
  // One manifest, one browser: a partial re-record in another browser would
  // leave the other themes' baselines unverifiable.
  const keep = prior && prior.browser === version && names.length ? prior.themes : {};
  if (prior && prior.browser !== version && names.length) {
    await browser.close();
    throw new Error(`the baselines were recorded in Chromium ${prior.browser} and this is ${version}: re-record every theme (npm run visual:record), or run in Chromium ${prior.browser}`);
  }
  const manifest = { browser: version, viewport: VIEWPORT, deviceScaleFactor: 1, sections: SECTIONS, schemes: SCHEMES, themes: { ...keep } };
  try {
    if (!names.length) fs.rmSync(DIR, { recursive: true, force: true });
    for (const theme of list) {
      const { shots, fonts } = await capture(browser, theme, fixture);
      const bad = foreignFonts(theme, fonts);
      if (bad.length) throw new Error(bad[0]);
      fs.rmSync(path.join(DIR, theme.name), { recursive: true, force: true });
      for (const scheme of SCHEMES) {
        fs.mkdirSync(path.join(DIR, theme.name, scheme), { recursive: true });
        // Opaque RGB, zlib's default strategy: about half the size of
        // pngjs's RGBA default for these images, losslessly.
        for (const id of SECTIONS) {
          fs.writeFileSync(file(theme.name, scheme, id), PNG.sync.write(shots[scheme][id].png, { colorType: 2, inputHasAlpha: true, deflateLevel: 9, deflateStrategy: 0 }));
        }
      }
      manifest.themes[theme.name] = { fonts };
      console.log(`[visual] recorded ${theme.name}: ${SCHEMES.length * SECTIONS.length} snapshots`);
    }
  } finally {
    await browser.close();
  }
  const sorted = {};
  for (const k of Object.keys(manifest.themes).sort()) sorted[k] = manifest.themes[k];
  manifest.themes = sorted;
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  let bytes = 0;
  const du = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) du(p); else bytes += fs.statSync(p).size; } };
  du(DIR);
  console.log(`[visual] ${rel(DIR)}: ${(bytes / 1048576).toFixed(2)} MB`);
}

// The image on a canvas of the given size; the added area is transparent,
// so it differs from any rendered pixel.
function pad(png, width, height) {
  if (png.width === width && png.height === height) return png;
  const out = new PNG({ width, height });
  PNG.bitblt(png, out, 0, 0, png.width, png.height, 0, 0);
  return out;
}

// Which catalog items the differing pixels fall in, topmost first: when a
// change moves everything below it, the first item named is the one that
// changed.
function blame(diffPng, items) {
  const { width, height, data } = diffPng;
  const hit = new Map();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i] !== 255 || data[i + 1] !== 0 || data[i + 2] !== 0) continue; // pixelmatch's diff colour
      const item = items.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
      const name = item ? item.name : 'outside any item';
      if (!hit.has(name)) hit.set(name, { y, n: 0 });
      hit.get(name).n++;
    }
  }
  return [...hit].sort((a, b) => a[1].y - b[1].y).map(([name, h]) => `${name} (${h.n} px)`);
}

function writeOut(name, png) {
  fs.mkdirSync(OUT, { recursive: true });
  const p = path.join(OUT, name);
  fs.writeFileSync(p, PNG.sync.write(png));
  return rel(p);
}

async function run() {
  const manifest = readManifest();
  if (!manifest) return ['no visual baselines recorded: run `npm run visual:record` and commit test/fixtures/visual/'];
  const problem = platformProblem();
  if (problem) return [problem];
  const list = themes.built();
  const fixture = readFixture();
  const browser = await launchPinned();
  const version = browser.version();
  const failures = [];
  try {
    if (manifest.browser !== version) {
      return [`the visual baselines were recorded in Chromium ${manifest.browser} and this run used ${version}; pixels differ between browser builds, so nothing was compared. Run in that browser (Chrome for Testing ${manifest.browser}, via CHROME_PATH), or re-record every theme with \`npm run visual:record\` if the browser change is intended`];
    }
    if (manifest.viewport.width !== VIEWPORT.width || manifest.viewport.height !== VIEWPORT.height || manifest.sections.join() !== SECTIONS.join() || manifest.schemes.join() !== SCHEMES.join()) {
      return ['the visual baselines were recorded for a different viewport, section list or scheme list: re-record with `npm run visual:record`'];
    }
    fs.rmSync(OUT, { recursive: true, force: true });
    let compared = 0;
    for (const theme of list) {
      if (!manifest.themes[theme.name]) {
        failures.push(`${theme.name}: no baseline recorded; run \`node test/visual.js --record ${theme.name}\``);
        continue;
      }
      const { shots, fonts } = await capture(browser, theme, fixture);
      const bad = foreignFonts(theme, fonts);
      if (bad.length) {
        failures.push(...bad);
        continue;
      }
      for (const scheme of SCHEMES) {
        for (const id of SECTIONS) {
          const tag = `${theme.name} ${scheme} #${id}`;
          const stem = `${theme.name}-${scheme}-${id}`;
          const { png: actual, items } = shots[scheme][id];
          const f = file(theme.name, scheme, id);
          if (!fs.existsSync(f)) {
            failures.push(`${tag}: ${rel(f)} is missing; re-record with \`node test/visual.js --record ${theme.name}\` (actual: ${writeOut(`${stem}.actual.png`, actual)})`);
            continue;
          }
          const expected = PNG.sync.read(fs.readFileSync(f));
          compared++;
          // A size change still gets a diff, over the larger canvas, so it
          // can name where the layout first moved.
          const resized = expected.width !== actual.width || expected.height !== actual.height;
          const width = Math.max(expected.width, actual.width);
          const height = Math.max(expected.height, actual.height);
          const diff = new PNG({ width, height });
          const n = pixelmatch(pad(expected, width, height).data, pad(actual, width, height).data, diff.data, width, height, { threshold: THRESHOLD, includeAA: true });
          if (resized || n > MAX_DIFF_PIXELS) {
            const where = blame(diff, items);
            const size = resized ? `size changed ${expected.width}x${expected.height} -> ${actual.width}x${actual.height}, ` : '';
            failures.push(`${tag}: ${size}${n} pixel(s) differ, from the top in ${where.slice(0, 6).join(', ')}${where.length > 6 ? `, and ${where.length - 6} more` : ''} (actual: ${writeOut(`${stem}.actual.png`, actual)}, diff: ${writeOut(`${stem}.diff.png`, diff)}, expected: ${rel(f)})`);
          }
        }
      }
    }
    if (failures.length) {
      failures.push(`review the images in ${rel(OUT)}/; if the change is intended, re-record with \`node test/visual.js --record <theme>\` and give the reason in the commit message`);
    } else {
      console.log(`[visual] ${compared} snapshots (${list.length} themes x ${SCHEMES.length} schemes x ${SECTIONS.length} sections) match the baselines`);
    }
  } finally {
    await browser.close();
  }
  return failures;
}

module.exports = { run, record };
if (require.main === module) {
  const args = process.argv.slice(2);
  const fn = args.includes('--record') ? record(args.filter((a) => a !== '--record')).then(() => []) : run();
  fn.then((f) => { (f || []).forEach((x) => console.log('  ' + x)); process.exit((f || []).length ? 1 : 0); })
    .catch((e) => { console.error('  ' + e.message); process.exit(1); });
}
