// Alert, breadcrumb and pagination: what the fixture suites cannot see.
// In every built theme, light and dark:
//
//   alert       in every status, the text, muted text, links and button
//               labels hold 4.5:1 on what is behind them, the icon, the
//               close button and a focused control's ring 3:1; an override
//               of a content-colour token above the alert reaches all it
//               holds; the icon and the close button centre on the first
//               line, on their own sides in ltr and rtl, and the close button
//               does not make a one-line alert taller; the actions start
//               under the text;
//   breadcrumb  a separator follows every level but the last, holds no text
//               (a screen reader would read it) and turns round in rtl; the
//               levels wrap on a narrow screen and stay 24px high (WCAG
//               2.5.8) at every density;
//   pagination  the previous and next chevrons point away from the pages, on
//               the outer side of any text, in ltr and rtl; touch targets are
//               the theme's own height and never reach into a neighbour, on
//               the same row or the next; density shrinks a page and not its
//               target; the current page looks different; disabled links and
//               buttons look the same and take no pointer.
const { launch, serve } = require('./lib/browser');
const { built, css, adapt, ROOT } = require('./lib/themes');

const ICON = '<svg class="m3-alert__icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>';
const CLOSE = '<button class="m3-icon-btn m3-alert__close" type="button" aria-label="Dismiss"></button>';
const STATUSES = ['', 'info', 'success', 'warning', 'danger'];
// Themes whose links and buttons keep the accent in a status alert, as their
// design systems draw them (the `alert-keeps-accent` choice).
const KEEPS_ACCENT = ['carbon', 'fluent'];
const status = (s) => (s ? ` m3-alert--${s}` : '');
const alertHtml = (s, [text, muted], attrs = '') => `<div class="m3-alert${status(s)}" data-alert="${s || 'neutral'}" ${attrs}>${ICON}<div class="m3-alert__body"><p class="m3-alert__title" data-text="title">Title</p><span data-text="text">Text</span> <span data-text="text role" style="color: var(${text})">role</span> <span data-text="muted text" style="color: var(${muted})">muted</span> <a href="#" data-text="link">link</a></div><div class="m3-alert__actions"><button class="m3-btn m3-btn--text" type="button" data-text="text button">Text</button><button class="m3-btn m3-btn--outlined" type="button" data-text="outlined button">Outlined</button><button class="m3-btn m3-btn--filled" type="button" data-text="filled button">Filled</button></div>${CLOSE}</div>`;
const line = (close) => `<div class="m3-alert" data-line="${close ? 'close' : 'bare'}">${ICON}<div class="m3-alert__body">One line</div>${close ? CLOSE : ''}</div>`;
const crumbs = (id, style = '') => `<nav class="m3-breadcrumb" id="${id}" style="${style}" aria-label="${id}"><ol class="m3-breadcrumb__list">${['Home', 'Mail', 'Settings', 'Filters and rules'].map((t, i, a) => `<li class="m3-breadcrumb__item">${i < a.length - 1 ? `<a class="m3-breadcrumb__link" href="#">${t}</a>` : `<span class="m3-breadcrumb__link" aria-current="page">${t}</span>`}</li>`).join('')}</ol></nav>`;
const li = (inner) => `<li class="m3-pagination__item">${inner}</li>`;
const pages = (id, style = '', [prev, next] = ['', '']) => `<nav class="m3-pagination" id="${id}" style="${style}" aria-label="${id}"><ul class="m3-pagination__list">${li(`<a class="m3-pagination__page m3-pagination__page--previous" href="#" aria-label="Previous page">${prev}</a>`)}${[1, 2, 3, 4, 5].map((n) => li(`<a class="m3-pagination__page" href="#" aria-label="Page ${n}"${n === 2 ? ' aria-current="page"' : ''}>${n}</a>`)).join('')}${li(`<a class="m3-pagination__page m3-pagination__page--next" href="#" aria-label="Next page">${next}</a>`)}</ul></nav>`;

const page = (theme, scheme) => {
  const roles = theme.material ? ['--md-sys-color-on-surface', '--md-sys-color-on-surface-variant'] : ['--ui-color-text', '--ui-color-text-muted'];
  return adapt(`<!doctype html><html lang="en" data-theme="${scheme}"><head><meta charset="utf-8"><link rel="stylesheet" href="/theme.css">
<style>*, ::before, ::after { transition: none !important; } body { margin: 0; padding: 60px; } body > * { margin-block-end: 40px !important; }</style></head><body>
${STATUSES.map((s) => alertHtml(s, roles)).join('\n')}
<div id="override" style="${STATUSES.map((s) => `--m3-alert-${s ? `${s}-` : ''}content-color: rgb(1, 2, 3);`).join('')}">${STATUSES.map((s) => alertHtml(s, roles, 'data-override')).join('\n')}</div>
${['ltr', 'rtl'].map((d) => `<div dir="${d}" data-dir="${d}">${alertHtml('info', roles, 'data-geo')}${line(true)}${line(false)}${crumbs(`crumbs-${d}`)}${pages(`pages-${d}`)}${pages(`named-${d}`, '', ['Previous', 'Next'])}</div>`).join('\n')}
${crumbs('crumbs-narrow', 'inline-size: 160px')}
${pages('pages-narrow', 'inline-size: 170px')}
${crumbs('crumbs-dense', '--m3-sys-density: -3')}
${pages('pages-dense', '--m3-sys-density: -3')}
<nav class="m3-pagination" aria-label="disabled"><ul class="m3-pagination__list">${li('<a class="m3-pagination__page" role="link" aria-disabled="true" id="off-link">1</a>')}${li('<button class="m3-pagination__page" type="button" disabled id="off-button">1</button>')}</ul></nav>
</body></html>`, theme);
};

// Runs in the page.
function measure([p, keepsAccent]) {
  const out = [];
  const bad = (m) => out.push(m);
  const cv = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  const over = (colors) => {
    cv.clearRect(0, 0, 1, 1);
    for (const c of colors) { cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); }
    return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const backs = (el) => { const l = []; for (let n = el; n; n = n.parentElement) l.unshift(getComputedStyle(n).backgroundColor); return l; };
  const contrast = (el, color) => { const b = backs(el); return ratio(over([...b, color]), over(b)); };
  const box = (el) => el.getBoundingClientRect();
  const midY = (r) => r.top + r.height / 2;
  const $ = (s, root = document) => root.querySelector(s.replace(/\.m3-/g, `.${p}-`));
  const $$ = (s, root = document) => [...root.querySelectorAll(s.replace(/\.m3-/g, `.${p}-`))];
  const near = (a, b, e = 1) => Math.abs(a - b) <= e;

  // --- alert
  let checks = 0;
  for (const a of $$('[data-alert]:not([data-override])')) {
    const name = `${a.dataset.alert} alert`;
    for (const el of $$('[data-text]', a)) {
      const r = contrast(el, getComputedStyle(el).color);
      checks++;
      if (r < 4.5) bad(`${name}: ${el.dataset.text} is ${r.toFixed(2)}:1`);
    }
    for (const s of ['.m3-alert__icon', '.m3-alert__close']) {
      const r = contrast(a, getComputedStyle($(s, a)).color);
      if (r < 3) bad(`${name}: ${s.replace('.m3-alert__', '')} is ${r.toFixed(2)}:1`);
    }
    for (const el of $$('a, button', a)) {
      el.focus({ focusVisible: true });
      const cs = getComputedStyle(el);
      if (cs.outlineStyle === 'none') bad(`${name}: ${el.dataset.text || 'close'} draws no focus ring`);
      else if (contrast(a, cs.outlineColor) < 3) bad(`${name}: the focus ring of its ${el.dataset.text || 'close button'} is ${contrast(a, cs.outlineColor).toFixed(2)}:1`);
      el.blur();
    }
  }
  // A status alert has one text colour: the page's muted text is not mixed for
  // its container.
  for (const a of $$('[data-alert]:not([data-alert="neutral"])')) {
    const [text, muted] = ['text', 'muted text'].map((k) => getComputedStyle($(`[data-text="${k}"]`, a)).color);
    if (text !== muted) bad(`${a.dataset.alert} alert: its muted text keeps the page's colour (${muted})`);
  }
  const looks = $$('[data-alert]:not([data-override]):not([data-geo])').map((a) => [getComputedStyle(a).backgroundColor, getComputedStyle($('.m3-alert__icon', a)).color].join());
  const [, , success, warning, danger] = looks;
  if (new Set([looks[0], success, warning, danger]).size < 4) bad('alert: two statuses look the same');
  for (const a of $$('[data-override]')) {
    for (const el of $$('[data-text="title"], [data-text="text"], [data-text="text role"]', a)) if (getComputedStyle(el).color !== 'rgb(1, 2, 3)') bad(`${a.dataset.alert} alert: its content colour, set above it, does not reach its ${el.dataset.text} (${getComputedStyle(el).color})`);
  }
  for (const root of $$('[data-dir]')) {
    const rtl = root.dataset.dir === 'rtl';
    const where = `alert ${root.dataset.dir}`;
    const a = $('[data-geo]', root);
    const start = (r) => (rtl ? -r.right : r.left);
    const [icon, body, close, actions] = ['icon', 'body', 'close', 'actions'].map((k) => box($(`.m3-alert__${k}`, a)));
    if (!(start(icon) < start(body) && start(body) < start(close))) bad(`${where}: icon, body and close are out of order`);
    if (!near(start(actions), start(body))) bad(`${where}: the actions do not start under the text`);
    if (actions.top < body.bottom) bad(`${where}: the actions overlap the text`);
    const [one, bare] = ['close', 'bare'].map((k) => $(`[data-line="${k}"]`, root));
    const range = document.createRange();
    range.selectNodeContents($('.m3-alert__body', one));
    const text = midY(range.getBoundingClientRect());
    for (const k of ['icon', 'close']) if (!near(midY(box($(`.m3-alert__${k}`, one))), text)) bad(`${where}: the ${k} is ${(midY(box($(`.m3-alert__${k}`, one))) - text).toFixed(1)}px off the first line`);
    if (!near(box(one).height, box(bare).height, 0.5)) bad(`${where}: a close button makes a one-line alert ${(box(one).height - box(bare).height).toFixed(1)}px taller`);
    const c = box($('.m3-alert__close', one));
    if (c.right > box(one).right + 0.5 || c.left < box(one).left - 0.5) bad(`${where}: the close button runs out of the alert`);
  }

  for (const a of $$('[data-override]:not([data-alert="neutral"])')) {
    for (const k of ['link', 'text button']) {
      const kept = getComputedStyle($(`[data-text="${k}"]`, a)).color !== 'rgb(1, 2, 3)';
      if (kept && !keepsAccent) bad(`${a.dataset.alert} alert: its ${k} keeps the page's accent`);
    }
  }

  // --- breadcrumb
  // Which way a rotated corner or a leaning stroke faces: -1 left, 1 right.
  const turn = (el, pseudo) => {
    const deg = parseFloat(getComputedStyle(el, pseudo).rotate) || 0;
    const cs = getComputedStyle(el, pseudo);
    if (parseFloat(cs.borderBottomWidth)) return Math.sign(Math.cos(((deg + 45) * Math.PI) / 180)); // the right-bottom corner
    return Math.sign(deg);
  };
  for (const [id, dir] of [['crumbs-ltr', 1], ['crumbs-rtl', -1]]) {
    const items = $$('.m3-breadcrumb__item', document.getElementById(id));
    items.forEach((item, i) => {
      const { content } = getComputedStyle(item, '::after');
      if (i === items.length - 1) { if (content !== 'none') bad(`breadcrumb: the last level has a separator (${content})`); return; }
      if (content !== '""') bad(`breadcrumb: a separator holds ${content}, which is read aloud or missing`);
      const cs = getComputedStyle(item, '::after');
      if (![cs.borderRightWidth, cs.borderLeftWidth].some((w) => parseFloat(w) > 0) || !(parseFloat(cs.height) > 0)) bad('breadcrumb: a separator draws nothing');
      if (turn(item, '::after') !== dir) bad(`breadcrumb: a separator in ${id} faces the wrong way (${cs.rotate})`);
    });
  }
  const narrow = document.getElementById('crumbs-narrow');
  if (!$$('.m3-breadcrumb__item', narrow).some((i, n, all) => n && box(i).top >= box(all[n - 1]).bottom - 0.5)) bad('breadcrumb: its levels do not wrap at 160px');
  if (narrow.scrollWidth > narrow.clientWidth) bad('breadcrumb: it overflows at 160px');
  for (const l of $$('.m3-breadcrumb__link')) if (box(l).height < 24) bad(`breadcrumb: a level is ${box(l).height}px high in #${l.closest('nav').id}`);
  const cur = $('#crumbs-ltr [aria-current]');
  const other = $('#crumbs-ltr a');
  const look = (el) => ['color', 'backgroundColor', 'fontWeight', 'textDecorationLine'].map((k) => getComputedStyle(el)[k]).join();
  if (look(cur) === look(other)) bad('breadcrumb: the current page looks like a link');

  for (const el of $$('.m3-breadcrumb__link, .m3-pagination__page:not(:disabled, [aria-disabled])')) {
    const r = contrast(el, getComputedStyle(el).color);
    if (r < 4.5) bad(`${el.closest('nav').className.split('-')[1]}: "${el.textContent || el.getAttribute('aria-label')}"${el.hasAttribute('aria-current') ? ', the current page,' : ''} is ${r.toFixed(2)}:1`);
  }

  // --- pagination
  for (const dir of ['ltr', 'rtl']) {
    const sign = dir === 'rtl' ? -1 : 1;
    for (const id of [`pages-${dir}`, `named-${dir}`]) {
      for (const [k, d] of [['previous', -1], ['next', 1]]) {
        const el = $(`#${id} .m3-pagination__page--${k}`);
        if (turn(el, '::before') !== d * sign) bad(`pagination: the ${k} chevron in #${id} points the wrong way (${getComputedStyle(el, '::before').rotate})`);
        if (!id.startsWith('named')) continue;
        const range = document.createRange();
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        const off = t.left + t.width / 2 - (box(el).left + box(el).width / 2);
        if (Math.sign(Math.round(off)) !== -d * sign) bad(`pagination: the ${k} chevron in #${id} is on the inner side of its text (${off.toFixed(1)})`);
      }
    }
  }
  const target = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--probe')) || null;
  const hit = (el) => { const r = box(el); const cs = getComputedStyle(el, '::after'); const [w, h] = [parseFloat(cs.width), parseFloat(cs.height)]; return { l: r.left + r.width / 2 - w / 2, r: r.left + r.width / 2 + w / 2, t: midY(r) - h / 2, b: midY(r) + h / 2, w, h }; };
  for (const id of ['pages-ltr', 'pages-rtl', 'pages-narrow', 'pages-dense']) {
    const list = $$(`#${id} .m3-pagination__page`);
    list.forEach((el, i) => {
      const a = hit(el);
      if (a.h < target - 0.5) bad(`pagination: a target in #${id} is ${a.h}px high, under the theme's ${target}px`);
      for (const next of list.slice(i + 1)) {
        const b = hit(next);
        const x = Math.min(a.r, b.r) - Math.max(a.l, b.l);
        const y = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        // Joined pages share a border.
        if (x > 1.5 && y > 1.5) bad(`pagination: the targets of ${el.getAttribute('aria-label')} and ${next.getAttribute('aria-label')} in #${id} overlap by ${x.toFixed(1)}x${y.toFixed(1)}px`);
      }
    });
  }
  if (new Set($$('#pages-narrow .m3-pagination__item').map((i) => Math.round(box(i).top))).size < 2) bad('pagination: it does not wrap at 170px');
  // Outlined pages share their borders.
  const row = $$('#pages-ltr .m3-pagination__page');
  const border = parseFloat(getComputedStyle(row[0]).borderInlineStartWidth);
  if (border) row.slice(1).forEach((el, i) => { if (!near(box(row[i]).right - box(el).left, border, 0.1)) bad(`pagination: ${el.getAttribute('aria-label')} does not share its neighbour's border`); });
  const [usual, dense] = ['pages-ltr', 'pages-dense'].map((id) => box($(`#${id} .m3-pagination__page`)).height);
  if (!near(usual - dense, 12, 0.5)) bad(`pagination: density -3 takes ${usual - dense}px off a page, expected 12px`);
  const shown = (el) => [look(el), getComputedStyle(el, '::before').content].join();
  if (shown($('#pages-ltr [aria-current]')) === shown($('#pages-ltr [aria-label="Page 3"]'))) bad('pagination: the current page looks like the others');
  const [link, button] = ['off-link', 'off-button'].map((id) => document.getElementById(id));
  if (look(link) !== look(button)) bad(`pagination: a disabled link and button differ (${look(link)} / ${look(button)})`);
  if (look(link) === look($('#pages-ltr [aria-label="Page 3"]'))) bad('pagination: a disabled page looks enabled');
  for (const el of [link, button]) if (getComputedStyle(el).pointerEvents !== 'none') bad(`pagination: #${el.id} takes the pointer`);
  return { out, checks };
}

async function run() {
  const failures = [];
  const browser = await launch();
  let checks = 0;
  try {
    for (const theme of built()) {
      const files = { '/theme.css': css(theme) };
      for (const scheme of ['light', 'dark']) files[`/${scheme}.html`] = page(theme, scheme);
      const server = await serve(ROOT, files);
      try {
        for (const scheme of ['light', 'dark']) {
          const tab = await browser.newPage({ viewport: { width: 1000, height: 900 } });
          await tab.goto(`http://127.0.0.1:${server.port}/${scheme}.html`, { waitUntil: 'load' });
          // The theme's target size, in px.
          await tab.evaluate((name) => {
            const el = document.body.appendChild(document.createElement('i'));
            el.style.cssText = `position:absolute;block-size:var(${name})`;
            document.documentElement.style.setProperty('--probe', getComputedStyle(el).height);
            el.remove();
          }, theme.material ? '--m3-sys-target-size' : `--${theme.prefix}-target-size`);
          const r = await tab.evaluate(measure, [theme.prefix, KEEPS_ACCENT.includes(theme.name)]);
          checks += r.checks;
          failures.push(...new Set(r.out.map((f) => `${theme.name} ${scheme}: ${f}`)));
          await tab.close();
        }
      } finally {
        server.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`[alert, breadcrumb, pagination] ${built().length} themes, light and dark, ${checks} texts in alerts: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
