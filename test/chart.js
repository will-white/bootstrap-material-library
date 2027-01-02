// Chart tokens: a script can read every one of them, and the palettes stay
// tellable apart.
//
// A canvas chart library needs absolute values, so .m3-chart resolves each
// token into a registered readout (--_chart-<token>, src/components/
// _chart.scss). For every built theme, in headless Chromium:
//
//   readable     every readout computes to an absolute value of its syntax --
//                a colour a canvas accepts, a length in px, a number -- on a
//                chart, a palette strip, on a surface, a forced scheme
//                and forced contrast levels, with each family modifier and
//                under overrides, with the page light, dark (by [data-theme]
//                and by preference) and asking for more contrast;
//   registered   the build-time initial values match what the light page
//                computes, and an invalid override falls back to them;
//   follows      the scheme, surfaces, contrast and overrides reach the
//                readouts, a family modifier re-points the series, the strip
//                paints from them (forced colours included), and a retheme
//                fires transitionend on a readout a script transitions,
//                which is how it notices one (docs/echarts.md);
//   gates        on the values the browser computed:
//     band         categorical lightness (OKLCH) inside the scheme's range,
//                  so no series shouts or sinks (standard contrast);
//     chroma       at least 0.1: below it a hue reads as grey (standard);
//     cvd          neighbours at least 6 apart (OKLab x100) under simulated
//                  protanopia and deuteranopia (8 is the aim, reported);
//     normal       neighbours at least 15 apart in full colour vision;
//     level        medium and high contrast never lower a series' contrast
//                  with the surface;
//     sequential   one direction, each step at least 0.06 of lightness on;
//     diverging    each arm runs one way to the middle;
//     ordinal      one direction, the faintest step 2:1 on the surface.
//
// A palette a design system publishes keeps its values where it misses a
// gate, and SOURCED below lists each miss with its source. An entry that no
// longer misses fails, so the list cannot go stale; a theme without a source
// has no entry. Series under 3:1 on the surface are reported, not failed:
// they need a direct label or a table (docs/components/chart.md).
const { launch, serve } = require('./lib/browser');
const { built, css, adapt, ROOT } = require('./lib/themes');

const SOURCED = {
  // Apple HIG, Color: the dark system colours. The rest of the set passes;
  // dark Cyan, Orange, Green and Mint are lighter than the dark band.
  apple: ['dark band 3', 'dark band 4', 'dark band 6', 'dark band 8'],
  // @carbon/charts 1.27.28 scss/_color-palette.scss, 14-colour palette, white
  // and gray-100: teal is under the chroma floor in both; red-90 and blue-80
  // are darker than the light band; cyan-40, magenta-40, red-10 (almost
  // white, so almost no chroma) and green-30 lighter than the dark one;
  // magenta-40 and red-50 sit close. Its dark diverge-1 has a white middle
  // beyond arms that run light to dark.
  carbon: [
    'light band 6', 'light band 8', 'light chroma 3',
    'dark band 2', 'dark band 4', 'dark band 6', 'dark band 7', 'dark chroma 3', 'dark chroma 6', 'dark normal 4-5',
    'dark diverging low', 'dark diverging high',
  ],
  // @fluentui/react-charts 9.3.30 utilities/colors, DataVizPalette
  // qualitative.1-8, one set for both schemes: 3 (#2aa0a4) is a hair under
  // the chroma floor, and 2-3 (magenta, teal) and 7-8 (pumpkin, green) are
  // close to a deuteranope.
  fluent: ['light chroma 3', 'light cvd 2-3', 'light cvd 7-8', 'dark chroma 3', 'dark cvd 2-3', 'dark cvd 7-8'],
};

const BAND = { light: [0.43, 0.77], dark: [0.48, 0.67] };
const CHROMA = 0.1, CVD = 6, CVD_AIM = 8, NORMAL = 15, STEP = 0.06, ORDINAL = 2;

// --- colour maths: OKLab, Machado, Oliveira and Fernandes 2009, WCAG 2 -------
const lin = (rgb) => rgb.slice(0, 3).map((v) => v / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
const L = (rgb) => oklab(lin(rgb))[0];
const C = (rgb) => Math.hypot(...oklab(lin(rgb)).slice(1));
const DEFICIENT = [
  [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]], // protanopia
  [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]], // deuteranopia
];
const seen = (rgb, M) => (M ? M.map((row) => Math.max(0, Math.min(1, row.reduce((t, k, i) => t + k * lin(rgb)[i], 0)))) : lin(rgb));
const apart = (a, b, M) => {
  const x = oklab(seen(a, M)), y = oklab(seen(b, M));
  return 100 * Math.hypot(...x.map((v, i) => v - y[i]));
};
const lum = (rgb) => { const [r, g, b] = lin(rgb); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const hex = (rgb) => '#' + rgb.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('');
const near = (a, b, tolerance = 2) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) <= tolerance) && Math.abs(a[3] - b[3]) <= tolerance / 100;
const range = (n, from = 1) => Array.from({ length: n }, (_, i) => i + from);

// --- the page ------------------------------------------------------------------
const SWATCHES = '<span class="m3-chart-palette__swatch"></span>'.repeat(8);
const page = (theme) => adapt(`<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="/theme.css"><style>
#tokens { --m3-chart-series-1: rgb(1, 2, 3); --m3-chart-categorical-2: oklch(0.6 0.2 30); --m3-chart-accent-color: rgb(200, 10, 10);
  --m3-chart-title-weight: 700; --m3-chart-gap-width: 0.25rem; }
#invalid { --m3-chart-text-color: 12px; --m3-chart-line-width: thick; --m3-chart-series-2: nonsense; }
</style></head><body>
<div class="m3-chart" id="base"></div>
<div class="m3-chart-palette" id="strip">${SWATCHES}</div>
<div class="m3-surface-inverse" id="surfaceRoot"><div class="m3-chart" id="surface"></div><i id="probe"></i></div>
<div data-theme="dark"><div class="m3-chart" id="darkInside"></div></div>
<div data-theme="light"><div class="m3-chart" id="lightInside"></div></div>
${['standard', 'medium', 'high'].map((l) => `<div data-contrast="${l}"><div class="m3-chart" id="${l}"></div></div>`).join('\n')}
<div data-contrast="high"><div data-contrast="standard"><div class="m3-chart" id="nested"></div></div></div>
<div class="m3-chart" data-contrast="high" id="own"></div>
<div id="tokens"><div class="m3-chart" id="override"></div></div>
<div id="invalid"><div class="m3-chart" id="fallback"></div></div>
<div class="m3-chart m3-chart--ordinal" id="ordinal"></div>
<div class="m3-chart m3-chart--sequential" id="sequential"></div>
<div class="m3-chart m3-chart--diverging" id="diverging"></div>
<div class="m3-chart-palette m3-chart-palette--sequential m3-chart-palette--ramp" id="ramp">${SWATCHES}</div>
</body></html>`, theme);

// Runs in the page: { host: { readout: value } }, colours as the [r, g, b,
// alpha] a canvas paints for them -- the way a script reads them -- or null
// when the canvas does not take the value.
function read({ readouts, accent }) {
  document.getElementById('probe').style.color = `var(${accent})`;
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const paint = (value) => {
    ctx.fillStyle = '#010203';
    ctx.fillStyle = value;
    const first = ctx.fillStyle;
    ctx.fillStyle = '#040506';
    ctx.fillStyle = value;
    if (!value || ctx.fillStyle !== first) return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], Math.round((d[3] / 255) * 100) / 100];
  };
  const hosts = {};
  for (const el of document.querySelectorAll('[id]')) {
    if (!/-chart(-palette)?( |$)/.test(el.className)) continue;
    const cs = getComputedStyle(el);
    hosts[el.id] = { font: cs.fontFamily, raw: {}, height: el.getBoundingClientRect().height };
    for (const [name, syntax] of readouts) {
      const raw = cs.getPropertyValue(`--_chart-${name}`).trim();
      hosts[el.id].raw[name] = raw;
      hosts[el.id][name] = syntax === '<color>' ? paint(raw) : raw;
    }
  }
  const swatches = (id) => [...document.querySelectorAll(`#${id} > *`)].map((el) => paint(getComputedStyle(el).backgroundColor));
  return {
    hosts,
    strip: swatches('strip'),
    ramp: swatches('ramp'),
    // Resolved on a property: a role itself computes to its light-dark() text.
    surfaceAccent: paint(getComputedStyle(document.getElementById('probe')).color),
  };
}

async function snapshots(browser, theme, readouts) {
  const server = await serve(ROOT, { '/theme.css': css(theme), '/chart.html': page(theme) });
  try {
    const tab = await browser.newPage({ viewport: { width: 1000, height: 900 } });
    const args = { readouts, accent: theme.material ? '--md-sys-color-primary' : `--${theme.prefix}-color-accent` };
    const shots = {};
    const at = async (name, media, scheme) => {
      await tab.emulateMedia({ colorScheme: 'light', contrast: 'no-preference', forcedColors: 'none', ...media });
      await tab.evaluate((s) => (s ? document.documentElement.setAttribute('data-theme', s) : document.documentElement.removeAttribute('data-theme')), scheme);
      shots[name] = await tab.evaluate(read, args);
    };
    await tab.goto(`http://127.0.0.1:${server.port}/chart.html`);
    await at('light', {});
    await at('dark', {}, 'dark');
    await at('dark preference', { colorScheme: 'dark' });
    await at('more contrast', { contrast: 'more' });
    await at('more contrast, dark', { colorScheme: 'dark', contrast: 'more' });
    await at('forced colours', { forcedColors: 'active' });
    await at('light again', {});
    shots.event = await tab.evaluate(() => new Promise((resolve) => {
      const host = document.getElementById('base');
      host.style.transition = '--_chart-text-color 1ms linear';
      host.addEventListener('transitionend', (e) => resolve(e.propertyName), { once: true });
      setTimeout(() => resolve('none'), 3000);
      getComputedStyle(host).getPropertyValue('--_chart-text-color');
      document.documentElement.setAttribute('data-theme', 'dark');
    }));
    await tab.close();
    return shots;
  } finally {
    server.close();
  }
}

// --- the checks ------------------------------------------------------------------
function readable(shots, readouts, fail) {
  for (const [state, shot] of Object.entries(shots)) {
    if (!shot.hosts) continue;
    for (const [id, host] of Object.entries(shot.hosts)) {
      if (!host.font) fail(`${state} #${id} has no font family`);
      for (const [name, syntax] of readouts) {
        const raw = host.raw[name];
        const ok = syntax === '<color>' ? host[name] !== null && !/\b(var|light-dark|color-mix)\(/.test(raw)
          : syntax === '<length>' ? /^[\d.]+px$/.test(raw)
            : /^[\d.]+$/.test(raw);
        if (!ok) fail(`${state} #${id} --_chart-${name} is not an absolute ${syntax}: "${raw}"`);
      }
    }
  }
}

function follows(theme, shots, initial, readouts, fail) {
  const { hosts } = shots.light;
  const dark = shots.dark.hosts;
  const same = (a, b, names, what) => {
    for (const name of names) {
      const equal = Array.isArray(a[name]) ? near(a[name], b[name]) : a[name] === b[name];
      if (!equal) fail(`${what}: ${name} is ${a.raw[name]}, not ${b.raw[name]}`);
    }
  };
  const all = readouts.map(([name]) => name);
  const colours = readouts.filter(([, syntax]) => syntax === '<color>').map(([name]) => name);
  const categorical = range(8).map((n) => `categorical-${n}`);
  const series = range(8).map((n) => `series-${n}`);

  for (const [name, syntax] of readouts) {
    const value = hosts.base.raw[name];
    if (syntax === '<color>') {
      const at = initial.get(name);
      const rgba = [1, 3, 5, 7].map((i) => (i < 7 ? parseInt(at.slice(i, i + 2), 16) : at.length > 7 ? parseInt(at.slice(7), 16) / 255 : 1));
      // Within 3 as painted, so weighed by alpha: the canvas stores 8-bit
      // premultiplied channels, and a palette derived at build time rounds
      // once more than the browser's.
      const painted = hosts.base[name];
      const off = Math.max(...range(3, 0).map((i) => Math.abs(painted[i] - rgba[i]) * rgba[3]), Math.abs(painted[3] - rgba[3]) * 100);
      if (off > 3) fail(`--_chart-${name} is registered with ${at}, and computes to ${hex(painted)} at ${painted[3]} on the light page`);
    } else if (value !== initial.get(name)) fail(`--_chart-${name} is registered with ${initial.get(name)}, and computes to ${value}`);
  }

  same(shots['dark preference'].hosts.base, dark.base, all, 'dark by preference and by [data-theme]');
  same(hosts.darkInside, dark.base, all, 'a dark subtree of a light page');
  same(dark.lightInside, hosts.base, all, 'a light subtree of a dark page');
  same(shots['light again'].hosts.base, hosts.base, all, 'back to light');
  same(shots['more contrast'].hosts.base, hosts.high, categorical, 'prefers-contrast: more and [data-contrast="high"]');
  same(shots['more contrast, dark'].hosts.base, dark.high, categorical, 'the same, dark');
  same(shots['more contrast'].hosts.standard, hosts.base, categorical, '[data-contrast="standard"] under prefers-contrast: more');
  same(hosts.standard, hosts.base, all, '[data-contrast="standard"]');
  same(hosts.nested, hosts.base, all, 'standard contrast inside high');
  same(hosts.own, hosts.high, all, '[data-contrast] on the chart itself');
  if (near(hosts.base['text-color'], dark.base['text-color'])) fail('the text colour does not change with the scheme');

  same(hosts.surface, hosts.base, categorical, 'a surface re-coloured the categorical palette, which is identity');
  if (near(hosts.surface['text-color'], hosts.base['text-color'])) fail('an inverse surface does not reach the text colour');
  if (!near(hosts.surface['accent-color'], shots.light.surfaceAccent)) fail('a surface\'s accent does not reach the chart\'s');

  const o = hosts.override;
  if (!near(o['series-1'], [1, 2, 3, 1])) fail(`series-1 override computes to ${o.raw['series-1']}`);
  if (near(o['series-2'], hosts.base['series-2'])) fail('a categorical override does not reach the series');
  if (!near(o['accent-color'], [200, 10, 10, 1])) fail(`accent override computes to ${o.raw['accent-color']}`);
  // A theme whose system publishes the ramp's own steps states them.
  const stated = theme.name === 'carbon';
  if (near(o['sequential-4'], hosts.base['sequential-4']) !== stated) fail(`the accent override ${stated ? 'moves' : 'does not move'} the sequential steps`);
  if (o['title-weight'] !== '700' || o['gap-width'] !== '4px') fail(`overrides compute to weight ${o['title-weight']}, gap ${o['gap-width']}`);

  for (const name of ['text-color', 'series-2']) {
    if (hex(hosts.fallback[name]) !== initial.get(name)) fail(`an invalid ${name} computes to ${hosts.fallback.raw[name]}, not the registered ${initial.get(name)}`);
  }
  if (hosts.fallback['line-width'] !== initial.get('line-width')) fail(`an invalid line-width computes to ${hosts.fallback['line-width']}`);

  const slots = (id, names) => names.forEach((name, i) => {
    if (!near(hosts[id][`series-${i + 1}`], hosts[id][name])) fail(`#${id} series ${i + 1} is not ${name}`);
  });
  slots('base', categorical);
  slots('sequential', [...range(7), 7].map((n) => `sequential-${n}`));
  slots('diverging', [...range(7), 7].map((n) => `diverging-${n}`));
  slots('ordinal', [...range(6), 6, 6].map((n) => `series-${n}`));
  if (!near(hosts.ordinal['series-6'], hosts.base['accent-color'])) fail('the last ordinal step is not the accent');

  for (const state of ['light', 'dark', 'forced colours']) {
    for (const id of ['strip', 'ramp']) {
      series.forEach((name, i) => {
        if (!near(shots[state][id][i], shots[state].hosts[id][name])) fail(`${state}: swatch ${i + 1} of the ${id} is not painted ${name}`);
      });
    }
  }
  if (hosts.base.height < 100) fail(`the chart is ${hosts.base.height}px tall: a canvas needs a sized box`);
  if (shots.event !== '--_chart-text-color') fail(`a scheme change fires no transitionend on a transitioned readout (${shots.event})`);
}

// Every miss as "<state> <gate> <where>", with its measure.
function gates(shots) {
  const misses = new Map();
  const notes = [];
  const miss = (key, detail) => misses.set(key, detail);
  for (const scheme of ['light', 'dark']) {
    const { hosts } = shots[scheme];
    const colours = (id, family, n) => range(n).map((k) => hosts[id][`${family}-${k}`]);
    const surface = hosts.base['gap-color'];
    const standard = colours('base', 'categorical', 8);
    let worst = 99;
    for (const level of ['standard', 'medium', 'high']) {
      const at = level === 'standard' ? scheme : `${scheme} ${level}`;
      const set = colours(level, 'categorical', 8);
      if (level !== 'standard' && set.every((c, i) => near(c, standard[i], 0))) continue; // no variant
      set.forEach((c, i) => {
        if (level === 'standard') {
          const [low, high] = BAND[scheme];
          if (L(c) < low || L(c) > high) miss(`${at} band ${i + 1}`, `${hex(c)} lightness ${L(c).toFixed(3)}, outside ${low}-${high}`);
          if (C(c) < CHROMA) miss(`${at} chroma ${i + 1}`, `${hex(c)} chroma ${C(c).toFixed(4)}, under ${CHROMA}`);
        } else if (contrast(c, surface) < contrast(standard[i], surface)) {
          miss(`${at} level ${i + 1}`, `${hex(c)} is ${contrast(c, surface).toFixed(2)}:1 on the surface, less than standard's ${hex(standard[i])}`);
        }
        const next = set[i + 1];
        if (!next) return;
        const cvd = Math.min(...DEFICIENT.map((M) => apart(c, next, M)));
        worst = Math.min(worst, cvd);
        if (cvd < CVD) miss(`${at} cvd ${i + 1}-${i + 2}`, `${hex(c)} and ${hex(next)} are ${cvd.toFixed(1)} apart, under ${CVD}`);
        if (apart(c, next) < NORMAL) miss(`${at} normal ${i + 1}-${i + 2}`, `${hex(c)} and ${hex(next)} are ${apart(c, next).toFixed(1)} apart, under ${NORMAL}`);
      });
    }
    const faint = standard.map((c, i) => [i + 1, contrast(c, surface)]).filter(([, r]) => r < 3);
    notes.push(`${scheme} worst colour-vision step ${worst.toFixed(1)}${worst < CVD_AIM ? ` (aim ${CVD_AIM})` : ''}${faint.length ? `, under 3:1: ${faint.map(([n, r]) => `${n} (${r.toFixed(1)})`).join(' ')}` : ''}`);

    // Steps along one direction: the sign the whole run has.
    const steps = (set, least) => {
      const d = set.slice(1).map((c, i) => L(c) - L(set[i]));
      const sign = Math.sign(L(set[set.length - 1]) - L(set[0]));
      return d.map((v, i) => (v * sign < least ? i + 1 : 0)).filter(Boolean).map((i) => `${hex(set[i - 1])} to ${hex(set[i])} is ${(d[i - 1] * sign).toFixed(3)}`);
    };
    const arm = (key, set, least) => { const bad = steps(set, least); if (bad.length) miss(`${scheme} ${key}`, `${bad.join(', ')} of lightness, under ${least}`); };
    const diverging = colours('base', 'diverging', 7);
    const ordinal = colours('ordinal', 'series', 6);
    arm('sequential', colours('base', 'sequential', 7), STEP);
    arm('diverging low', diverging.slice(0, 4), 0.01);
    arm('diverging high', diverging.slice(3), 0.01);
    arm('ordinal', ordinal, 0.01);
    if (contrast(ordinal[0], surface) < ORDINAL) miss(`${scheme} ordinal faintest`, `${hex(ordinal[0])} is ${contrast(ordinal[0], surface).toFixed(2)}:1 on the surface, under ${ORDINAL}:1`);
  }
  return { misses, notes };
}

async function run() {
  const failures = [];
  const browser = await launch();
  try {
    for (const theme of built()) {
      const fail = (message) => failures.push(`${theme.name}: ${message}`);
      const registered = [...css(theme).matchAll(/@property --_chart-([a-z0-9-]+) \{\s*syntax: "([^"]+)";\s*inherits: true;\s*initial-value: ([^;]+);/g)];
      const readouts = registered.map((m) => [m[1], m[2]]);
      const initial = new Map(registered.map((m) => [m[1], m[3]]));
      // Every declared readout is registered: an unregistered one computes
      // to text, var() resolved but light-dark() and color-mix() not.
      const declared = new Set([...css(theme).matchAll(/--_chart-([a-z0-9-]+):/g)].map((m) => m[1]).filter((n) => !/^slot-|-default$/.test(n)));
      for (const name of declared) if (!initial.has(name)) fail(`--_chart-${name} is not registered`);
      if (!declared.size || declared.size !== readouts.length) { fail(`${readouts.length} readouts registered, ${declared.size} declared`); continue; }

      const shots = await snapshots(browser, theme, readouts);
      const before = failures.length;
      readable(shots, readouts, fail);
      if (failures.length > before) continue; // the rest compares values
      follows(theme, shots, initial, readouts, fail);
      const { misses, notes } = gates(shots);
      const allowed = new Set(SOURCED[theme.name] || []);
      for (const [key, detail] of misses) if (!allowed.has(key)) fail(`${key}: ${detail}`);
      for (const key of allowed) if (!misses.has(key)) fail(`SOURCED lists "${key}", which passes now: remove the entry`);
      console.log(`[chart] ${theme.name}: ${readouts.length} readouts; ${notes.join('; ')}${allowed.size ? `; ${allowed.size} sourced misses` : ''}`);
    }
  } finally {
    await browser.close();
  }
  console.log(`[chart] ${failures.length ? `${failures.length} failures` : 'ok'}`);
  for (const f of failures) console.log(`  ${f}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { if (f.length) process.exit(1); });
