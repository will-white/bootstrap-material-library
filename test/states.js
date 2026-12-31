// States: interaction feedback goes where the pointer is and nowhere else.
//
// In every theme, light and dark, on test/fixtures/sink.html with
// test/fixtures/states.html's specimens added:
//
//   disabled   every disabled control (:disabled, aria-disabled="true",
//              .disabled) is hovered and pressed; any change to the computed
//              paint of the control, its wrapper, its parts or their pseudo-
//              elements, or to the pixels around it, fails. A disabled
//              control has no hover or pressed state (M3 States; every theme
//              the library draws says the same).
//   read-only  read-only text inputs are hovered; a change fails. A value
//              that cannot be edited invites no editing.
//   card       a button inside an interactive card is hovered and pressed;
//              a change to the card's background fails. The state layer
//              belongs to the control under the pointer, not to every
//              interactive ancestor it sits in. Hovering and pressing the
//              card's own surface must still paint, and must not repaint
//              the buttons inside it.
//   at rest    a disabled text field, select and .form-control must not
//              look enabled: its border/indicator and its label (or value)
//              must differ from the enabled one's.
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

const ROOT = path.resolve(__dirname, '..');
const SCHEMES = ['light', 'dark'];
// Transitions and animations off: each snapshot is the state's end value.
const STILL = '<style>*,*::before,*::after{transition:none!important;animation:none!important}</style>';

const PAINT = [
  'background-color', 'background-image', 'color', 'opacity', 'box-shadow', 'filter',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'outline-color', 'outline-width', 'outline-style', 'text-decoration-color',
  'transform', 'translate', 'scale', 'width', 'height', 'inset-block-start', 'inset-inline-start',
  'fill', 'stroke', 'accent-color', 'mask-image', 'clip-path',
];

// In the page: tag the controls under test and describe them.
function tag() {
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && !el.closest('[popover]:not(:popover-open), details:not([open]) > :not(summary)');
  };
  const name = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}${el.id ? '#' + el.id : ''}`;
  // The visible face of a control: itself, or the label that draws a hidden
  // input (a chip, a segment, a .btn-check's button).
  const face = (el) => (shown(el) ? el : [...(el.labels || [])].find(shown) || (el.closest('label') && shown(el.closest('label')) ? el.closest('label') : null));
  // Out of the way: what is fixed to the viewport (the fixture's open
  // modals, offcanvas and sheets) would cover the controls under test.
  for (const el of document.querySelectorAll('#sink *')) {
    if (getComputedStyle(el).position === 'fixed' || el.matches(':modal, :popover-open')) el.style.setProperty('display', 'none', 'important');
  }
  const out = { disabled: [], readonly: [] };
  let n = 0;
  for (const el of document.querySelectorAll('#sink :is(:disabled, [aria-disabled="true"], .disabled):not(fieldset, option, optgroup)')) {
    if (el.parentElement.closest(':disabled, [aria-disabled="true"], .disabled')) continue;
    const f = face(el);
    if (!f) continue;
    f.dataset.stFace = n;
    out.disabled.push({ n: n++, name: name(el) });
  }
  for (const el of document.querySelectorAll('#sink :is(input, textarea):read-only:not(:disabled, [type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"], [type="reset"], [type="file"], [type="color"], [type="hidden"])')) {
    if (!shown(el)) continue;
    el.dataset.stFace = n;
    out.readonly.push({ n: n++, name: name(el) });
  }
  return out;
}

// In the page: the computed paint of a face's control and its surroundings
// (the wrapper chain up to the section, the parent's whole subtree), with
// pseudo-elements.
function paint([n, props]) {
  const f = document.querySelector(`[data-st-face="${n}"]`);
  const set = new Set();
  for (let a = f; a && a.tagName !== 'SECTION'; a = a.parentElement) set.add(a);
  const scope = f.parentElement && f.parentElement.tagName !== 'SECTION' ? f.parentElement : f;
  for (const d of scope.querySelectorAll('*')) set.add(d);
  for (const d of f.querySelectorAll('*')) set.add(d);
  const out = {};
  let i = 0;
  for (const el of set) {
    const key = `${i++}:${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''}`;
    for (const ps of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, ps);
      if (ps && cs.content === 'none') continue;
      for (const p of props) out[`${key}${ps || ''} ${p}`] = cs.getPropertyValue(p);
    }
  }
  return out;
}

function diffPaint(a, b) {
  return Object.keys(a).filter((k) => a[k] !== b[k]).map((k) => `${k}: ${a[k]} -> ${b[k]}`);
}

function changedPixels(a, b) {
  let n = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 6) n++;
  }
  return n;
}

// A shot of `clip` (viewport coordinates) straight from the compositor:
// what page.screenshot() takes, without its per-shot preparation (it
// restyles the whole fixture twice a shot to hide carets and sync
// animations; carets are hidden once for the whole page in check(), and
// nothing animates). Each shot waits for a new frame.
async function shot(page, clip) {
  const { cdp, scroll } = page.__shot;
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: false, clip: { ...clip, x: clip.x + scroll.x, y: clip.y + scroll.y, scale: 1 } });
  return PNG.sync.read(Buffer.from(data, 'base64'));
}

async function probe(page, item, kinds, label, failures) {
  const face = page.locator(`[data-st-face="${item.n}"]`);
  await face.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const bb = await face.boundingBox();
  page.__shot.scroll = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
  const vp = page.viewportSize();
  const pad = 8;
  // Whole pixels: a clip on a fractional edge resamples, and the edge
  // reads differently from one shot to the next.
  const clip = { x: Math.max(0, Math.floor(bb.x - pad)), y: Math.max(0, Math.floor(bb.y - pad)) };
  clip.width = Math.min(vp.width, Math.ceil(bb.x + bb.width + pad)) - clip.x;
  clip.height = Math.min(vp.height, Math.ceil(bb.y + bb.height + pad)) - clip.y;
  const hit = await page.evaluate(([n, x, y]) => {
    const f = document.querySelector(`[data-st-face="${n}"]`);
    const at = document.elementFromPoint(x, y);
    return !at || at === f || f.contains(at) || at.contains(f) ? null : at.outerHTML.slice(0, 80);
  }, [item.n, bb.x + bb.width / 2, bb.y + bb.height / 2]);
  if (hit) { failures.push(`${label} ${item.name}: covered by ${hit}`); return; }
  // Hover once and leave before the resting shots: the first repaint of a
  // control can re-rasterise an ancestor's anti-aliased rounded edge for
  // good (a search bar's pill, measured: 3 px that stay changed after the
  // pointer leaves and never change again). A real hover style goes away
  // when the pointer does, so it is still caught below.
  // (A shot in each position makes sure the frame is painted.)
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await shot(page, clip);
  await page.mouse.move(0, 0);
  await shot(page, clip);
  const rest = await page.evaluate(paint, [item.n, PAINT]);
  const restPx = [];
  for (let k = 0; k < 3; k++) restPx.push(await shot(page, clip));
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  const states = [['hover', null]];
  if (kinds.includes('press')) states.push(['press', 'down']);
  // The fewest changed pixels between any shot in a state and any resting
  // shot decides (below). Once a pair matches exactly that is 0 whatever
  // the other shots hold, so a state stops shooting there; a state that
  // never matches takes every shot and is judged on all of them.
  const closest = (shots) => {
    let px = Infinity;
    for (const now of shots) for (const r of restPx) if (px) px = Math.min(px, changedPixels(r, now));
    return px;
  };
  const seen = [];
  for (const [state, act] of states) {
    if (act === 'down') await page.mouse.down();
    const now = await page.evaluate(paint, [item.n, PAINT]);
    const shots = [];
    for (let k = 0; k < 5; k++) {
      shots.push(await shot(page, clip));
      if (!closest(shots.slice(-1))) break;
    }
    seen.push({ state, d: diffPaint(rest, now), shots });
  }
  if (kinds.includes('press')) await page.mouse.up();
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  // The pixels are judged against the resting look before AND after: a
  // real hover or pressed style goes away when the pointer does, so it
  // differs from both. A repaint artefact (the first repaint re-rasterising
  // an ancestor's anti-aliased rounded edge, measured on a search bar's
  // pill and a filled select) stays after the pointer leaves, so the shots
  // after match the hovered ones. A change must also hold from frame to
  // frame: the closest pair of shots decides. (The shots after are needed
  // only by a state no shot before has matched.)
  if (seen.some(({ shots }) => closest(shots))) for (let k = 0; k < 3; k++) restPx.push(await shot(page, clip));
  for (const { state, d, shots } of seen) {
    const px = closest(shots);
    if (d.length || px) failures.push(`${label} ${item.name} changes on ${state}${px ? ` (${px} px)` : ''}${d.length ? ': ' + d.slice(0, 4).join('; ') + (d.length > 4 ? ` (+${d.length - 4})` : '') : ''}`);
  }
}

// In the page: what a field draws -- its border or indicator, its
// container, its value and its label -- enabled and disabled.
function atRest(P) {
  const look = (el) => {
    if (!el) return null;
    const cs = getComputedStyle(el);
    const label = el.parentElement.querySelector(`.${P}-field__label, label`);
    return {
      border: ['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'box-shadow'].map((k) => cs.getPropertyValue(k)).join(' '),
      container: cs.backgroundColor,
      value: cs.color,
      label: label ? getComputedStyle(label).color : null,
    };
  };
  const pick = (sel, disabled) => [...document.querySelectorAll(`#sink ${sel}`)].find((e) => e.disabled === disabled && !e.readOnly && !e.classList.contains('is-invalid') && !e.closest('.input-group'));
  const pairs = {
    'filled field': `.${P}-field--filled:not([class*="--prefix"]) > input.${P}-field__input`,
    'outlined field': `.${P}-field--outlined:not([class*="icon"]):not([class*="--prefix"]) > input.${P}-field__input`,
    'outlined text area': `.${P}-field--outlined > textarea.${P}-field__input`,
    '.form-control': 'input.form-control:not([type="file"])',
    '.form-floating': '.form-floating > input.form-control',
    '.form-select': `select.form-select:not(.${P}-toolbar *)`,
    'select': `select.${P}-select:not(.${P}-select--filled)`,
    'filled select': `select.${P}-select--filled`,
  };
  const out = {};
  for (const [k, sel] of Object.entries(pairs)) out[k] = { enabled: look(pick(sel, false)), disabled: look(pick(sel, true)) };
  return out;
}

// What a design system keeps, disabled, as it was enabled -- the check asks
// for the rest. Every other theme changes the border or indicator, the value
// and the label (M3 text fields, Disabled: outline 12%, indicator and text
// 38%; Fluent 2 $colorNeutralStrokeDisabled / $colorNeutralForegroundDisabled).
const KEEPS = {
  // _variables.scss: $input-disabled-border-color and $input-disabled-color
  // are null; the fill ($input-disabled-bg) and a floating label
  // ($form-floating-label-disabled-color) change.
  bootstrap: { border: /./, value: /./ },
  // text-input :disabled keeps $border-strong under $text-disabled; select
  // :disabled drops it.
  carbon: { border: /field|form-control|form-floating/ },
};

async function check(browser, theme, port, scheme) {
  const failures = [];
  const label = `${theme.name} ${scheme}`;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  try {
    await page.goto(`http://127.0.0.1:${port}/page.html`, { timeout: 120000 });
    await page.evaluate((s) => document.documentElement.setAttribute('data-theme', s), scheme);
    // What page.screenshot() made sure of before each shot, here once for
    // the page: fonts loaded, and no caret (its caret: 'hide').
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    await page.addStyleTag({ content: 'input, textarea, [contenteditable] { caret-color: transparent !important; }' });
    page.__shot = { cdp: await ctx.newCDPSession(page), scroll: { x: 0, y: 0 } };
    const list = await page.evaluate(tag);
    for (const item of list.disabled) await probe(page, item, ['hover', 'press'], `${label} disabled`, failures);
    for (const item of list.readonly) await probe(page, item, ['hover'], `${label} read-only`, failures);
    if (list.disabled.length < 40) failures.push(`${label}: only ${list.disabled.length} disabled controls found`);

    // A button in an interactive card.
    for (const id of ['st-card', 'st-card-e']) {
      const card = page.locator(`#${id}`);
      await card.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      const bg = () => card.evaluate((c) => getComputedStyle(c).backgroundColor);
      const rest = await bg();
      for (const name of await card.locator('button').allTextContents()) {
        const b = await card.locator('button', { hasText: name }).boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        const hover = await bg();
        await page.mouse.down();
        const press = await bg();
        await page.mouse.up();
        await page.mouse.move(0, 0);
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        if (hover !== rest) failures.push(`${label} #${id}: hovering "${name}" repaints the card ${rest} -> ${hover}`);
        if (press !== rest) failures.push(`${label} #${id}: pressing "${name}" repaints the card ${rest} -> ${press}`);
      }
      // The card's own surface still answers -- and only the card: the
      // controls inside it do not take a hover or pressed look of their own.
      const inner = () => card.evaluate((c) => [...c.querySelectorAll('button')].map((b) => {
        const cs = getComputedStyle(b);
        return `${b.textContent.trim()}: ${cs.backgroundColor} ${cs.color} ${cs.borderTopColor}`;
      }).join(' | '));
      const innerRest = await inner();
      const s = await card.locator('.m3-card__slot, .ui-card__slot').first().boundingBox();
      await page.mouse.move(s.x + 4, s.y + 4);
      const hover = await bg();
      const innerHover = await inner();
      await page.mouse.down();
      const press = await bg();
      const innerPress = await inner();
      await page.mouse.up();
      await page.mouse.move(0, 0);
      if (hover === rest && press === rest) failures.push(`${label} #${id}: hovering and pressing the card itself paint nothing`);
      if (innerHover !== innerRest) failures.push(`${label} #${id}: hovering the card repaints the buttons in it: ${innerRest} -> ${innerHover}`);
      if (innerPress !== innerRest) failures.push(`${label} #${id}: pressing the card repaints the buttons in it: ${innerRest} -> ${innerPress}`);
    }

    // At rest, a disabled field does not look enabled.
    const keeps = KEEPS[theme.name] || {};
    for (const [k, { enabled, disabled }] of Object.entries(await page.evaluate(atRest, theme.prefix))) {
      if (!enabled || !disabled) { failures.push(`${label} ${k}: no enabled/disabled pair in the fixture`); continue; }
      const same = (part) => enabled[part] === disabled[part];
      if (!(keeps.border && keeps.border.test(k)) && same('border')) failures.push(`${label} disabled ${k}: border/indicator as enabled (${enabled.border})`);
      if (disabled.label !== null && same('label')) failures.push(`${label} disabled ${k}: label colour as enabled (${enabled.label})`);
      if (!(keeps.value && keeps.value.test(k)) && same('value')) failures.push(`${label} disabled ${k}: value colour as enabled (${enabled.value})`);
      if (same('border') && same('container') && same('value') && (disabled.label === null || same('label'))) failures.push(`${label} disabled ${k}: looks enabled`);
    }
  } finally {
    await ctx.close();
  }
  return failures;
}

async function run() {
  // sink.html, one of everything, with this suite's own specimens spliced
  // in (test/fixtures/states.html).
  const extra = fs.readFileSync(path.join(ROOT, 'test/fixtures/states.html'), 'utf8');
  const fixture = fs.readFileSync(path.join(ROOT, 'test/fixtures/sink.html'), 'utf8').replace('<section id="utils">', `${extra}<section id="utils">`);
  const failures = [];
  const list = themes.built('bootstrap');
  // Every invalidated tile re-rasterised whole: a partial raster draws an
  // anti-aliased rounded edge that crosses the invalidated rect a shade
  // off (measured: a disabled filled select's corners, Apple, 3-5 px that
  // differ between the resting, hovered and left-again shots, once shots
  // no longer restyle the page). A real hover or pressed style still
  // repaints, and still shows. Frames stay at the display's rate:
  // unthrottled, the same select failed on every run.
  const browser = await launch({ args: ['--disable-partial-raster'] });
  try {
    const servers = [];
    const queue = [];
    for (const theme of list) {
      const server = await serve(ROOT, {
        '/theme.css': themes.css(theme),
        '/page.html': themes.adapt(fixture, theme).replace('<!--HEAD-->', `<style>@import url("/theme.css");</style>${STILL}`),
      });
      servers.push(server);
      for (const scheme of SCHEMES) queue.push({ theme, scheme, port: server.port });
    }
    // Six pages at a time: each spends most of its time waiting for a
    // frame (measured, one machine: 80s with three, 49s with six, 43s
    // with all twelve, which starve each other's loads and cost the most
    // CPU).
    const done = [];
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const job = queue.shift();
        done.push({ ...job, f: await check(browser, job.theme, job.port, job.scheme) });
      }
    }));
    for (const theme of list) {
      for (const scheme of SCHEMES) {
        const { f } = done.find((d) => d.theme === theme && d.scheme === scheme);
        console.log(`[states ${theme.name} ${scheme}] ${f.length ? f.length + ' failure(s)' : 'ok'}`);
        failures.push(...f);
      }
    }
    for (const s of servers) s.close();
  } finally {
    await browser.close();
  }
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { for (const x of f) console.log('  ' + x); if (f.length) process.exit(1); });
