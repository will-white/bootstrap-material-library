// Bootstrap's own JavaScript (the installed bootstrap.bundle.js) driving
// every built theme: the README says it keeps working through the
// state-class contract, so each plugin is driven by real clicks and keys
// under stock bootstrap.css and under the theme, and the two traces must be
// the same: the plugin's shown/hidden event fired, what is visible, where
// focus went, the ARIA state, and the edge or side the element took.
// test/bootstrap-js.js uses each plugin at length, in Chromium; this one
// compares, in every engine.
//
// Every theme runs in Chromium; Material and the Bootstrap theme also in
// Firefox and WebKit, where they are installed (CI installs both: npx
// playwright-core install firefox webkit).
const fs = require('fs');
const path = require('path');
const pw = require('playwright-core');
const { launch } = require('./lib/browser');
const themes = require('./lib/themes');

const DIST = path.join(path.dirname(require.resolve('bootstrap/package.json')), 'dist');
const JS = fs.readFileSync(path.join(DIST, 'js/bootstrap.bundle.js'), 'utf8');
const STOCK = fs.readFileSync(path.join(DIST, 'css/bootstrap.css'), 'utf8');

const SIDES = ['start', 'end', 'top', 'bottom'];
const drop = (dir) => `<div class="${dir} d-inline-block"><button id="${dir}-b" class="btn btn-primary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">m</button>
  <ul id="${dir}" class="dropdown-menu"><li><a class="dropdown-item" id="${dir}-1" href="#">One</a></li><li><a class="dropdown-item" href="#">Two</a></li></ul></div>`;

const PAGE = `<body style="margin:0;padding:260px 400px;height:1800px">
<div id="bar">${['dropdown', 'dropup', 'dropend', 'dropstart'].map(drop).join('\n')}</div>
<button id="modal-b" class="btn" data-bs-toggle="modal" data-bs-target="#modal">m</button>
<div class="modal fade" id="modal" tabindex="-1" aria-label="M"><div class="modal-dialog"><div class="modal-content"><div class="modal-header"><button id="modal-x" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body">Body</div></div></div></div>
${SIDES.map((s) => `<button id="off-${s}-b" class="btn" data-bs-toggle="offcanvas" data-bs-target="#off-${s}">${s}</button>
<div class="offcanvas offcanvas-${s}" id="off-${s}" tabindex="-1" aria-label="${s}"><div class="offcanvas-body"><button id="off-${s}-x" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div></div>`).join('\n')}
<button id="col-b" class="btn" data-bs-toggle="collapse" data-bs-target="#col" aria-expanded="false">c</button><div class="collapse" id="col"><p>Text</p></div>
<div class="accordion" id="acc">${[1, 2].map((n) => `<div class="accordion-item"><h2 class="accordion-header"><button id="acc${n}-b" class="accordion-button${n > 1 ? ' collapsed' : ''}" data-bs-toggle="collapse" data-bs-target="#acc${n}">${n}</button></h2><div id="acc${n}" class="accordion-collapse collapse${n > 1 ? '' : ' show'}" data-bs-parent="#acc"><div class="accordion-body">Body</div></div></div>`).join('')}</div>
<ul class="nav nav-tabs" role="tablist">${[1, 2].map((n) => `<li class="nav-item"><button id="tab${n}-b" class="nav-link${n > 1 ? '' : ' active'}" data-bs-toggle="tab" data-bs-target="#tab${n}" role="tab" aria-selected="${n < 2}">${n}</button></li>`).join('')}</ul>
<div class="tab-content">${[1, 2].map((n) => `<div class="tab-pane fade${n > 1 ? '' : ' show active'}" id="tab${n}">Pane ${n}</div>`).join('')}</div>
<div class="alert alert-warning alert-dismissible fade show" id="alert">A<button id="alert-x" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button></div>
<div class="toast fade" id="toast" data-bs-autohide="false"><div class="toast-body">T<button id="toast-x" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button></div></div>
<div id="car" class="carousel slide" style="width:300px"><div class="carousel-inner"><div class="carousel-item active" id="car1"><div style="height:80px">1</div></div><div class="carousel-item" id="car2"><div style="height:80px">2</div></div></div><button id="car-next" class="carousel-control-next" data-bs-target="#car" data-bs-slide="next"><span class="carousel-control-next-icon"></span></button></div>
${SIDES.map((s) => `<button id="tip-${s}" class="btn" data-bs-toggle="tooltip" data-bs-placement="${{ start: 'left', end: 'right' }[s] || s}" title="Tip">t</button> <button id="pop-${s}" class="btn" data-bs-toggle="popover" data-bs-placement="${{ start: 'left', end: 'right' }[s] || s}" title="T" data-bs-content="Body">p</button>`).join('\n')}
</body>`;

// [step, plugin event and the element that fires it, what to do, what to look at]
const click = (id) => (page) => page.click(`#${id}`);
const key = (k) => (page) => page.keyboard.press(k);
const STEPS = [
  ...['dropdown', 'dropup', 'dropend', 'dropstart'].flatMap((d) => [
    [`${d} opens`, `shown.bs.dropdown #${d}-b`, click(`${d}-b`), { see: [d], beside: [d, `${d}-b`], aria: [`${d}-b`] }],
    [`${d} arrow key`, null, key('ArrowDown'), { see: [d] }],
    [`${d} Escape`, `hidden.bs.dropdown #${d}-b`, key('Escape'), { see: [d], aria: [`${d}-b`] }],
  ]),
  ['modal opens', 'shown.bs.modal #modal', click('modal-b'), { see: ['modal', 'modal-x'], within: 'modal-x', backdrop: true }],
  ['modal Escape', 'hidden.bs.modal #modal', key('Escape'), { see: ['modal'], backdrop: true }],
  ['modal reopens', 'shown.bs.modal #modal', click('modal-b'), { see: ['modal'] }],
  ['modal dismissed', 'hidden.bs.modal #modal', click('modal-x'), { see: ['modal'] }],
  ...SIDES.flatMap((s) => [
    // Closed, it waits past its edge: that is where it slides in from.
    [`offcanvas ${s} at rest`, null, () => {}, { parked: `off-${s}` }],
    [`offcanvas ${s} opens`, `shown.bs.offcanvas #off-${s}`, click(`off-${s}-b`), { see: [`off-${s}`], edge: `off-${s}`, backdrop: true }],
    [`offcanvas ${s} dismissed`, `hidden.bs.offcanvas #off-${s}`, click(`off-${s}-x`), { see: [`off-${s}`], edge: `off-${s}`, backdrop: true }],
  ]),
  ['collapse opens', 'shown.bs.collapse #col', click('col-b'), { see: ['col'], aria: ['col-b'] }],
  ['collapse closes', 'hidden.bs.collapse #col', click('col-b'), { see: ['col'], aria: ['col-b'] }],
  ['accordion switches', 'shown.bs.collapse #acc2', click('acc2-b'), { see: ['acc1', 'acc2'], aria: ['acc1-b', 'acc2-b'] }],
  ['tab switches', 'shown.bs.tab #tab2-b', click('tab2-b'), { see: ['tab1', 'tab2'], aria: ['tab1-b', 'tab2-b'] }],
  ['tab arrow key', 'shown.bs.tab #tab1-b', key('ArrowLeft'), { see: ['tab1', 'tab2'], aria: ['tab1-b', 'tab2-b'] }],
  ['alert dismissed', 'closed.bs.alert #alert', click('alert-x'), { see: ['alert'] }],
  ['toast shows', 'shown.bs.toast #toast', (page) => page.evaluate(() => window.bootstrap.Toast.getOrCreateInstance('#toast').show()), { see: ['toast'] }],
  ['toast dismissed', 'hidden.bs.toast #toast', click('toast-x'), { see: ['toast'] }],
  ['carousel next', 'slid.bs.carousel #car', click('car-next'), { see: ['car1', 'car2'] }],
  ...SIDES.flatMap((s) => [
    [`tooltip ${s} shows`, `shown.bs.tooltip #tip-${s}`, (page) => page.hover(`#tip-${s}`), { tip: `tip-${s}` }],
    [`tooltip ${s} hides`, `hidden.bs.tooltip #tip-${s}`, (page) => page.mouse.move(2, 2), { tip: `tip-${s}` }],
    [`popover ${s} shows`, `shown.bs.popover #pop-${s}`, click(`pop-${s}`), { tip: `pop-${s}` }],
    [`popover ${s} hides`, `hidden.bs.popover #pop-${s}`, click(`pop-${s}`), { tip: `pop-${s}` }],
  ]),
];

// How long an event or an element may take, in ms. How fast Bootstrap is is
// test/bootstrap-js.js's matter; here a slow machine must not read as "never".
const PATIENCE = 20000;

// In the page. Focus leaves a hidden element on the next frame.
async function look(want) {
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  for (const a of document.getAnimations()) { try { a.finish(); } catch {} }
  const vw = document.documentElement.clientWidth;
  const vh = innerHeight;
  const visible = (el) => {
    if (!el) return 'absent';
    let opacity = 1;
    for (let e = el; e; e = e.parentElement) opacity *= +getComputedStyle(e).opacity;
    const r = el.getBoundingClientRect();
    return getComputedStyle(el).visibility !== 'hidden' && opacity > 0.4 && r.width > 1 && r.height > 1 && r.right > 1 && r.left < vw - 1 ? 'visible' : 'hidden';
  };
  const side = (el, by) => {
    const [a, b] = [el.getBoundingClientRect(), by.getBoundingClientRect()];
    if (a.bottom <= b.top + 1) return 'above';
    if (a.top >= b.bottom - 1) return 'below';
    if (a.right <= b.left + 1) return 'left';
    return a.left >= b.right - 1 ? 'right' : 'over';
  };
  const $ = (id) => document.getElementById(id);
  const out = { focus: document.activeElement.id || document.activeElement.tagName };
  for (const id of want.see || []) out[id] = visible($(id));
  for (const id of want.aria || []) out[`${id} aria`] = ['aria-expanded', 'aria-selected'].map((a) => $(id).getAttribute(a)).join();
  if (want.beside) out.side = side($(want.beside[0]), $(want.beside[1]));
  if (want.within) {
    const r = $(want.within).getBoundingClientRect();
    out.reachable = $(want.within).contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  }
  if (want.backdrop) out.backdrop = visible(document.querySelector('.modal-backdrop, .offcanvas-backdrop'));
  if (want.edge && visible($(want.edge)) === 'visible') {
    const r = $(want.edge).getBoundingClientRect();
    out.edges = [['left', r.left <= 1], ['right', r.right >= vw - 1], ['top', r.top <= 1], ['bottom', r.bottom >= vh - 1]].filter(([, on]) => on).map(([n]) => n).join();
  }
  if (want.parked) {
    const r = $(want.parked).getBoundingClientRect();
    out.parked = [['left', r.right <= 1], ['right', r.left >= vw - 1], ['top', r.bottom <= 1], ['bottom', r.top >= vh - 1]].filter(([, on]) => on).map(([n]) => n).join() || 'on screen';
  }
  if (want.tip) {
    const id = $(want.tip).getAttribute('aria-describedby');
    const el = id && $(id);
    out.tip = visible(el);
    if (el) out.tipSide = side(el, $(want.tip));
  }
  return out;
}

// Some plugins fire their event before a fade ends, and a theme may fade
// where stock does not: read until two readings 60ms apart agree with stock's
// (or, for stock itself, with each other), for a second at most.
async function settled(page, want, expected) {
  let last = '';
  let now;
  for (let i = 0; i < 16; i++) {
    now = await page.evaluate(look, want);
    const text = JSON.stringify(now);
    if (text === last && (!expected || text === JSON.stringify(expected))) break;
    last = text;
    await page.waitForTimeout(60);
  }
  return now;
}

async function trace(browser, css, reference) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.setDefaultTimeout(PATIENCE);
  try {
    await page.setContent(`<!doctype html><html><head><style>${css}</style></head>${PAGE}</html>`);
    await page.addScriptTag({ content: JS });
    await page.evaluate(() => {
      document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => new window.bootstrap.Tooltip(el, { trigger: 'hover', fallbackPlacements: [] }));
      document.querySelectorAll('[data-bs-toggle="popover"]').forEach((el) => new window.bootstrap.Popover(el, { fallbackPlacements: [] }));
    });
    const steps = [];
    for (const [name, event, act, want] of STEPS) {
      let result;
      try {
        if (event) {
          const [type, sel] = event.split(' ');
          await page.evaluate(([t, s, PATIENCE]) => {
            window.fired = new Promise((ok) => {
              document.querySelector(s).addEventListener(t, () => ok(true), { once: true });
              setTimeout(() => ok(false), PATIENCE);
            });
          }, [type, sel, PATIENCE]);
        }
        await act(page);
        const fired = event ? await page.evaluate(() => window.fired) : true;
        const { fired: _, ...expected } = reference ? reference.steps[steps.length][1] : {};
        result = { fired, ...(await settled(page, want, reference && expected)) };
      } catch (e) {
        result = { error: e.message.split('\n')[0] };
      }
      steps.push([name, result]);
    }
    return { steps, errors };
  } finally {
    await page.close();
  }
}

async function run() {
  const failures = [];
  const engines = [['chromium', () => launch()], ...['firefox', 'webkit'].filter((n) => fs.existsSync(pw[n].executablePath())).map((n) => [n, () => pw[n].launch()])];
  const skipped = ['firefox', 'webkit'].filter((n) => !engines.some(([e]) => e === n));
  await Promise.all(engines.map(async ([engine, open]) => {
    const browser = await open();
    try {
      const built = themes.built('bootstrap').filter((t) => engine === 'chromium' || t.name === 'material' || t.name === 'bootstrap');
      const reference = await trace(browser, STOCK);
      // Stock itself must work here, or the comparison means nothing.
      for (const [name, r] of reference.steps) if (r.error || r.fired === false) failures.push(`${engine}: under stock Bootstrap "${name}" did not run (${r.error || 'its event never fired'}): the test page is broken`);
      const traces = await Promise.all(built.map((t) => trace(browser, themes.css(t), reference)));
      traces.forEach((got, i) => {
        const at = `${engine} ${built[i].name}`;
        for (const e of got.errors) failures.push(`${at}: script error ${e}`);
        got.steps.forEach(([name, r], n) => {
          const want = reference.steps[n][1];
          const diff = [...new Set([...Object.keys(want), ...Object.keys(r)])].filter((k) => want[k] !== r[k]).map((k) => `${k} ${r[k]}, stock ${want[k]}`);
          if (diff.length) failures.push(`${at}: ${name}: ${diff.join('; ')}`);
        });
      });
    } finally {
      await browser.close();
    }
  }));
  console.log(`[bootstrap-parity] ${STEPS.length} steps of bootstrap.bundle.js per theme in ${engines.map(([n]) => n).join(', ')}${skipped.length ? ` (${skipped.join(', ')} not installed: skipped)` : ''}${failures.length ? '' : ': as under stock'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.log(`  ${x}`)); process.exit(f.length ? 1 : 0); });
