// Phone screens: what floats over a phone-sized page stays on the screen, and
// a bar with more tabs than fit scrolls rather than overprinting them.
//
// Renders, for every built theme at 320x568, 360x740 and 390x844 (touch,
// left to right and right to left), a page of the cases a phone makes hard
// (test/overflow.js covers in-flow layout; this covers what it leaves out:
// out-of-flow overlays, and a tab label drawn outside its tab), and fails
// when
//   tooltips  a plain or rich tooltip on a trigger at the inline start, the
//             middle or the inline end of the screen, or a --floating one at
//             the top corner, runs past an edge of the screen, or covers its
//             own trigger (it sits above it, or below when there is no room);
//   tabs      a label in a scrollable tab bar (.m3-tabs, Bootstrap's
//             .nav-tabs) with more tabs than fit runs out of its tab (the
//             bar scrolls, or Bootstrap's wraps);
//   menus     a split button's popover menu, opened at either end of a row
//             near the bottom of the screen, runs past it;
//   dialogs   a modal dialog, a full-screen dialog or a modal bottom sheet
//             with more content than the screen holds runs past it, or its
//             last action cannot be hit without scrolling the page.
//
// Tooltips are measured shown (a rule forces their opacity and visibility):
// placement is what is judged, not the reveal (test/motion.js).
//
//   node test/mobile.js [theme...]   print every finding
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');

const ROOT = themes.ROOT;
const SCREENS = [[320, 568], [360, 740], [390, 844]];
const FREEZE = `*, *::before, *::after { transition: none !important; animation: none !important; }`;
const ICON = '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>';
const LONG = Array.from({ length: 12 }, (_, i) => `<p>Paragraph ${i + 1}: anonymous location data is sent even when no apps are running.</p>`).join('');
const TABS = ['Overview', 'Specifications', 'Reviews', 'Questions', 'Related', 'Accessories'];

const tip = (id, trigger, rich) => `<span class="m3-tooltip-anchor" data-tip="${id}">${trigger}<span class="m3-tooltip${rich ? ' m3-tooltip--rich' : ''}" role="tooltip">${rich ? '<span class="m3-tooltip__title">Rich tooltip</span> Rich tooltips bring attention to a particular element or feature that warrants the user\'s focus.' : 'Saves the current draft to this device'}</span></span>`;
const iconBtn = (label) => `<button class="m3-icon-btn" type="button" aria-label="${label}">${ICON}</button>`;
const btn = (label) => `<button class="m3-btn m3-btn--outlined" type="button">${label}</button>`;
const split = (id) => `<div class="m3-split-button"><button class="m3-btn m3-split-button__action" type="button">Send</button><button class="m3-btn m3-split-button__toggle" type="button" popovertarget="${id}" aria-label="More"></button><div class="m3-menu" id="${id}" popover data-menu="${id}"><button class="m3-menu__item" type="button">Schedule send for later today</button><button class="m3-menu__item" type="button">Send now</button></div></div>`;

const PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/theme.css"><style>${FREEZE}
body { margin: 0; }
.edge { display: flex; justify-content: space-between; align-items: center; padding: 8px; }
.gap { block-size: 160px; }
[data-force] [role="tooltip"] { opacity: 1 !important; visibility: visible !important; }
</style></head><body class="m3-body-medium">
<div class="edge" id="top"><button class="m3-icon-btn" type="button" aria-label="Top" style="anchor-name: --m3-tooltip-anchor">${ICON}</button><span class="m3-tooltip m3-tooltip--floating" role="tooltip" data-floating>A floating tooltip at the top of the screen</span>${tip('top end', iconBtn('Top end'))}</div>
<div class="gap"></div>
<div class="edge">${tip('plain start', iconBtn('Start'))}${tip('plain middle', iconBtn('Middle'))}${tip('plain end', iconBtn('End'))}</div>
<div class="gap"></div>
<div class="edge">${tip('rich start', btn('Info'), true)}${tip('rich end', btn('Info'), true)}</div>
<div class="gap"></div>
<nav class="m3-tabs" data-tabs="tabs">${TABS.map((t, i) => `<button class="m3-tabs__tab"${i ? '' : ' aria-current="page"'} type="button">${t}</button>`).join('')}</nav>
<nav class="m3-tabs m3-tabs--secondary" data-tabs="secondary tabs">${TABS.map((t, i) => `<button class="m3-tabs__tab"${i ? '' : ' aria-current="page"'} type="button">${t}</button>`).join('')}</nav>
<ul class="nav nav-tabs" data-tabs=".nav-tabs">${TABS.map((t, i) => `<li class="nav-item"><a class="nav-link${i ? '' : ' active" aria-current="page'}" href="#">${t}</a></li>`).join('')}</ul>
<div class="edge">${split('menu-start')}${split('menu-end')}</div>
<dialog class="m3-dialog" data-dialog="dialog"><h2 class="m3-dialog__title">Use location?</h2><div class="m3-dialog__content">${LONG}</div><div class="m3-dialog__actions"><button class="m3-btn m3-btn--text" type="button">Disagree</button><button class="m3-btn m3-btn--text" type="button">Agree</button></div></dialog>
<dialog class="m3-dialog m3-dialog--fullscreen" data-dialog="full-screen dialog"><h2 class="m3-dialog__title">New event</h2><div class="m3-dialog__content">${LONG}</div><div class="m3-dialog__actions"><button class="m3-btn m3-btn--text" type="button">Save</button></div></dialog>
<dialog class="m3-sheet--bottom" data-dialog="bottom sheet"><div class="m3-sheet__handle"></div><div class="m3-sheet__slot"><h2>Share</h2>${LONG}<button class="m3-btn m3-btn--text" type="button">Close</button></div></dialog>
</body></html>`;

// Without the Bootstrap tab bar, for the core build, which does not style it.
const CORE_PAGE = PAGE.replace(/<ul class="nav nav-tabs".*<\/ul>\n/, '');

// Runs in the page: tooltips and tab bars.
function inspect() {
  const out = [];
  const W = document.documentElement.clientWidth, H = innerHeight;
  const px = (n) => Math.round(n);
  const off = (r) => {
    const s = [];
    if (r.left < -0.5) s.push(`${px(-r.left)}px past the left edge`);
    if (r.right > W + 0.5) s.push(`${px(r.right - W)}px past the right edge`);
    if (r.top < -0.5) s.push(`${px(-r.top)}px past the top`);
    if (r.bottom > H + 0.5) s.push(`${px(r.bottom - H)}px past the bottom`);
    return s.join(', ');
  };
  const covers = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
  const pairs = [...document.querySelectorAll('[data-tip]')].map((a) => [a.dataset.tip, a.querySelector('[role="tooltip"]'), a.firstElementChild]);
  const f = document.querySelector('[data-floating]');
  pairs.push(['floating', f, f.previousElementSibling]);
  for (const [name, t, trigger] of pairs) {
    const a = trigger.getBoundingClientRect();
    if (a.top < 0 || a.bottom > H) continue; // judged when its row is in view
    const r = t.getBoundingClientRect();
    if (!r.width) continue; // a --floating tooltip without anchor positioning is display: none
    const o = off(r);
    if (o) out.push(`tooltip ${name}: ${o}`);
    if (covers(r, a)) out.push(`tooltip ${name}: covers its own trigger`);
  }
  for (const bar of document.querySelectorAll('[data-tabs]')) {
    for (const tab of bar.querySelectorAll('.m3-tabs__tab, .ui-tabs__tab, .nav-link')) {
      const r = tab.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(tab);
      const t = range.getBoundingClientRect();
      const d = Math.max(r.left - t.left, t.right - r.right);
      if (d > 1) out.push(`${bar.dataset.tabs}: "${tab.textContent.trim()}" runs ${px(d)}px out of its tab`);
    }
  }
  return out;
}

// Runs in the page: is an overlay on the screen, and can its last action be hit?
function onScreen(sel) {
  const el = document.querySelector(sel);
  const W = document.documentElement.clientWidth, H = innerHeight;
  const r = el.getBoundingClientRect();
  const out = [];
  if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5) out.push(`runs past the screen (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)} on ${W}x${H})`);
  const last = [...el.querySelectorAll('button')].pop();
  const b = last.getBoundingClientRect();
  const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
  if (!hit || !last.contains(hit)) out.push(`its last action "${last.textContent.trim()}" cannot be hit (${Math.round(b.top)}px down a ${H}px screen)`);
  return out;
}

async function check(browser, theme, port) {
  const failures = [];
  for (const [width, height] of SCREENS) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, deviceScaleFactor: 1, reducedMotion: 'reduce', locale: 'en-US' });
    await context.route('**/*', (r) => (r.request().url().startsWith(`http://127.0.0.1:${port}/`) ? r.continue() : r.abort()));
    const page = await context.newPage();
    try {
      for (const dir of ['ltr', 'rtl']) {
        const label = `${theme.name} ${width}x${height} ${dir}`;
        const open = async () => {
          await page.goto(`http://127.0.0.1:${port}/mobile.html`, { waitUntil: 'load' });
          await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
          await settle(page);
        };
        await open();
        // Each row of tooltips in view in turn, from the top of the page.
        await page.evaluate(() => document.body.setAttribute('data-force', ''));
        for (const y of [0, 160, 320]) {
          // Anchor positioning follows the scroll on the next frames.
          await page.evaluate((top) => { scrollTo(0, top); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, y);
          await settle(page);
          for (const f of await page.evaluate(`(${inspect})()`)) failures.push(`${label}: ${f}`);
        }
        await open();
        for (const id of ['menu-start', 'menu-end']) {
          await page.evaluate((i) => {
            const s = document.querySelector(`[popovertarget="${i}"]`);
            s.scrollIntoView({ block: 'center' });
            document.getElementById(i).showPopover({ source: s });
          }, id);
          await settle(page);
          for (const f of await page.evaluate(onScreen, `#${id}`)) if (!/last action/.test(f)) failures.push(`${label}: ${id}: ${f}`);
          await page.evaluate((i) => document.getElementById(i).hidePopover(), id);
        }
        for (const name of ['dialog', 'full-screen dialog', 'bottom sheet']) {
          await open();
          await page.evaluate((n) => document.querySelector(`[data-dialog="${n}"]`).showModal(), name);
          await settle(page);
          for (const f of await page.evaluate(onScreen, `[data-dialog="${name}"]`)) failures.push(`${label}: ${name}: ${f}`);
        }
      }
    } finally {
      await context.close();
    }
  }
  return [...new Set(failures)];
}

async function run(names = []) {
  if (CORE_PAGE === PAGE) throw new Error('mobile: the Bootstrap tab bar is still on the core page');
  const list = [...themes.built().map((t) => [t, CORE_PAGE]), ...themes.built('bootstrap').map((t) => [t, PAGE])]
    .filter(([t]) => !names.length || names.includes(t.name));
  const browser = await launch();
  const failures = [];
  try {
    for (const [theme, html] of list) {
      const server = await serve(ROOT, { '/theme.css': themes.css(theme), '/mobile.html': themes.adapt(html, theme) });
      try {
        const found = await check(browser, theme, server.port);
        failures.push(...found);
        console.log(`[mobile] ${theme.name}${html === PAGE ? ' with Bootstrap' : ''}: ${found.length ? `${found.length} finding(s)` : `on screen at ${SCREENS.map((s) => s.join('x')).join(', ')}, ltr and rtl`}`);
      } finally {
        server.close();
      }
    }
  } finally {
    await browser.close();
  }
  return failures;
}

module.exports = { run, PAGE };

if (require.main === module) {
  run(process.argv.slice(2)).then((f) => {
    for (const x of f) console.log(`  ${x}`);
    process.exit(f.length ? 1 : 0);
  });
}
