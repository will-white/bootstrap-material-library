// Layout overflow: no component pushes the page sideways or spills out of
// the box it is placed in, in any theme, on a phone, a tablet or a desktop.
//
// Renders, for every built theme at 320, 768 and 1200px wide, left to right
// and again right to left (dir="rtl" on the root):
//   - demo/index.html, rewritten for the theme's prefix, on the build with
//     the Bootstrap layer (the rest are native, on the core build);
//   - the component sections of demo/catalog.html laid out as the theme demo
//     (demo/themes.html) lays them out, one page per section;
//   - in Material, demo/catalog.html itself, every section of it;
// and fails when
//   - the document scrolls horizontally;
//   - an element's box sticks out of its parent's sideways (more than 1px)
//     while the parent neither scrolls nor clips -- a button out of its
//     toolbar, a group out of its card, a picker's grid out of the picker;
//   - a component sticks out of the demo box it sits in downwards (a rail
//     spilling over the next card);
//   - an element's own text runs out of its box (a label in a squeezed
//     button), or a static dialog scrolls its own content (its actions cut off).
//
// Out-of-flow parts (absolute and fixed: badges, tooltips, popovers,
// offscreen sheets and drawers) and elements that are not rendered
// (display: none priority groups, closed dialogs and popovers) are not
// judged, and neither is overflow a parent scrolls or clips on purpose (a
// carousel's track, the dense toolbar's clipped row, a specimen that scrolls
// a component wider than a phone).
//
//   node test/overflow.js [theme...]   print every finding
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');

const ROOT = themes.ROOT;
const SECTIONS = ['actions', 'communication', 'containment', 'navigation', 'selection', 'inputs', 'charts'];
const WIDTHS = [320, 768, 1200];

// Nothing animates and no external resource loads, so boxes are final.
const FREEZE = `*, *::before, *::after { transition: none !important; animation: none !important; }`;

function demoPage(theme) {
  const html = fs.readFileSync(path.join(ROOT, 'demo/index.html'), 'utf8')
    .replace(/href="\.\.\/dist\/[\w.]+\.css"/, 'href="/compat.css"')
    .replace('</head>', `<style>${FREEZE}</style></head>`);
  return themes.adapt(html, theme);
}

// The catalog page itself, every section of it, in the theme it is written
// for (the others see its component sections through the theme demo).
function catalogPage() {
  return fs.readFileSync(path.join(ROOT, 'demo/catalog.html'), 'utf8')
    .replace(/href="\.\.\/dist\/[\w.]+\.css"/, 'href="/theme.css"')
    .replace('</head>', `<style>${FREEZE}</style></head>`);
}

function sectionPage(theme, id) {
  const catalog = fs.readFileSync(path.join(ROOT, 'demo/catalog.html'), 'utf8');
  const shell = fs.readFileSync(path.join(ROOT, 'demo/themes.html'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
  const m = catalog.match(new RegExp(`<section class="cat-section" id="${id}">[\\s\\S]*?\\n</section>`));
  if (!m) throw new Error(`demo/catalog.html has no section #${id}`);
  return themes.adapt(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/theme.css"><style>${shell}</style><style>${FREEZE}</style></head>
<body class="m3-body-medium"><main class="demo-main" id="stage">${m[0]}</main>
<script>for (const i of document.querySelectorAll('[data-indeterminate]')) i.indeterminate = true;</script>
</body></html>`, theme);
}

// Runs in the page: every overflow, described.
function inspect(prefix) {
  const SLACK = 1; // sub-pixel rounding
  const out = [];
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1) out.push(`the page scrolls sideways by ${doc.scrollWidth - doc.clientWidth}px`);

  // A parent that scrolls or clips its overflow has decided what happens to
  // it (a carousel, the dense toolbar's clipped row).
  const clips = (cs, axis) => (axis === 'x' ? cs.overflowX : cs.overflowY) !== 'visible';
  // The boxes the demo pages lay components out in.
  const PAGE_BOX = /(^|\s)(cat-specimen|cat-labelled|demo-pair|demo-row|demo-grid)(\s|$)/;
  const where = (el) => {
    const item = el.closest('.cat-item, section, .demo-pair');
    const h = item && item.querySelector('h3, h2, small');
    return h ? ` in "${h.textContent.replace(/\s+/g, ' ').trim().slice(0, 50)}"` : '';
  };
  const name = (el) => {
    const cls = [...el.classList].filter((c) => c.startsWith(`${prefix}-`) || /^(btn|form-|nav|modal|card|dropdown|input-group|list-group)/.test(c));
    return cls.length ? `.${cls.join('.')}` : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).join('.')}` : '');
  };
  const rendered = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: false });

  for (const el of document.body.querySelectorAll('*')) {
    if (/^(SCRIPT|STYLE|TEMPLATE|BR|OPTION|svg)$/i.test(el.tagName) || el.closest('svg')) continue;
    if (!rendered(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.position === 'absolute' || cs.position === 'fixed') continue;
    if (el.closest('dialog:not([open]), [popover]:not(:popover-open)')) continue;
    // Out-of-flow ancestors carry their own boxes (a popover, a sheet); the
    // element is judged against its parent inside them all the same.
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const p = el.parentElement;
    if (!p || p === document.documentElement) continue;
    const pcs = getComputedStyle(p);
    if (cs.display === 'contents' || pcs.display === 'contents' || pcs.display === 'inline') continue;
    const pr = p.getBoundingClientRect();
    const dx = Math.max(pr.left - r.left, r.right - pr.right);
    if (dx > SLACK && !clips(pcs, 'x')) {
      out.push(`${name(el)} sticks out of ${name(p)} by ${Math.round(dx)}px horizontally${where(el)}`);
      continue;
    }
    // Down the page, a component must stay in the box the page put it in
    // (a rail spilling over the next card); inside a component, parts may
    // overhang on purpose (a hit area taller than its bar).
    const dy = Math.max(pr.top - r.top, r.bottom - pr.bottom);
    if (!clips(pcs, 'y') && dy > SLACK && PAGE_BOX.test(String(p.className))) {
      out.push(`${name(el)} sticks out of ${name(p)} by ${Math.round(dy)}px vertically${where(el)}`);
      continue;
    }
    // The element's own text does not fit it (a label running out of a
    // squeezed button); its in-flow children were judged above.
    if (cs.overflowX === 'visible') {
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const t = range.getBoundingClientRect();
        const tx = Math.max(r.left - t.left, t.right - r.right);
        if (t.width && tx > SLACK) {
          out.push(`${name(el)}: its text "${n.nodeValue.trim().slice(0, 20)}" runs ${Math.round(tx)}px out of its box${where(el)}`);
          break;
        }
      }
    }
    // A static dialog sits in the page's flow: it grows with its content
    // rather than scrolling it, so a scrollbar there hides the actions.
    if ([...el.classList].some((c) => c.endsWith('dialog--static')) && el.scrollHeight > el.clientHeight + SLACK) {
      out.push(`${name(el)}: its content is ${el.scrollHeight - el.clientHeight}px taller than its box${where(el)}`);
    }
  }
  return out;
}

async function check(browser, theme, port) {
  const failures = [];
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'en-US' });
    await context.route('**/*', (r) => (r.request().url().startsWith(`http://127.0.0.1:${port}/`) ? r.continue() : r.abort()));
    const page = await context.newPage();
    try {
      for (const id of pages(theme)) {
        for (const dir of ['ltr', 'rtl']) {
          await page.goto(`http://127.0.0.1:${port}/${id}.html`, { waitUntil: 'load' });
          if (dir === 'rtl') await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
          await settle(page);
          const found = await page.evaluate(`(${inspect})(${JSON.stringify(theme.prefix)})`);
          const label = id === 'index' ? 'demo/index.html' : id === 'catalog' ? 'demo/catalog.html' : `theme demo #${id}`;
          for (const f of [...new Set(found)]) failures.push(`${theme.name} ${width}px ${dir} ${label}: ${f}`);
        }
      }
    } finally {
      await context.close();
    }
  }
  return failures;
}

async function run(names = []) {
  const list = themes.built().filter((t) => !names.length || names.includes(t.name));
  const browser = await launch();
  const failures = [];
  try {
    for (const theme of list) {
      const memory = { '/theme.css': themes.css(theme), '/compat.css': themes.css(themes.theme(theme.name, 'bootstrap')) };
      for (const id of pages(theme)) memory[`/${id}.html`] = page(theme, id);
      const server = await serve(ROOT, memory);
      try {
        const found = await check(browser, theme, server.port);
        failures.push(...found);
        console.log(`[overflow] ${theme.name}: ${found.length ? `${found.length} overflow(s)` : `no overflow at ${WIDTHS.join(', ')}px, ltr and rtl`}`);
      } finally {
        server.close();
      }
    }
  } finally {
    await browser.close();
  }
  return failures;
}

const pages = (theme) => ['index', ...(theme.material ? ['catalog'] : []), ...SECTIONS];
const page = (theme, id) => (id === 'index' ? demoPage(theme) : id === 'catalog' ? catalogPage() : sectionPage(theme, id));

module.exports = { run, inspect, page };

if (require.main === module) {
  run(process.argv.slice(2)).then((f) => {
    for (const x of f) console.log(`  ${x}`);
    process.exit(f.length ? 1 : 0);
  });
}
