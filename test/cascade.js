// Token cascade: re-pointing an upstream tier on any ancestor reaches the
// components below it, and an override of a component token on any ancestor
// still wins.
//
// A component token's default is emitted as the fallback of the var() that
// reads it, never as a :root declaration. CSS substitutes a var() where the
// declaration it sits in applies, so a :root declaration froze the whole
// chain at :root: a surface re-pointed --md-sys-color-primary and the button
// token that read it did not move. These are the cases that regressed.
//
// It runs against every built theme. Each theme names the same roles in its
// own vocabulary: Material speaks M3 (--md-sys-color-primary), the others
// the neutral roles (--ui-color-accent).
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const { BUILDS, built, css, adapt, ROOT } = require('./lib/themes');
const { fixtures } = require('./lib/native');

const ICON = '<span class="m3-icon">home</span>';

// role -> the variable a theme reads it from, and the radius role its
// default button shape uses.
function names(theme) {
  if (theme.material) {
    return { accent: '--md-sys-color-primary', surfaceLow: '--md-sys-color-surface-container-low', shape: '--md-sys-shape-corner-full', space: '--m3-sys-space-4' };
  }
  const p = theme.prefix;
  // The spacing global the theme's button padding falls back to (Bootstrap's
  // .75rem is space-3; most themes use space-4).
  const sp = new RegExp(`--${p}-btn-padding-inline, var\\((--${p}-space-[0-9])\\)`).exec(css(theme));
  return { accent: `--${p}-color-accent`, surfaceLow: `--${p}-color-surface-low`, shape: `--${p}-radius-md`, space: sp ? sp[1] : `--${p}-space-4` };
}

const page = (theme) => {
  const n = names(theme);
  return adapt(`<!doctype html><html><head><style>@import url("/theme.css");</style>
<style>
  /* upstream tiers re-pointed on a plain ancestor, no library class involved */
  #role { ${n.accent}: rgb(20, 30, 40); }
  #surface { ${n.surfaceLow}: rgb(21, 31, 41); }
  #shape { ${n.shape}: 7px; }
  #space { ${n.space}: 33px; }
  /* the component token itself, which must keep beating the tiers above it */
  #token { --m3-btn-container-color: rgb(22, 32, 42); }
  #both { ${n.accent}: rgb(1, 2, 3); --m3-btn-container-color: rgb(23, 33, 43); }
</style></head><body>
<button class="m3-btn m3-btn--filled" id="base">A</button>
<div id="role"><button class="m3-btn m3-btn--filled" id="roleBtn">A</button></div>
<div id="surface"><div class="m3-card" id="surfaceCard">c</div></div>
<div id="shape"><button class="m3-btn m3-btn--filled" id="shapeBtn">A</button></div>
<div id="space"><button class="m3-btn m3-btn--filled" id="spaceBtn">A</button></div>
<div id="token"><button class="m3-btn m3-btn--filled" id="tokenBtn">A</button></div>
<div id="both"><button class="m3-btn m3-btn--filled" id="bothBtn">A</button></div>

<!-- the shipped surface classes, which is where this was first noticed -->
<div class="m3-surface-inverse" id="surface">
  <button class="m3-btn m3-btn--filled" id="surfaceBtn">A</button>
  <div class="m3-card" id="surfaceCard">c</div>
  <span class="m3-chip m3-chip--assist" id="surfaceChip">c</span>
</div>
<button class="m3-btn m3-btn--filled" id="outsideBtn">A</button>

<!-- a forced contrast subtree re-points the same roles -->
<div data-contrast="high" id="hc"><button class="m3-btn m3-btn--filled" id="hcBtn">A</button></div>

<!-- a forced scheme on a component's own root, and on its parent -->
<div data-theme="dark"><div class="m3-card" id="schemeIn">c</div></div>
<div class="m3-card" data-theme="dark" id="schemeOwn">c</div>
${ICON}
</body></html>`, theme);
};

async function run() {
  const failures = [];
  for (const theme of BUILDS.flatMap((b) => built(b))) {
    const f = [...(await runTheme(theme)), ...(await schemeSubtrees(theme))];
    failures.push(...f.map((x) => `${theme.label}: ${x}`));
  }
  return failures;
}

// --- a forced scheme on a subtree --------------------------------------------
//
// [data-theme="light" | "dark"] and Bootstrap's [data-bs-theme] work on any
// element: everything inside one must paint exactly as it does when the page
// itself is in that scheme. Two ways this broke while the root path stayed
// correct: a role registered as <color> resolves its light-dark() where it
// is declared, so a :root-only declaration reached the subtree already
// resolved to the page's scheme (Material); and colour, accent-color and the
// page background are set on the root and inherited as resolved colours, so
// plain text kept the page's scheme on the subtree's surface (every theme).
//
// The one-of-everything fixture renders four ways and every element is
// compared with the page whose own scheme matches: a light page with a dark
// #sink (both attributes), and a dark page with a light one. The scoped
// element itself must take the colour, accent and background the page's
// root gives the body.
const SCHEME_PROPS = [
  'color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'outline-color', 'box-shadow', 'text-decoration-color', 'caret-color', 'accent-color', 'fill', 'stroke',
];

function schemeSnapshot(PROPS) {
  const read = (el, pseudo) => {
    const cs = getComputedStyle(el, pseudo);
    return PROPS.map((p) => cs.getPropertyValue(p));
  };
  const rows = [];
  const sink = document.getElementById('sink');
  let i = 0;
  for (const el of sink.querySelectorAll('*')) {
    const key = `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''}#${i++}`;
    rows.push([key, read(el, null)]);
    for (const ps of ['::before', '::after']) {
      if (getComputedStyle(el, ps).content !== 'none') rows.push([key + ps, read(el, ps)]);
    }
  }
  const body = getComputedStyle(document.body);
  const own = getComputedStyle(sink);
  return {
    rows,
    page: { color: body.color, accent: getComputedStyle(document.documentElement).accentColor, background: body.backgroundColor },
    scope: { color: own.color, accent: own.accentColor, background: own.backgroundColor },
  };
}

async function schemeSubtrees(theme) {
  const browser = await launch();
  const fixture = (await fixtures(browser))[theme.build];
  const html = (attr) => adapt(fixture, theme)
    .replace('<!--HEAD-->', '<style>@import url("/theme.css");</style>')
    .replace('<div id="sink">', `<div id="sink"${attr ? ' ' + attr : ''}>`);
  const cases = [
    { name: 'light page, [data-theme="dark"] subtree', os: 'light', attr: 'data-theme="dark"', like: 'dark' },
    { name: 'light page, [data-bs-theme="dark"] subtree', os: 'light', attr: 'data-bs-theme="dark"', like: 'dark' },
    { name: 'dark page, [data-theme="light"] subtree', os: 'dark', attr: 'data-theme="light"', like: 'light' },
    { name: 'dark page, [data-bs-theme="light"] subtree', os: 'dark', attr: 'data-bs-theme="light"', like: 'light' },
    // The OS asking for more contrast reaches into a forced scheme too.
    { name: 'light page at prefers-contrast: more, [data-theme="dark"] subtree', os: 'light', contrast: 'more', attr: 'data-theme="dark"', like: 'dark-more' },
    // Bootstrap's attribute is the Bootstrap layer's alone.
  ].filter((c) => theme.build === 'bootstrap' || !/data-bs-/.test(c.attr));
  const memory = { '/theme.css': css(theme), '/plain.html': html('') };
  cases.forEach((c, i) => { memory[`/case${i}.html`] = html(c.attr); });
  const server = await serve(ROOT, memory);
  const shots = {};
  const snap = async (file, colorScheme, contrast = 'no-preference') => {
    const tab = await browser.newPage({ viewport: { width: 1280, height: 900 }, colorScheme, contrast, reducedMotion: 'reduce' });
    await tab.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
    await tab.goto(`http://127.0.0.1:${server.port}${file}`, { waitUntil: 'load' });
    await settle(tab);
    const s = await tab.evaluate(schemeSnapshot, SCHEME_PROPS);
    await tab.close();
    return s;
  };
  try {
    shots.light = await snap('/plain.html', 'light');
    shots.dark = await snap('/plain.html', 'dark');
    shots['dark-more'] = await snap('/plain.html', 'dark', 'more');
    for (let i = 0; i < cases.length; i++) cases[i].shot = await snap(`/case${i}.html`, cases[i].os, cases[i].contrast);
  } finally {
    await browser.close();
    server.close();
  }

  const failures = [];
  for (const c of cases) {
    const ref = shots[c.like];
    const like = c.like.replace('-more', ' (more contrast)');
    const got = c.shot;
    const diffs = [];
    if (got.scope.color !== ref.page.color) diffs.push(`the subtree's own color: ${got.scope.color}, the ${like} page's ${ref.page.color}`);
    if (got.scope.accent !== ref.page.accent) diffs.push(`the subtree's own accent-color: ${got.scope.accent}, the ${like} page's ${ref.page.accent}`);
    if (got.scope.background !== ref.page.background) diffs.push(`the subtree's own background: ${got.scope.background}, the ${like} page's ${ref.page.background}`);
    const want = new Map(ref.rows);
    for (const [key, values] of got.rows) {
      const w = want.get(key);
      if (!w) { diffs.push(`${key}: not in the ${like} page`); continue; }
      SCHEME_PROPS.forEach((p, i) => {
        if (values[i] !== w[i]) diffs.push(`${key} ${p}: ${values[i].slice(0, 80)}, the ${like} page's ${w[i].slice(0, 80)}`);
      });
    }
    if (diffs.length) {
      failures.push(`${c.name}: ${diffs.length} value(s) differ from the ${like} page`);
      for (const d of diffs.slice(0, 8)) failures.push(`    ${d}`);
      if (diffs.length > 8) failures.push(`    ... and ${diffs.length - 8} more`);
    }
  }
  if (!failures.length) {
    console.log(`[cascade ${theme.label}] [data-theme]${theme.build === 'bootstrap' ? ' and [data-bs-theme]' : ''} on a subtree paint ${shots.light.rows.length} fixture elements as the page in that scheme does, both ways: ok`);
  }
  return failures;
}

async function runTheme(theme) {
  const n = names(theme);
  const sheet = css(theme);
  const has = (cls) => sheet.includes(`.${theme.prefix}-${cls}`);
  const server = await serve(ROOT, {
    '/theme.css': sheet,
    '/cascade.html': page(theme),
  });
  const browser = await launch();
  let r;
  try {
    const tab = await browser.newPage({ viewport: { width: 1000, height: 900 }, reducedMotion: 'reduce' });
    await tab.goto(`http://127.0.0.1:${server.port}/cascade.html`);
    await settle(tab);
    r = await tab.evaluate((accent) => {
      const cs = (id) => getComputedStyle(document.getElementById(id));
      const px = (v) => Math.round(parseFloat(v) * 100) / 100;
      return {
        base: cs('base').backgroundColor,
        role: cs('roleBtn').backgroundColor,
        surface: cs('surfaceCard').backgroundColor,
        shape: px(cs('shapeBtn').borderTopLeftRadius),
        space: px(cs('spaceBtn').paddingLeft),
        token: cs('tokenBtn').backgroundColor,
        both: cs('bothBtn').backgroundColor,
        surfaceBtn: cs('surfaceBtn').backgroundColor,
        surfaceCard: cs('surfaceCard').backgroundColor,
        surfaceChip: cs('surfaceChip').color,
        outside: cs('outsideBtn').backgroundColor,
        surfaceRole: cs('surfaceBtn').getPropertyValue(accent).trim(),
        hc: cs('hcBtn').backgroundColor,
        schemeIn: `${cs('schemeIn').backgroundColor} ${cs('schemeIn').color}`,
        schemeOwn: `${cs('schemeOwn').backgroundColor} ${cs('schemeOwn').color}`,
      };
    }, n.accent);
    await tab.close();
  } finally {
    await browser.close();
    server.close();
  }

  const failures = [];
  const expect = (ok, msg) => { if (!ok) failures.push(msg); };
  // State layers go through color-mix(in srgb, ...), so Chromium reports
  // color(srgb r g b) rather than rgb(); compare in one space.
  const rgb = (v) => {
    const c = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/.exec(v);
    if (c) return `rgb(${c.slice(1, 4).map((n) => Math.round(parseFloat(n) * 255)).join(', ')})`;
    return v;
  };

  // An upstream tier re-pointed on a plain ancestor reaches the component.
  expect(rgb(r.role) === 'rgb(20, 30, 40)', `system role re-pointed on an ancestor: button is ${rgb(r.role)}, expected rgb(20, 30, 40)`);
  if (has('card')) expect(rgb(r.surface) === 'rgb(21, 31, 41)', `surface role re-pointed on an ancestor: card is ${rgb(r.surface)}, expected rgb(21, 31, 41)`);
  // corner-full is resolved against half the height for the morph, so a 7px
  // full corner is what the button takes.
  expect(r.shape === 7, `shape role re-pointed on an ancestor: radius is ${r.shape}, expected 7`);
  expect(r.space === 33, `library global re-pointed on an ancestor: padding is ${r.space}, expected 33`);

  // The component token still wins, on its own and over a re-pointed role.
  expect(rgb(r.token) === 'rgb(22, 32, 42)', `component token override: button is ${rgb(r.token)}, expected rgb(22, 32, 42)`);
  expect(rgb(r.both) === 'rgb(23, 33, 43)', `component token must beat a re-pointed role: button is ${rgb(r.both)}, expected rgb(23, 33, 43)`);

  // The surface classes re-tint components, not just inherited text.
  expect(r.surfaceRole !== '', `surface should re-point ${n.accent}`);
  expect(r.surfaceBtn !== r.outside, `surface button ${r.surfaceBtn} should differ from the same button outside (${r.outside})`);
  if (has('card')) expect(r.surfaceCard !== r.base, `surface card ${r.surfaceCard} should take the surface`);

  // A forced high-contrast subtree moves the same roles.
  expect(r.hc !== r.base, `high-contrast subtree button ${r.hc} should differ from the standard one (${r.base})`);

  // Component chrome owns its box with color-scheme: inherit; a forced
  // scheme on the component's own root must still win over that.
  if (has('card')) expect(r.schemeOwn === r.schemeIn, `[data-theme="dark"] on a card's own root paints ${r.schemeOwn}, inside a dark parent ${r.schemeIn}`);

  if (!failures.length) {
    console.log(`[cascade ${theme.label}] roles, surfaces, shape and globals re-pointed on an ancestor reach components; component tokens still win; surfaces and forced contrast re-tint: ok`);
  }
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.log('  ' + x)); process.exit(f.length ? 1 : 0); });
