// Motion: the animation ruleset (CLAUDE.md, "Animation ruleset"; source:
// github.com/emilkowalski/skills @ ea0f5d8) checked against every theme's
// BUILT stylesheet, plus real open/close cycles of the overlay surfaces.
//
// Static checks, read through Chromium's CSSOM so every rule carries its
// real @media / @supports / @starting-style context:
//   R3   no `transition: all` (transition-property: all)
//   R4   nothing scales from below 0.9 (transform/scale/keyframes)
//   R7   an animated layout property (width, height, inset, margin, ...) must
//        be a recorded exception in docs/motion.md
//   R9   :hover motion (transform, translate, scale, rotate) sits inside
//        @media (hover: hover) and (pointer: fine)
//   R10  movement (transforms, layout travel, moving keyframes) is handled
//        for prefers-reduced-motion: either only transitions under
//        no-preference, or a reduce rule for the same selector
//   RT   a backdrop-filter has a solid surface under
//        prefers-reduced-transparency: reduce and prefers-contrast: more
//   RD   a rule that names what it animates gives it a duration, itself or
//        in another rule for the same selector, in each motion preference
//        it applies in: without one it jumps
//
// Browser checks, per surface the theme ships (reduced motion off):
//   exit   after close, the surface's opacity/translate/transform change
//          before display becomes none (it animates OUT, not just in)
//   speed  the exit is faster than the entrance
//   edge   a closed sliding surface rests beyond its edge, in RTL too
//   placement  an anchored surface, forced into each placement it can take
//          (the preferred one and each position-try fallback), in LTR and
//          RTL, enters out from its trigger or in place and exits back
//          toward it, never across it (see placementFindings)
// and per behaviour (see behaviourFindings): tooltip delay and keyboard
// reveal, the floating label's transforms, reduced-motion surfaces.
//
// Findings are keyed "<theme>:<rule>:<detail>", with the theme's class prefix
// written as {p} so one key covers every theme. A finding listed in
// docs/motion.md's exceptions table (with its official source) passes. The
// optional docs/motion-reviews/known-issues.md lists findings reported without
// failing (used during the migration; absent, the suite is strict).
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { built, css: readCss, ROOT } = require('./lib/themes');

const LAYOUT = /^(width|height|inline-size|block-size|min-|max-|top$|left$|right$|bottom$|inset|margin|padding|border(-[a-z]+)?-width|grid-template|flex-basis|font-size|line-height|letter-spacing)/;
const MOVE = /^(transform|translate|scale|rotate|inset|top$|left$|right$|bottom$|inline-size|block-size|width|height|margin|offset)/;
const TRANSFORMISH = new Set(['transform', 'translate', 'scale', 'rotate']);

function readKeys(file, column) {
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) return null;
  const keys = [];
  for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
    if (!line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    const m = /`([^`]+)`/.exec(cells[column] || '');
    if (m && m[1].includes(':')) keys.push({ theme: cells[1] || '*', key: m[1] });
  }
  return keys;
}

// Exceptions: docs/motion.md, columns Rule | Theme | Component | Key | Source.
function exceptions() {
  return (readKeys('docs/motion.md', 3) || []).map(({ theme, key }) => ({ theme, key }));
}
// Known issues (phases 1-2 only): Key | Theme | ...
function knownIssues() {
  const p = 'docs/motion-reviews/known-issues.md';
  if (!fs.existsSync(path.join(ROOT, p))) return null;
  const keys = [];
  for (const line of fs.readFileSync(path.join(ROOT, p), 'utf8').split('\n')) {
    const m = /^\|\s*`([^`]+)`/.exec(line);
    if (m) keys.push(m[1]);
  }
  return keys;
}

function short(sel, prefix) {
  return sel.split(',')[0].replace(/\s+/g, ' ').trim().split(`.${prefix}-`).join('.{p}-').slice(0, 90);
}

async function collect(page) {
  return page.evaluate(() => {
    const rules = [];
    const keyframes = {};
    const walk = (list, ctx, parentSel) => {
      for (const r of list) {
        const type = r.constructor.name;
        if (type === 'CSSStyleRule') {
          const sel = parentSel ? r.selectorText.replace(/&/g, parentSel) : r.selectorText;
          const decl = {};
          for (const p of r.style) decl[p] = r.style.getPropertyValue(p).trim();
          rules.push({ sel, ctx, decl });
          if (r.cssRules && r.cssRules.length) walk(r.cssRules, ctx, sel);
        } else if (type === 'CSSMediaRule') walk(r.cssRules, ctx.concat('@media ' + r.conditionText), parentSel);
        else if (type === 'CSSSupportsRule') walk(r.cssRules, ctx.concat('@supports ' + r.conditionText), parentSel);
        else if (type === 'CSSContainerRule') walk(r.cssRules, ctx.concat('@container ' + r.conditionText), parentSel);
        else if (type === 'CSSStartingStyleRule') walk(r.cssRules, ctx.concat('@starting-style'), parentSel);
        else if (type === 'CSSLayerBlockRule' || type === 'CSSScopeRule') walk(r.cssRules, ctx, parentSel);
        else if (type === 'CSSKeyframesRule') keyframes[r.name] = r.cssText;
        else if (type === 'CSSNestedDeclarations' && parentSel) {
          const decl = {};
          for (const p of r.style) decl[p] = r.style.getPropertyValue(p).trim();
          rules.push({ sel: parentSel, ctx, decl });
        }
      }
    };
    for (const sheet of document.styleSheets) walk(sheet.cssRules, [], null);
    return { rules, keyframes };
  });
}

// The smallest literal scale factor in a value or keyframes block when it is
// below 0.9 (rule 4: start at 0.9 or more), else null. Reads scale(), scaleX/Y()
// and the scale property; percentages count as factors. A factor's size is
// its magnitude: -1 is a full-size reflection (an icon mirrored in rtl), not
// a growth from nothing, while -0.5 or 0 is still small.
function smallScale(text) {
  const nums = [];
  const num = (x) => (x.trim().endsWith('%') ? parseFloat(x) / 100 : parseFloat(x));
  for (const m of text.matchAll(/scale[XYZ3d]*\(([^)]*)\)/g)) nums.push(...m[1].split(',').map(num));
  for (const m of text.matchAll(/(?:^|[;{\s])scale:\s*([^;}]*)/g)) nums.push(...m[1].trim().split(/\s+/).map(num));
  const low = nums.filter((n) => Number.isFinite(n) && Math.abs(n) < 0.9);
  return low.length ? Math.min(...low.map(Math.abs)) : null;
}

// Whether a value or keyframes block has a negative scale factor: a
// reflection. Static, it is a mirror; animated, it passes through 0 on its
// way (rule 4), so keyframes and transitioned rules may not carry one.
function negScale(text) {
  const nums = [];
  for (const m of text.matchAll(/scale[XYZ3d]*\(([^)]*)\)/g)) nums.push(...m[1].split(',').map(parseFloat));
  for (const m of text.matchAll(/(?:^|[;{\s])scale:\s*([^;}]*)/g)) nums.push(...m[1].trim().split(/\s+/).map(parseFloat));
  return nums.some((n) => Number.isFinite(n) && n < 0);
}

function staticFindings(theme, { rules, keyframes }) {
  const out = [];
  const add = (rule, detail, why) => out.push({ key: `${theme.name}:${rule}:${detail}`, why });
  const reduceSelectors = new Set(
    rules.filter((r) => r.ctx.some((c) => /prefers-reduced-motion:\s*reduce/.test(c))).map((r) => r.sel),
  );
  // The properties a @keyframes block sets (names only: a custom property or
  // a value that merely contains "top" is not movement).
  const kfProps = (name) => [...(keyframes[name] || '').replace(/@keyframes\s+\S+/, '').matchAll(/(?:^|[;{\s])([a-z-]+)\s*:/g)].map((m) => m[1]);
  const moving = (name) => kfProps(name).some((p) => /^(transform|translate|scale|rotate|inset.*|top|left|right|bottom|offset.*)$/.test(p));

  // RT: translucency (backdrop blur) gives way to a solid surface under
  // prefers-reduced-transparency: reduce and prefers-contrast: more.
  const solidUnder = (q) => new Set(rules.filter((r) => r.ctx.some((c) => q.test(c)) && /^(none|)$/.test(r.decl['backdrop-filter'] || '')
    && 'backdrop-filter' in r.decl).map((r) => r.sel));
  const solidRT = solidUnder(/prefers-reduced-transparency:\s*reduce/);
  const solidPC = solidUnder(/prefers-contrast:\s*more/);
  for (const r of rules) {
    const bf = r.decl['backdrop-filter'] || r.decl['-webkit-backdrop-filter'];
    if (!bf || bf === 'none' || r.ctx.some((c) => /prefers-(reduced-transparency|contrast)/.test(c))) continue;
    const s = short(r.sel, theme.prefix);
    if (!solidRT.has(r.sel)) add('RT', `transparency@${s}`, `backdrop-filter with no solid surface under prefers-reduced-transparency: reduce`);
    if (!solidPC.has(r.sel)) add('RT', `contrast@${s}`, `backdrop-filter with no solid surface under prefers-contrast: more`);
  }

  for (const name of Object.keys(keyframes)) {
    const layout = kfProps(name).filter((p) => LAYOUT.test(p));
    if (layout.length) add('R7', `@keyframes ${name}`, `keyframes animate layout ${[...new Set(layout)].join(', ')}`);
    const low = smallScale(keyframes[name]);
    if (low !== null) add('R4', `@keyframes ${name}`, `keyframes scale ${low} (< 0.9)`);
    if (negScale(keyframes[name])) add('R4', `flip@keyframes ${name}`, 'keyframes animate a reflection (a negative scale passes through 0)');
  }
  const zero = (v) => !v || v.split(',').every((x) => /^\s*0?m?s?\s*$/.test(x));
  // The motion preferences a rule applies in: most are written once for each.
  const preferences = (r) => {
    if (r.ctx.some((c) => /prefers-reduced-motion:\s*no-preference/.test(c))) return ['no-preference'];
    if (r.ctx.some((c) => /prefers-reduced-motion:\s*reduce/.test(c))) return ['reduce'];
    return ['no-preference', 'reduce'];
  };
  const timed = new Set(rules.filter((r) => !zero(r.decl['transition-duration'])).flatMap((r) => preferences(r).map((p) => `${p} ${r.sel}`)));
  for (const r of rules) {
    const s = short(r.sel, theme.prefix);
    const d = r.decl;
    if (d['transition-property'] && !/^(none|all)$/.test(d['transition-property'])) {
      for (const p of preferences(r)) if (!timed.has(`${p} ${r.sel}`)) add('RD', `duration@${s}@${p}`, `transitions ${d['transition-property']} with no duration under prefers-reduced-motion: ${p}`);
    }
    const props = (d['transition-property'] || '').split(',').map((p) => p.trim()).filter(Boolean);
    const durations = (d['transition-duration'] || '0s').split(',').map((x) => x.trim());
    const animated = props.length && !(props.length === 1 && props[0] === 'none') && durations.some((x) => !/^0m?s$/.test(x));
    const noPref = r.ctx.some((c) => /prefers-reduced-motion:\s*no-preference/.test(c));
    const reduceCtx = r.ctx.some((c) => /prefers-reduced-motion:\s*reduce/.test(c));

    if (props.includes('all') && animated) add('R3', `transition-all@${s}`, 'transition: all');
    if (animated && ['transform', 'scale'].some((p) => d[p] && negScale(p === 'scale' ? `scale: ${d[p]};` : d[p]) && (props.includes(p) || props.includes('all')))) {
      add('R4', `flip@${s}`, 'a reflection on a rule that transitions it: toggling it animates through scale 0');
    }
    for (const p of ['transform', 'scale']) {
      const v = d[p];
      const low = v ? smallScale(p === 'scale' ? `scale: ${v};` : v) : null;
      if (low !== null) add('R4', `${p}@${s}`, `${p}: ${v}`);
    }
    if (animated) {
      for (const p of props) {
        if (LAYOUT.test(p)) add('R7', `${p}@${s}`, `animates layout property ${p}`);
      }
      const movement = props.filter((p) => MOVE.test(p));
      if (movement.length && !noPref && !reduceCtx && !reduceSelectors.has(r.sel)) {
        add('R10', `${movement[0]}@${s}`, `moves (${movement.join(', ')}) with no reduced-motion handling`);
      }
    }
    const anim = d['animation-name'];
    if (anim && anim !== 'none') {
      for (const n of anim.split(',').map((x) => x.trim())) {
        if (moving(n) && !noPref && !reduceCtx && !reduceSelectors.has(r.sel)) add('R10', `animation-${n}@${s}`, `keyframes ${n} move with no reduced-motion handling`);
      }
    }
    if (/:hover/.test(r.sel) && !reduceCtx) {
      const motionProps = Object.keys(d).filter((p) => TRANSFORMISH.has(p) && d[p] !== 'none' && d[p] !== '');
      if (motionProps.length) {
        const gated = r.ctx.some((c) => /hover:\s*hover/.test(c) && /pointer:\s*fine/.test(c));
        if (!gated) add('R9', `${motionProps[0]}@${s}`, `:hover motion not gated behind (hover: hover) and (pointer: fine)`);
      }
    }
  }
  // One finding per key.
  return [...new Map(out.map((f) => [f.key, f])).values()];
}

// --- browser: surfaces animate out, and faster than in ----------------------
// open/close run in the page; `el` is the element whose box animates.
const SURFACES = [
  { name: 'dialog', cls: 'dialog', html: (p) => `<dialog class="${p}-dialog"><h2 class="${p}-dialog__title">T</h2><div class="${p}-dialog__content">Body</div></dialog>`, open: 'el.showModal()', close: 'el.close()' },
  { name: 'bottom-sheet', cls: 'sheet--bottom', html: (p) => `<dialog class="${p}-sheet--bottom"><div class="${p}-sheet__slot">Sheet</div></dialog>`, open: 'el.showModal()', close: 'el.close()' },
  { name: 'side-sheet', cls: 'sheet--side', html: (p) => `<dialog class="${p}-sheet--side"><div class="${p}-sheet__slot">Sheet</div></dialog>`, open: 'el.showModal()', close: 'el.close()' },
  { name: 'modal-drawer', cls: 'drawer--modal', html: (p) => `<dialog class="${p}-drawer ${p}-drawer--modal"><a class="${p}-drawer__item" href="#a">A</a></dialog>`, open: 'el.showModal()', close: 'el.close()' },
  { name: 'menu', cls: 'menu', html: (p) => `<button popovertarget="m">x</button><div class="${p}-menu" id="m" popover><button class="${p}-menu__item">A</button></div>`, sel: '[popover]', open: 'el.showPopover()', close: 'el.hidePopover()' },
  { name: 'modal-rail', cls: 'rail--modal', html: (p) => `<dialog class="${p}-rail ${p}-rail--expanded ${p}-rail--modal"><a class="${p}-rail__item" href="#a"><span class="${p}-rail__icon">A</span><span class="${p}-rail__label">A</span></a></dialog>`, open: 'el.showModal()', close: 'el.close()' },
  { name: 'color-palette', cls: 'color-palette', html: (p) => `<button popovertarget="cp">x</button><div class="${p}-color-palette" id="cp" popover><button class="${p}-color-palette__swatch">A</button></div>`, sel: '[popover]', open: 'el.showPopover()', close: 'el.hidePopover()' },
  // Bootstrap's JS sequences: inline display, reflow, .show; on hide it drops
  // .show and clears display once the transition has run.
  { name: 'bs-modal', raw: 'modal', html: () => `<div class="modal fade" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><div class="modal-body">Body</div></div></div></div>`, sel: '.modal', probe: '.modal-dialog', open: "el.style.display = 'block'; el.offsetHeight; el.classList.add('show')", close: "el.classList.remove('show'); setTimeout(() => { el.style.display = 'none'; }, 600)" },
  { name: 'bs-offcanvas', raw: 'offcanvas', offscreen: true, html: () => `<div class="offcanvas offcanvas-start" tabindex="-1"><div class="offcanvas-body">Body</div></div>`, sel: '.offcanvas', open: "el.offsetHeight; el.classList.add('showing'); el.offsetHeight; requestAnimationFrame(() => { el.classList.add('show'); el.classList.remove('showing'); })", close: "el.classList.add('hiding'); el.classList.remove('show'); setTimeout(() => el.classList.remove('hiding'), 600)" },
  { name: 'bs-offcanvas-rtl', raw: 'offcanvas', html: () => `<div dir="rtl"><div class="offcanvas offcanvas-start" tabindex="-1"><div class="offcanvas-body">Body</div></div></div>`, sel: '.offcanvas', open: "el.offsetHeight; el.classList.add('showing'); el.offsetHeight; requestAnimationFrame(() => { el.classList.add('show'); el.classList.remove('showing'); })", close: "el.classList.add('hiding'); el.classList.remove('show'); setTimeout(() => el.classList.remove('hiding'), 600)", offscreen: true },
  { name: 'fab-menu', cls: 'fab-menu__items', html: (p) => `<div class="${p}-fab-menu"><button class="${p}-fab ${p}-fab-menu__fab" popovertarget="fm">+</button><div class="${p}-fab-menu__items" id="fm" popover><button class="${p}-fab-menu__item"><span class="${p}-fab-menu__label">A</span></button></div></div>`, sel: '[popover]', open: 'el.showPopover()', close: 'el.hidePopover()' },
];

async function sample(page, script) {
  return page.evaluate(async (script) => {
    const el = window.__el;
    const probe = window.__probe || el;
    const read = () => {
      const cs = getComputedStyle(probe);
      return { display: cs.display, v: [cs.opacity, cs.translate, cs.transform, cs.scale].join('|') };
    };
    new Function('el', script)(el);
    const t0 = performance.now();
    const rows = [];
    while (performance.now() - t0 < 1200) {
      await new Promise((r) => requestAnimationFrame(r));
      rows.push({ t: performance.now() - t0, ...read() });
    }
    return rows;
  }, script);
}

function settleTime(rows) {
  let last = 0;
  for (let i = 1; i < rows.length; i++) if (rows[i].v !== rows[i - 1].v || rows[i].display !== rows[i - 1].display) last = rows[i].t;
  return last;
}

async function surfaceFindings(theme, browser, port, sheet) {
  const out = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
  try {
    for (const s of SURFACES) {
      if (!sheet.includes(s.raw ? `.${s.raw}` : `.${theme.prefix}-${s.cls}`)) continue;
      // One open-and-close run: the page is reset so each run starts closed.
      const run = async () => {
        await page.goto(`http://127.0.0.1:${port}/blank.html`);
        await page.evaluate(({ html, sel, probe }) => {
          document.body.innerHTML = html;
          window.__el = document.querySelector(sel);
          window.__probe = probe ? document.querySelector(probe) : null;
        }, { html: s.html(theme.prefix), sel: s.sel || 'dialog', probe: s.probe || null });
        const opening = await sample(page, s.open);
        const closing = await sample(page, s.close);
        const visible = closing.filter((r) => r.display !== 'none');
        const before = closing[0] ? closing[0].v : '';
        const moved = new Set(visible.map((r) => r.v)).size > 1 || (visible.length && visible[0].v !== before);
        return { enter: settleTime(opening), exit: settleTime(closing), moved };
      };
      const first = await run();
      if (s.offscreen) {
        // Closed, a sliding surface rests beyond its edge (RTL mirrors it), so
        // it slides in from that edge rather than across the page.
        const box = await page.evaluate(() => {
          const r = window.__el.getBoundingClientRect();
          return { left: r.left, right: r.right, vw: innerWidth };
        });
        if (box.right > 1 && box.left < box.vw - 1) out.push({ key: `${theme.name}:edge:${s.name}`, why: `${s.name} rests inside the viewport when closed (${Math.round(box.left)}..${Math.round(box.right)} of ${box.vw}), so it does not slide from its edge` });
      }
      let { enter, exit } = first;
      const { moved } = first;
      // Settle times are sampled a frame at a time, and a loaded machine
      // drops frames, so an exit within a frame or two of its entrance can
      // measure either way. Before reporting one as not faster, measure
      // twice more and judge the median difference.
      if (moved && !(exit < enter)) {
        const runs = [first, await run(), await run()].sort((a, b) => (a.enter - a.exit) - (b.enter - b.exit));
        ({ enter, exit } = runs[1]);
      }
      if (process.env.MOTION_TIMES) console.log(`  ${theme.name} ${s.name} enter ${Math.round(enter)} exit ${Math.round(exit)}`);
      if (!moved) out.push({ key: `${theme.name}:exit:${s.name}`, why: `${s.name} does not animate out (no change before display: none; gone after ${Math.round(exit)}ms)` });
      else if (!(exit < enter)) out.push({ key: `${theme.name}:speed:${s.name}`, why: `${s.name} exit (${Math.round(exit)}ms) is not faster than its entrance (${Math.round(enter)}ms)` });
    }
  } finally {
    await page.close();
  }
  return out;
}

// --- browser: anchored surfaces grow from where the browser put them ---------
// A popover placed by CSS anchor positioning can land on either side of its
// trigger (position-try-fallbacks), and the browser alone knows which. Each
// case below puts the trigger where one placement is forced -- the preferred
// one, and each fallback -- in left-to-right and right-to-left, opens the
// surface, and freezes its entrance at its first and last frames (the
// transitions are paused and seeked, so nothing here depends on timing). On
// the axis that points from the trigger to the surface, every edge must
// start at or nearer the trigger than it ends (the surface moves out from
// the trigger, or not at all); across that axis its centre must not move.
// The exit is checked the same way, mirrored: it may only retreat toward
// the trigger. A case that does not land where it means to is a test-setup
// finding, so a layout change cannot quietly stop a fallback being covered.
//
// `side` is where the surface must land, logically (block-end, block-start,
// inline-end, inline-start); `align`, for surfaces below or above, is which
// of the trigger's inline edges the surface lines up with (start, end) or
// "spread" for the span-all fallbacks. `at` places the trigger's wrapper.
const corner = {
  ts: 'top:8px;inset-inline-start:8px', te: 'top:8px;inset-inline-end:8px',
  bs: 'bottom:8px;inset-inline-start:8px', be: 'bottom:8px;inset-inline-end:8px',
  tm: 'top:8px;inset-inline:0;margin-inline:auto;inline-size:max-content', bm: 'bottom:8px;inset-inline:0;margin-inline:auto;inline-size:max-content',
};
const WIDE = { width: 800, height: 420 };
const NARROW = { width: 360, height: 420 };
const items = (p, n = 3) => Array.from({ length: n }, (_, i) => `<button class="${p}-menu__item" type="button">Item ${i + 1}</button>`).join('');
const split = (p, w) => `<div class="${p}-split-button"><button class="${p}-btn ${p}-split-button__action" type="button">Send</button><button class="${p}-btn ${p}-split-button__toggle" type="button" popovertarget="s" id="trigger" aria-label="More"></button><div class="${p}-menu" id="s" popover style="inline-size:${w}px;min-inline-size:0;max-inline-size:none">${items(p)}</div></div>`;
const submenu = (p) => `<div class="${p}-menu ${p}-menu--static" style="inline-size:160px;min-inline-size:0"><button class="${p}-menu__item ${p}-menu__item--submenu" type="button" popovertarget="s" id="trigger" style="anchor-name:--sub">Share</button>${items(p, 1)}</div><div class="${p}-menu ${p}-menu--submenu" id="s" popover style="--${p}-menu-anchor:--sub;inline-size:220px;min-inline-size:0;max-inline-size:none">${items(p, 4)}</div>`;
const toolbar = (p, inner) => `<div class="${p}-toolbar ${p}-toolbar--dense" role="toolbar" aria-label="T" style="inline-size:max-content"><div class="${p}-toolbar__group">${inner}</div></div>`;
const tbMenu = (p) => toolbar(p, `<button class="${p}-toolbar__dropdown" popovertarget="s" id="trigger">Editing</button><div class="${p}-menu" id="s" popover style="inline-size:240px;min-inline-size:0;max-inline-size:none">${items(p)}</div>`);
const tbPalette = (p) => toolbar(p, `<span class="${p}-toolbar__color"><button class="${p}-icon-btn ${p}-toolbar__swatch" aria-label="Color" popovertarget="s" id="trigger"><svg viewBox="0 0 24 24"></svg></button><div class="${p}-color-palette" id="s" popover><div class="${p}-color-palette__grid"><label class="${p}-color-palette__swatch"><input type="radio" name="c" aria-label="A"></label></div></div></span>`);
const tbSplit = (p) => toolbar(p, `<div class="${p}-split-button" id="trigger"><button class="${p}-icon-btn ${p}-split-button__action" aria-label="List"><svg viewBox="0 0 24 24"></svg></button><button class="${p}-btn ${p}-split-button__toggle" popovertarget="s" aria-label="Styles"></button><div class="${p}-menu" id="s" popover style="inline-size:240px;min-inline-size:0;max-inline-size:none">${items(p)}</div></div>`);
const fab = (p) => `<div class="${p}-fab-menu" id="trigger"><button class="${p}-fab ${p}-fab-menu__fab" popovertarget="s" aria-label="Actions">+</button><div class="${p}-fab-menu__items" id="s" popover>${[1, 2, 3].map((i) => `<button class="${p}-fab-menu__item" type="button"><span class="${p}-fab-menu__label">Action ${i}</span></button>`).join('')}</div></div>`;
const tooltip = (p) => `<span class="${p}-tooltip-anchor" style="--${p}-tooltip-show-delay:0ms"><button id="trigger">Go</button><span class="${p}-tooltip ${p}-tooltip--rich" role="tooltip" id="s">A rich tooltip with a few words of help</span></span>`;
const PLACEMENTS = [
  { name: 'split-button', has: 'split-button__toggle', html: (p) => split(p, 260), cases: [
    { name: 'preferred', at: 'te', view: WIDE, side: 'block-end', align: 'end' },
    { name: 'flip-block', at: 'be', view: WIDE, side: 'block-start', align: 'end' },
    { name: 'flip-inline', at: 'ts', view: WIDE, side: 'block-end', align: 'start' },
    { name: 'flip-both', at: 'bs', view: WIDE, side: 'block-start', align: 'start' },
  ] },
  { name: 'split-button-span', has: 'split-button__toggle', html: (p) => split(p, 300), cases: [
    { name: 'span-all-below', at: 'tm', view: NARROW, side: 'block-end', align: 'spread' },
    { name: 'span-all-above', at: 'bm', view: NARROW, side: 'block-start', align: 'spread' },
  ] },
  { name: 'submenu', has: 'menu--submenu', html: submenu, cases: [
    { name: 'preferred', at: 'ts', view: WIDE, side: 'inline-end' },
    { name: 'flip-inline', at: 'te', view: WIDE, side: 'inline-start' },
    { name: 'flip-block', at: 'bs', view: WIDE, side: 'inline-end' },
  ] },
  { name: 'toolbar-menu', has: 'toolbar--dense', html: tbMenu, cases: [
    { name: 'preferred', at: 'ts', view: WIDE, side: 'block-end', align: 'start' },
    { name: 'flip-block', at: 'bs', view: WIDE, side: 'block-start', align: 'start' },
    { name: 'flip-inline', at: 'te', view: WIDE, side: 'block-end', align: 'end' },
  ] },
  { name: 'toolbar-palette', has: 'toolbar__color', html: tbPalette, cases: [
    { name: 'preferred', at: 'ts', view: WIDE, side: 'block-end' },
    { name: 'flip-block', at: 'bs', view: WIDE, side: 'block-start' },
  ] },
  { name: 'toolbar-split', has: 'toolbar--dense', html: tbSplit, cases: [
    { name: 'preferred', at: 'ts', view: WIDE, side: 'block-end' },
    { name: 'flip-block', at: 'bs', view: WIDE, side: 'block-start' },
  ] },
  { name: 'fab-menu', has: 'fab-menu__items', html: fab, cases: [
    { name: 'preferred', at: 'be', view: WIDE, side: 'block-start' },
    { name: 'flip-block', at: 'te', view: WIDE, side: 'block-end' },
  ] },
  { name: 'tooltip', has: 'tooltip-anchor', hover: true, html: tooltip, cases: [
    { name: 'preferred', at: 'bm', view: WIDE, side: 'block-start' },
    { name: 'flip-block', at: 'tm', view: WIDE, side: 'block-end' },
  ] },
  // The select's picker is a pseudo-element with no box to measure: its
  // side is known from the setup (the UA's position-try-order is
  // most-block-size), and only its translate is read.
  { name: 'select-picker', has: 'select', picker: true, html: (p) => `<select class="${p}-select" id="trigger"><option>One</option><option>Two</option><option>Three</option></select>`, cases: [
    { name: 'below', at: 'ts', view: WIDE, side: 'block-end' },
    { name: 'above', at: 'bs', view: WIDE, side: 'block-start' },
  ] },
];

async function placementFindings(theme, browser, port, sheet) {
  const out = [];
  const p = theme.prefix;
  const add = (detail, why) => out.push({ key: `${theme.name}:placement:${detail}`, why });
  const page = await browser.newPage({ viewport: WIDE, reducedMotion: 'no-preference' });
  try {
    for (const s of PLACEMENTS) {
      // Every theme's default build draws every surface: a missing one is
      // a setup failure, not a skip, so a case cannot silently drop out.
      if (!sheet.includes(`.${p}-${s.has}`)) { add(`${s.name}-setup`, `.${p}-${s.has} is not in the build`); continue; }
      for (const c of s.cases) for (const dir of ['ltr', 'rtl']) {
        const id = `${s.name}-${c.name}-${dir}`;
        await page.setViewportSize(c.view);
        await page.goto(`http://127.0.0.1:${port}/blank.html`);
        await page.mouse.move(0, 0);
        await page.evaluate(({ html, dir, at }) => {
          document.documentElement.dir = dir;
          document.body.innerHTML = `<div style="position:fixed;${at}">${html}</div>`;
        }, { html: s.html(p), dir, at: corner[c.at] });
        if (s.picker && !(await page.evaluate(() => CSS.supports('appearance', 'base-select')))) { add(`${id}-setup`, 'the test browser has no appearance: base-select, so the picker case cannot run'); continue; }
        // A popover opens inside the measuring task (below), so its
        // entrance cannot finish between opening and reading it.
        if (s.hover) await page.hover('#trigger');
        else if (s.picker) await page.click('#trigger');
        // Freeze the surface's own transitions at a point (`at` maps each
        // to a time) and measure its box. The select's picker is a
        // pseudo-element whose transitions are not exposed to script and
        // whose box cannot be measured, so its translate is read frame by
        // frame instead: the first frame, the settled value, and the frame
        // of the exit farthest from rest.
        const measure = (at, open = false) => page.evaluate(async ({ picker, at, open }) => {
          if (open) document.querySelector('[popovertarget="s"]').click();
          const sel = document.getElementById('trigger');
          const t = sel.getBoundingClientRect();
          const trigger = { top: t.top, bottom: t.bottom, left: t.left, right: t.right };
          if (picker) {
            const read = () => {
              const v = getComputedStyle(sel, '::picker(select)').translate;
              const [x = 0, y = 0] = v === 'none' ? [] : v.split(' ').map(parseFloat);
              return { top: y, bottom: y, left: x, right: x, shown: true };
            };
            if (at === 'first') return { ...read(), n: 1, trigger };
            const rows = [];
            const t0 = performance.now();
            while (performance.now() - t0 < 900) {
              rows.push(read());
              await new Promise((r) => requestAnimationFrame(r));
            }
            // The settled value: after opening, the open state; after the
            // exit, the frame the exit ended on, which the check compares
            // with the open state.
            const rest = rows[rows.length - 1];
            return { ...rest, n: rows.length, trigger };
          }
          const el = document.getElementById('s');
          getComputedStyle(el).opacity; // start any pending transition
          const mine = el.getAnimations();
          for (const a of mine) {
            a.pause();
            if (at === 'finish') a.finish();
            else a.currentTime = at === 'first' ? 0 : Math.max(0, a.effect.getComputedTiming().endTime - 1);
          }
          const b = el.getBoundingClientRect();
          const shown = getComputedStyle(el).display !== 'none' && b.width > 0;
          const timed = getComputedStyle(el).transitionDuration.split(',').some((d) => parseFloat(d) > 0);
          return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, shown, n: mine.length, timed, trigger };
        }, { picker: !!s.picker, at, open });
        const S = await measure('first', !s.hover && !s.picker);
        // A surface with a transition whose entrance played nothing would
        // read the same box at its first and last frames and pass vacuously.
        if (!s.picker && S.timed && !S.n) add(`${id}-setup`, 'the surface has a transition but no entrance animation ran');
        const F = await measure('finish');
        if (s.hover) await page.mouse.move(0, 0);
        else if (s.picker) await page.keyboard.press('Escape');
        else await page.evaluate(() => document.getElementById('s').hidePopover());
        // The exit, frozen a millisecond before it ends.
        const E = await measure('last');
        const T = F.trigger;
        const rtl = dir === 'rtl';
        // Where it landed, logically.
        let side = c.side;
        if (!s.picker) {
          const phys = F.top >= T.bottom - 1 ? 'below' : F.bottom <= T.top + 1 ? 'above' : F.left >= T.right - 1 ? 'right' : F.right <= T.left + 1 ? 'left' : 'over';
          side = { below: 'block-end', above: 'block-start', right: rtl ? 'inline-start' : 'inline-end', left: rtl ? 'inline-end' : 'inline-start', over: 'over' }[phys];
          let align = null;
          if (c.align) {
            const near = (a, b) => Math.abs(a - b) < 1.5;
            const startEdge = rtl ? near(F.right, T.right) : near(F.left, T.left);
            const endEdge = rtl ? near(F.left, T.left) : near(F.right, T.right);
            align = endEdge && !startEdge ? 'end' : startEdge && !endEdge ? 'start' : 'spread';
          }
          if (side !== c.side || (c.align && align !== c.align)) {
            add(`${id}-setup`, `test setup: ${s.name} ${c.name} (${dir}) landed ${side}${align ? `/${align}` : ''}, not ${c.side}${c.align ? `/${c.align}` : ''}`);
            continue;
          }
        }
        // Along the axis from the trigger out to the surface: +1 where
        // larger coordinates are farther from the trigger.
        const block = side.startsWith('block');
        const out1 = side === 'block-end' ? 1 : side === 'block-start' ? -1 : (side === 'inline-end') !== rtl ? 1 : -1;
        const [lo, hi, a1, a2] = block ? ['top', 'bottom', 'left', 'right'] : ['left', 'right', 'top', 'bottom'];
        const toward = (from, to) => Math.max(out1 * (from[lo] - to[lo]), out1 * (from[hi] - to[hi]));
        const across = (u, v) => Math.abs((u[a1] + u[a2]) / 2 - (v[a1] + v[a2]) / 2);
        const fmt = (b) => `${Math.round(b[lo])}..${Math.round(b[hi])}`;
        // Entering, an edge that starts farther out than it ends moves in,
        // toward the trigger.
        if (toward(S, F) > 0.5) add(`${id}-enter`, `${s.name} placed ${side} of its trigger (${c.name}, ${dir}) enters toward the trigger: ${block ? 'y' : 'x'} ${fmt(S)} -> ${fmt(F)}`);
        else if (across(S, F) > 0.5) add(`${id}-enter-across`, `${s.name} placed ${side} of its trigger (${c.name}, ${dir}) enters sideways, across its trigger, by ${across(S, F).toFixed(1)}px`);
        // Leaving, an edge that ends farther out than the open surface's
        // moves away: the exit does not retrace the entrance.
        if (E.shown && toward(E, F) > 0.5) add(`${id}-exit`, `${s.name} placed ${side} of its trigger (${c.name}, ${dir}) leaves away from the trigger: ${block ? 'y' : 'x'} ${fmt(F)} -> ${fmt(E)}`);
        else if (E.shown && across(F, E) > 0.5) add(`${id}-exit-across`, `${s.name} placed ${side} of its trigger (${c.name}, ${dir}) leaves sideways, across its trigger, by ${across(F, E).toFixed(1)}px`);
        if (process.env.MOTION_PLACEMENT) console.log(`  ${theme.name} ${id}: ${side} anims ${S.n}/${E.n} start ${fmt(S)} end ${fmt(F)} exit ${E.shown ? fmt(E) : '-'}`);
      }
    }
  } finally {
    await page.close();
  }
  return out;
}

// --- browser: behaviours the improvements promise -----------------------------
//   tooltip   keyboard focus reveals at once (no delay, no fade), even with
//             the pointer on the anchor; pointer hover waits for
//             --{p}-tooltip-show-delay, so the delay is themeable
//   label     the floating label moves by translate/scale only (no font-size,
//             inset or padding travel) and names its transition properties
//   reduce    under reduced motion a dialog and Bootstrap's offcanvas fade
//             without moving
async function behaviourFindings(theme, browser, port, sheet) {
  const out = [];
  const p = theme.prefix;
  const add = (rule, detail, why) => out.push({ key: `${theme.name}:${rule}:${detail}`, why });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
  try {
    if (sheet.includes(`.${p}-tooltip-anchor`)) {
      await page.goto(`http://127.0.0.1:${port}/blank.html`);
      const setup = () => page.evaluate((p) => {
        document.body.innerHTML = `<p style="margin:200px"><span class="${p}-tooltip-anchor" id="a"><button id="b">Go</button><span class="${p}-tooltip" role="tooltip" id="t">Tip</span></span>
          <span class="${p}-tooltip-anchor" id="a2" style="--${p}-tooltip-show-delay: 123ms"><button id="b2">Go</button><span class="${p}-tooltip" role="tooltip" id="t2">Tip</span></span></p>`;
      }, p);
      await setup();
      const delay = (id) => page.evaluate((id) => getComputedStyle(document.getElementById(id)).transitionDelay.split(',').map((x) => parseFloat(x) * (x.includes('ms') ? 1 : 1000)), id);
      const timing = (id) => page.evaluate((id) => {
        const c = getComputedStyle(document.getElementById(id));
        const ms = (v) => v.split(',').map((x) => parseFloat(x) * (x.includes('ms') ? 1 : 1000));
        return { delay: ms(c.transitionDelay), duration: ms(c.transitionDuration), opacity: c.opacity };
      }, id);
      // Keyboard focus, with the pointer elsewhere and then resting on the
      // anchor (whose hover delay must not reach the keyboard reveal).
      for (const pointer of ['away', 'over']) {
        await page.mouse.move(0, 0);
        await setup(); // a fresh document, so Tab lands on #b
        if (pointer === 'over') await page.hover('#b');
        await page.keyboard.press('Tab');
        if (!(await page.evaluate(() => document.activeElement.id === 'b'))) add('tooltip', `focus-${pointer}`, 'test setup: Tab did not focus the anchor');
        const k = await timing('t');
        if (k.delay.some((d) => d !== 0)) add('tooltip', `focus-delay-${pointer}`, `keyboard focus (pointer ${pointer}) reveals the tooltip after ${k.delay.join(', ')}ms, not at once`);
        if (k.duration.some((d) => d !== 0)) add('tooltip', `focus-fade-${pointer}`, `keyboard focus (pointer ${pointer}) fades the tooltip in over ${k.duration.join(', ')}ms (rule 2)`);
        await page.evaluate(() => document.activeElement.blur());
      }
      await page.mouse.move(0, 0);
      await page.hover('#b2');
      const hoverDelay = await delay('t2');
      if (!hoverDelay.every((d) => d === 123)) add('tooltip', 'hover-delay', `hover delay ${hoverDelay.join(', ')}ms ignores --${p}-tooltip-show-delay: 123ms`);
    }
    if (sheet.includes(`.${p}-field__label`)) {
      for (const variant of ['filled', 'outlined']) {
        await page.goto(`http://127.0.0.1:${port}/blank.html`);
        const r = await page.evaluate(async ({ p, variant }) => {
          document.body.innerHTML = `<div class="${p}-field ${p}-field--${variant}" style="margin:40px"><input class="${p}-field__input" id="i" placeholder=" "><label class="${p}-field__label" for="i">Label</label></div>`;
          const l = document.querySelector('label');
          const read = () => { const c = getComputedStyle(l); return { fs: c.fontSize, top: c.insetBlockStart, pad: c.paddingInlineStart, tr: c.translate, sc: c.scale, prop: c.transitionProperty }; };
          const rest = read();
          document.getElementById('i').focus();
          for (const a of document.getAnimations()) try { a.finish(); } catch (e) {}
          return { rest, float: read() };
        }, { p, variant });
        if (/(^|,\s*)all(\s*,|$)/.test(r.rest.prop)) add('label', `${variant}-all`, `floating label transitions "all"`);
        for (const k of ['fs', 'top', 'pad']) if (r.rest[k] !== r.float[k]) add('label', `${variant}-${k}`, `floating label changes a layout value (${k} ${r.rest[k]} -> ${r.float[k]}) instead of transforming`);
        if (r.rest.tr === r.float.tr && r.rest.sc === r.float.sc) add('label', `${variant}-static`, `floating label does not move by translate/scale`);
      }
    }
    // Indeterminate linear progress enters and leaves at the track's edges,
    // in either direction: at the loop's start the bar sits beyond the
    // inline-start edge.
    if (sheet.includes(`.${p}-progress--indeterminate`)) {
      for (const dir of ['ltr', 'rtl']) {
        await page.goto(`http://127.0.0.1:${port}/blank.html`);
        const r = await page.evaluate(({ p, dir }) => {
          document.body.innerHTML = `<div dir="${dir}" style="width:400px;margin:40px"><div class="${p}-progress ${p}-progress--indeterminate" role="progressbar"><div class="${p}-progress__bar"></div></div></div>`;
          const bar = document.querySelector(`.${p}-progress__bar`);
          const track = bar.parentElement.getBoundingClientRect();
          const a = bar.getAnimations().find((x) => /progress-slide/.test(x.animationName));
          if (!a) return null;
          a.pause();
          const at = (time) => { a.currentTime = time; return bar.getBoundingClientRect(); };
          const b = at(0);
          const e = at(a.effect.getComputedTiming().duration - 1);
          const ltr = dir === 'ltr';
          return {
            dir,
            outside: ltr ? b.right <= track.left + 1 : b.left >= track.right - 1,
            leaves: ltr ? e.left >= track.right - 1 : e.right <= track.left + 1,
            b: [Math.round(b.left), Math.round(b.right)],
            e: [Math.round(e.left), Math.round(e.right)],
            t: [Math.round(track.left), Math.round(track.right)],
          };
        }, { p, dir });
        if (r && !r.outside) add('edge', `progress-${dir}`, `indeterminate progress starts inside the track (${r.b.join('..')} in ${r.t.join('..')}, ${dir})`);
        if (r && !r.leaves) add('edge', `progress-${dir}-end`, `indeterminate progress ends inside the track (${r.e.join('..')} in ${r.t.join('..')}, ${dir})`);
        if (!r) add('edge', `progress-${dir}`, `indeterminate progress has no slide animation (${dir})`);
      }
    }
  } finally {
    await page.close();
  }
  if (sheet.includes(`.${p}-dialog`)) {
    const calm = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    try {
      await calm.goto(`http://127.0.0.1:${port}/blank.html`);
      await calm.evaluate((p) => {
        document.body.innerHTML = `<dialog class="${p}-dialog"><div class="${p}-dialog__content">Body</div></dialog>`;
        window.__el = document.querySelector('dialog');
        window.__probe = null;
      }, p);
      for (const [phase, script] of [['open', 'el.showModal()'], ['close', 'el.close()']]) {
        const rows = await sample(calm, script);
        const shown = rows.filter((x) => x.display !== 'none');
        const moves = new Set(shown.map((x) => x.v.split('|').slice(1).join('|'))).size;
        if (moves > 1) add('reduce', `dialog-${phase}`, `dialog moves while it ${phase}s under reduced motion`);
      }
      // Bootstrap's offcanvas keeps a short fade under reduced motion.
      if (sheet.includes('.offcanvas')) {
        // ...but inside an expanded navbar it is an inline container: shown,
        // in place, in either motion setting.
        for (const media of ['reduce', 'no-preference']) {
          await calm.emulateMedia({ reducedMotion: media });
          const box = await calm.evaluate(() => {
            document.body.innerHTML = '<nav class="navbar navbar-expand-lg"><div class="offcanvas offcanvas-end"><div class="offcanvas-body"><a class="nav-link" href="#a">Link</a></div></div></nav>';
            const el = document.querySelector('.offcanvas');
            const c = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return { opacity: c.opacity, right: r.right, vw: innerWidth };
          });
          if (box.opacity !== '1') add('reduce', `bs-navbar-offcanvas-opacity-${media}`, `an expanded navbar's offcanvas has opacity ${box.opacity} (${media})`);
          if (box.right > box.vw + 1) add('edge', `bs-navbar-offcanvas-${media}`, `an expanded navbar's offcanvas is pushed off-screen (right ${Math.round(box.right)} of ${box.vw})`);
        }
        await calm.emulateMedia({ reducedMotion: 'reduce' });
        const s = SURFACES.find((x) => x.name === 'bs-offcanvas');
        await calm.evaluate((html) => {
          document.body.innerHTML = html;
          window.__el = document.querySelector('.offcanvas');
          window.__probe = null;
        }, s.html(p));
        for (const [phase, script] of [['open', s.open], ['close', s.close]]) {
          const rows = await sample(calm, script);
          const opac = new Set(rows.map((x) => x.v.split('|')[0])).size;
          const moves = new Set(rows.map((x) => x.v.split('|').slice(1).join('|'))).size;
          if (moves > 1) add('reduce', `bs-offcanvas-${phase}`, `offcanvas moves while it ${phase}s under reduced motion`);
          if (opac < 3) add('reduce', `bs-offcanvas-fade-${phase}`, `offcanvas does not fade while it ${phase}s under reduced motion`);
        }
      }
    } finally {
      await calm.close();
    }
  }
  return out;
}

async function run() {
  // The larger of the two builds: every rule of the core one is in it.
  const themes = built('bootstrap');
  const allowed = exceptions();
  const known = knownIssues();
  const failures = [];
  const reported = [];
  const browser = await launch();
  try {
    // The surface and behaviour probes sample in real time, so the themes run
    // side by side (each on its own pages and server); results print in order.
    const results = await Promise.all(themes.map(async (theme) => {
      const sheet = readCss(theme);
      const server = await serve(ROOT, {
        '/theme.css': sheet,
        '/page.html': '<!doctype html><link rel="stylesheet" href="/theme.css"><body></body>',
        '/blank.html': '<!doctype html><link rel="stylesheet" href="/theme.css"><body></body>',
      });
      try {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${server.port}/page.html`);
        const cssom = await collect(page);
        await page.close();
        const findings = [...staticFindings(theme, cssom), ...(await surfaceFindings(theme, browser, server.port, sheet)), ...(await behaviourFindings(theme, browser, server.port, sheet)), ...(await placementFindings(theme, browser, server.port, sheet))];
        return { theme, cssom, findings };
      } finally {
        server.close();
      }
    }));
    for (const { theme, cssom, findings } of results) {
      let excepted = 0;
      for (const f of findings) {
        const rest = f.key.slice(theme.name.length + 1);
        if (allowed.some((e) => (e.theme === '*' || e.theme === theme.name) && e.key === rest)) { excepted++; continue; }
        if (known && known.includes(f.key)) { reported.push(f); continue; }
        failures.push(`${f.key} -- ${f.why}`);
      }
      console.log(`[motion ${theme.name}] ${cssom.rules.length} rules, ${Object.keys(cssom.keyframes).length} keyframes; ${findings.length} finding(s): ${excepted} recorded exception(s), ${findings.length - excepted} other`);
    }
  } finally {
    await browser.close();
  }
  if (reported.length) {
    console.log(`[motion] ${reported.length} known issue(s) from docs/motion-reviews/known-issues.md (reported, not failing):`);
    for (const f of reported) console.log(`    ${f.key} -- ${f.why}`);
  }
  return failures;
}

module.exports = { run, staticFindings, collect, placementFindings };
if (require.main === module) {
  const list = process.argv.includes('--list');
  run().then((f) => {
    f.forEach((x) => console.log('  ' + x));
    if (list) console.log(f.map((x) => x.split(' -- ')[0]).join('\n'));
    process.exit(f.length ? 1 : 0);
  }).catch((e) => { console.error(e); process.exit(1); });
}
