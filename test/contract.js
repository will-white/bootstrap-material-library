// The Bootstrap 5.3 contract, read from the installed bootstrap package, so
// nothing depends on a fixture remembering to use a class:
//
//   names     every class and every --bs-* property stock bootstrap.css
//             uses is known to every built theme
//   layout    every single-class rule of stock's utilities, helpers and grid
//             (bootstrap-utilities.css, bootstrap-grid.css), at a width in
//             each breakpoint tier: an element with that class computes, for
//             exactly the properties stock declares there, what it computes
//             under stock. The Bootstrap theme is held to every property;
//             Material, which has its own colours, type, corners and
//             shadows, to the rest.
//   reboot    an element that carries a class still gets stock's reboot: the
//             box of each tag, a heading's size, and the look of the tags stock
//             paints from its variables (docs/bootstrap-interop.md)
//             without a class, the box, but for the values DIFFERS lists
//   triplets  each --bs-*-rgb is the colour its name says, in the light
//             scheme, and in the dark one for those stock restates there
//   links     a link and an underlined nav's link, at rest, hovered with a
//             real pointer and focused: a link takes the page's link
//             variables as under stock, and the nav's underline is drawn, in
//             its text's colour, when stock's is
//   colours   Bootstrap's named colours (--bs-blue, --bs-gray-100, ...) hold
//             stock's values in every built theme, light and dark
//   statuses  what stock paints from a status's variables (.alert-danger's
//             border is --bs-danger-border-subtle, .btn-outline-danger's is
//             --bs-danger), each theme paints from its own of the same name,
//             or as PAINTED_OTHERWISE says;
//             a disabled list item is faded whatever its status
//
// Known differences are in test/ledger/contract.json (test/lib/ledger.js).
const fs = require('fs');
const path = require('path');
const { launch } = require('./lib/browser');
const themes = require('./lib/themes');
const ledger = require('./lib/ledger');

const BOOTSTRAP = path.join(path.dirname(require.resolve('bootstrap/package.json')), 'dist/css');
const stock = (f) => fs.readFileSync(path.join(BOOTSTRAP, f), 'utf8');
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, 'url()');
const classesIn = (css) => new Set([...strip(css).matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]));
const propsIn = (css) => new Set([...strip(css).matchAll(/--bs-[\w-]+/g)].map((m) => m[0]));

// One width inside each tier of $grid-breakpoints (0/576/768/992/1200/1400).
const WIDTHS = [400, 600, 800, 1000, 1300, 1500];
// What a theme that is not Bootstrap draws its own way.
const LOOK = /color|^font|^line-height|^letter-spacing|shadow|radius|^background|^outline|^text-decoration/;
const LAYOUT_THEMES = new Set(['material', 'bootstrap']);

// In the page: { "class|child?|property": value } for every rule that is
// one class (or one class > *), as listed by `wanted`.
function measure(wanted) {
  const host = document.createElement('div');
  host.style.cssText = 'position:relative;width:360px;height:200px;font:16px/24px sans-serif;display:block';
  document.body.replaceChildren(host);
  const made = wanted.map(([cls, child]) => {
    const el = document.createElement('div');
    el.className = cls;
    const kid = document.createElement('div');
    el.append(kid);
    host.append(el);
    return child ? kid : el;
  });
  // transform and the translate property do the same thing: compare how far
  // the box moves.
  const moved = (el) => {
    const a = el.getBoundingClientRect();
    const was = el.style.cssText;
    el.style.cssText += ';transform:none!important;translate:none!important;rotate:none!important;scale:none!important';
    const b = el.getBoundingClientRect();
    el.style.cssText = was;
    return `moves ${a.left - b.left}px ${a.top - b.top}px`;
  };
  const out = {};
  wanted.forEach(([cls, child, props], i) => {
    const cs = getComputedStyle(made[i]);
    for (const p of props) out[`${cls}${child ? ' > *' : ''}|${p}`] = p === 'transform' ? moved(made[i]) : cs.getPropertyValue(p);
  });
  // Gutters are custom properties: compare the length they resolve to.
  for (const [cls, , , gutters] of wanted) {
    for (const g of gutters || []) {
      const el = document.createElement('div');
      el.className = cls;
      el.innerHTML = `<i style="display:block;width:var(${g})"></i>`;
      host.append(el);
      out[`${cls}|${g}`] = getComputedStyle(el.firstChild).width;
    }
  }
  return out;
}

// In the stock page: every rule that applies to one class at this width.
function collect() {
  const wanted = new Map();
  const visit = (rules) => {
    for (const r of rules) {
      if (r.media) {
        if (matchMedia(r.media.mediaText).matches) visit(r.cssRules);
        continue;
      }
      for (const sel of (r.selectorText || '').split(/,\s*/)) {
        const m = /^\.([\w-]+)(\s*>\s*\*)?$/.exec(sel);
        if (!m) continue;
        const key = `${m[1]}|${m[2] ? 1 : ''}`;
        if (!wanted.has(key)) wanted.set(key, [m[1], !!m[2], new Set(), new Set()]);
        const w = wanted.get(key);
        for (const p of r.style) {
          if (!p.startsWith('--')) w[2].add(p);
          else if (/^--bs-gutter-/.test(p)) w[3].add(p);
        }
      }
    }
  };
  for (const s of document.styleSheets) visit(s.cssRules);
  return [...wanted.values()].map(([c, k, p, g]) => [c, k, [...p], [...g]]);
}

// Colours to sRGB bytes, lengths to 0.1px, zero percent to zero, and logical
// text-align to physical (the page is ltr), so notation never differs.
function normal(v) {
  const colour = (r, g, b, a) => `rgba(${[r, g, b].map((n) => Math.round(Math.min(255, Math.max(0, n)))).join()},${Math.round((a ?? 1) * 100) / 100})`;
  return v
    .replace(/^start$/, 'left')
    .replace(/^end$/, 'right')
    .replace(/(^|\s)0%/g, '$10px')
    // A pill is any radius past half the box.
    .replace(/^(800|9999)px$/, 'pill')
    .replace(/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/g, (_, r, g, b, a) => colour(r * 255, g * 255, b * 255, a))
    .replace(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/g, (_, r, g, b, a) => colour(+r, +g, +b, a))
    .replace(/rgba\(\d+,\d+,\d+,0\)/g, 'transparent')
    .replace(/-?\d+\.\d+px/g, (n) => `${Math.round(parseFloat(n) * 10) / 10}px`);
}

async function layout(browser, theme, findings) {
  const prefix = theme.name;
  const head = '<!doctype html><html><head><style>*{transition:none!important}</style>';
  const open = async (css) => {
    const page = await browser.newPage({ viewport: { width: WIDTHS[0], height: 800 }, reducedMotion: 'reduce' });
    await page.setContent(`${head}<style>${css}</style></head><body></body></html>`);
    return page;
  };
  // Full stock for the values (its variables and reboot); the utilities and
  // grid files name the rules.
  const [names, reference, ours] = await Promise.all([
    open(`${stock('bootstrap-grid.css')}\n${stock('bootstrap-utilities.css')}`), open(stock('bootstrap.css')), open(themes.css(theme)),
  ]);
  let checked = 0;
  const bad = new Map();
  for (const width of WIDTHS) {
    for (const p of [names, reference, ours]) await p.setViewportSize({ width, height: 800 });
    const wanted = await names.evaluate(collect);
    const [a, b] = await Promise.all([reference.evaluate(measure, wanted), ours.evaluate(measure, wanted)]);
    for (const [key, value] of Object.entries(a)) {
      const [cls, prop] = key.split('|');
      if (theme.name !== 'bootstrap' && LOOK.test(prop)) continue;
      checked++;
      if (normal(value) === normal(b[key])) continue;
      const id = `${prefix} .${cls}`;
      if (!bad.has(id)) bad.set(id, []);
      bad.get(id).push(`${prop} ${normal(b[key])}, stock ${normal(value)} at ${width}px`);
    }
  }
  await Promise.all([names, reference, ours].map((p) => p.close()));
  for (const [id, list] of bad) findings.set(id, list.join('; '));
  return checked;
}

// The tags of stock's reboot that a page styles by class ("kbd kbd": one in
// another), and what of them the library is held to: the box. Type is the
// theme's, except a heading's, which is Bootstrap's scale, and what stock
// takes from a variable or sizes in em.
const TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'dl', 'dd', 'blockquote', 'figure', 'pre', 'address', 'hr', 'img', 'svg', 'label', 'textarea', 'fieldset', 'legend', 'kbd', 'kbd kbd', 'table', 'caption', 'mark', 'th'];
const BOX = /^(margin|padding|border-.*-(width|style)$|border-collapse|caption-side|float|overflow|min-width|width|display|resize|vertical-align|font-style)/;
const HEADING = /^(font-size|font-weight|line-height)$/;
const PAINTED = {
  kbd: /^(font-size|font-family|color|background-color|border-.*-radius)$/,
  'kbd kbd': /^font-size$/,
  pre: /^(font-size|font-family)$/,
  caption: /^(color|text-align)$/,
};
// The page those are read on: its own type size, and its own values for the
// variables, so that taking the variable is what is compared. The size is not
// the root's, which would let a rem or px pass for an em.
const PAGE = 'font-size:20px;--bs-body-color:#123456;--bs-body-bg:#fedcba;--bs-secondary-color:#345678;--bs-font-monospace:probe';
// Where a classed element is not stock's: [tag, property, themes, why]. Only
// these properties are let through, and one that no longer differs fails.
const DIFFERS = [
  ['pre', /^font-family$/, null, 'the base layer gives every <pre> and <code> its monospace'],
  ['kbd', /^border-.*-radius$/, (t) => ['neutral', 'fluent', 'carbon'].includes(t), 'the theme\'s smallest corner is tighter'],
  ['th', /^border-.*-style$/, null, 'stock draws it 0 wide: nothing to see'],
  ['legend', /^float$/, null, 'a block of the full width, where stock floats one that wide'],
  // Without a class, "<tag>": the base layer's own page, whose reset takes
  // the margins off. The last item is the value it has instead, exactly.
  ...[1, 2, 3, 4, 5, 6].map((n) => [`<h${n}>`, /^margin-bottom$/, null, 'the reset\'s: a page spaces its headings', '0px']),
  ['<p>', /^margin-(top|bottom)$/, null, 'the theme\'s spacing, on both sides', '8px'],
  ['<img>', /^vertical-align$/, null, 'the reset makes it a block, which has no use for it', 'baseline'],
  ['<svg>', /^vertical-align$/, null, 'the reset makes it a block, which has no use for it', 'baseline'],
  ['<textarea>', /^resize$/, null, 'the browser\'s', 'both'],
  ['<kbd>', /^padding-(top|bottom)$/, null, 'the theme\'s spacing', '0px'],
  ['<kbd>', /^padding-(left|right)$/, null, 'the theme\'s spacing', '4px'],
  ['<mark>', /^padding-(top|bottom)$/, null, 'the theme\'s spacing', '0px'],
  ['<mark>', /^padding-(left|right)$/, null, 'the theme\'s spacing', '4px'],
  ['<th>', /^border-.*-style$/, null, 'stock draws it 0 wide: nothing to see', 'none'],
  ['<legend>', /^float$/, null, 'as with a class', 'none'],
];
// More than one tag's own rule at work: [name, markup, what stock settles].
const TOGETHER = [
  ['kbd in kbd[class]', '<kbd class="x"><kbd>K</kbd></kbd>', ['padding-top', 'padding-left', 'font-size', 'font-family', 'color', 'background-color']],
  ['caption without a class', '<table><caption>C</caption></table>', ['text-align', 'caption-side']],
  ['p.form-control-plaintext', '<p class="form-control-plaintext">T</p>', ['margin-top', 'margin-bottom']],
  ['dd.form-control-plaintext', '<dd class="form-control-plaintext">T</dd>', ['margin-top', 'margin-bottom']],
];
const REBOOT_WIDTHS = [500, 1300]; // either side of where the heading scale stops being fluid

const blank = async (browser, css) => {
  const page = await browser.newPage({ viewport: { width: REBOOT_WIDTHS[0], height: 800 }, reducedMotion: 'reduce' });
  await page.setContent(`<!doctype html><html><head><style>*{transition:none!important}</style><style>${css}</style></head><body><main></main></body></html>`);
  return page;
};

// In a page with stock's reboot: tag -> the properties its own rules set.
function rebootRules(tags) {
  const out = {};
  for (const s of document.styleSheets) {
    const visit = (rules) => {
      for (const r of rules) {
        if (r.media) { visit(r.cssRules); continue; }
        for (const sel of (r.selectorText || '').split(/,\s*/)) {
          if (!tags.includes(sel)) continue;
          out[sel] ||= [];
          for (const p of r.style) if (!p.startsWith('--') && !out[sel].includes(p)) out[sel].push(p);
        }
      }
    };
    visit(s.cssRules);
  }
  return out;
}

function rebooted({ rules, plain, style, together, dir }) {
  const main = document.body.appendChild(document.createElement('main'));
  main.style.cssText = style;
  main.dir = dir;
  // A legend is one only in a fieldset.
  const home = (tag) => (tag === 'legend' ? main.appendChild(document.createElement('fieldset')) : main);
  // text-align in the direction it is read in.
  const side = (v) => (v === 'start' ? (dir === 'rtl' ? 'right' : 'left') : v === 'end' ? (dir === 'rtl' ? 'left' : 'right') : v);
  const out = Object.fromEntries(Object.entries(rules).flatMap(([tag, props]) => {
    let el = home(tag);
    for (const name of tag.split(' ')) {
      el = el.appendChild(document.createElementNS(`http://www.w3.org/${name === 'svg' ? '2000/svg' : '1999/xhtml'}`, name));
      el.setAttribute('class', 'x');
    }
    const cs = getComputedStyle(el);
    return props.map((p) => [`${tag}[class]|${p}`, side(cs.getPropertyValue(p))]);
  }));
  // The same tag without a class: the base layer's, held to its box.
  for (const [tag, props] of Object.entries(plain)) {
    const el = home(tag).appendChild(document.createElementNS(`http://www.w3.org/${tag === 'svg' ? '2000/svg' : '1999/xhtml'}`, tag));
    const cs = getComputedStyle(el);
    for (const p of props) out[`<${tag}>|${p}`] = cs.getPropertyValue(p);
  }
  for (const [name, html, props] of together) {
    main.innerHTML = html;
    const cs = getComputedStyle(main.querySelector(':scope *:not(:has(*))'));
    for (const p of props) out[`${name}|${p}`] = side(cs.getPropertyValue(p));
  }
  main.remove();
  return out;
}

// Names of the --bs-*-rgb properties at :root, and of those restated for dark.
function tripletNames(css) {
  const names = (text) => [...new Set([...text.matchAll(/(--bs-[\w-]+)-rgb\s*:/g)].map((m) => m[1]))];
  const bare = strip(css);
  return { light: names(bare.match(/:root,\s*\[data-bs-theme=light\]\s*\{([^}]*)\}/)?.[1] || ''), dark: names(bare.match(/\[data-bs-theme=dark\]\s*\{([^}]*)\}/)?.[1] || '') };
}

// Each pair as painted sRGB bytes; null for a triplet that is not there.
function paintedPairs({ names, resting }) {
  const root = getComputedStyle(document.documentElement);
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  // What an invalid colour falls back to: nothing any theme paints.
  const parent = document.body.appendChild(document.createElement('b'));
  parent.style.color = 'rgb(1, 254, 3)';
  const probe = parent.appendChild(document.createElement('i'));
  const bytes = (value) => {
    probe.style.color = value;
    ctx.fillStyle = getComputedStyle(probe).color;
    ctx.clearRect(0, 0, 1, 1); // a translucent colour's own channels, not a blend
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const out = names.map((n) => [n, root.getPropertyValue(`${n}-rgb`).trim() ? bytes(`rgb(var(${n}-rgb))`) : null, bytes(`var(${resting[n] || n})`)]);
  parent.remove();
  return out;
}

// The library's triplets are built in sRGB from the colour it paints in
// OKLCH: out of gamut, the two clip a few steps apart.
const STEPS = 6;
// The hover triplet is the resting link's: the hover colour is mixed at run
// time and has no channels at build time.
const RESTING = { '--bs-link-hover-color': '--bs-link-color' };

// Set both spellings of the link colours, as a page that re-themes them does.
const LINKS = `<div style="padding:40px;--bs-link-color:#0a5c36;--bs-link-color-rgb:10,92,54;--bs-link-hover-color:#8a1f5c;--bs-link-hover-color-rgb:138,31,92">
  <a class="x" id="link" href="#">Link</a>
  <ul class="nav nav-underline"><li class="nav-item"><a class="nav-link" id="nav" href="#">Link</a></li></ul></div>`;

async function links(page) {
  await page.evaluate((html) => { document.querySelector('main').innerHTML = html; }, LINKS);
  const read = () => page.evaluate(() => {
    const [a, n] = ['link', 'nav'].map((id) => getComputedStyle(document.getElementById(id)));
    const drawn = parseFloat(n.borderBottomWidth) > 0 && n.borderBottomStyle !== 'none';
    return { 'a[class] color': a.color, '.nav-underline .nav-link underline': !drawn ? 'none' : n.borderBottomColor === n.color ? 'in the text\'s colour' : /, 0\)$|\/ 0\)$|^transparent$/.test(n.borderBottomColor) ? 'none' : n.borderBottomColor };
  });
  const out = {};
  const keep = async (state) => { for (const [k, v] of Object.entries(await read())) out[`${k}|${state}`] = v; };
  await page.mouse.move(0, 0);
  await keep('at rest');
  // One at a time: the other stays at rest and says so.
  await page.hover('#link');
  await keep('with the link hovered');
  await page.hover('#nav');
  await keep('with the nav link hovered');
  await page.mouse.move(0, 0);
  await page.focus('#link');
  await page.keyboard.press('Tab');
  await keep('with the nav link focused');
  return out;
}

async function elements(browser, built, findings) {
  const css = stock('bootstrap.css');
  const reference = await blank(browser, css);
  const names = await blank(browser, stock('bootstrap-reboot.css'));
  const rules = await names.evaluate(rebootRules, TAGS);
  await names.close();
  for (const [tag, props] of Object.entries(rules)) rules[tag] = props.filter((p) => BOX.test(p) || (/^h\d$/.test(tag) && HEADING.test(p)) || (PAINTED[tag] && PAINTED[tag].test(p)));
  const plain = Object.fromEntries(Object.entries(rules).filter(([tag]) => !tag.includes(' ')).map(([tag, props]) => [tag, props.filter((p) => BOX.test(p))]));
  const triplets = tripletNames(css);
  const wanted = {};
  for (const width of REBOOT_WIDTHS) {
    await reference.setViewportSize({ width, height: 800 });
    wanted[width] = await reference.evaluate(rebooted, { rules, plain, style: PAGE, together: TOGETHER, dir: 'ltr' });
  }
  const mirrored = await blank(browser, stock('bootstrap.rtl.css'));
  const rtl = await mirrored.evaluate(rebooted, { rules, plain, style: PAGE, together: TOGETHER, dir: 'rtl' });
  await mirrored.close();
  const linked = await links(reference);
  await reference.close();
  let checked = 0;
  const used = new Set();
  await Promise.all(built.map(async (theme) => {
    const page = await blank(browser, themes.css(theme));
    const bad = new Map();
    const add = (id, text) => bad.set(id, [...(bad.get(id) || []), text]);
    const compare = (a, b, at = '') => {
      for (const [key, value] of Object.entries(a)) {
        checked++;
        const [what, prop] = key.split('|');
        if (normal(value) === normal(b[key])) continue;
        const left = DIFFERS.findIndex(([tag, re, themed, , is]) => what === (tag[0] === '<' ? tag : `${tag}[class]`) && re.test(prop) && (!themed || themed(theme.name)) && (is === undefined || is === normal(b[key])));
        if (left >= 0) used.add(left);
        else add(what, `${prop} ${normal(b[key])}, stock ${normal(value)}${at}`);
      }
    };
    for (const width of REBOOT_WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      compare(wanted[width], await page.evaluate(rebooted, { rules, plain, style: PAGE, together: TOGETHER, dir: 'ltr' }), ` at ${width}px`);
    }
    await page.setViewportSize({ width: REBOOT_WIDTHS[0], height: 800 });
    compare(rtl, await page.evaluate(rebooted, { rules, plain, style: PAGE, together: TOGETHER, dir: 'rtl' }), ' in rtl');
    // Stock mutes a caption with the page's text colour, wherever it is. The
    // library's toast is an inverse surface, where that is unreadable, so a
    // caption without a class takes the colour around it.
    checked++;
    const [caption, toast, around] = await page.evaluate(() => {
      const main = document.querySelector('main');
      main.innerHTML = '<div class="toast show"><table><caption>C</caption></table></div>';
      const out = [main.querySelector('caption'), main.querySelector('.toast'), main].map((e) => getComputedStyle(e).color);
      main.replaceChildren();
      return out;
    });
    if (toast === around) add('caption without a class', 'cannot be read on a surface: the toast has the page\'s text colour');
    if (caption !== toast) add('caption without a class', `color ${normal(caption)} in a toast, whose text is ${normal(toast)}`);
    compare(linked, await links(page));
    // By the system's scheme, and by Bootstrap's own switch against it.
    for (const [scheme, system, attribute] of [['light', 'light'], ['dark', 'dark'], ['light', 'dark', 'light'], ['dark', 'light', 'dark']]) {
      await page.emulateMedia({ colorScheme: system });
      await page.evaluate((a) => { if (a) document.documentElement.dataset.bsTheme = a; else delete document.documentElement.dataset.bsTheme; }, attribute);
      const where = attribute ? `data-bs-theme="${scheme}"` : scheme;
      const list = await page.evaluate(paintedPairs, { names: triplets[scheme], resting: RESTING });
      for (const [name, a, b] of list) {
        checked++;
        if (!a) add(`${name}-rgb`, `is not defined (${where})`);
        else if (a.some((n, i) => Math.abs(n - b[i]) > STEPS)) add(`${name}-rgb`, `is ${a}, ${RESTING[name] || name} is ${b} (${where})`);
      }
    }
    await page.close();
    for (const [id, list] of bad) findings.set(`${theme.name} ${id}`, list.join('; '));
  }));
  const stale = DIFFERS.filter((_, i) => !used.has(i)).filter(([, , themed]) => !themed || built.some((t) => themed(t.name)));
  return { checked, stale: stale.map(([tag]) => `DIFFERS in test/contract.js lists ${tag[0] === '<' ? tag : `${tag}[class]`}, which no longer differs: remove it`), tags: Object.values(rules).filter((p) => p.length).length, triplets: Math.min(triplets.light.length, triplets.dark.length) };
}

// The named colours: the ones stock declares once and never again for a scheme.
const NAMED = /^--bs-(blue|indigo|purple|pink|red|orange|yellow|green|teal|cyan|gray(-\w+)?)$/;

async function named(browser, built, findings) {
  const read = async (css) => {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html><head><style>${css}</style></head><body></body></html>`);
    const names = [...propsIn(stock('bootstrap.css'))].filter((n) => NAMED.test(n));
    const out = await page.evaluate((list) => ['light', 'dark'].flatMap((mode) => {
      document.documentElement.dataset.bsTheme = mode;
      return list.map((n) => {
        document.body.style.color = 'transparent';
        document.body.style.color = `var(${n})`;
        return [`${n} ${mode}`, getComputedStyle(document.body).color];
      });
    }), names);
    await page.close();
    return out;
  };
  const [want, ...got] = await Promise.all([stock('bootstrap.css'), ...built.map((t) => themes.css(t))].map(read));
  built.forEach((t, i) => {
    const bad = want.filter(([, v], n) => normal(v) !== normal(got[i][n][1])).map(([id, v]) => `${id}: not ${normal(v)}`);
    if (bad.length) findings.set(`${t.name} named colours`, bad.join('; '));
  });
  return want.length;
}

const STATUSES = ['primary', 'secondary', 'success', 'info', 'warning', 'danger', 'light', 'dark'];
const SHADES = ['', '-bg-subtle', '-border-subtle', '-text-emphasis'];
const PAINTS = ['color', 'background-color', 'border-top-color'];
// Where a status class is not painted as stock paints it, and what it must be
// instead: [family, property, statuses, scheme, themes, why, expected]. Each
// is read from `b`, the theme in this scheme, or `light`, in the light one.
const ACCENTS = STATUSES.slice(0, 6);
const EXTREMES = STATUSES.slice(6);
const DOCS = 'docs/bootstrap-interop.md';
const mix = (over, under, part) => over.map((n, i) => Math.round(n * part + under[i] * (1 - part)));
// The surfaces the light and dark alerts are painted with, by role: Material's
// names, and every other theme's.
const SURFACES = {
  light: ['surface-container-low', 'on-surface', 'surface-low', 'text'],
  dark: ['inverse-surface', 'inverse-on-surface', 'inverse-surface', 'on-inverse-surface'],
};
const surface = (part) => ({ b, status }) => b.surfaces[status][part];
const PAINTED_OTHERWISE = [
  ['btn-*', 'background-color', ['secondary'], null, (t) => t !== 'carbon', `a tonal button (${DOCS})`, ({ b }) => b.vars['secondary-bg-subtle']],
  ['bg-*', 'background-color', ACCENTS, 'dark', null, `holds its light colour (${DOCS})`, ({ light, status }) => light.vars[status]],
  ['table-*', 'background-color', ['light'], 'dark', null, 'follows the scheme, as the theme\'s alerts do', surface(0)],
  ['alert-*', 'color', EXTREMES, null, null, 'the theme\'s low and inverse surfaces', surface(1)],
  ['alert-*', 'background-color', EXTREMES, null, null, 'the theme\'s low and inverse surfaces', surface(0)],
  ['alert-*', 'border-top-color', EXTREMES, null, null, 'mixed from its own pair', ({ b, status }) => mix(b.classes['alert-*'][status].color, b.classes['alert-*'][status]['background-color'], 0.25)],
  ['list-group-item-*', 'color', EXTREMES, null, null, 'the theme\'s low and inverse surfaces', surface(1)],
  ['list-group-item-*', 'background-color', EXTREMES, null, null, 'the theme\'s low and inverse surfaces', surface(0)],
  ['list-group-item-*', 'border-top-color', EXTREMES, null, null, 'the list\'s own hairline', ({ b }) => b.classes['list-group-item-*'].base['border-top-color']],
  ['list-group-item-*', 'border-top-color', ACCENTS, null, (t) => t !== 'bootstrap', 'the list\'s own hairline, which follows the contrast setting', ({ b }) => b.classes['list-group-item-*'].base['border-top-color']],
];
// The families and properties stock takes from a variable. All of them have to
// be found, or the comparison has lost some.
const COMPARED = 18;

const ratio = (a, b) => {
  const [x, y] = [a, b].map((c) => c.slice(0, 3).map((n) => n / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)).reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// Stock's classes that come once per status, from its own class names:
// [family, the class they are used with]. "alert-*" goes with "alert",
// "btn-outline-*" with "btn".
function statusFamilies(classes) {
  return [...classes].filter((c) => /(^|-)danger(-|$)/.test(c)).map((c) => {
    const parts = c.split(/-?danger/)[0].split('-');
    while (parts.length && !classes.has(parts.join('-'))) parts.pop();
    return [c.replace(/(^|-)danger(?=-|$)/, '$1*'), parts.join('-')];
  }).filter(([family]) => STATUSES.every((s) => classes.has(family.replace('*', s))));
}

// In the page: each status's variables, and what each class paints, as sRGB
// bytes; a border that is not drawn is null.
function paintStatuses({ families, statuses, shades, paints, surfaces }) {
  const main = document.querySelector('main');
  main.className = 'list-group'; // where a list item finds its variables
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const bytes = (c) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  };
  const read = (cls, border) => {
    // Alone, but not the first or last, whose corners and borders differ.
    const tag = /^btn/.test(cls) || /-action/.test(cls) ? 'button' : 'div';
    main.innerHTML = /^table/.test(cls) ? `<b></b><table class="${cls}"><tr><td>T</td></tr></table>` : `<b></b><${tag} class="${cls}">T</${tag}><b></b>`;
    // A table's status is painted on its cells.
    const cs = getComputedStyle(main.querySelector('td') || main.children[1]);
    const drawn = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none';
    return Object.fromEntries(paints.map((p) => [p, p.startsWith('border') && border && !drawn ? null : bytes(cs.getPropertyValue(p))]));
  };
  const out = { vars: {}, classes: {}, surfaces: {} };
  const probe = document.body.appendChild(document.createElement('i'));
  for (const s of statuses) for (const shade of shades) {
    probe.style.color = `var(--bs-${s}${shade})`;
    out.vars[s + shade] = bytes(getComputedStyle(probe).color);
  }
  const material = getComputedStyle(probe).getPropertyValue('--md-sys-color-on-surface');
  for (const [name, roles] of Object.entries(surfaces)) {
    out.surfaces[name] = [0, 1].map((n) => {
      probe.style.color = material ? `var(--md-sys-color-${roles[n]})` : `var(--ui-color-${roles[n + 2]})`;
      return bytes(getComputedStyle(probe).color);
    });
  }
  probe.style.color = 'var(--bs-body-bg)';
  out.page = bytes(getComputedStyle(probe).color);
  probe.remove();
  for (const [family, base] of families) {
    out.classes[family] = { base: read(base, !!base) };
    // A utility colours a border that something else draws.
    for (const s of statuses) out.classes[family][s] = read(`${base} ${family.replace('*', s)}`, !!base);
  }
  // A disabled or an active item, whatever its status.
  out.states = [];
  for (const kind of ['', ' list-group-item-action']) for (const state of ['disabled', 'active']) {
    const plain = read(`list-group-item${kind} ${state}`);
    for (const s of statuses) for (const p of ['color', 'background-color']) {
      const got = read(`list-group-item${kind} list-group-item-${s} ${state}`)[p];
      if (`${got}` !== `${plain[p]}`) out.states.push([`.list-group-item-${s}${kind.replace(' ', '.')}.${state}`, p, state]);
    }
  }
  main.className = '';
  main.replaceChildren();
  return out;
}

async function statuses(browser, built, findings) {
  const css = stock('bootstrap.css');
  const families = statusFamilies(classesIn(css));
  const args = { families, statuses: STATUSES, shades: SHADES, paints: PAINTS, surfaces: SURFACES };
  const read = async (text) => {
    const page = await blank(browser, text);
    const out = {};
    for (const mode of ['light', 'dark']) {
      await page.evaluate((m) => { document.documentElement.dataset.bsTheme = m; }, mode);
      out[mode] = await page.evaluate(paintStatuses, args);
      await page.evaluate(() => { document.documentElement.dataset.contrast = 'high'; });
      out[`${mode} high`] = await page.evaluate(paintStatuses, args);
      await page.evaluate(() => { delete document.documentElement.dataset.contrast; });
    }
    await page.close();
    return out;
  };
  const [want, ...got] = await Promise.all([css, ...built.map((t) => themes.css(t))].map(read));
  const near = (a, b) => a && b && a.every((n, i) => Math.abs(n - b[i]) <= 2);
  let checked = 0;
  const used = new Set();
  const seen = new Set();
  built.forEach((theme, i) => {
    const bad = new Map();
    const add = (id, text) => bad.set(id, [...(bad.get(id) || []), text]);
    for (const mode of ['light', 'dark']) {
      const [a, b] = [want[mode], got[i][mode]];
      // Stock's disabled items are alike; its active ones swap their status's
      // own pair, where every theme here keeps the active item's.
      if (a.states.some(([, , state]) => state === 'disabled')) throw new Error('stock no longer fades a disabled list item of every status alike');
      checked += STATUSES.length * 8;
      // At high contrast a list item's border is seen against the page
      // (WCAG 1.4.11's 3:1), whatever its status.
      const strong = got[i][`${mode} high`];
      for (const s of STATUSES) {
        checked++;
        const border = strong.classes['list-group-item-*'][s]['border-top-color'];
        const r = border ? ratio(border, strong.page) : 0;
        if (r < 3) add(`.list-group-item-${s}`, `border is ${r.toFixed(2)}:1 on the page (${mode}, high contrast)`);
      }
      for (const [id, p, state] of b.states) add(id, `${p} is not ${state === 'active' ? 'an active' : 'a disabled'} item's (${mode})`);
      for (const [family, goesWith] of families) for (const s of STATUSES) for (const p of PAINTS) {
        const value = a.classes[family][s][p];
        // What the class itself sets, and stock takes from a variable of
        // that status. Two that share a value there: either will do.
        if (!value || near(value, a.classes[family].base[p])) continue;
        // A utility's border that only repeats its text colour.
        if (!goesWith && p.startsWith('border') && near(value, a.classes[family][s].color)) continue;
        const shades = SHADES.filter((shade) => near(a.vars[s + shade], value));
        const ours = b.classes[family][s][p];
        // A filled button has no border to colour outside stock.
        if (!shades.length || (!ours && !b.classes[family].base[p] && family === 'btn-*')) continue;
        checked++;
        seen.add(`${family} ${p}`);
        const left = PAINTED_OTHERWISE.findIndex(([f, prop, only, scheme, themed]) => f === family && prop === p && (!only || only.includes(s)) && (!scheme || scheme === mode) && (!themed || themed(theme.name)));
        const instead = left >= 0 && PAINTED_OTHERWISE[left][6]({ b, light: got[i].light, family, status: s });
        if (left >= 0) used.add(left);
        // Where it is stated, that and nothing else: a dark item's text is not
        // --bs-dark-text-emphasis, which its own fill would swallow.
        if (instead ? near(instead, ours) : shades.some((shade) => near(b.vars[s + shade], ours))) continue;
        if (instead) add(`.${family.replace('*', s)}`, `${p} is ${ours}, not ${instead} (${PAINTED_OTHERWISE[left][5]}; ${mode})`);
        else add(`.${family.replace('*', s)}`, `${p} is ${ours}, not --bs-${s}${shades.join(` or --bs-${s}`)} (${mode})`);
      }
    }
    for (const [id, list] of bad) findings.set(`${theme.name} ${id} colours`, list.join('; '));
  });
  const stale = PAINTED_OTHERWISE.filter((_, n) => !used.has(n)).filter(([, , , , themed]) => built.some((t) => !themed || themed(t.name)));
  return { checked, seen: seen.size, stale: stale.map(([family, p]) => `PAINTED_OTHERWISE in test/contract.js lists .${family}${p ? ` { ${p} }` : ''}, which no longer differs: remove it`) };
}

async function find() {
  const findings = new Map();
  const css = stock('bootstrap.css');
  const built = themes.built('bootstrap');
  for (const [what, names] of [['class', classesIn], ['property', propsIn]]) {
    const have = built.map((t) => [t.name, names(themes.css(t))]);
    for (const n of names(css)) {
      const missing = have.filter(([, set]) => !set.has(n)).map(([t]) => t);
      if (missing.length) findings.set(what === 'class' ? `.${n}` : n, `stock Bootstrap's ${what} is unknown to ${missing.length === have.length ? 'every theme' : missing.join(', ')}`);
    }
  }
  const counts = { classes: classesIn(css).size, properties: propsIn(css).size, layout: 0, colours: 0 };
  const browser = await launch();
  try {
    const n = await Promise.all(built.filter((t) => LAYOUT_THEMES.has(t.name)).map((t) => layout(browser, t, findings)));
    counts.colours = await named(browser, built, findings);
    counts.layout = n.reduce((a, b) => a + b, 0);
    counts.elements = await elements(browser, built, findings);
    counts.statuses = await statuses(browser, built, findings);
  } finally {
    await browser.close();
  }
  // A class nobody knows is one finding, not one per theme and rule.
  for (const id of [...findings.keys()]) {
    const m = /^(?:material|bootstrap) (\.[\w-]+)/.exec(id);
    if (m && findings.has(m[1])) findings.delete(id);
  }
  return { findings, counts };
}

async function run() {
  const { findings, counts } = await find();
  // A collector that finds nothing would pass everything.
  const failures = counts.elements.tags < TAGS.length || counts.elements.triplets < 5 || counts.classes < 1500 || counts.properties < 300 || counts.colours < 42 || counts.statuses.seen !== COMPARED || counts.statuses.checked < themes.built('bootstrap').length * 200 || (themes.built('bootstrap').some((t) => LAYOUT_THEMES.has(t.name)) && counts.layout < 5000)
    ? [`only ${JSON.stringify(counts)} read from stock Bootstrap: the comparison would be vacuous`] : [];
  failures.push(...counts.elements.stale, ...counts.statuses.stale);
  failures.push(...ledger.reconcile('contract', findings, (key) => /^[.-]/.test(key) || themes.built('bootstrap').some((t) => key.startsWith(`${t.name} `))));
  console.log(`[contract] stock Bootstrap: ${counts.classes} classes, ${counts.properties} properties, ${counts.layout} layout values, ${counts.elements.checked} of elements, links and triplets, ${counts.statuses.checked} status colours; ${ledger.summary('contract')}`);
  return failures;
}

module.exports = { run, find, normal };
if (require.main === module) ledger.main('contract', module.exports);
