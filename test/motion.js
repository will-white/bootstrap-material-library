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
//
// Browser checks (reduced motion off), per surface the theme ships:
//   exit   after close, the surface's opacity/translate/transform change
//          before display becomes none (it animates OUT, not just in)
//   speed  the exit is faster than the entrance
//
// Findings are keyed "<theme>:<rule>:<detail>", with the theme's class prefix
// written as {p} so one key covers every theme. A finding listed in
// docs/motion.md's exceptions table (with its official source) passes. Before
// phase 3, problems that already existed are listed in
// docs/motion-reviews/known-issues.md and reported without failing; that
// file's absence makes the suite strict.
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
// and the scale property; percentages count as factors.
function smallScale(text) {
  const nums = [];
  const num = (x) => (x.trim().endsWith('%') ? parseFloat(x) / 100 : parseFloat(x));
  for (const m of text.matchAll(/scale[XYZ3d]*\(([^)]*)\)/g)) nums.push(...m[1].split(',').map(num));
  for (const m of text.matchAll(/(?:^|[;{\s])scale:\s*([^;}]*)/g)) nums.push(...m[1].trim().split(/\s+/).map(num));
  const low = nums.filter((n) => Number.isFinite(n) && n < 0.9);
  return low.length ? Math.min(...low) : null;
}

function staticFindings(theme, { rules, keyframes }) {
  const out = [];
  const add = (rule, detail, why) => out.push({ key: `${theme.name}:${rule}:${detail}`, why });
  const reduceSelectors = new Set(
    rules.filter((r) => r.ctx.some((c) => /prefers-reduced-motion:\s*reduce/.test(c))).map((r) => r.sel),
  );
  const moving = (name) => keyframes[name] && /transform|translate|scale|rotate|inset|top|left|offset/.test(keyframes[name].replace(/@keyframes\s+\S+/, ''));

  for (const name of Object.keys(keyframes)) {
    const low = smallScale(keyframes[name]);
    if (low !== null) add('R4', `@keyframes ${name}`, `keyframes scale ${low} (< 0.9)`);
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
  { name: 'fab-menu', cls: 'fab-menu__items', html: (p) => `<div class="${p}-fab-menu"><button class="${p}-fab ${p}-fab-menu__fab" popovertarget="fm">+</button><div class="${p}-fab-menu__items" id="fm" popover><button class="${p}-fab-menu__item"><span class="${p}-fab-menu__label">A</span></button></div></div>`, sel: '[popover]', open: 'el.showPopover()', close: 'el.hidePopover()' },
];

async function sample(page, script) {
  return page.evaluate(async (script) => {
    const el = window.__el;
    const read = () => {
      const cs = getComputedStyle(el);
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
      if (!sheet.includes(`.${theme.prefix}-${s.cls}`)) continue;
      await page.goto(`http://127.0.0.1:${port}/blank.html`);
      await page.evaluate(({ html, sel }) => {
        document.body.innerHTML = html;
        window.__el = document.querySelector(sel);
      }, { html: s.html(theme.prefix), sel: s.sel || 'dialog' });
      const opening = await sample(page, s.open);
      const closing = await sample(page, s.close);
      const enter = settleTime(opening);
      const visible = closing.filter((r) => r.display !== 'none');
      const before = closing[0] ? closing[0].v : '';
      const moved = new Set(visible.map((r) => r.v)).size > 1 || (visible.length && visible[0].v !== before);
      const exit = settleTime(closing);
      if (!moved) out.push({ key: `${theme.name}:exit:${s.name}`, why: `${s.name} does not animate out (no change before display: none; gone after ${Math.round(exit)}ms)` });
      else if (!(exit < enter)) out.push({ key: `${theme.name}:speed:${s.name}`, why: `${s.name} exit (${Math.round(exit)}ms) is not faster than its entrance (${Math.round(enter)}ms)` });
    }
  } finally {
    await page.close();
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
    for (const theme of themes) {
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
        const findings = [...staticFindings(theme, cssom), ...(await surfaceFindings(theme, browser, server.port, sheet))];
        let excepted = 0;
        for (const f of findings) {
          const rest = f.key.slice(theme.name.length + 1);
          if (allowed.some((e) => (e.theme === '*' || e.theme === theme.name) && e.key === rest)) { excepted++; continue; }
          if (known && known.includes(f.key)) { reported.push(f); continue; }
          failures.push(`${f.key} -- ${f.why}`);
        }
        console.log(`[motion ${theme.name}] ${cssom.rules.length} rules, ${Object.keys(cssom.keyframes).length} keyframes; ${findings.length} finding(s): ${excepted} recorded exception(s), ${findings.length - excepted} other`);
      } finally {
        server.close();
      }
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
