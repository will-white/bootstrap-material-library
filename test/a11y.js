// Accessibility, on every built theme, with the one-of-everything fixture:
//
//   focus     every focusable control shows a visible change when it gains
//             keyboard focus (outline, shadow, border or background on the
//             control, its pseudo-elements or the container that draws its
//             ring), in light and dark, at standard and high contrast
//             (prefers-contrast: more), and under forced colors
//   target    every pointer target is at least 24 by 24 CSS px (WCAG 2.2
//             SC 2.5.8), or spaced so a 24px circle on it hits nothing else;
//             links inside running text are exempt (the SC's inline exception).
//             A theme whose design system asks for more (test/lib/themes.js
//             `target`) is held to that size the same way.
//
// Contrast has its own suite (contrast.js); this one reads geometry and
// change, not colour values.
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');

const ROOT = path.resolve(__dirname, '..');
const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';

// Runs in the page: for each focusable control, does keyboard focus change
// anything visible?
async function focusPass() {
  const sides = ['top', 'right', 'bottom', 'left'];
  const props = ['outline-style', 'outline-width', 'outline-color', 'outline-offset', 'box-shadow', 'background-color', 'background-image', 'opacity', 'color', 'text-decoration-line',
    ...sides.map((x) => `border-${x}-color`), ...sides.map((x) => `border-${x}-width`)];
  // The control, its ancestors (a field or chip draws the ring) and its
  // following siblings (a label or track painted from :focus-visible + ...).
  const snap = (el) => {
    const out = [];
    const nodes = [];
    for (let n = el, i = 0; n && i < 4; n = n.parentElement, i++) nodes.push(n);
    for (let n = el.nextElementSibling, i = 0; n && i < 3; n = n.nextElementSibling, i++) nodes.push(n);
    for (const n of nodes) {
      for (const pseudo of [null, '::before', '::after']) {
        const cs = getComputedStyle(n, pseudo);
        if (pseudo && cs.content === 'none') continue;
        out.push(props.map((p) => cs.getPropertyValue(p)).join('|'));
      }
    }
    return out.join('\n');
  };
  const finish = () => document.getAnimations().forEach((a) => { try { if (a.timeline === document.timeline) a.finish(); } catch (e) { /* infinite */ } });
  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (el.id ? '#' + el.id : '') + (el.type && el.tagName === 'INPUT' ? `[type=${el.type}]` : '');
  const label = (el) => (el.className ? name(el) : `${name(el.parentElement)} > ${name(el)}`);
  const bad = [];
  let checked = 0;
  for (const el of document.querySelectorAll(`#sink :is(${window.__FOCUSABLE})`)) {
    const cs = getComputedStyle(el);
    if (el.disabled || el.closest('[inert], [hidden], [popover]:not(:popover-open), dialog:not([open])') || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height && !el.closest('label')) continue;
    document.activeElement && document.activeElement.blur();
    finish();
    const before = snap(el);
    el.focus({ focusVisible: true });
    if (document.activeElement !== el) continue;
    finish();
    checked++;
    if (!el.matches(':focus-visible')) { bad.push(`${label(el)}: focus is not :focus-visible`); continue; }
    if (snap(el) === before) bad.push(`${label(el)}: no visible change on keyboard focus`);
  }
  document.activeElement && document.activeElement.blur();
  return { bad, checked };
}

// Runs in the page: SC 2.5.8 target size, by hit-testing a 24px circle (or
// a theme's own minimum, `size`).
function targetPass(size = 24) {
  const bad = [];
  let checked = 0;
  const label = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (el.id ? '#' + el.id : '');
  const targets = document.querySelectorAll('#sink :is(a[href], button, input:not([type="hidden"]), select, summary, [role="button"], [role="tab"], [role="menuitem"])');
  const owner = (n) => n && n.closest('a[href], button, input, select, summary, label, [role="button"], [role="tab"], [role="menuitem"]');
  for (const el of targets) {
    const cs = getComputedStyle(el);
    if (el.disabled || cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[popover]:not(:popover-open), dialog:not([open]), [hidden]')) continue;
    // Inline exception: a link in a sentence.
    if (el.tagName === 'A' && cs.display === 'inline') continue;
    // A control whose label is its target (visually hidden radios in a swatch
    // or segmented button) is measured through the label.
    const hit = el.labels && el.labels[0] && (el.getBoundingClientRect().width < 2 || cs.opacity === '0') ? el.labels[0] : el;
    const r = hit.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    checked++;
    if (r.width >= size && r.height >= size) continue;
    // Spacing exception: a 24px circle centred on the target overlaps no
    // other target.
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let clash = null;
    for (let a = 0; a < 16 && !clash; a++) {
      const x = cx + (size / 2) * Math.cos((a * Math.PI) / 8), y = cy + (size / 2) * Math.sin((a * Math.PI) / 8);
      const o = owner(document.elementFromPoint(x, y));
      // An open overlay (a popover, a modal, a menu dropped out of an open
      // <details>) lies over the page; what it covers is not a neighbour.
      const above = (n) => {
        for (let m = n; m; m = m.parentElement) {
          if (m.matches(':popover-open, dialog[open]:modal')) return m;
          if (m.matches('details[open] > :not(summary)') && /^(absolute|fixed)$/.test(getComputedStyle(m).position)) return m;
        }
        return null;
      };
      if (o && o !== el && o !== hit && !hit.contains(o) && !o.contains(hit) && (size === 24 || above(o) === above(el))) clash = o;
    }
    if (clash) bad.push(`${label(el)}: ${Math.round(r.width)}x${Math.round(r.height)}px, and a ${size}px circle reaches ${label(clash)}`);
  }
  return { bad, checked };
}

async function run() {
  const fixture = fs.readFileSync(path.join(ROOT, 'test/fixtures/sink.html'), 'utf8');
  const failures = [];
  const browser = await launch();
  try {
    for (const theme of themes.built()) {
      const server = await serve(ROOT, {
        '/theme.css': themes.css(theme),
        '/page.html': themes.adapt(fixture, theme).replace('<!--HEAD-->', '<style>@import url("/theme.css");</style>'),
      });
      const notes = [];
      try {
        const MODES = [
          { label: '', colorScheme: 'light', contrast: 'no-preference', forcedColors: 'none' },
          { label: ' (dark)', colorScheme: 'dark', contrast: 'no-preference', forcedColors: 'none' },
          { label: ' (high contrast)', colorScheme: 'light', contrast: 'more', forcedColors: 'none' },
          { label: ' (dark, high contrast)', colorScheme: 'dark', contrast: 'more', forcedColors: 'none' },
          { label: ' (forced colors)', colorScheme: 'light', contrast: 'no-preference', forcedColors: 'active' },
        ];
        for (const mode of MODES) {
          const { label, colorScheme, contrast, forcedColors } = mode;
          const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', colorScheme, contrast, forcedColors });
          await page.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
          await page.goto(`http://127.0.0.1:${server.port}/page.html`, { waitUntil: 'load' });
          await settle(page);
          await page.keyboard.press('Tab'); // keyboard modality
          await page.evaluate((f) => { window.__FOCUSABLE = f; }, FOCUSABLE);
          const f = await page.evaluate(focusPass);
          for (const b of f.bad) failures.push(`${theme.name} focus${label}: ${b}`);
          notes.push(`${f.checked} focus${label}`);
          if (mode === MODES[0]) {
            // The whole fixture in view, so every target can be hit-tested.
            const h = await page.evaluate(() => document.documentElement.scrollHeight);
            await page.setViewportSize({ width: 1280, height: Math.min(h, 30000) });
            await settle(page);
            const t = await page.evaluate(targetPass);
            for (const b of t.bad) failures.push(`${theme.name} target: ${b}`);
            notes.push(`${t.checked} targets`);
            // The design system's own minimum, where it asks for more than
            // the SC (Apple: 44pt). Overlays are left out: what an open menu
            // covers is not a neighbour.
            if (theme.target) {
              const t2 = await page.evaluate(targetPass, theme.target);
              for (const b of t2.bad) failures.push(`${theme.name} target (${theme.target}px): ${b}`);
              notes.push(`${t2.checked} at ${theme.target}px`);
            }
          }
          await page.close();
        }
      } finally {
        server.close();
      }
      const mine = failures.filter((x) => x.startsWith(theme.name + ' ')).length;
      console.log(`[a11y ${theme.name}] ${notes.join(', ')}: ${mine ? mine + ' failure(s)' : 'ok'}`);
    }
  } finally {
    await browser.close();
  }
  return failures;
}

module.exports = { run, targetPass, focusPass };
if (require.main === module) run().then((f) => { for (const x of f) console.log('  ' + x); if (f.length) process.exit(1); });
