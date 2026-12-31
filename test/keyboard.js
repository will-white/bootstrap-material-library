// The library's own components, used with the keyboard alone.
//
// m3x ships no JavaScript, so what a key does comes from the browser: a radio
// group moves on the arrows, a popover closes on Escape, a <dialog> hands
// focus back. A stylesheet can still take that away -- a control that is
// display: none cannot be focused, one that is only transparent can be when
// it should not -- and nothing on screen shows it. The specifications are the
// WAI-ARIA Authoring Practices' keyboard sections and WCAG 2.1.1, 2.1.2,
// 2.4.3 and 2.4.7, for what works without a script. In every theme:
//
//   walk      every documented example, Tab by Tab from the top: each stop is
//             on screen, every control on screen is a stop, what is closed is
//             not, and the stops run in reading order;
//   patterns  the components with keys of their own: choices, menus, modals,
//             disclosures, sliders, selects, tooltips, scrollers.
//
// Each example and pattern is shown under the build that draws it: the core
// build, or the one with the Bootstrap layer when it names a Bootstrap class.
//
// How focus looks is test/a11y.js; Bootstrap's own scripted components are
// test/bootstrap-js.js. Left out, since they need a script (docs/, "Yours"):
// arrow keys between role="tab" buttons and among a calendar's days.
//
//   node test/keyboard.js [theme ...]
const { launch } = require('./lib/browser');
const themes = require('./lib/themes');
const { buildFor } = require('./lib/native');
const { examples } = require('./aria');

const VIEWPORT = { width: 1000, height: 800 };
const PATIENCE = 4000;

// Documented examples whose stops do not run as they read, each with why.
const ORDER = [];

const LETTERS = ['a', 'b', 'c'];
const choice = {
  segmented: (type, checked) => `<fieldset class="m3-segmented" aria-label="View">${LETTERS.map((k) => `<label class="m3-segmented__segment" data-face="${k}"><input class="m3-segmented__input" type="${type}" name="g" id="${k}"${checked === k ? ' checked' : ''}><span class="m3-segmented__label">${k}</span></label>`).join('')}</fieldset>`,
  connected: (type, checked) => `<fieldset class="m3-button-group m3-button-group--connected" aria-label="View">${LETTERS.map((k) => `<input class="m3-toggle-input" type="${type}" name="g" id="${k}"${checked === k ? ' checked' : ''}><label class="m3-btn m3-btn--outlined" for="${k}" data-face="${k}">${k}</label>`).join('')}</fieldset>`,
  tabs: (type, checked) => `<div class="m3-tabs">${LETTERS.map((k) => `<input class="m3-tabs__input" type="${type}" name="g" id="${k}"${checked === k ? ' checked' : ''}><label class="m3-tabs__tab" for="${k}" data-face="${k}">${k}</label>`).join('')}</div>`,
  dial: (type, checked) => `<div class="m3-time-picker"><div class="m3-time-picker__dial" role="radiogroup" aria-label="Hour"><span class="m3-time-picker__dial-hand"></span>${Array.from({ length: 12 }, (_, i) => `<label class="m3-time-picker__dial-number" data-face="${LETTERS[i] || i}"><input type="${type}" name="g" id="${LETTERS[i] || `n${i}`}"${checked === LETTERS[i] ? ' checked' : ''}><span>${i + 1}</span></label>`).join('')}</div></div>`,
  period: (type, checked) => `<div class="m3-time-picker"><fieldset class="m3-time-picker__period" aria-label="Period">${LETTERS.slice(0, 2).map((k) => `<label class="m3-time-picker__period-option" data-face="${k}"><input class="m3-time-picker__period-input" type="${type}" name="g" id="${k}"${checked === k ? ' checked' : ''}><span class="m3-time-picker__period-label">${k}</span></label>`).join('')}</fieldset></div>`,
  plain: (cls) => (type, checked) => LETTERS.map((k) => `<label data-face="${k}"><input class="${cls}" type="${type}" name="g" id="${k}"${checked === k ? ' checked' : ''}> ${k}</label>`).join(''),
  chips: (type, checked) => LETTERS.map((k) => `<label class="m3-chip m3-chip--filter" data-face="${k}"><input class="m3-chip__input" type="${type}" name="g" id="${k}"${checked === k ? ' checked' : ''}><span class="m3-chip__label">${k}</span></label>`).join(''),
};
const around = (html) => `<button class="m3-btn m3-btn--text" type="button" id="before">Before</button><div>${html}</div><button class="m3-btn m3-btn--text" type="button" id="after">After</button>`;

const radios = (name, html) => ({ name: `${name}: one stop, the arrows choose`, html: around(html('radio', 'b')), async go(u) {
  await u.focus('#before');
  await u.press('Tab');
  await u.at('b', 'Tab goes to the chosen one');
  const off = await u.paint('a');
  await u.press('ArrowUp');
  await u.at('a', 'an arrow moves to the one before');
  await u.checked('a');
  if ((await u.paint('a')) === off) u.fail('the chosen one looks the same as before it was chosen');
  await u.press('Tab');
  await u.at('after', 'Tab leaves the group');
  await u.press('Shift+Tab');
  await u.at('a', 'Shift+Tab comes back to the chosen one');
} });

const checks = (name, html) => ({ name: `${name}: every one a stop, Space sets it`, html: around(html('checkbox')), async go(u) {
  await u.focus('#before');
  for (const k of LETTERS) { await u.press('Tab'); await u.at(k, 'Tab goes to the next'); }
  const off = await u.paint('c');
  await u.press('Space');
  await u.checked('c');
  if ((await u.paint('c')) === off) u.fail('looks the same set and not set');
  await u.press('Space');
  await u.checked('c', false);
} });

// A trigger and what it opens, popover or modal: closed it holds no stop, it
// opens from the trigger, focus goes in, Escape closes and hands focus back.
const popup = (name, html, { panel, first, key = 'Enter' }) => ({ name: `${name}: opens, takes focus, closes on Escape`, html: around(html), async go(u) {
  await u.focus('#before');
  await u.press('Tab');
  await u.at('t', 'Tab goes to the trigger');
  await u.press('Tab');
  await u.at('after', 'nothing closed is a stop');
  await u.focus('#t');
  await u.press(key);
  await u.shown(panel);
  if ((await u.active()) === 't') await u.press('Tab');
  await u.at(first, 'focus goes to the first item');
  await u.press('Escape');
  await u.gone(panel);
  await u.at('t', 'Escape hands focus back to the trigger');
} });

const items = '<button class="m3-menu__item" type="button" id="one">One</button><button class="m3-menu__item" type="button" id="two">Two</button>';
const modal = (tag, cls, body) => `<button class="m3-btn m3-btn--filled" type="button" id="t" onclick="document.getElementById('p').showModal()">Open</button><${tag} class="${cls}" id="p" aria-label="Panel">${body}</${tag}>`;
const actions = '<div class="m3-dialog__actions"><button class="m3-btn m3-btn--text" type="button" id="one">Cancel</button><button class="m3-btn m3-btn--text" type="button" id="two">OK</button></div>';
const links = (cls) => `<nav aria-label="Main"><a class="${cls}" href="#a" id="one">One</a><a class="${cls}" href="#b" id="two">Two</a></nav>`;

const slider = (name, html, vertical) => ({ name: `slider, ${name}: the keys move its value`, html: around(html), async go(u) {
  await u.focus('#before');
  await u.press('Tab');
  await u.at('s', 'Tab goes to the slider');
  for (const [key, want] of [['ArrowRight', 41], ['ArrowUp', 42], ['ArrowLeft', 41], ['ArrowDown', 40], ['Home', 0], ['End', 100]]) {
    await u.press(key);
    const value = await u.page.evaluate(() => document.getElementById('s').valueAsNumber);
    if (value !== want) u.fail(`${key} takes it to ${value}, not ${want}${vertical ? ' (vertical)' : ''}`);
  }
} });

const SCENARIOS = [
  radios('segmented button', choice.segmented),
  radios('connected button group', choice.connected),
  radios('radio tabs', choice.tabs),
  radios('radio', choice.plain('m3-radio')),
  radios('time picker dial', choice.dial),
  radios('time picker period', choice.period),
  checks('segmented button', choice.segmented),
  checks('connected button group', choice.connected),
  checks('checkbox', choice.plain('m3-checkbox')),
  checks('switch', choice.plain('m3-switch')),
  checks('filter chips', choice.chips),
  popup('menu', `<button class="m3-btn m3-btn--text" type="button" id="t" popovertarget="p">Menu</button><div class="m3-menu" id="p" popover>${items}</div>`, { panel: '#p', first: 'one' }),
  popup('menu, by Space', `<button class="m3-btn m3-btn--text" type="button" id="t" popovertarget="p">Menu</button><div class="m3-menu" id="p" popover>${items}</div>`, { panel: '#p', first: 'one', key: 'Space' }),
  popup('FAB menu', '<div class="m3-fab-menu" style="margin-top:300px"><button class="m3-fab m3-fab-menu__fab" type="button" id="t" popovertarget="p" aria-label="New">+</button><div class="m3-fab-menu__items" id="p" popover><button class="m3-fab-menu__item" type="button" id="one"><span class="m3-fab-menu__label">One</span></button><button class="m3-fab-menu__item" type="button" id="two"><span class="m3-fab-menu__label">Two</span></button></div></div>', { panel: '#p', first: 'one' }),
  popup('dialog', modal('dialog', 'm3-dialog', `<h2 class="m3-dialog__title">Title</h2><div class="m3-dialog__content">Text</div>${actions}`), { panel: '#p', first: 'one' }),
  popup('full-screen dialog', modal('dialog', 'm3-dialog m3-dialog--fullscreen', `<h2 class="m3-dialog__title">Title</h2><div class="m3-dialog__content">Text</div>${actions}`), { panel: '#p', first: 'one' }),
  popup('bottom sheet', modal('dialog', 'm3-sheet--bottom', `<div class="m3-sheet__handle"></div><div class="m3-sheet__slot">${links('m3-list-item')}</div>`), { panel: '#p', first: 'one' }),
  popup('side sheet', modal('dialog', 'm3-sheet--side', `<div class="m3-sheet__slot">${links('m3-list-item')}</div>`), { panel: '#p', first: 'one' }),
  popup('modal drawer', modal('dialog', 'm3-drawer--modal', links('m3-drawer__item')), { panel: '#p', first: 'one' }),
  popup('modal rail', modal('dialog', 'm3-rail--modal', links('m3-rail__item')), { panel: '#p', first: 'one' }),
  { name: 'dialog: Tab stays off the page behind it', html: around(modal('dialog', 'm3-dialog', `<h2 class="m3-dialog__title">Title</h2>${actions}`)), async go(u) {
    await u.focus('#t');
    await u.press('Enter');
    await u.shown('#p');
    for (let i = 0; i < 5; i++) {
      const id = await u.active();
      if (['before', 't', 'after'].includes(id)) return u.fail(`Tab reaches #${id} behind the open dialog`);
      await u.press('Tab');
    }
  } },
  { name: 'split button: the arrow opens the options, the arrows choose', html: around(`<div class="m3-split-button"><button class="m3-btn m3-split-button__action" type="button" id="act">Send</button><button class="m3-btn m3-split-button__toggle" type="button" id="t" popovertarget="p" aria-label="More"></button><div class="m3-menu" id="p" popover>${LETTERS.map((k) => `<label class="m3-menu__item" data-face="${k}"><input class="m3-split-button__option" type="radio" name="g" id="${k}"${k === 'a' ? ' checked' : ''}>${k}</label>`).join('')}</div></div>`), async go(u) {
    await u.focus('#act');
    await u.press('Tab');
    await u.at('t', 'Tab goes on to the arrow');
    await u.press('Enter');
    await u.shown('#p');
    await u.press('Tab');
    await u.at('a', 'Tab goes to the chosen option');
    await u.press('ArrowDown');
    await u.at('b', 'an arrow moves to the next option');
    await u.checked('b');
    await u.press('Escape');
    await u.gone('#p');
    await u.at('t', 'Escape hands focus back to the arrow');
  } },
  { name: 'submenu: opens beside its item, Escape closes one level', html: around(`<button class="m3-btn m3-btn--text" type="button" id="t" popovertarget="p">Menu</button><div class="m3-menu" id="p" popover><button class="m3-menu__item m3-menu__item--submenu" type="button" id="sub" popovertarget="q" style="anchor-name:--sub">Share</button><div class="m3-menu m3-menu--submenu" id="q" popover style="--m3-menu-anchor:--sub">${items}</div><button class="m3-menu__item" type="button" id="next">Rename</button></div>`), async go(u) {
    await u.focus('#t');
    await u.press('Enter');
    await u.press('Tab');
    await u.at('sub', 'Tab goes to the item');
    await u.press('Enter');
    await u.shown('#q');
    await u.press('Tab');
    await u.at('one', 'Tab goes into the submenu');
    await u.press('Escape');
    await u.gone('#q');
    await u.shown('#p');
    // Browsers hand focus back from the outermost popover only. From an inner
    // one, Tab goes on from where it was.
    await u.press('Tab');
    await u.at('next', 'Tab goes on in the parent menu');
    await u.press('Escape');
    await u.gone('#p');
    await u.at('t', 'Escape hands focus back to the trigger');
  } },
  { name: 'disclosure: Enter and Space open it, a group keeps one open', html: around(LETTERS.map((k) => `<details class="m3-disclosure" name="g"><summary id="${k}">${k}</summary><p><a href="#x" id="in-${k}">Link</a></p></details>`).join('')), async go(u) {
    await u.focus('#before');
    await u.press('Tab');
    await u.at('a', 'Tab goes to the summary');
    await u.press('Tab');
    await u.at('b', 'what is closed holds no stop');
    await u.press('Enter');
    await u.shown('#in-b');
    await u.press('Tab');
    await u.at('in-b', 'what is open is a stop');
    await u.press('Tab');
    await u.press('Space');
    await u.shown('#in-c');
    await u.gone('#in-b');
    await u.press('Space');
    await u.gone('#in-c');
  } },
  slider('plain', '<input type="range" class="m3-slider" id="s" value="40" aria-label="Volume">'),
  slider('with its value', '<div class="m3-slider-field" style="--m3-slider-value:40"><input type="range" class="m3-slider" id="s" value="40" aria-label="Volume"><output class="m3-slider__label">40</output></div>'),
  slider('vertical', '<div class="m3-slider-field m3-slider-field--vertical" style="--m3-slider-length:10rem"><input type="range" class="m3-slider" id="s" value="40" aria-label="Volume"></div>', true),
  { name: 'slider, range: both handles are stops', html: around('<div class="m3-slider-field m3-slider-field--range" style="--m3-slider-start:20;--m3-slider-end:70"><input type="range" class="m3-slider" id="lo" value="20" aria-label="Minimum"><input type="range" class="m3-slider" id="hi" value="70" aria-label="Maximum"></div>'), async go(u) {
    await u.focus('#before');
    await u.press('Tab');
    await u.at('lo', 'Tab goes to the lower handle');
    await u.press('Tab');
    await u.at('hi', 'then to the upper one');
  } },
  { name: 'select: opens, moves, picks, and Escape keeps the value', html: around(`<select class="m3-select" id="s" aria-label="Sort">${['Newest', 'Oldest', 'Longest'].map((o) => `<option>${o}</option>`).join('')}</select>`), async go(u) {
    const value = () => u.page.evaluate(() => document.getElementById('s').value);
    await u.focus('#before');
    await u.press('Tab');
    await u.at('s', 'Tab goes to the select');
    await u.press('Space');
    await u.press('ArrowDown');
    await u.press('Enter');
    if ((await value()) !== 'Oldest') u.fail(`Space, Down, Enter picks ${await value()}, not Oldest`);
    await u.press('Space');
    await u.press('ArrowDown');
    await u.press('Escape');
    if ((await value()) !== 'Oldest') u.fail(`Escape leaves ${await value()} picked, not Oldest`);
    await u.at('s', 'Escape hands focus back to the select');
    await u.press('Tab');
    await u.at('after', 'Tab leaves the select');
  } },
  { name: 'tooltip: shows while its trigger has the focus', html: around('<div style="padding:80px"><span class="m3-tooltip-anchor"><button class="m3-btn m3-btn--text" type="button" id="t" aria-describedby="tip">Save</button><span class="m3-tooltip" role="tooltip" id="tip">Saves the draft</span></span></div>'), async go(u) {
    await u.gone('#tip');
    await u.focus('#before');
    await u.press('Tab');
    await u.at('t', 'Tab goes to the trigger');
    await u.shown('#tip');
    await u.press('Tab');
    await u.gone('#tip');
  } },
  { name: 'carousel: a stop, and the arrows scroll it', html: around(`<div class="m3-carousel" tabindex="0" role="region" aria-label="Photos" id="s" style="inline-size:400px">${Array.from({ length: 8 }, (_, i) => `<div class="m3-carousel__item"><div style="height:150px;width:200px">${i}</div></div>`).join('')}</div>`), async go(u) {
    const at = () => u.page.evaluate(() => Math.round(document.getElementById('s').scrollLeft));
    await u.focus('#before');
    await u.press('Tab');
    await u.at('s', 'Tab goes to the track');
    // Pressed until it gets there: the browser merges presses that arrive
    // while it is still scrolling, so a counted burst can stop short.
    const scrolls = (key, there) => u.until(async () => there(await at()) || (await u.press(key), false));
    if (!(await scrolls('ArrowRight', (x) => x > 0))) return u.fail('the arrow keys do not scroll it');
    if (!(await scrolls('ArrowLeft', (x) => x === 0))) u.fail('the arrow keys do not scroll it back');
  } },
  { name: 'input chip: the remove button is a stop of its own', html: around('<label class="m3-chip m3-chip--input"><input class="m3-chip__input" type="checkbox" id="one" aria-labelledby="n"><span class="m3-chip__label" id="n">Ada</span><button class="m3-chip__remove" type="button" id="two" aria-label="Remove Ada"></button></label>'), async go(u) {
    await u.focus('#before');
    await u.press('Tab');
    await u.at('one', 'Tab goes to the chip');
    await u.press('Tab');
    await u.at('two', 'then to its remove button');
    await u.press('Space');
    await u.checked('one', false);
  } },
  { name: 'skip link: shows when it is reached', html: `<a class="visually-hidden-focusable" href="#after" id="t">Skip</a>${around('x')}`, async go(u) {
    await u.press('Tab');
    await u.at('t', 'the first stop');
    const size = await u.page.evaluate(() => { const r = document.getElementById('t').getBoundingClientRect(); return Math.min(r.width, r.height); });
    if (size < 12) u.fail(`is ${size}px with the focus on it`);
  } },
];

// --- in the page ----------------------------------------------------------

/* global document, window, getComputedStyle, CSS */
function helpers() {
  const drawn = (e) => {
    if (!e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = e.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  };
  // What shows a control: itself, or the label or part that stands for it.
  const face = (e) => {
    if (drawn(e)) return e;
    const l = e.closest('label') || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`));
    if (l && drawn(l)) return l;
    return null;
  };
  const inView = (e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth; };
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${typeof e.className === 'string' && e.className ? `.${e.className.trim().split(/\s+/).join('.')}` : ''}`;
  // Every control a person sees and may use, radios once per group.
  const controls = () => {
    const groups = new Set();
    return [...document.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex="0"]')].filter((e) => {
      if (e.disabled || e.matches(':disabled') || e.tabIndex < 0 || e.type === 'hidden' || e.closest('[inert]')) return false;
      if (!face(e)) return false;
      if (e.type === 'radio' && e.name) {
        const g = e.name;
        if (groups.has(g)) return false;
        groups.add(g);
      }
      return true;
    });
  };
  window.__k = { drawn, face, inView, name, controls };
}

async function walk(page, id) {
  const wrong = [];
  const count = await page.evaluate(() => { window.__want = window.__k.controls(); window.__seen = []; return window.__want.length; });
  if (!count) return null;
  for (let i = 0; i < count + 40; i++) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      // A date input has a stop for each of its parts.
      if (window.__seen.length && window.__seen.at(-1).e === e) return {};
      if (window.__seen.some((s) => s.e === e)) return null;
      const f = window.__k.face(e);
      const r = (f || e).getBoundingClientRect();
      const box = { l: r.left + window.scrollX, r: r.right + window.scrollX, t: r.top + window.scrollY, b: r.bottom + window.scrollY };
      const out = { name: window.__k.name(e), hidden: !f, off: !!f && !window.__k.inView(f), back: null };
      const last = window.__seen.at(-1);
      if (last && last.box && f) {
        const row = Math.min(last.box.b, box.b) - Math.max(last.box.t, box.t) > 1;
        if ((row && box.r <= last.box.l + 1) || (box.b <= last.box.t + 1 && box.l < last.box.r - 1)) out.back = window.__k.name(last.e);
      }
      window.__seen.push({ e, box: f && box });
      return out;
    });
    if (!stop) break;
    if (stop.hidden) wrong.push(`${id}: Tab stops on ${stop.name}, which is not drawn`);
    if (stop.off) wrong.push(`${id}: Tab stops on ${stop.name}, off the screen`);
    if (stop.back) wrong.push(`${id}: Tab goes back from ${stop.back} to ${stop.name}`);
  }
  const missed = await page.evaluate(() => window.__want.filter((w) => !window.__seen.some((s) => s.e === w || (w.type === 'radio' && s.e.type === 'radio' && s.e.name === w.name))).map(window.__k.name));
  for (const m of missed) wrong.push(`${id}: ${m} is drawn but Tab never reaches it`);
  return wrong;
}

function user(page, found) {
  const u = {
    page,
    fail: (m) => found.push(m),
    press: (k) => page.keyboard.press(k),
    active: () => page.evaluate(() => document.activeElement && document.activeElement.id),
    focus: (sel) => page.focus(sel),
    async until(fn) {
      const end = Date.now() + PATIENCE;
      while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(30); }
      return false;
    },
    async at(id, what) { if (!(await u.until(async () => (await u.active()) === id))) found.push(`${what}: focus is on ${(await u.active()) || 'nothing'}, not ${id}`); },
    async checked(id, want = true) { if ((await page.evaluate((i) => document.getElementById(i).checked, id)) !== want) found.push(`${id} is ${want ? 'not ' : ''}set`); },
    async shown(sel) { if (!(await u.until(() => page.evaluate((s) => { const e = document.querySelector(s); return !!e && window.__k.drawn(e) && window.__k.inView(e); }, sel)))) found.push(`${sel} does not show`); },
    async gone(sel) { if (!(await u.until(() => page.evaluate((s) => { const e = document.querySelector(s); return !e || !window.__k.drawn(e); }, sel)))) found.push(`${sel} is still on screen`); },
    // How the group of choices is painted, at rest: the choice, its parts, and
    // what a theme draws beside them (a thumb that slides to the chosen one).
    async paint(id) {
      await page.evaluate(() => { for (const a of document.getAnimations()) { try { a.finish(); } catch { /* endless */ } } });
      return page.evaluate((i) => {
        const f = document.querySelector(`[data-face="${i}"]`).parentElement;
        const one = (e, p) => { const s = getComputedStyle(e, p); return ['content', 'color', 'background-color', 'background-image', 'border-color', 'box-shadow', 'transform', 'translate', 'scale', 'opacity', 'inline-size', 'clip-path'].map((k) => s.getPropertyValue(k)).join(); };
        return [f, ...f.querySelectorAll('*')].flatMap((e) => [one(e), one(e, '::before'), one(e, '::after')]).join('|');
      }, id);
    },
  };
  return u;
}

async function run(opts = {}) {
  const wanted = opts.themes || (require.main === module ? process.argv.slice(2) : []);
  const built = themes.built().filter((t) => !wanted.length || wanted.includes(t.name));
  const failures = [];
  const used = new Set();
  const list = examples();
  const drawn = { core: list.filter((e) => buildFor(e.html) === 'core'), bootstrap: list.filter((e) => buildFor(e.html) === 'bootstrap') };
  const walked = { core: Infinity, bootstrap: Infinity };
  const browser = await launch();
  const check = async (theme) => {
    const context = await browser.newContext({ viewport: VIEWPORT, reducedMotion: 'reduce', locale: 'en-US' });
    await context.route('**/*', (r) => r.abort());
    const page = await context.newPage();
    await page.addInitScript(helpers);
    const css = `<style>${themes.css(theme)}</style>`;
    // One page, its body changed for each case: the stylesheet is parsed once.
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8">${css}</head><body></body></html>`);
    await page.evaluate(helpers);
    const show = async (html) => {
      await page.evaluate((h) => { window.scrollTo(0, 0); document.body.innerHTML = h; for (const a of document.links) a.addEventListener('click', (e) => e.preventDefault()); }, themes.adapt(html, theme));
      // A click at the top puts the next Tab at the start of the document.
      await page.evaluate(() => { document.body.tabIndex = -1; document.body.focus(); document.body.removeAttribute('tabindex'); });
    };
    let n = 0;
    for (const e of drawn[theme.build]) {
      await show(`<div style="padding:24px">${e.html}</div>`);
      const wrong = await walk(page, e.id);
      if (!wrong) continue;
      n++;
      for (const w of wrong) {
        const k = ORDER.findIndex((o) => w.includes('goes back') && w.startsWith(o.where));
        if (k >= 0) used.add(k);
        else failures.push(`${theme.label}: ${w}`);
      }
    }
    walked[theme.build] = Math.min(walked[theme.build], n);
    for (const s of SCENARIOS) {
      if (buildFor(s.html) !== theme.build) continue;
      const found = [];
      await show(s.html);
      await s.go(user(page, found));
      for (const f of found) failures.push(`${theme.label}: ${s.name}: ${f}`);
    }
    await context.close();
  };
  try {
    const queue = [...built, ...themes.built('bootstrap').filter((t) => !wanted.length || wanted.includes(t.name))];
    await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await check(queue.shift()); }));
  } finally {
    await browser.close();
  }
  if (!wanted.length) ORDER.forEach((o, i) => { if (!used.has(i)) failures.push(`ORDER entry ${o.where} matched nothing: remove it`); });
  if (walked.core < 40) failures.push(`only ${walked.core} native examples walked`);
  if (!failures.length) console.log(`[keyboard] ${built.length} themes: Tab walks ${walked.core} native documented examples in order, and ${walked.bootstrap} of Bootstrap's, ${SCENARIOS.length} keyboard patterns work`);
  return failures;
}

module.exports = { run, walk, helpers };

if (require.main === module) {
  run().then((f) => {
    for (const x of f) console.log(`  ${x}`);
    process.exit(f.length ? 1 : 0);
  });
}
