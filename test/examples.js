// Whole pages: the example pages, in every theme.
//
// The other suites take components one at a time. These pages put them
// together as a site does -- a table in a column beside a drawer under a
// sticky bar, a badge in a list in a card -- and use them. There are two sets
// of the same four pages (SETS):
//
//   native      demo/examples/, in the library's own classes and with no
//               script, on the core build
//   bootstrap   demo/bootstrap/, in Bootstrap's markup with Bootstrap's own
//               JavaScript, on the build with the layer
//
// Both:
//
//   fits     nothing scrolls the page sideways or sticks out of its box, on a
//            phone, a tablet and a desktop, ltr and rtl (test/overflow.js)
//   reads    axe-core's full rule set, light and dark, desktop and phone
//   walks    Tab reaches everything on screen, in order (test/keyboard.js)
//   opens    each menu, drawer, modal, tab and panel, from its control: what
//            opened is on screen, and nothing on the page covers it
//   stacks   a bar that sticks stays above everything that scrolls past it
//
// The native pages only:
//
//   speaks   every class is one the core stylesheet draws, and nothing is
//            left for Bootstrap's JavaScript
//
// Bootstrap's only:
//
//   agrees   with stock on what the markup asks for: the same elements are on
//            screen, their text sits at the same side of its box (start,
//            centre, end), a plain element is not framed, and a check sits
//            level with the first line of its label
//
// Stock bootstrap.css runs all but axe on those as the control: what fails
// there too is the page's mistake, and is reported as that.
//
//   node test/examples.js [theme ...]
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');
const { inspect } = require('./overflow');
const { walk, helpers } = require('./keyboard');

const ROOT = themes.ROOT;
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PATIENCE = 6000;
const DESKTOP = { width: 1200, height: 800 };
const PHONE = { width: 360, height: 740 };
const FITS = [320, 768, 1200];

// Each set's pages, the build they are for, and the bar that sticks.
const SETS = {
  native: { dir: 'demo/examples', build: 'core', bar: '[class*="top-app-bar--sticky"]' },
  bootstrap: { dir: 'demo/bootstrap', build: 'bootstrap', bar: '.sticky-top, .fixed-top' },
};

// What opens on each page: the size it is used at, the controls clicked in
// turn, and what must then be on screen.
const row = '[aria-label="Actions for 1044"]';
SETS.bootstrap.opens = {
  dashboard: [
    { name: 'the account menu', at: DESKTOP, click: ['#account'], shows: '#account + .dropdown-menu' },
    { name: 'the account menu', at: PHONE, click: ['#account'], shows: '#account + .dropdown-menu' },
    { name: 'the drawer', at: PHONE, click: ['.navbar-toggler'], shows: '#sidebar' },
    { name: 'a menu in a table row', at: DESKTOP, click: [row], shows: `${row} + .dropdown-menu` },
    { name: 'a modal from a menu', at: DESKTOP, click: [row, `${row} + .dropdown-menu button`], shows: '#refund .modal-content' },
    { name: 'a modal from a menu', at: PHONE, click: [row, `${row} + .dropdown-menu button`], shows: '#refund .modal-content' },
    { name: 'the second tab', at: DESKTOP, click: ['#notes-tab'], shows: '#notes' },
  ],
  checkout: [
    { name: 'a panel in the form', at: DESKTOP, click: ['[data-bs-target="#gift"]'], shows: '#gift' },
    { name: 'another panel', at: PHONE, click: ['[data-bs-target="#gift"]', '[data-bs-target="#returns"]'], shows: '#returns' },
  ],
  landing: [
    { name: 'the collapsed menu', at: PHONE, click: ['.navbar-toggler'], shows: '#menu' },
    { name: 'a menu in the bar', at: DESKTOP, click: ['.navbar .dropdown-toggle'], shows: '.navbar .dropdown-menu' },
    { name: 'a menu in the collapsed menu', at: PHONE, click: ['.navbar-toggler', '.navbar .dropdown-toggle'], shows: '.navbar .dropdown-menu' },
    { name: 'the next slide', at: DESKTOP, click: ['.carousel-control-next'], shows: '.carousel-item:nth-child(2)' },
  ],
  'sign-in': [],
};

const actions = ['[aria-label="Actions for 1044"]', '#order-1044'];
SETS.native.opens = {
  dashboard: [
    { name: 'the account menu', at: DESKTOP, click: ['#account'], shows: '#account-menu' },
    { name: 'the account menu', at: PHONE, click: ['#account'], shows: '#account-menu' },
    { name: 'a menu in a table row', at: DESKTOP, click: [actions[0]], shows: actions[1] },
    { name: 'a menu in a table row', at: PHONE, click: [actions[0]], shows: actions[1] },
    { name: 'a dialog from a menu', at: DESKTOP, click: [actions[0], `${actions[1]} button`], shows: '#refund' },
    { name: 'a dialog from a menu', at: PHONE, click: [actions[0], `${actions[1]} button`], shows: '#refund' },
    { name: 'the second tab', at: DESKTOP, click: ['[for="notes-tab"]'], shows: '#notes' },
  ],
  checkout: [
    { name: 'a panel in the form', at: DESKTOP, click: ['#gift summary'], shows: '#gift textarea' },
    { name: 'another panel', at: PHONE, click: ['#gift summary', '#returns summary'], shows: '#returns p' },
  ],
  landing: [
    { name: 'the drawer', at: PHONE, click: ['#open-menu'], shows: '#menu' },
    { name: 'a menu in the bar', at: DESKTOP, click: ['#more'], shows: '#more-menu' },
  ],
  'sign-in': [],
};

// A .row reaches half a gutter into its parent's padding on either side: the
// grid's design, and test/layout.js holds it to stock's.
const GUTTERS = /^div\.row\S* sticks out/;

// Findings that are the design system's own choice, each with why. One that no
// longer matches fails.
const ALLOW = [
  { match: /^[\w-]+, native: dashboard, phone: keyboard: Tab goes back from a\.\w+-adaptive-nav__item to button#account\.\S+$/, why: 'the adaptive navigation is one element, first in the page: beside the content on a desktop, where it reads first, and a bar at the bottom of a phone (docs/components/layout.md). The skip link goes past it' },
  { match: /^bootstrap: sign-in, \w+ light: color-contrast: \.btn-outline-secondary /, why: 'Bootstrap\'s $secondary #6c757d is 4.69:1 on $body-bg and 4.44:1 on its own $body-tertiary-bg #f8f9fa (scss/_variables.scss)' },
  { match: /^carbon: [\w-]+, \w+: button\.btn\S*: its text is at the start, stock's at the centre$/, why: 'Carbon sets a button\'s label at its leading edge (btn-label-align in src/themes/carbon/_components.scss)' },
];

const names = (set) => fs.readdirSync(path.join(ROOT, set.dir)).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).sort();

// A page of a set for a theme, or for stock (no theme).
function html(set, name, theme) {
  const page = fs.readFileSync(path.join(ROOT, set.dir, `${name}.html`), 'utf8').replace(/\.\.\/\.\.\/dist\/[\w.]+\.css/, '/theme.css').replace('../../node_modules/', '/node_modules/');
  return theme ? themes.adapt(page, theme) : page;
}

// A native page's classes, each one that the stylesheet has no rule for.
function speaks(page, css) {
  const drawn = new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]));
  const used = [...page.matchAll(/\sclass="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)).filter(Boolean);
  const out = [...new Set(used)].filter((c) => !drawn.has(c)).map((c) => `.${c} is no class of the core stylesheet`);
  if (/\sdata-bs-/.test(page)) out.push('it has data-bs-* attributes, which only Bootstrap\'s JavaScript reads');
  return out;
}

/* global document, window, getComputedStyle, axe */

// A part of `sel` (or all of it) that something else on the page covers, or
// that is off the screen.
function covered(sel) {
  const el = document.querySelector(sel);
  if (!el || !window.__k.drawn(el)) return 'is not on screen';
  const parts = [...el.querySelectorAll('a, button, input, textarea, h2, p')].filter(window.__k.drawn);
  for (const p of parts.length ? parts : [el]) {
    const r = p.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
      // Further down what scrolls is no fault; past the side is.
      if (x < 0 || x > window.innerWidth) return `has ${window.__k.name(p)} off the side of the screen`;
      continue;
    }
    const hit = document.elementFromPoint(x, y);
    if (hit && !el.contains(hit) && !hit.contains(el)) return `has ${window.__k.name(p)} under ${window.__k.name(hit)}`;
  }
  return null;
}

// The bar stuck to the top, after scrolling: whatever a page may slide past
// it, a row of points across the bar must still hit the bar.
function stacks(selector) {
  const bar = [...document.querySelectorAll(selector)].find((e) => ['sticky', 'fixed'].includes(getComputedStyle(e).position));
  if (!bar) return [];
  const out = new Set();
  const end = document.documentElement.scrollHeight - window.innerHeight;
  for (let y = 0; y <= end; y += 24) {
    window.scrollTo({ top: y, behavior: 'instant' });
    const r = bar.getBoundingClientRect();
    for (let x = r.left + 8; x < r.right; x += 40) {
      const hit = document.elementFromPoint(x, r.top + r.height / 2);
      if (hit && !bar.contains(hit) && hit !== bar) out.add(`${window.__k.name(hit)} shows over the bar at the top`);
    }
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  return [...out];
}

// What the markup asks for, element by element, in words two stylesheets can
// agree on whatever they look like.
function facts() {
  const plain = /^(FIELDSET|LEGEND|MAIN|SECTION|HEADER|FOOTER|NAV|FORM|OL|UL|LI|P|DIV)$/;
  return [...document.body.querySelectorAll('*:not(script)')].map((e) => {
    const f = { name: window.__k.name(e), drawn: window.__k.drawn(e), side: null, framed: null, level: null };
    if (!f.drawn) return f;
    const s = getComputedStyle(e);
    if (/^(FIELDSET|LEGEND)$/.test(e.tagName) || (plain.test(e.tagName) && !e.className)) f.framed = parseFloat(s.borderTopWidth) > 0;
    const text = [...e.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim());
    // Where one line of text sits in the room its box leaves it.
    if (text && !/^(OPTION|TEXTAREA)$/.test(e.tagName)) {
      const range = document.createRange();
      range.selectNodeContents(e);
      const t = range.getBoundingClientRect();
      const b = e.getBoundingClientRect();
      const [l, r] = [t.left - b.left - parseFloat(s.paddingLeft), b.right - t.right - parseFloat(s.paddingRight)];
      if (l + r > 24) f.side = Math.abs(l - r) < 6 ? 'centre' : l < r ? 'start' : 'end';
    }
    if (e.matches('.form-check-input')) {
      const label = document.querySelector(`label[for="${e.id}"]`);
      const range = document.createRange();
      range.selectNodeContents(label);
      const line = range.getClientRects()[0];
      const b = e.getBoundingClientRect();
      f.level = Math.abs(line.top + line.height / 2 - (b.top + b.height / 2)) <= 3;
    }
    return f;
  });
}

async function audit() {
  const r = await axe.run(document, { resultTypes: ['violations'] });
  return r.violations.flatMap((v) => v.nodes.map((n) => {
    const d = n.any[0] && n.any[0].data;
    return `${v.id}: ${n.target.join(' ')}${d && d.contrastRatio ? ` (${d.fgColor} on ${d.bgColor}, ${d.contrastRatio}:1)` : ''}`;
  }));
}

async function check(browser, set, theme, css, agreed) {
  const out = [];
  const pages = Object.fromEntries(names(set).map((n) => [n, html(set, n, theme)]));
  const server = await serve(ROOT, { '/theme.css': css, ...Object.fromEntries(Object.entries(pages).map(([n, h]) => [`/${n}.html`, h])) });
  const base = `http://127.0.0.1:${server.port}`;
  const open = async (name, viewport, options = {}) => {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce', locale: 'en-US', ...options });
    await context.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    const page = await context.newPage();
    await page.addInitScript(helpers);
    await page.goto(`${base}/${name}.html`, { waitUntil: 'load' });
    await page.evaluate(helpers);
    return page;
  };
  try {
    for (const name of Object.keys(pages)) {
      const say = (where, f) => out.push(`${name}, ${where}: ${f}`);
      if (!agreed) for (const f of speaks(pages[name], css)) say('markup', f);

      const page = await open(name, DESKTOP);
      for (const width of FITS) {
        await page.setViewportSize({ width, height: 800 });
        for (const dir of ['ltr', 'rtl']) {
          await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
          await settle(page);
          for (const f of new Set(await page.evaluate(`(${inspect})('${agreed ? 'bs' : theme.prefix}')`))) if (!GUTTERS.test(f)) say(`${width}px ${dir}`, f);
          for (const f of await page.evaluate(stacks, set.bar)) say(`${width}px ${dir}`, f);
        }
      }
      await page.context().close();

      for (const [size, viewport] of [['desktop', DESKTOP], ['phone', PHONE]]) {
        const p = await open(name, viewport);
        const now = agreed && await p.evaluate(facts);
        if (agreed && !theme) agreed.set(`${name} ${size}`, now);
        else if (agreed) agreed.get(`${name} ${size}`).forEach((s, i) => {
          const m = now[i];
          // A .btn-check is never drawn; its label is.
          if (/\.btn-check/.test(m.name)) return;
          if (s.drawn !== m.drawn) say(size, `${m.name} is ${m.drawn ? '' : 'not '}on screen, unlike stock`);
          else for (const k of ['side', 'framed', 'level']) if (s[k] !== null && m[k] !== null && s[k] !== m[k]) say(size, `${m.name}: ${{ side: `its text is at the ${m.side}, stock's at the ${s.side}`, framed: `is ${m.framed ? '' : 'not '}framed, unlike stock`, level: `is ${m.level ? '' : 'not '}level with its label, unlike stock` }[k]}`);
        });
        for (const f of (await walk(p, 'keyboard')) || []) say(size, f);
        await p.context().close();
        if (!theme) continue;
        for (const colorScheme of ['light', 'dark']) {
          const a = await open(name, viewport, { colorScheme });
          await a.addScriptTag({ content: AXE });
          await settle(a);
          for (const f of await a.evaluate(audit)) say(`${size} ${colorScheme}`, f);
          await a.context().close();
        }
      }

      for (const o of set.opens[name] || []) {
        const p = await open(name, o.at);
        const where = `${o.name} at ${o.at.width}px`;
        try {
          for (const c of o.click) {
            await p.click(c, { timeout: PATIENCE });
            // Over when nothing moves any more. What scrolling drives never
            // is, and does not count.
            await p.waitForFunction(() => !document.querySelector('.collapsing, .showing, .hiding, .carousel-item-start') && !document.getAnimations().some((a) => a.timeline === document.timeline && a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity), null, { timeout: PATIENCE });
          }
          await p.waitForFunction((s) => { const e = document.querySelector(s); return e && window.__k.drawn(e); }, o.shows, { timeout: PATIENCE });
          const wrong = await p.evaluate(covered, o.shows);
          if (wrong) say(where, `it ${wrong}`);
        } catch (e) {
          say(where, `cannot be opened: ${e.message.split('\n').filter((l) => /intercepts|Timeout|not visible/.test(l)).join(' ').trim().slice(0, 200)}`);
        }
        await p.context().close();
      }
    }
  } finally {
    server.close();
  }
  return [...new Set(out)];
}

async function run(opts = {}) {
  const wanted = opts.themes || (require.main === module ? process.argv.slice(2) : []);
  const only = (list) => list.filter((t) => !wanted.length || wanted.includes(t.name));
  const failures = Object.values(SETS).flatMap((set) => names(set).filter((n) => !set.opens[n]).map((n) => `${set.dir}/${n}.html has no entry in its set's opens`));
  const every = Object.values(SETS).flatMap((set) => names(set));
  const alone = [...new Set(every)].filter((n) => every.filter((x) => x === n).length < 2);
  for (const n of alone) failures.push(`${n}.html is in only one of ${Object.values(SETS).map((s) => s.dir).join(' and ')}`);
  const queue = Object.values(SETS).flatMap((set) => only(themes.built(set.build)).map((theme) => ({ set, theme })));
  const complete = queue.length === themes.THEMES.length * 2;
  const browser = await launch();
  try {
    const stock = fs.readFileSync(require.resolve('bootstrap/dist/css/bootstrap.css'), 'utf8');
    // Stock first: the themes are compared with it.
    const agreed = new Map();
    const control = new Set(await check(browser, SETS.bootstrap, null, stock, agreed));
    const found = [];
    const used = new Set();
    await Promise.all(Array.from({ length: 3 }, async () => {
      while (queue.length) {
        const { set, theme } = queue.shift();
        const native = set === SETS.native;
        const list = await check(browser, set, theme, themes.css(theme), native ? null : agreed);
        found.push([native ? `${theme.name}, native` : theme.name, native ? list : list.filter((f) => !control.has(f))]);
      }
    }));
    for (const f of control) failures.push(`stock bootstrap.css, so the page's mistake: ${f}`);
    for (const [name, list] of found) for (const f of list) {
      const allowed = ALLOW.findIndex((a) => a.match.test(`${name}: ${f}`));
      if (allowed >= 0) used.add(allowed);
      else failures.push(`${name}: ${f}`);
    }
    if (complete) ALLOW.forEach((a, i) => { if (!used.has(i)) failures.push(`ALLOW entry ${a.match} matched nothing: remove it`); });
    if (!failures.length) console.log(`[examples] ${every.length} pages, ${found.length} runs over the themes: native and Bootstrap's fit, read, walk, open and stack`);
  } finally {
    await browser.close();
  }
  return failures;
}

module.exports = { run };

if (require.main === module) {
  run().then((f) => {
    for (const x of f) console.log(`  ${x}`);
    process.exit(f.length ? 1 : 0);
  });
}
