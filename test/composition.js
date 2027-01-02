// The composable classes (src/utilities/_surfaces.scss, _layout.scss), in the
// core build of every theme, light and dark, at standard contrast and under
// data-contrast="high":
//
//   surfaces  every .<p>-surface-* class the stylesheet draws
//             (read from it, so a new one is measured): its text, muted text,
//             a text and a filled button and an outlined button's label hold
//             4.5:1, and the focus ring 3:1, on the surface itself, in cards
//             and raised and sunken surfaces inside it and in other
//             surfaces inside it. While hovered or pressed the
//             buttons' labels keep that too (Material 3:1, its state layer:
//             test/lib/themes.js), and a filled button on a coloured
//             surface changes;
//   text      every .<p>-text-* class holds 4.5:1 on the page;
//   tones     .<p>-tone-* on a control and on an ancestor paints it alike, in
//             the tone's own colour, readable at rest, hovered and pressed;
//             hover and press change it wherever they change it untoned; the
//             nearest of two nested tones wins;
//   layout    each arrangement and adjustment computes what it claims, on a
//             plain element and on a component's root; a gap stays on the box
//             it is set on; the size-class visibility classes still hide an
//             arrangement; hidden text takes no room and a skip link shows on
//             focus.
const { launch } = require('./lib/browser');
const themes = require('./lib/themes');

const AA = 4.5;
// The surfaces in the page's own colours.
const NEUTRAL = /^surface-(base|lowest|low|mid|high|highest|bright|raised|sunken)$/;

const names = (css, p, kind) => [...new Set([...css.matchAll(new RegExp(`\\.${p}-(${kind}-[a-z0-9-]+)`, 'g'))].map((m) => m[1]))].sort();

// The text and controls a surface has to carry.
const content = (p) => `<span data-is="text">Text</span> <span class="${p}-text-muted" data-is="muted text">Muted</span> <code data-is="code">code</code>
  <button class="${p}-btn ${p}-btn--text" data-is="text button">Text</button>
  <button class="${p}-btn ${p}-btn--filled" data-is="filled button">Filled</button>
  <button class="${p}-btn ${p}-btn--outlined" data-is="outlined button">Outlined</button>`;

// What has a fill of its own, or a state's, on a surface: a surface re-points
// the accent and the text for its own fill, and these have to hold on theirs.
const STATUS = ['', 'info', 'success', 'warning', 'danger'];
const islands = (p) => {
  const controls = (what) => `<a href="#" data-is="link in ${what}">Link</a> <button class="${p}-btn ${p}-btn--text" data-is="text button in ${what}">Text</button> <button class="${p}-btn ${p}-btn--filled" data-is="filled button in ${what}">Filled</button>`;
  return `<p><a href="#" data-is="link">Link</a> <button class="${p}-btn ${p}-btn--tonal" data-is="tonal button">Tonal</button>
    <button class="${p}-btn ${p}-btn--outlined" aria-pressed="true" data-is="selected button">On</button>
    <label class="${p}-chip ${p}-chip--filter"><input class="${p}-chip__input" type="checkbox" checked><span class="${p}-chip__label" data-is="selected chip">Chip</span></label></p>
  ${STATUS.map((s) => `<div class="${p}-alert ${s && `${p}-alert--${s}`}"><div class="${p}-alert__body"><span data-is="${s || 'plain'} alert">Alert</span> <code data-is="code in ${s || 'plain'} alert">code</code> ${controls(`${s || 'plain'} alert`)}</div></div>`).join('')}
  <table class="${p}-table ${p}-table--striped"><tbody>${['', '', 'aria-selected="true"'].map((a, i) => { const what = a ? 'selected row' : ['odd row', 'even row'][i]; return `<tr ${a}><td><span data-is="${what}">Cell</span> ${controls(what)}</td></tr>`; }).join('')}</tbody></table>`;
};

// What goes inside a surface besides plain content: [what, class list].
const NESTED = (p) => [
  ['a card', `${p}-card`],
  ['a filled card', `${p}-card ${p}-card--filled`],
  ['a raised surface', `${p}-surface-raised`],
  ['a sunken surface', `${p}-surface-sunken`],
  ['an accent surface', `${p}-surface-accent`],
  ['a strong danger surface', `${p}-surface-danger-strong`],
  ['an inverse surface', `${p}-surface-inverse`],
  ['a strong accent surface', `${p}-surface-accent-strong`],
];

const CONTROLS = (p) => [
  ['filled button', `${p}-btn ${p}-btn--filled`],
  ['tonal button', `${p}-btn ${p}-btn--tonal`],
  ['outlined button', `${p}-btn ${p}-btn--outlined`],
  ['text button', `${p}-btn ${p}-btn--text`],
  ['chip', `${p}-chip ${p}-chip--assist`],
  ['icon button', `${p}-icon-btn`],
  ['filled icon button', `${p}-icon-btn ${p}-icon-btn--filled`],
  ['tonal icon button', `${p}-icon-btn ${p}-icon-btn--tonal`],
];

function page(css, p) {
  const surfaces = names(css, p, 'surface').filter((n) => !/^surface-tint/.test(n));
  const tones = names(css, p, 'tone');
  const texts = names(css, p, 'text');
  const control = ([what, cls], tone, how, extra = '') => `<button class="${cls} ${extra}" data-control="${what}" data-tone="${tone}" data-how="${how}">Go</button>`;
  const body = `
  ${surfaces.map((s) => `<div class="${p}-${s}" data-on="${s}">${content(p)}${islands(p)}</div>
    ${s === 'surface-accent-strong' ? ['light', 'dark'].map((x) => `<div class="${p}-${s}"><div class="${p}-surface-base" data-theme="${x}" data-on="a ${x} page in ${s}">${content(p)}<a href="#" data-is="link">Link</a></div><div data-theme="${x}"><div class="${p}-surface-base" data-on="a ${x} island in ${s}">${content(p)}</div></div></div>`).join('') : ''}
    ${NESTED(p).map(([what, cls]) => `<div class="${p}-${s}"><div class="${cls}" data-on="${what} in ${s}">${content(p)}</div>${/accent/.test(s) ? `<section><div class="${cls}" data-on="${what} deeper in ${s}">${content(p)}</div></section>` : ''}</div>`).join('')}`).join('\n')}
  ${['surface-accent', 'surface-accent-strong', 'surface-danger-strong', 'surface-inverse'].map((s) => `<div class="${p}-tone-danger"><div class="${p}-${s}" data-on="${s} under a tone">${content(p)}</div></div>`).join('')}
  <div>${texts.map((x) => `<span class="${p}-${x}" data-on="${x}" data-is="text">Text</span>`).join(' ')}</div>
  <div>${CONTROLS(p).map((c) => control(c, '', 'plain')).join('')}</div>
  ${tones.map((x) => `<div>${CONTROLS(p).map((c) => control(c, x, 'itself', `${p}-${x}`)).join('')}</div>
    <div class="${p}-${x}"><div>${CONTROLS(p).map((c) => control(c, x, 'an ancestor')).join('')}</div></div>
    ${tones.filter((o) => o !== x).map((o) => `<div class="${p}-${o}"><div class="${p}-${x}">${CONTROLS(p).map((c) => control(c, x, `an ancestor inside ${o}`)).join('')}</div></div>`).join('')}
    <div class="${p}-text-${x.slice(5)}" data-role="${x}">x</div><div class="${p}-surface-${x.slice(5)}" data-role="${x}-container"></div>`).join('\n')}`;
  return { surfaces, tones, texts, html: `<!doctype html><html lang="en"><head><style>${css}</style><style>* { transition: none !important }</style></head><body>${body}</body></html>` };
}

// In the page: paint colours are resolved on a canvas, translucent ones over
// what is behind them.
function helpers() {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const px = (c) => {
    if (cache.has(c)) return cache.get(c);
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    cache.set(c, [d[0], d[1], d[2], d[3] / 255]);
    return cache.get(c);
  };
  const over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  window.ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  window.behind = (el) => {
    const stack = [];
    for (let n = el; n; n = n.parentElement) { const c = px(getComputedStyle(n).backgroundColor); stack.push(c); if (c[3] === 1) break; }
    return stack.reduceRight((b, f) => over(f, b), [255, 255, 255, 1]);
  };
  window.ink = (el, prop = 'color', at = el) => over(px(getComputedStyle(el)[prop]), window.behind(at));
  window.paint = (c) => px(c).slice(0, 3).join(' ');
  window.look = (el) => ['color', 'backgroundColor', 'borderTopColor', 'boxShadow', 'scale', 'opacity'].map((k) => getComputedStyle(el)[k]).join(' | ');
}

const labels = () => [...document.querySelectorAll('[data-is]')].map((el) => [
  el.dataset.is, el.dataset.on || el.closest('[data-on]').dataset.on, ratio(ink(el), behind(el)), look(el),
]);

const rings = () => [...document.querySelectorAll('[data-on] > .is-ring')].map((el) => {
  el.focus({ focusVisible: true });
  const cs = getComputedStyle(el);
  return [el.parentElement.dataset.on, cs.outlineStyle === 'none' ? 0 : ratio(ink(el, 'outlineColor', el.parentElement), behind(el.parentElement))];
});

const controls = () => [...document.querySelectorAll('[data-control]')].map((el) => ({
  what: el.dataset.control, tone: el.dataset.tone, how: el.dataset.how, look: look(el), fill: paint(getComputedStyle(el).backgroundColor), ink: paint(getComputedStyle(el).color), contrast: ratio(ink(el), behind(el)),
}));

async function colours(browser, theme, css, failures, counts) {
  const p = theme.prefix;
  const { surfaces, tones, html } = page(css, p);
  const m3 = p === 'm3'; // Material's states are a layer over the button, not its colour
  if (surfaces.length < 24 || tones.length < 6) failures.push(`${theme.name}: only ${surfaces.length} surfaces and ${tones.length} tones in the stylesheet`);
  const tab = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const cdp = await tab.context().newCDPSession(tab);
  await tab.setContent(html);
  await tab.evaluate(helpers);
  await tab.evaluate((c) => document.querySelectorAll(`[data-is="text button"]`).forEach((b) => b.classList.add(c)), 'is-ring');
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-on]:not([data-on*=" in "]) button, [data-on]:not([data-on*=" in "]) a, [data-control]' });
  // Colours are read right after a state or scheme changes: the page turns
  // transitions off.
  const force = async (states) => {
    await Promise.all(nodeIds.map((nodeId) => cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: states })));
  };

  for (const scheme of ['light', 'dark']) for (const contrast of ['standard', 'high']) {
    const at = `${theme.name} ${scheme}${contrast === 'high' ? ' high contrast' : ''}`;
    const low = [];
    await tab.emulateMedia({ colorScheme: scheme, reducedMotion: 'no-preference' });
    await tab.evaluate((c) => { if (c === 'high') document.documentElement.dataset.contrast = c; else delete document.documentElement.dataset.contrast; }, contrast);

    const need = (list, min, when = '') => {
      for (const [what, on, r] of list) {
        counts.pairs++;
        if (r < min - 0.005) low.push([r, `${on}: ${what}${when} ${r.toFixed(2)}:1, needs ${min}:1`]);
      }
    };
    const still = await tab.evaluate(labels);
    need(still, AA);
    // Bootstrap's own ring is translucent by design (test/lib/themes.js); on
    // a coloured surface the ring is the surface's, in every theme.
    const ringOn = (await tab.evaluate(rings)).filter(([on]) => !theme.focusRatio || contrast === 'high' || !NEUTRAL.test(on.split(' in ').pop()));
    need(ringOn.map(([on, r]) => ['focus ring', on, r]), 3);

    const rest = await tab.evaluate(controls);
    const states = {};
    for (const state of ['hover', 'active']) {
      await force(state === 'hover' ? ['hover'] : ['hover', 'active']);
      const when = state === 'hover' ? ' while hovered' : ' while pressed';
      const now = await tab.evaluate(labels);
      const buttons = now.filter(([what, on]) => /button|link/.test(what) && !on.includes(' in '));
      need(buttons, theme.stateFloor || AA, when);
      now.forEach((b, i) => { if (buttons.includes(b) && b[0] === 'filled button' && !m3 && !NEUTRAL.test(b[1]) && b[3] === still[i][3]) low.push([0, `${b[1]}: ${b[0]} looks the same${when}`]); });
      states[state] = await tab.evaluate(controls);
    }
    await force([]);

    // Tones. The control untoned says what a state should change.
    const key = (c) => `${c.what}|${c.tone}|${c.how}`;
    const plain = new Map(rest.filter((c) => c.how === 'plain').map((c, i) => [c.what, { rest: c, hover: states.hover[rest.indexOf(c)], active: states.active[rest.indexOf(c)] }]));
    for (const one of plain.values()) one.accent = plain.get('filled button').rest.fill;
    const own = new Map(rest.filter((c) => c.how === 'itself').map((c) => [`${c.what}|${c.tone}`, rest.indexOf(c)]));
    const fills = await tab.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-role]')].map((el) => [el.dataset.role, paint(getComputedStyle(el)[/-container$/.test(el.dataset.role) ? 'backgroundColor' : 'color'])])));
    rest.forEach((c, i) => {
      if (c.how === 'plain') return;
      counts.tones++;
      const base = plain.get(c.what);
      if (c.what === 'filled button' && c.fill !== fills[c.tone]) low.push([0, `${key(c)}: filled with ${c.fill}, the role is ${fills[c.tone]}`]);
      if (/tonal/.test(c.what) && c.fill !== fills[`${c.tone}-container`]) low.push([0, `${key(c)}: filled with ${c.fill}, the container role is ${fills[`${c.tone}-container`]}`]);
      if (/filled|tonal|text button/.test(c.what) && c.look === base.rest.look && ![base.accent, base.rest.ink].includes(fills[c.tone]) && !(c.tone === 'tone-secondary' && /tonal/.test(c.what))) low.push([0, `${key(c)}: looks as it does untoned`]);
      if (c.contrast < AA - 0.005) low.push([c.contrast, `${key(c)}: ${c.contrast.toFixed(2)}:1`]);
      for (const [state, list] of Object.entries(states)) {
        const now = list[i];
        if (base[state].look !== base.rest.look && now.look === c.look) low.push([0, `${key(c)}: ${state} changes nothing`]);
        if (now.look === base[state].look && c.look !== base.rest.look) low.push([0, `${key(c)}: ${state} drops the tone`]);
        const floor = theme.stateFloor || AA;
        if (now.contrast < floor - 0.005) low.push([now.contrast, `${key(c)}: ${state} ${now.contrast.toFixed(2)}:1, needs ${floor}:1`]);
        const same = list[own.get(`${c.what}|${c.tone}`)];
        if (now.look !== same.look) low.push([0, `${key(c)}: ${state} differs from the tone on the control itself`]);
      }
      if (c.look !== rest[own.get(`${c.what}|${c.tone}`)].look) low.push([0, `${key(c)}: differs from the tone on the control itself`]);
    });
    low.sort((a, b) => a[0] - b[0]);
    const max = process.env.ALL ? Infinity : 6;
    for (const [, why] of low.slice(0, max)) failures.push(`${at}: ${why}`);
    if (low.length > max) failures.push(`${at}: ... and ${low.length - max} more`);
  }
  await tab.close();
}

async function layout(browser, theme, css, failures, counts) {
  const p = theme.prefix;
  const tab = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const c = (list) => list.split(' ').map((x) => `${p}-${x}`).join(' ');
  const box = (w = '4rem') => `<div style="inline-size: ${w}; block-size: 1rem"></div>`;
  await tab.setContent(`<!doctype html><html lang="en"><head><style>${css}</style></head><body style="margin: 0">
    <i id="step"></i>
    ${['', 'card ', 'list '].map((root) => `
      <div data-id="${root}stack" class="${c(`${root}stack`)}">${box()}${box()}</div>
      <div data-id="${root}cluster" class="${c(`${root}cluster`)}" style="inline-size: 10rem">${box()}${box()}${box()}</div>
      <div data-id="${root}split" class="${c(`${root}split`)}" style="inline-size: 20rem">${box()}${box()}</div>
      <div data-id="${root}grid" class="${c(`${root}auto-grid`)}" style="inline-size: 60rem">${box('auto')}${box('auto')}${box('auto')}</div>
      <div data-id="${root}gap" class="${c(`${root}stack gap-7 pad-5 pad-inline-2 align-end`)}">${box()}${box()}</div>`).join('')}
    <div class="${c('stack gap-7')}"><div data-id="inner stack" class="${c('stack')}">${box()}${box()}</div><div data-id="inner cluster" class="${c('cluster')}">${box()}</div></div>
    <div data-id="narrow grid" class="${c('auto-grid')}" style="inline-size: 9rem">${box('auto')}${box('auto')}</div>
    <div data-id="wider grid" class="${c('auto-grid')}" style="inline-size: 60rem; --${p === 'm3' ? 'm3-sys' : p}-auto-grid-min: 28rem">${box('auto')}${box('auto')}${box('auto')}</div>
    <div data-id="narrow split" class="${c('split')}" style="inline-size: 9rem">${box('6rem')}${box('6rem')}</div>
    <div data-id="grow" class="${c('cluster')}" style="inline-size: 30rem">${box()}<div class="${c('grow')}" style="block-size: 1rem"></div>${box()}</div>
    <div data-id="content" class="${c('content-width')}" style="--${p === 'm3' ? 'm3-sys' : p}-content-max-width: 40rem">x</div>
    <div data-id="prose" class="${c('stack')}"><h2>a</h2><p>b</p><ul><li>c</li></ul></div>
    ${[1, 2, 3, 4, 5, 6, 7, 8, 'none'].map((n) => `<div data-id="gap ${n}" class="${c(`cluster gap-${n}`)}"></div><div data-id="pad ${n}" class="${c(n === 'none' ? 'stack' : `pad-${n}`)}"></div><div data-id="pad-block ${n}" class="${c(n === 'none' ? 'stack' : `pad-block-${n}`)}"></div>`).join('')}
    ${['start', 'center', 'end', 'stretch', 'baseline'].map((a) => `<div data-id="align ${a}" class="${c(`cluster align-${a}`)}"></div>`).join('')}
    ${['center', 'end'].map((a) => `<div data-id="justify ${a}" class="${c(`split justify-${a}`)}"></div>`).join('')}
    ${['stack', 'cluster', 'split', 'auto-grid'].map((a) => `<div data-id="${a} hide-large" class="${c(`${a} hide-large`)}"></div><div data-id="${a} only-large" class="${c(`${a} only-large`)}"></div><div data-id="${a} hide-compact" class="${c(`${a} hide-compact`)}"></div><div data-id="${a} only-compact" class="${c(`${a} only-compact`)}"></div>`).join('')}
    ${['stack', 'cluster', 'split', 'auto-grid'].map((a) => `<dialog data-id="${a} closed dialog" class="${c(a)}"></dialog><dialog open data-id="${a} open dialog" class="${c(a)}"></dialog><div popover data-id="${a} closed popover" class="${c(a)}"></div>`).join('')}
    <button data-id="hidden" class="${c('btn btn--filled visually-hidden')}">Hidden text</button>
    <a data-id="skip" href="#x" class="${c('btn btn--filled visually-hidden-focusable')}">Skip to content</a>
  </body></html>`);
  const got = await tab.evaluate((lead) => {
    const step = document.getElementById('step');
    const px = (v) => { step.style.paddingLeft = v; return getComputedStyle(step).paddingLeft; };
    const out = { steps: { none: '0px' }, at: {} };
    for (let n = 1; n <= 8; n++) out.steps[n] = px(`var(--${lead}-space-${n})`);
    const flex = (v) => v.replace(/^flow-/, 'flex-'); // some Chromium releases serialise flex-end as flow-end
    const read = (el) => {
      const cs = getComputedStyle(el);
      const kids = [...el.children].map((k) => k.getBoundingClientRect());
      const r = el.getBoundingClientRect();
      return {
        display: cs.display, direction: cs.flexDirection, wrap: cs.flexWrap, align: flex(cs.alignItems), justify: flex(cs.justifyContent), row: cs.rowGap, col: cs.columnGap,
        pt: cs.paddingTop, pb: cs.paddingBottom, pl: cs.paddingLeft, columns: cs.gridTemplateColumns.split(' ').length, w: r.width, h: r.height, left: r.left, right: innerWidth - r.right,
        lines: new Set(kids.map((k) => Math.round(k.top))).size, start: kids[0] && Math.round(kids[0].left - r.left), end: kids.length && Math.round(r.right - kids[kids.length - 1].right),
        between: kids.length > 1 && Math.round(kids[1].top - kids[0].bottom), margins: [...el.children].map((k) => getComputedStyle(k).marginBlock), middle: kids[1] && kids[1].width, clip: cs.clipPath,
      };
    };
    for (const el of document.querySelectorAll('[data-id]')) out.at[el.dataset.id] = read(el);
    document.querySelector('[data-id="skip"]').focus();
    out.at['skip focused'] = read(document.querySelector('[data-id="skip"]'));
    return out;
  }, p === 'm3' ? 'm3-sys' : p);
  await tab.setViewportSize({ width: 500, height: 900 });
  const compact = await tab.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-id*="hide-"], [data-id*="only-"]')].map((el) => [el.dataset.id, getComputedStyle(el).display])));
  await tab.close();

  const { at, steps } = got;
  const is = (id, want, seen = at[id]) => {
    for (const [k, v] of Object.entries(want)) {
      counts.layout++;
      if (String(seen[k]) !== String(v)) failures.push(`${theme.name}: ${id}: ${k} is ${seen[k]}, not ${v}`);
    }
  };
  if (new Set(Object.values(steps)).size < 6) failures.push(`${theme.name}: the spacing steps did not resolve: ${Object.values(steps).join(' ')}`);
  for (const root of ['', 'card ', 'list ']) {
    is(`${root}stack`, { display: 'flex', direction: 'column', row: steps[4], between: parseFloat(steps[4]) });
    is(`${root}cluster`, { display: 'flex', direction: 'row', wrap: 'wrap', align: 'center', col: steps[2], lines: 2 });
    is(`${root}split`, { display: 'flex', direction: 'row', wrap: 'wrap', justify: 'space-between', lines: 1 });
    is(`${root}grid`, { display: 'grid', columns: 3, row: steps[4], col: steps[4] });
    is(`${root}gap`, { row: steps[7], pt: steps[5], pb: steps[5], pl: steps[2], align: 'flex-end', end: parseFloat(steps[2]) });
  }
  if (at.split.start !== 0 || at.split.end !== 0) failures.push(`${theme.name}: split: its parts sit ${at.split.start}px and ${at.split.end}px from the two ends`);
  is('inner stack', { row: steps[4] });
  is('inner cluster', { col: steps[2] });
  is('narrow grid', { columns: 1, w: 144 });
  is('wider grid', { columns: 2 });
  is('narrow split', { lines: 2, start: 0 });
  is('grow', { lines: 1, middle: 480 - 128 - 2 * parseFloat(steps[2]) });
  is('content', { w: 640, left: 320, right: 320, pl: steps[4] });
  is('prose', { margins: '0px,0px,0px' });
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 'none']) {
    is(`gap ${n}`, { row: steps[n], col: steps[n] });
    is(`pad ${n}`, { pt: steps[n], pl: steps[n] });
    is(`pad-block ${n}`, { pt: steps[n], pb: steps[n], pl: '0px' });
  }
  for (const a of ['start', 'center', 'end', 'stretch', 'baseline']) is(`align ${a}`, { align: /start|end/.test(a) ? `flex-${a}` : a });
  is('justify center', { justify: 'center' });
  is('justify end', { justify: 'flex-end' });
  for (const a of ['stack', 'cluster', 'split', 'auto-grid']) {
    const shown = a === 'auto-grid' ? 'grid' : 'flex';
    is(`${a} hide-large`, { display: 'none' });
    is(`${a} only-large`, { display: shown });
    is(`${a} hide-compact`, { display: shown });
    is(`${a} only-compact`, { display: 'none' });
    is(`${a} closed dialog`, { display: 'none' });
    is(`${a} open dialog`, { display: shown });
    is(`${a} closed popover`, { display: 'none' });
    is(`${a} at 500px`, { [`${a} hide-large`]: shown, [`${a} only-large`]: 'none', [`${a} hide-compact`]: 'none', [`${a} only-compact`]: shown }, compact);
  }
  is('hidden', { w: 1, h: 1, clip: 'inset(50%)' });
  is('skip', { w: 1, h: 1 });
  if (at['skip focused'].w < 60 || at['skip focused'].h < 20 || at['skip focused'].clip !== 'none') failures.push(`${theme.name}: a focused skip link is ${at['skip focused'].w}x${at['skip focused'].h}, clip-path ${at['skip focused'].clip}`);
}

async function run() {
  const failures = [];
  const counts = { pairs: 0, tones: 0, layout: 0 };
  const list = themes.built();
  const browser = await launch();
  try {
    for (const theme of list) {
      const css = themes.css(theme);
      await colours(browser, theme, css, failures, counts);
      await layout(browser, theme, css, failures, counts);
    }
  } finally {
    await browser.close();
  }
  console.log(`[composition] core builds of ${list.map((t) => t.name).join(', ')}, light and dark, standard and high contrast: ${counts.pairs} colour pairs on surfaces, ${counts.tones} toned controls, ${counts.layout} layout values: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(`  ${x}`)); process.exit(f.length ? 1 : 0); });
