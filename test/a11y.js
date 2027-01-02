// Accessibility, on every built theme, with the one-of-everything fixture:
//
//   focus     every focusable control shows a visible change when it gains
//             keyboard focus (outline, shadow, border or background on the
//             control, its pseudo-elements or the container that draws its
//             ring), in light and dark, at standard and high contrast
//             (prefers-contrast: more), and under forced colors
//   paint     ...and that the change is painted where it can be seen, in
//             the same modes: the region round each control (its box, the
//             element that rings it, and a margin for an outset ring) shot
//             focused and compared with the page shot with nothing focused.
//             A 1px line half as long as the box's shorter side must change
//             by 3:1 in contrast between the two (WCAG 2.4.13's change of
//             contrast; 1.4.11 asks 3:1 of an indicator), so a ring drawn
//             in the colour it sits on, cut away by a clipping parent or
//             painted over by a neighbour fails, though its computed style
//             changed. A theme whose design system's ring is translucent
//             (test/lib/themes.js `focusRatio`) is held to that at standard
//             contrast only.
//   target    every pointer target is at least 24 by 24 CSS px (WCAG 2.2
//             SC 2.5.8), or spaced so a 24px circle on it hits nothing else;
//             links inside running text are exempt (the SC's inline exception).
//             A theme whose design system asks for more (test/lib/themes.js
//             `target`) is held to that size the same way.
//
// The core build is asked about the fixture's native markup, and the build with
// the Bootstrap layer about Bootstrap's and what stands beside it: test/core.js
// proves every other control is styled alike in both, focused or not.
//
// Contrast has its own suite (contrast.js); this one reads geometry and
// change: computed styles, and the pixels focus changes.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { PNG } = require('pngjs');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');
const { fixtures } = require('./lib/native');

const ROOT = path.resolve(__dirname, '..');
const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
const focusable = (theme) => (theme.build === 'core' ? FOCUSABLE : `:is(${FOCUSABLE})[data-near]`);

// Runs in the page: for each focusable control, does keyboard focus change
// anything visible?
async function focusPass() {
  const sides = ['top', 'right', 'bottom', 'left'];
  const props = ['outline-style', 'outline-width', 'outline-color', 'outline-offset', 'box-shadow', 'background-color', 'background-image', 'opacity', 'color', 'text-decoration-line',
    ...sides.map((x) => `border-${x}-color`), ...sides.map((x) => `border-${x}-width`)];
  // The control, its ancestors (a field or chip draws the ring) and its
  // following siblings (a label or track painted from :focus-visible + ...).
  const nodesOf = (el) => {
    const nodes = [];
    for (let n = el, i = 0; n && i < 4; n = n.parentElement, i++) nodes.push(n);
    for (let n = el.nextElementSibling, i = 0; n && i < 3; n = n.nextElementSibling, i++) nodes.push(n);
    return nodes;
  };
  // Each node's styles, with its pseudo-elements'.
  const snap = (el) => nodesOf(el).map((n) => {
    const out = [];
    for (const pseudo of [null, '::before', '::after']) {
      const cs = getComputedStyle(n, pseudo);
      if (pseudo && cs.content === 'none') continue;
      out.push(props.map((p) => cs.getPropertyValue(p)).join('|'));
    }
    return out.join('\n');
  });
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
    const after = snap(el);
    if (after.join() === before.join()) bad.push(`${label(el)}: no visible change on keyboard focus`);
    // Where the change is: paintPass shoots round these (a field or a
    // search bar draws the ring of the input inside it).
    el.__changed = nodesOf(el).filter((n, i) => after[i] !== before[i]);
  }
  document.activeElement && document.activeElement.blur();
  return { bad, checked };
}

// --- paint ------------------------------------------------------------------
//
// focusPass proves the computed style changes; paintPass proves the change
// shows. The page is shot a window at a time with nothing focused, then each
// control in the window is focused in turn and only the region round it is
// shot again and compared with the unfocused window.

// The margin round a control's box that its indicator may paint into: an
// outset ring (Bootstrap's 0.25rem shadow, Apple's 3px ring 1px out), or a
// ring round a selection control's state layer (M3: 40dp layer, 2dp out,
// 3dp thick, round an 18dp box).
const PX_MARGIN = 16;
// The 3:1 change of contrast between focused and unfocused pixels (WCAG
// 2.4.13; 1.4.11 asks the same of an indicator against what it sits on).
const PX_RATIO = 3;

// Runs in the page: freeze the page for the shots and list the controls.
function pxPrepare(F) {
  const style = document.createElement('style');
  // A caret blinks in on focus: it is not an indicator.
  style.textContent = '*, *::before, *::after { caret-color: transparent !important; }';
  document.head.append(style);
  // Transitions jump to their end; endless animations (spinners, loading
  // bars) stop where they are, so two shots agree away from focus.
  window.__still = () => {
    for (const a of document.getAnimations()) {
      if (a.timeline && a.timeline !== document.timeline) continue;
      try { a.finish(); } catch (e) { a.pause(); }
    }
  };
  window.__blur = () => {
    const a = document.activeElement;
    if (a && a !== document.body) a.blur();
    window.__still();
  };
  window.__blur();
  window.__px = [...document.querySelectorAll(`#sink :is(${F})`)].filter((el) => {
    if (el.disabled || el.closest('[inert], [hidden], [popover]:not(:popover-open), dialog:not([open])') || getComputedStyle(el).visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width || r.height || el.closest('label');
  });
  // The box an indicator belongs to: the control, a visually hidden
  // input's label, or the nearest ancestor with a size.
  const tiny = (n) => { const r = n.getBoundingClientRect(); return r.width < 4 || r.height < 4; };
  window.__box = window.__px.map((el) => {
    let box = el;
    if (tiny(el) || getComputedStyle(el).opacity === '0') {
      if (el.labels && el.labels[0] && !tiny(el.labels[0])) box = el.labels[0];
      else while (box.parentElement && tiny(box)) box = box.parentElement;
    }
    return box;
  });
  window.__gone = new Set();
  window.__undo = [];
  const name = (n) => n.tagName.toLowerCase() + (typeof n.className === 'string' && n.className ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (n.id ? '#' + n.id : '') + (n.type && n.tagName === 'INPUT' ? `[type=${n.type}]` : '');
  // The region to shoot: the box, and the nodes focusPass saw change (a
  // field or search bar that rings the input inside it), unless one is far
  // bigger than any ring.
  window.__area = (i) => {
    const b = window.__box[i].getBoundingClientRect();
    let { left, top, right, bottom } = b;
    for (const n of window.__px[i].__changed || []) {
      const r = n.getBoundingClientRect();
      if (r.width * r.height > 4 * Math.max(b.width * b.height, 48 * 48) && r.height > 2 * Math.max(b.height, 48)) continue;
      if (!r.width && !r.height) continue;
      left = Math.min(left, r.left); top = Math.min(top, r.top); right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
    }
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  };
  return window.__px.map((el, i) => {
    const r = window.__area(i);
    const text = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20);
    const section = [...document.querySelectorAll('#sink > section')].findIndex((x) => x.contains(el)) + 1;
    const level = el.closest('[data-contrast]');
    return {
      i, y: r.top + scrollY, h: r.height, contrast: level ? level.dataset.contrast : null,
      label: (el.className ? name(el) : `${name(el.parentElement)} > ${name(el)}`) + (text ? ` "${text}"` : '') + (section ? ` (section ${section})` : ''),
    };
  });
}

// Runs in the page: where control `i`'s box lies (page coordinates), and
// whether the unfocused window can be compared there (`hidden` if not: the
// box is outside the window, clipped by a scroller, or under an overlay --
// the fixture stacks an open modal, a drawer and sticky bars on the page).
function pxWhere(i) {
  const el = window.__px[i];
  const box = window.__box[i];
  const r = window.__area(i);
  const b = box.getBoundingClientRect();
  let hidden = r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth;
  for (let n = box.parentElement; n && n !== document.body && !hidden; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (!/(auto|scroll|hidden|clip)/.test(cs.overflowX + cs.overflowY)) continue;
    const p = n.getBoundingClientRect();
    if (r.left < p.left - 0.5 || r.right > p.right + 0.5 || r.top < p.top - 0.5 || r.bottom > p.bottom + 0.5) hidden = true;
  }
  if (!hidden && window.__above(el, box)) hidden = true;
  return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, side: Math.min(b.width, b.height), hidden };
}

// Runs in the page: what is painted over the middle of the box, if it is
// not the control (or its label, or the element its ring is drawn on): the
// outermost positioned element round it that does not hold the control. A
// layer that paints nothing there (a transparent modal wrapper) is looked
// through, and so are overlays already hidden.
function pxAbove(el, box) {
  const see = (c) => /^(transparent|rgba\(.*,\s*0\))$/.test(c);
  const clear = (n) => {
    if (/^(img|svg|canvas|video|input|select|textarea|button|iframe)$/i.test(n.tagName)) return false;
    const cs = getComputedStyle(n);
    if (cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || !see(cs.backgroundColor)) return false;
    if (['Top', 'Right', 'Bottom', 'Left'].some((x) => parseFloat(cs[`border${x}Width`]) > 0 && !see(cs[`border${x}Color`]))) return false;
    return ![...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
  };
  const r = box.getBoundingClientRect();
  for (const hit of document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)) {
    if (box.contains(hit) || hit.contains(box) || el.contains(hit)) return null;
    if ([...window.__gone].some((g) => g.contains(hit)) || clear(hit)) continue;
    let cover = null;
    for (let n = hit; n && !n.contains(el); n = n.parentElement) if (getComputedStyle(n).position !== 'static') cover = n;
    return cover || hit;
  }
  return null;
}

// Runs in the page: scroll the window to `y`, and where the controls in
// `list` lie in it.
function pxWindow([y, list]) {
  window.scrollTo(0, y);
  window.__still();
  return { top: scrollY, height: innerHeight, where: list.map((i) => pxWhere(i)) };
}

// Runs in the page: focus control `i`, as a keyboard user would.
function pxFocus(i) {
  const el = window.__px[i];
  window.__blur();
  el.focus({ focusVisible: true, preventScroll: true });
  window.__still();
  return document.activeElement === el && el.matches(':focus-visible');
}

// Runs in the page: bring control `i` into sight, blurred, for shots of its
// own: scroll a scroller that clips it (as focus without preventScroll
// would) and hide what lies over it. pxRestore undoes both.
function pxReveal(i) {
  const el = window.__px[i];
  const box = window.__box[i];
  window.__blur();
  const x = scrollX, y = scrollY;
  window.__undo.push(() => window.scrollTo(x, y));
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const top = n.scrollTop, left = n.scrollLeft;
    window.__undo.push(() => { n.scrollTop = top; n.scrollLeft = left; });
  }
  box.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  window.scrollTo(x, y);
  // Opacity hides a subtree whatever its children say, and keeps its
  // place in the layout (a sticky bar's room).
  for (let cover, k = 0; k < 4 && (cover = window.__above(el, box)); k++) {
    const v = cover.style.getPropertyValue('opacity'), p = cover.style.getPropertyPriority('opacity');
    cover.style.setProperty('opacity', '0', 'important');
    window.__gone.add(cover);
    window.__undo.push(() => { cover.style.setProperty('opacity', v, p); window.__gone.delete(cover); });
  }
  window.__still();
  return pxWhere(i);
}

function pxRestore() {
  window.__blur();
  for (const f of window.__undo.reverse()) f();
  window.__undo = [];
  window.__still();
}

// Relative luminance of an sRGB pixel.
const LIN = Array.from({ length: 256 }, (_, c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const lum = (d, k) => 0.2126 * LIN[d[k]] + 0.7152 * LIN[d[k + 1]] + 0.0722 * LIN[d[k + 2]];

// Pixels of `shot` (at x, y in `base`) whose colour differs from base's by
// at least `ratio` in contrast.
function changed(shot, base, x, y, ratio) {
  let n = 0;
  const a = shot.data, b = base.data;
  for (let j = 0; j < shot.height; j++) {
    for (let i = 0; i < shot.width; i++) {
      const k = (j * shot.width + i) * 4;
      const kb = ((y + j) * base.width + x + i) * 4;
      if (a[k] === b[kb] && a[k + 1] === b[kb + 1] && a[k + 2] === b[kb + 2]) continue;
      const l1 = lum(a, k), l2 = lum(b, kb);
      if ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05) >= ratio) n++;
    }
  }
  return n;
}

// `ratio`: the change asked at the page's contrast; `standard`, what a
// subtree forced back to standard contrast ([data-contrast="medium"]) asks.
// A subtree forced to [data-contrast="high"] asks PX_RATIO. `controls`: the
// controls to shoot.
async function paintPass(page, ratio = PX_RATIO, standard = ratio, controls = FOCUSABLE) {
  const cdp = await page.context().newCDPSession(page);
  // Clips are in page coordinates.
  const shoot = async (clip) => PNG.sync.read(Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, clip: { ...clip, scale: 1 } })).data, 'base64'));
  const boxes = await page.evaluate(pxPrepare, controls);
  // Helpers the in-page steps share.
  await page.evaluate(`window.__above = ${pxAbove}; window.pxWhere = ${pxWhere};`);
  const bad = [];
  const stats = [];
  let checked = 0;
  // Windows down the page, each starting at the first control not yet
  // shot; a control is shot in the first window that holds it.
  const pending = [...boxes].sort((p, q) => p.y - q.y);
  const vh = page.viewportSize().height;
  const fits = (b, top, height) => b.y - PX_MARGIN >= top && b.y + b.h + PX_MARGIN <= top + height;
  while (pending.length) {
    const y0 = Math.max(0, Math.floor(pending[0].y) - PX_MARGIN - 2);
    const here = pending.filter((b, k) => k === 0 || fits(b, y0, vh));
    const { top, height, where } = await page.evaluate(pxWindow, [y0, here.map((b) => b.i)]);
    for (const b of here) pending.splice(pending.indexOf(b), 1);
    const base = await shoot({ x: 0, y: top, width: 1280, height });
    // The region round the box, inside the window.
    const clipOf = (g) => {
      const x = Math.max(0, Math.floor(g.x - PX_MARGIN)), y = Math.max(top, Math.floor(g.y - PX_MARGIN));
      return { x, y, width: Math.min(base.width, Math.ceil(g.x + g.w + PX_MARGIN)) - x, height: Math.min(top + height, Math.ceil(g.y + g.h + PX_MARGIN)) - y };
    };
    for (let k = 0; k < here.length; k++) {
      const { i, label, contrast } = here[k];
      const asked = contrast === 'high' ? PX_RATIO : contrast ? standard : ratio;
      let f = where[k];
      let count;
      if (!f.hidden) {
        const clip = clipOf(f);
        if (clip.width < 1 || clip.height < 1 || !(await page.evaluate(pxFocus, i))) continue; // focusPass reports it
        count = changed(await shoot(clip), base, clip.x, clip.y - top, asked);
      } else {
        f = await page.evaluate(pxReveal, i);
        const clip = clipOf(f);
        if (f.hidden || clip.width < 1 || clip.height < 1) {
          // Still out of sight: focusPass has its computed change.
          await page.evaluate(pxRestore);
          stats.push([label, 'unseen']);
          continue;
        }
        const before = await shoot(clip);
        const ok = await page.evaluate(pxFocus, i);
        count = ok && changed(await shoot(clip), before, 0, 0, asked);
        await page.evaluate(pxRestore);
        if (!ok) continue;
      }
      checked++;
      // At least a 1px line half as long as the box's shorter side must
      // change by 3:1: less is not an indicator anyone can find. (Half: a
      // round ring's anti-aliased pixels fall short of 3:1, so a 1px ring
      // round a small round control counts for well under its length.)
      const need = Math.max(4, Math.round(f.side / 2));
      stats.push([label, count, need]);
      if (count < need) bad.push(`${label}: focus changes ${count} pixel(s) by ${asked}:1 in contrast, ${need} needed`);
    }
  }
  await page.evaluate(() => window.__blur());
  await cdp.detach();
  return { bad, checked, stats };
}

// Runs in the page: SC 2.5.8 target size, by hit-testing a 24px circle (or
// a theme's own minimum, `size`).
function targetPass(size = 24, near = false, only = '', not = '') {
  const bad = [];
  let checked = 0;
  let reached = 0;
  const label = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (el.id ? '#' + el.id : '');
  const targets = document.querySelectorAll('#sink :is(a[href], button, input:not([type="hidden"]), select, summary, [role="button"], [role="tab"], [role="menuitem"])');
  const owner = (n) => n && n.closest('a[href], button, input, select, summary, label, [role="button"], [role="tab"], [role="menuitem"]');
  for (const el of targets) {
    if (near && !el.hasAttribute('data-near')) continue;
    if ((only && !el.closest(only)) || (not && el.closest(not))) continue;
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
    // Something over the page hides every neighbour, and would pass anything.
    const mid = owner(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    if (mid && (mid === el || mid === hit || mid.contains(hit) || hit.contains(mid) || mid.control === el)) reached++;
    if (r.width >= size && r.height >= size) continue;
    // Spacing exception: a 24px circle centred on the target overlaps no
    // other target. Touching is not overlapping, and a hit test
    // rounds the point and the box to whole pixels, half a pixel each at most,
    // so the circle is drawn that much smaller.
    const radius = size / 2 - 1;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    // An open overlay (a popover, a modal, a menu dropped out of an open
    // <details>) lies over the page; what it covers is not a neighbour.
    const above = (n) => {
      for (let m = n; m; m = m.parentElement) {
        if (m.matches(':popover-open, dialog[open]:modal')) return m;
        if (m.matches('details[open] > :not(summary)') && /^(absolute|fixed)$/.test(getComputedStyle(m).position)) return m;
      }
      return null;
    };
    let clash = null;
    for (let a = 0; a < 16 && !clash; a++) {
      const x = cx + radius * Math.cos((a * Math.PI) / 8), y = cy + radius * Math.sin((a * Math.PI) / 8);
      const o = owner(document.elementFromPoint(x, y));
      if (o && o !== el && o !== hit && o.control !== el && !hit.contains(o) && !o.contains(hit) && (size === 24 || above(o) === above(el))) clash = o;
    }
    // The pixel lost there is made up by measuring: the boxes are exact, where
    // the hit test also finds targets larger than their box.
    for (const o of clash ? [] : targets) {
      if (o === el || hit.contains(o) || o.contains(hit) || (o.labels && [...o.labels].includes(hit))) continue;
      const q = o.getBoundingClientRect();
      // A disabled control is no target, and of one that lies under this (a
      // field under its clear button) only what shows is: the hit test's part.
      if (o.disabled || (q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top)) continue;
      const ocs = getComputedStyle(o);
      if (q.width < 2 || q.height < 2 || ocs.visibility === 'hidden' || ocs.opacity === '0' || above(o) !== above(el)) continue;
      const x = Math.max(q.left - cx, 0, cx - q.right), y = Math.max(q.top - cy, 0, cy - q.bottom);
      if (Math.hypot(x, y) < size / 2 - 0.05) { clash = o; break; }
    }
    if (clash) bad.push(`${label(el)}: ${Math.round(r.width)}x${Math.round(r.height)}px, and a ${size}px circle reaches ${label(clash)}`);
  }
  return { bad, checked, reached };
}

// Parts of one compact control, where neighbours touch by design: a dense
// toolbar is for a pointer, a carousel's dots are one page control, a chip's
// cross is inside the chip, joined buttons share an edge.
const COMPACT = ['toolbar--dense', 'carousel__indicators', 'chip', 'button-group--connected'].map((c) => `[class~="ui-${c}"]`).concat('.btn-group', '.btn-group-vertical', '.carousel-indicators').join(', ');

const MODES = [
  { label: '', colorScheme: 'light', contrast: 'no-preference', forcedColors: 'none' },
  { label: ' (dark)', colorScheme: 'dark', contrast: 'no-preference', forcedColors: 'none' },
  { label: ' (high contrast)', colorScheme: 'light', contrast: 'more', forcedColors: 'none' },
  { label: ' (dark, high contrast)', colorScheme: 'dark', contrast: 'more', forcedColors: 'none' },
  { label: ' (forced colors)', colorScheme: 'light', contrast: 'no-preference', forcedColors: 'active' },
];

// One theme in one mode: focus, paint and (in the first mode) targets.
async function check(browser, theme, port, mode) {
  const { label, colorScheme, contrast, forcedColors } = mode;
  const failures = [];
  const notes = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', colorScheme, contrast, forcedColors });
  try {
    await page.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
    await page.goto(`http://127.0.0.1:${port}/page.html`, { waitUntil: 'load' });
    await settle(page);
    await page.keyboard.press('Tab'); // keyboard modality
    await page.evaluate((f) => { window.__FOCUSABLE = f; }, focusable(theme));
    const f = await page.evaluate(focusPass);
    for (const b of f.bad) failures.push(`${theme.label} focus${label}: ${b}`);
    notes.push(`${f.checked} focus${label}`);
    // A design system whose own ring is translucent is held to it at
    // standard contrast (test/lib/themes.js), never when contrast is asked.
    const standard = theme.focusRatio || PX_RATIO;
    const strict = contrast === 'more' || forcedColors === 'active';
    const p = await paintPass(page, strict ? PX_RATIO : standard, forcedColors === 'active' ? PX_RATIO : standard, focusable(theme));
    for (const b of p.bad) failures.push(`${theme.label} paint${label}: ${b}`);
    notes.push(`${p.checked} painted${label}`);
    if (f.checked < 100 || p.checked < 100) failures.push(`${theme.label}${label}: only ${f.checked} controls focused and ${p.checked} shot; the page may not have rendered`);
    if (process.env.A11Y_STATS) fs.appendFileSync(process.env.A11Y_STATS, p.stats.map((x) => `${theme.label}${label}\t${x.join('\t')}\n`).join(''));
    if (mode === MODES[0]) {
      // The fixture's open Bootstrap modal and offcanvas cover the page, and
      // its open drawer a strip of it.
      await page.addStyleTag({ content: '.modal, .modal-backdrop, .offcanvas, .offcanvas-backdrop { display: none !important; } dialog[class*="-drawer--modal"] { position: static !important; }' });
      // The fixture sets unrelated examples edge to edge. How far apart they
      // stand is a page's to say, so what is measured is each example: the
      // controls inside one, not the next example's.
      await page.addStyleTag({ content: '#sink > section > *, #sink :is([class*="-surface-"], [data-contrast]) > * { margin: 24px !important; }' });
      await settle(page);
      // The whole fixture in view, so every target can be hit-tested. Its
      // height is read after the margins above, and the page is at its top:
      // the focus pass leaves it scrolled, and a target out of view is not
      // measured.
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: 1280, height: Math.min(h, 30000) });
      await page.evaluate(() => scrollTo(0, 0));
      await settle(page);
      const unseen = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]);
      if (unseen[0] || unseen[1] > 0) failures.push(`${theme.label} target: ${unseen[1]}px of the page are out of view, so their controls are not measured`);
      const near = theme.build !== 'core';
      const t = await page.evaluate(([f, n]) => (0, eval)(`(${f})`)(24, n), [String(targetPass), near]);
      if (t.reached < t.checked * 0.8) failures.push(`${theme.label} target: only ${t.reached} of ${t.checked} controls are on top at their centre; something covers the page`);
      for (const b of t.bad) failures.push(`${theme.label} target: ${b}`);
      notes.push(`${t.checked} targets`);
      // The design system's own minimum, where it asks for more than
      // the SC (Apple: 44pt). Overlays are left out: what an open menu
      // covers is not a neighbour.
      if (theme.target) {
        for (const [size, only, not] of [[theme.target, '', COMPACT], [theme.compact, COMPACT, '']]) {
          const t2 = await page.evaluate(([f, ...a]) => (0, eval)(`(${f})`)(...a), [String(targetPass), size, near, only, not]);
          if (!t2.checked) failures.push(`${theme.label} target: nothing to check at ${size}px`);
          for (const b of t2.bad) failures.push(`${theme.label} target (${size}px): ${b}`);
          notes.push(`${t2.checked} at ${size}px`);
        }
      }
    }
  } finally {
    await page.close();
  }
  return { failures, notes };
}

async function run() {
  const failures = [];
  const list = themes.BUILDS.flatMap((b) => themes.built(b));
  const parser = await launch();
  const fixture = await fixtures(parser);
  await parser.close();
  const servers = await Promise.all(list.map((theme) => serve(ROOT, {
    '/theme.css': themes.css(theme),
    '/page.html': themes.adapt(fixture[theme.build], theme).replace('<!--HEAD-->', '<style>@import url("/theme.css");</style>'),
  })));
  // Every theme in every mode, a browser per worker: shots queue on a
  // browser's compositor, so pages in one browser barely overlap.
  const jobs = list.flatMap((theme, i) => MODES.map((mode) => ({ theme, port: servers[i].port, mode })));
  const queue = [...jobs];
  const width = Math.max(1, +process.env.A11Y_JOBS || 2 * os.cpus().length);
  // Frames at the display's rate: a shot waits for vsync, but unthrottled
  // (--disable-frame-rate-limit) the browser and GPU process spend about
  // three times the CPU per shot (measured: 95 against 57 CPU-seconds
  // for one theme), which is the whole run's bottleneck with other suites
  // alongside. Browsers waiting on vsync overlap instead.
  const browsers = await Promise.all(Array.from({ length: width }, () => launch()));
  try {
    await Promise.all(browsers.map(async (browser) => {
      while (queue.length) {
        const job = queue.shift();
        job.result = await check(browser, job.theme, job.port, job.mode);
      }
    }));
    for (const theme of list) {
      const mine = jobs.filter((j) => j.theme === theme);
      const f = mine.flatMap((j) => j.result.failures);
      failures.push(...f);
      console.log(`[a11y ${theme.label}] ${mine.flatMap((j) => j.result.notes).join(', ')}: ${f.length ? f.length + ' failure(s)' : 'ok'}`);
    }
  } finally {
    for (const s of servers) s.close();
    await Promise.all(browsers.map((b) => b.close()));
  }
  return failures;
}

module.exports = { run, targetPass, focusPass, paintPass };
if (require.main === module) run().then((f) => { for (const x of f) console.log('  ' + x); if (f.length) process.exit(1); });
