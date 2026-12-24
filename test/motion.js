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
//
// Browser checks, per surface the theme ships (reduced motion off):
//   exit   after close, the surface's opacity/translate/transform change
//          before display becomes none (it animates OUT, not just in)
//   speed  the exit is faster than the entrance
//   edge   a closed sliding surface rests beyond its edge, in RTL too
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
  for (const r of rules) {
    const s = short(r.sel, theme.prefix);
    const d = r.decl;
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
  const themes = built();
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
        const findings = [...staticFindings(theme, cssom), ...(await surfaceFindings(theme, browser, server.port, sheet)), ...(await behaviourFindings(theme, browser, server.port, sheet))];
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

module.exports = { run, staticFindings, collect };
if (require.main === module) {
  const list = process.argv.includes('--list');
  run().then((f) => {
    f.forEach((x) => console.log('  ' + x));
    if (list) console.log(f.map((x) => x.split(' -- ')[0]).join('\n'));
    process.exit(f.length ? 1 : 0);
  }).catch((e) => { console.error(e); process.exit(1); });
}
