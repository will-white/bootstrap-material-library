// Real-world text: every component keeps its text readable when the text is
// longer, wider or taller than the demo's.
//
// Renders, for every built theme, light and dark, left to right and right to
// left, a page of specimens filled with the text real products put in them
// -- German-length labels ("Benachrichtigungseinstellungen"), unbroken URLs
// and e-mail addresses, Japanese and Arabic -- under four conditions:
//   plain     at 320px, the narrowest viewport WCAG's Reflow (1.4.10) asks
//             for;
//   spacing   at 320px with WCAG 2.2 SC 1.4.12 Text Spacing applied as its
//             bookmarklet applies it (line-height 1.5, paragraph spacing 2em,
//             letter-spacing 0.12em, word-spacing 0.16em, all !important);
//   resize    SC 1.4.4 Resize Text: the root font size at 200% on a 1280px
//             desktop viewport, as a browser's default font size of 32px
//             gives it (the library sizes in rem);
//   large     the root font size at 200% on a 360px phone, as Android's
//             largest font scale gives a web view.
// and fails when
//   - the page scrolls sideways, or a component's box runs out of the box
//     the page gave it;
//   - text runs out of the component that draws it (it overprints whatever
//     is next to it), or out of a part with a fixed size;
//   - text is cut off by a component that clips it, unless it ends in an
//     ellipsis on one line (truncation, where the design system asks for
//     it: a tab, a segment, a destination, a chip, a field's label);
//   - the text of two parts overlaps.
// The other way round, a short word stays whole: beside something greedy in a
// flex row (an input as wide as the row), and in a table column beside long
// texts, no label is split into letters. Stock Bootstrap splits none.
// Icon ligatures and text with no letter or digit (a separator) are not
// text here.
//
//   node test/text.js [theme...] [--shots dir]   print every finding; with
//                                                --shots, save a screenshot
//                                                of every page
const fs = require('fs');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { settle } = require('./lib/settle');
const themes = require('./lib/themes');
const { buildFor } = require('./lib/native');

const ROOT = themes.ROOT;
const FREEZE = `*, *::before, *::after { transition: none !important; animation: none !important; }`;

// WCAG 2.2 Understanding 1.4.12: the text-spacing bookmarklet's rules.
const SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-block-end: 2em !important; }`;
const CONDITIONS = [
  { name: 'plain', width: 320, css: '' },
  { name: 'spacing', width: 320, css: SPACING },
  { name: 'resize', width: 1280, css: 'html { font-size: 200% !important; }' },
  { name: 'large', width: 360, css: 'html { font-size: 200% !important; }' },
];

// The strings.
const DE = ['Posteingang', 'Benachrichtigungen', 'Einstellungen', 'Mitteilungen', 'Barrierefreiheit'];
const LONG = 'Benachrichtigungseinstellungen';
const URL = 'https://beispiel.example/benutzerkonto/einstellungen/benachrichtigungen?quelle=newsletter-dezember';
const MAIL = 'maximilian.mustermann-schmidt@beispielunternehmen.example';
const JA = '通知設定を変更すると、同じアカウントでサインインしているすべてのデバイスに反映されます。';
const AR = 'سيتم تطبيق إعدادات الإشعارات على جميع الأجهزة المرتبطة بحسابك.';
const ICON = '<span class="m3-icon">star</span>';

const specimen = (name, html, clip) => `<div class="case" data-case="${name}"${clip ? ' data-clip' : ''}>${html}</div>`;
const segmented = (label) => `<fieldset class="m3-segmented" aria-label="Ansicht">${DE.map((l, i) => `<label class="m3-segmented__segment"><input class="m3-segmented__input" type="radio" name="seg${label ? 't' : 'b'}"${i ? '' : ' checked'}><span class="m3-segmented__label">${label ? `<span class="m3-segmented__text">${l}</span>` : l}</span></label>`).join('')}</fieldset>`;
const navBar = (label) => `<nav class="m3-nav-bar" style="position: static; inline-size: 100%;" aria-label="Primary">${DE.map((l, i) => `<a class="m3-nav-bar__item" href="#"${i ? '' : ' aria-current="page"'}><span class="m3-nav-bar__icon">${i === 1 ? `<span class="m3-badge-anchor">${ICON}<span class="m3-badge">3</span></span>` : ICON}</span>${label ? `<span class="m3-nav-bar__label">${l}</span>` : l}</a>`).join('')}</nav>`;
const rail = (label) => `<nav class="m3-rail" style="position: static; block-size: auto;" aria-label="Rail">${DE.slice(0, 3).map((l, i) => `<a class="m3-rail__item" href="#"${i ? '' : ' aria-current="page"'}><span class="m3-rail__icon">${ICON}</span>${label ? `<span class="m3-rail__label">${l}</span>` : l}</a>`).join('')}</nav>`;

// The specimens. One-line parts (a segment, a destination, a tab, a chip, a
// field's label) may truncate with an ellipsis, with the markup the
// component documents for it; markup without it (data-clip) may cut a
// label at its own edge but must not draw it over anything. Content wraps.
const SPECIMENS = [
  specimen('segmented button, five long labels', segmented(true)),
  specimen('segmented button, five long bare labels', segmented(false), true),
  specimen('navigation bar, five long labels', navBar(true)),
  specimen('navigation bar, five long bare labels', navBar(false), true),
  specimen('navigation rail, long labels', rail(true)),
  specimen('navigation rail, long bare labels', rail(false), true),
  specimen('tabs, long labels', `<nav class="m3-tabs" aria-label="Tabs">${DE.slice(0, 3).map((l, i) => `<button class="m3-tabs__tab"${i ? '' : ' aria-current="page"'} type="button">${l}</button>`).join('')}</nav>`),
  specimen('chips, long labels', `<span class="m3-chip m3-chip--assist">${ICON}<span class="m3-chip__text">${LONG} für alle Geräte</span></span> <span class="m3-chip m3-chip--input"><span class="m3-chip__avatar">M</span><span class="m3-chip__text">${MAIL}</span></span> <label class="m3-chip m3-chip--filter"><input class="m3-chip__input" type="checkbox" checked><span class="m3-chip__label"><span class="m3-chip__text">${LONG} für alle Geräte</span></span></label>`),
  specimen('chips, long bare labels', `<span class="m3-chip m3-chip--assist">${ICON}${LONG} für alle Geräte</span> <label class="m3-chip m3-chip--filter"><input class="m3-chip__input" type="checkbox" checked><span class="m3-chip__label">${LONG} für alle Geräte</span></label>`, true),
  specimen('top app bar, long title', `<header class="m3-top-app-bar"><button class="m3-icon-btn" type="button" aria-label="Menu">${ICON}</button><h2 class="m3-top-app-bar__title">${LONG} für alle Geräte</h2><button class="m3-icon-btn" type="button" aria-label="More">${ICON}</button></header>`),
  specimen('buttons, long labels', `<button class="m3-btn m3-btn--filled" type="button">${LONG} speichern</button> <button class="m3-btn m3-btn--outlined" type="button">${ICON}${LONG}</button> <button class="btn btn-primary" type="button">${LONG} speichern</button>`),
  specimen('extended FAB, long label', `<button class="m3-fab m3-fab--extended" type="button">${ICON}<span class="m3-fab__label">${LONG} öffnen</span></button>`),
  specimen('split button, long label', `<div class="m3-split-button"><button class="m3-btn m3-split-button__action" type="button">${LONG} senden</button><button class="m3-btn m3-split-button__toggle" type="button" aria-label="More"></button></div>`),
  specimen('badges', `<span class="m3-badge">999+</span> <span class="badge text-bg-primary">Neu</span>`),
  specimen('navigation drawer, long labels', `<nav class="m3-drawer" style="position: static; inline-size: 100%;" aria-label="Drawer"><a class="m3-drawer__item" href="#" aria-current="page">${ICON}${LONG}<span class="m3-drawer__badge">1.024</span></a><a class="m3-drawer__item" href="#">${ICON}${MAIL}</a></nav>`),
  specimen('menu, long items', `<div class="m3-menu m3-menu--static"><button class="m3-menu__item" type="button">${LONG} <span class="m3-menu__shortcut">Strg Umschalt Z</span></button><button class="m3-menu__item" type="button">${ICON}${URL}</button></div>`),
  specimen('text fields, long label and value', `<label class="m3-field m3-field--outlined"><input class="m3-field__input" value="${MAIL}" placeholder=" "><span class="m3-field__label">${LONG} für alle Geräte</span><span class="m3-field__supporting">${URL}</span></label>
<label class="m3-field m3-field--filled"><input class="m3-field__input" placeholder=" "><span class="m3-field__label">${LONG} für alle Geräte</span></label>
<div class="form-floating"><input class="form-control" id="ff" placeholder=" " value="${MAIL}"><label for="ff">${LONG} für alle Geräte</label></div>`),
  specimen('card, URL and e-mail', `<div class="m3-card m3-card--outlined"><div class="m3-card__slot"><h3 class="m3-title-medium">${LONG}</h3><p class="m3-body-medium">Öffnen Sie ${URL} oder schreiben Sie an ${MAIL}.</p><p class="m3-body-medium" lang="ja">${JA}</p></div><div class="m3-card__actions"><button class="m3-btn m3-btn--text" type="button">${LONG}</button></div></div>`),
  specimen('list, URL and e-mail', `<ul class="m3-list"><li class="m3-list-item m3-list-item--two-line"><span class="m3-list-item__leading">${ICON}</span><span class="m3-list-item__body"><span class="m3-list-item__headline">${MAIL}</span><span class="m3-list-item__supporting">${URL}</span></span><span class="m3-list-item__trailing m3-list-item__trailing--meta">14:32</span></li><li class="m3-list-item"><span class="m3-list-item__body"><span class="m3-list-item__headline" lang="ja">${JA}</span></span></li></ul>`),
  specimen('snackbar, URL', `<div class="m3-snackbar" role="status"><span class="m3-snackbar__text">Link kopiert: ${URL}</span><button class="m3-snackbar__action" type="button">Rückgängig</button><button class="m3-snackbar__close" type="button" aria-label="Dismiss"></button></div>`),
  specimen('alert, URL and long buttons', `<div class="m3-alert m3-alert--warning"><span class="m3-icon m3-alert__icon">star</span><div class="m3-alert__body"><p class="m3-alert__title">${LONG}</p>Öffnen Sie ${URL} oder <a href="#">${MAIL}</a>.</div><div class="m3-alert__actions"><button class="m3-btn m3-btn--filled" type="button">${LONG}</button><button class="m3-btn m3-btn--text" type="button">Rückgängig</button></div><button class="m3-icon-btn m3-alert__close" type="button" aria-label="Dismiss"></button></div>`),
  specimen('breadcrumb, long levels', `<nav class="m3-breadcrumb" aria-label="Pfad"><ol class="m3-breadcrumb__list">${[...DE.slice(0, 3), `${LONG} für alle Geräte`, MAIL].map((l, i, a) => `<li class="m3-breadcrumb__item">${i < a.length - 1 ? `<a class="m3-breadcrumb__link" href="#">${l}</a>` : `<span class="m3-breadcrumb__link" aria-current="page">${l}</span>`}</li>`).join('')}</ol></nav>`),
  specimen('pagination, long arrows', `<nav class="m3-pagination" aria-label="Seiten"><ul class="m3-pagination__list"><li class="m3-pagination__item"><button class="m3-pagination__page m3-pagination__page--previous" type="button">Vorherige Seite der ${LONG}</button></li>${[1, 20, 300, 4000].map((n) => `<li class="m3-pagination__item"><a class="m3-pagination__page" href="#">${n}</a></li>`).join('')}<li class="m3-pagination__item"><button class="m3-pagination__page m3-pagination__page--next" type="button">Nächste Seite</button></li></ul></nav>`),
  specimen('dialog, URL', `<dialog class="m3-dialog m3-dialog--static" open><h2 class="m3-dialog__title">${LONG} übernehmen?</h2><div class="m3-dialog__content"><p class="m3-body-medium">Die Änderungen gelten für ${MAIL} und ${URL}.</p></div><div class="m3-dialog__actions"><button class="m3-btn m3-btn--text" type="button">Abbrechen</button><button class="m3-btn m3-btn--text" type="button">Übernehmen</button></div></dialog>`),
  specimen('tooltip, URL', `<span class="m3-tooltip-anchor" style="display: inline-block; margin-block-end: 12rem;"><button class="m3-btn m3-btn--outlined" type="button">Info</button><span class="m3-tooltip m3-tooltip--rich" role="tooltip" data-shown><span class="m3-tooltip__title">${LONG}</span> ${URL}</span></span>`),
  specimen('date picker, German', `<div class="m3-date-picker m3-date-picker--docked"><div class="m3-date-picker__nav"><button class="m3-date-picker__menu" type="button" aria-haspopup="menu" aria-expanded="false">September 2026</button><span class="m3-date-picker__arrows"><button class="m3-icon-btn" type="button" aria-label="Zurück">${ICON}</button><button class="m3-icon-btn" type="button" aria-label="Weiter">${ICON}</button></span></div><div class="m3-date-picker__grid">${['M', 'D', 'M', 'D', 'F', 'S', 'S'].map((d) => `<span class="m3-date-picker__weekday">${d}</span>`).join('')}${Array.from({ length: 28 }, (_, i) => `<button class="m3-date-picker__day${i === 9 ? ' m3-date-picker__day--selected' : ''}" type="button">${i + 1}</button>`).join('')}</div><div class="m3-date-picker__actions"><button class="m3-btn m3-btn--text" type="button">Abbrechen</button><button class="m3-btn m3-btn--text" type="button">Übernehmen</button></div></div>`),
  specimen('date picker years', `<div class="m3-date-picker m3-date-picker--docked"><div class="m3-date-picker__years">${Array.from({ length: 9 }, (_, i) => `<button class="m3-date-picker__year${i === 6 ? ' m3-date-picker__year--today' : ''}" type="button">${2020 + i}</button>`).join('')}</div></div>`),
  specimen('time picker, German', `<div class="m3-time-picker"><div class="m3-time-picker__hint">Uhrzeit auswählen</div><div class="m3-time-picker__fields"><label class="m3-time-picker__field m3-time-picker__field--selected"><input class="m3-time-picker__input" value="07" aria-label="Stunde"><span class="m3-time-picker__label">Stunde</span></label><span class="m3-time-picker__separator">:</span><label class="m3-time-picker__field"><input class="m3-time-picker__input" value="30" aria-label="Minute"><span class="m3-time-picker__label">Minute</span></label><div class="m3-time-picker__period"><label class="m3-time-picker__period-option"><input class="m3-time-picker__period-input" type="radio" name="tp" checked><span class="m3-time-picker__period-label">vorm.</span></label><label class="m3-time-picker__period-option"><input class="m3-time-picker__period-input" type="radio" name="tp"><span class="m3-time-picker__period-label">nachm.</span></label></div></div><div class="m3-time-picker__actions"><button class="m3-btn m3-btn--text" type="button">Abbrechen</button><button class="m3-btn m3-btn--text" type="button">Übernehmen</button></div></div>`),
  // A data table may scroll (WCAG 1.4.10 excepts two-dimensional layout):
  // in Bootstrap's .table-responsive it does, and the page does not.
  specimen('Bootstrap alert, list group, table and toast, URL', `<div class="alert alert-warning" role="alert"><strong>${LONG}.</strong> ${URL}</div>
<div class="list-group"><a class="list-group-item list-group-item-action" href="#">${MAIL}</a></div>
<div class="table-responsive"><table class="table"><thead><tr><th>${LONG}</th><th>Ziel</th></tr></thead><tbody><tr><td>${MAIL}</td><td>${URL}</td></tr></tbody></table></div>
<div class="toast show" role="status"><div class="toast-header"><strong class="me-auto">${LONG}</strong></div><div class="toast-body">${URL}</div></div>`),
  specimen('Arabic, right to left', `<div dir="rtl" lang="ar"><div class="m3-snackbar" role="status"><span class="m3-snackbar__text">${AR}</span><button class="m3-snackbar__action" type="button">تراجع</button></div><ul class="m3-list"><li class="m3-list-item"><span class="m3-list-item__body"><span class="m3-list-item__headline">${AR}</span></span></li></ul></div>`),
];

// Findings that are known and left, each with its reason. A line matches
// when every field matches (theme, condition, specimen, a fragment of the
// finding).
const KNOWN = [
  // Apple's sidebar row keeps 32px of inline padding and a 24px gap on each
  // side of a 48px icon at 200% text: on a 360px phone (the drawer at its
  // 80% cap) that leaves no room for a four-digit count. Every other theme
  // fits it; trimming Apple's sidebar metrics is a design change for the
  // theme, not a text fix.
  { theme: 'apple', condition: 'large', specimen: 'navigation drawer, long labels', finding: '"1.024" runs' },
];

// The specimens a build draws: Bootstrap's need its layer.
const PAGE = (css, build) => `<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="/theme.css"><style>${FREEZE}
body { margin: 0; padding: 8px; }
.case { margin-block-end: 16px; }
[data-shown] { opacity: 1 !important; visibility: visible !important; }
</style><style>${css}</style></head><body class="m3-body-medium">
${SPECIMENS.filter((s) => !build || buildFor(s) === build).join('\n')}
</body></html>`;

// Runs in the page: every way text is lost.
function inspect(prefix) {
  const SLACK = 1;
  const out = [];
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + SLACK) out.push(`the page scrolls sideways by ${doc.scrollWidth - doc.clientWidth}px`);
  const name = (el) => {
    const cls = [...el.classList].filter((c) => c.startsWith(`${prefix}-`) || /^(btn|badge|alert|list-group|table|toast|form-)/.test(c));
    return cls.length ? `.${cls[0]}` : el.tagName.toLowerCase();
  };
  const ours = (el) => [...el.classList].some((c) => c.startsWith(`${prefix}-`) || /^(btn|badge|alert|list-group-item|table|toast|form-)/.test(c)) || /^(TD|TH|LABEL|INPUT)$/.test(el.tagName);
  const snippet = (s) => s.replace(/\s+/g, ' ').trim().slice(0, 24);
  const rendered = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true });

  for (const box of document.querySelectorAll('[data-case]')) {
    const where = box.dataset.case;
    const B = box.getBoundingClientRect();
    // A component runs out of the box the page gave it.
    for (const el of box.querySelectorAll('*')) {
      if (!rendered(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'contents') continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const dx = Math.max(B.left - r.left, r.right - B.right);
      if (dx > SLACK && ![...ancestors(el, box)].some((a) => getComputedStyle(a).overflowX !== 'visible')) {
        out.push(`${where}: ${name(el)} runs ${Math.round(dx)}px out of the page's box`);
        break;
      }
    }
    // Text.
    const texts = [];
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode());) {
      // Text with no letter or digit (a time picker's colon) is decoration:
      // its font box is taller than its glyph by design.
      if (!/[\p{L}\p{N}]/u.test(n.nodeValue)) continue;
      const el = n.parentElement;
      if (!rendered(el)) continue;
      if (el.closest(`.${prefix}-icon, svg, style, script`)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
      if (!rects.length) continue;
      const t = range.getBoundingClientRect();
      const text = snippet(n.nodeValue);
      // What is painted: the text's boxes cut by every ancestor that clips.
      let shown = rects;
      for (const a of [el, ...ancestors(el, document.body)]) {
        const cs = getComputedStyle(a);
        const ax = cs.overflowX !== 'visible', ay = cs.overflowY !== 'visible';
        if (!ax && !ay) continue;
        const c = a.getBoundingClientRect();
        shown = shown.map((q) => {
          const l = ax ? Math.max(q.left, c.left) : q.left, r = ax ? Math.min(q.right, c.right) : q.right;
          const tp = ay ? Math.max(q.top, c.top) : q.top, b = ay ? Math.min(q.bottom, c.bottom) : q.bottom;
          return new DOMRect(l, tp, r - l, b - tp);
        }).filter((q) => q.width > 0 && q.height > 0);
      }
      texts.push({ el, rects: shown, text });
      for (const a of [el, ...ancestors(el, box)]) {
        const cs = getComputedStyle(a);
        if (cs.display === 'inline' || cs.display === 'contents') continue;
        const r = a.getBoundingClientRect();
        const dx = Math.max(r.left - t.left, t.right - r.right);
        const dy = Math.max(r.top - t.top, t.bottom - r.bottom);
        const scrolls = /auto|scroll/.test(cs.overflowX + cs.overflowY);
        const clipX = cs.overflowX !== 'visible', clipY = cs.overflowY !== 'visible';
        if (scrolls && (dx > SLACK || dy > SLACK)) break; // reachable by scrolling
        if (dx > SLACK) {
          if (clipX) {
            const s = getComputedStyle(el);
            const ellipsis = (s.textOverflow === 'ellipsis' || cs.textOverflow === 'ellipsis') && /nowrap|pre/.test(s.whiteSpace) && new Set(rects.map((q) => Math.round(q.top))).size === 1;
            if (!ellipsis && !box.hasAttribute('data-clip')) out.push(`${where}: "${text}" is cut off by ${name(a)} (${Math.round(dx)}px hidden, no ellipsis)`);
            break;
          }
          if (ours(a)) { out.push(`${where}: "${text}" runs ${Math.round(dx)}px out of ${name(a)}`); break; }
        }
        if (dy > SLACK) {
          if (clipY) { out.push(`${where}: "${text}" is cut off by ${name(a)} (${Math.round(dy)}px of its height hidden)`); break; }
          // A part placed on purpose across its component's edge (an
          // outlined field's floated label on the outline) overhangs it.
          if (ours(a) && !/absolute|fixed/.test(getComputedStyle(el).position)) { out.push(`${where}: "${text}" runs ${Math.round(dy)}px out of ${name(a)} vertically`); break; }
        }
        // A tooltip or a popover is its own box: what is outside it is not
        // its anchor's text.
        // A badge overhangs its anchor on purpose.
        if (a.matches('[role="tooltip"], [popover], [class*="badge"]') && /absolute|fixed/.test(cs.position)) break;
      }
    }
    // A field's value is text too: its content box, where a label must not
    // land.
    for (const el of box.querySelectorAll('input, textarea')) {
      if (!el.value || !rendered(el) || /^(checkbox|radio|range|color|hidden)$/.test(el.type)) continue;
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const px = (p) => parseFloat(cs[p]) || 0;
      // The value's glyphs: the content box's inline extent, one em tall,
      // centred in it as a browser centres an input's line.
      const top = r.top + px('borderTopWidth') + px('paddingTop');
      const height = r.height - px('borderTopWidth') - px('paddingTop') - px('borderBottomWidth') - px('paddingBottom');
      const em = px('fontSize');
      const value = new DOMRect(r.left + px('borderLeftWidth') + px('paddingLeft'), top + (height - em) / 2,
        r.width - px('borderLeftWidth') - px('paddingLeft') - px('borderRightWidth') - px('paddingRight'), em);
      texts.push({ el, rects: [value], text: snippet(el.value) });
      // A short value (a time's digits) is shown whole: a long one may
      // scroll in its field, as fields do.
      if (el.value.length <= 4 && el.scrollWidth > el.clientWidth + SLACK) out.push(`${where}: the value "${el.value}" is cut off by its field (${el.scrollWidth - el.clientWidth}px)`);
    }
    // Text overprinting text.
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const A = texts[i], C = texts[j];
        if (A.el === C.el || A.el.contains(C.el) || C.el.contains(A.el)) continue;
        let hit = 0;
        for (const a of A.rects) for (const c of C.rects) {
          const w = Math.min(a.right, c.right) - Math.max(a.left, c.left);
          const h = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
          if (w > 2 && h > 2) hit = Math.max(hit, Math.round(Math.min(w, h)));
        }
        if (hit) out.push(`${where}: "${A.text}" and "${C.text}" overlap by ${hit}px`);
      }
    }
  }
  function* ancestors(el, stop) {
    for (let a = el.parentElement; a && a !== stop; a = a.parentElement) yield a;
  }
  return [...new Set(out)];
}

async function check(browser, theme, port, shots) {
  const failures = [];
  for (const c of CONDITIONS) {
    for (const scheme of ['light', 'dark']) {
      const context = await browser.newContext({ viewport: { width: c.width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: scheme });
      await context.route('**/*', (r) => (r.request().url().startsWith(`http://127.0.0.1:${port}/`) ? r.continue() : r.abort()));
      const page = await context.newPage();
      try {
        for (const dir of ['ltr', 'rtl']) {
          await page.goto(`http://127.0.0.1:${port}/${c.name}.html`, { waitUntil: 'load' });
          await page.evaluate((d) => { document.documentElement.dir = d; }, dir);
          await settle(page);
          const found = await page.evaluate(`(${inspect})(${JSON.stringify(theme.prefix)})`);
          for (const f of found) {
            if (KNOWN.some((k) => k.theme === theme.name && k.condition === c.name && f.startsWith(`${k.specimen}: `) && f.includes(k.finding))) continue;
            failures.push(`${theme.label} ${c.name} ${c.width}px ${scheme} ${dir}: ${f}`);
          }
          if (shots) await page.screenshot({ path: path.join(shots, `${theme.name}-${c.name}-${scheme}-${dir}.png`), fullPage: true });
        }
      } finally {
        await context.close();
      }
    }
  }
  return failures;
}

// Components with one short word each, in rows and tables with no room.
const WORD = 'Searching';
const SHORT = {
  '.btn': `<button class="btn btn-primary">${WORD}</button>`,
  '.btn-link': `<a class="btn btn-link" href="#">${WORD}</a>`,
  '.btn-group': `<div class="btn-group"><button class="btn btn-primary">${WORD}</button></div>`,
  '.dropdown': `<div class="dropdown"><button class="btn btn-secondary dropdown-toggle">${WORD}</button></div>`,
  '.badge': `<span class="badge text-bg-primary">${WORD}</span>`,
  '.nav-link': `<a class="nav-link" href="#">${WORD}</a>`,
  '.nav-pills': `<div class="nav nav-pills"><a class="nav-link" href="#">${WORD}</a></div>`,
  '.nav-tabs': `<div class="nav nav-tabs"><a class="nav-link" href="#">${WORD}</a></div>`,
  '.navbar-text': `<span class="navbar-text">${WORD}</span>`,
  '.form-label': `<label class="form-label">${WORD}</label>`,
  '.col-form-label': `<label class="col-form-label">${WORD}</label>`,
  '.form-check': `<div class="form-check"><input type="checkbox" class="form-check-input"><label class="form-check-label">${WORD}</label></div>`,
  '.form-text': `<div class="form-text">${WORD}</div>`,
  '.page-link': `<ul class="pagination"><li class="page-item"><a class="page-link" href="#">${WORD}</a></li></ul>`,
  '.breadcrumb': `<ol class="breadcrumb"><li class="breadcrumb-item active">${WORD}</li></ol>`,
  '.card-title': `<h5 class="card-title">${WORD}</h5>`,
  '.alert-link': `<a class="alert-link" href="#">${WORD}</a>`,
  'plain text': `<div>${WORD}</div>`,
  '.m3-btn': `<button class="m3-btn m3-btn--filled" type="button">${WORD}</button>`,
  '.m3-button-group': `<div class="m3-button-group"><button class="m3-btn" type="button">${WORD}</button></div>`,
  '.m3-tabs': `<div class="m3-tabs"><button class="m3-tabs__tab" type="button">${WORD}</button></div>`,
};
const LINES = 'Some rather long text that takes all of the row and more, so that everything beside it is squeezed as far as it goes';
// .text-break, wherever it is written, keeps a long word in the table's width.
const BROKEN = [['', '', 'text-break'], ['', 'text-break', ''], ['text-break', '', ''], ['cell', '', '']].map(([wrap, table, row]) =>
  `<div class="${wrap === 'cell' ? '' : wrap}" style="width: 300px" data-broken=".text-break on the ${wrap === 'cell' ? 'cell' : wrap ? 'wrapper' : table ? 'table' : 'row'}"><table class="table ${table}"><tbody><tr class="${row}"><td class="${wrap === 'cell' ? 'text-break' : ''}">${'https'.repeat(20)}</td></tr></tbody></table></div>`).join('');
// Links in a row that is too tight: none lies over the next, no word is split,
// and a pagination stays in the room it has.
const TABS = ['Overview', 'Notifications', 'Permissions', 'Billing'];
const items = (cls, item, link) => TABS.map((w) => `<li class="${item}"><a class="${link}" href="#">${w}</a></li>`).join('');
const TIGHT = [
  ...['nav-tabs', 'nav-pills', '', 'nav-underline', 'nav-tabs nav-fill', 'nav-tabs nav-justified'].map((c) => `<ul class="nav ${c} flex-nowrap" style="width: 280px" data-tight=".nav ${c}">${items('', 'nav-item', 'nav-link')}</ul>`),
  `<ul class="navbar-nav flex-row" style="width: 280px" data-tight=".navbar-nav">${items('', 'nav-item', 'nav-link')}</ul>`,
  `<div class="card" style="width: 280px"><div class="card-header"><ul class="nav nav-tabs card-header-tabs flex-nowrap" data-tight=".card-header-tabs">${items('', 'nav-item', 'nav-link')}</ul></div></div>`,
  `<ul class="pagination" style="width: 280px" data-tight=".pagination of words" data-fits>${items('', 'page-item', 'page-link')}</ul>`,
  `<ul class="pagination flex-nowrap" style="width: 280px" data-tight=".pagination.flex-nowrap">${items('', 'page-item', 'page-link')}</ul>`,
  `<ul class="pagination" style="width: 280px" data-tight=".pagination of numbers" data-fits>${[...'«12345678»'].map((n) => `<li class="page-item"><a class="page-link" href="#">${n}</a></li>`).join('')}</ul>`,
  `<div class="d-flex" style="width: 280px" data-tight=".pagination beside a field" data-fits><input class="form-control" aria-label="x"><ul class="pagination">${items('', 'page-item', 'page-link')}</ul></div>`,
].flatMap((html) => ['ltr', 'rtl'].map((dir) => `<div dir="${dir}">${html}</div>`)).join('');
// Buttons that share a row with little to spare on a phone fit in it, no word
// split and none over its button's edge: what a theme keeps at a label's end
// for an icon (Carbon) is not kept there. Whoever sets a button's padding.
const labels = (cls, words, attrs = '') => words.map((w) => `<button class="${cls}" ${attrs}>${w}</button>`).join('');
const FIELD = '<input class="form-control" aria-label="x">';
const row = (width, name, html) => `<div style="display: flex; gap: 8px; width: ${width}px" data-row="${name}">${html}</div>`;
const ROWS = ['btn btn-primary', 'm3-btn m3-btn--filled'].flatMap((c) => [
  row(288, `two ${c} before a field`, labels(c, ['Subscribe', 'Cancel']) + FIELD),
  row(160, `one ${c} beside a field`, FIELD + labels(c, ['Subscribe'])),
  row(160, `one ${c} before a field`, labels(c, ['Subscribe']) + FIELD),
  row(304, `three ${c}`, labels(c, ['Save', 'Edit', 'Cancel'])),
  ...['', 'padding: 6px 12px', 'gap: 24px'].map((style) => row(288, `two ${c} (${style || 'plain'}) beside a field`, FIELD + labels(c, ['Subscribe', 'Cancel'], `style="${style}"`))),
  ...['px-2', 'px-md-4', 'pe-none'].map((u) => row(288, `two ${c} ${u} beside a field`, FIELD + labels(`${c} ${u}`, ['Subscribe', 'Cancel']))),
]).concat(
  row(288, 'two .btn (--bs-btn-padding-x: 0) beside a field', FIELD + labels('btn btn-primary', ['Subscribe', 'Cancel'], 'style="--bs-btn-padding-x: 0"')),
  ...['dropdown', 'dropup'].flatMap((c) => {
    const drop = `<div class="${c}">${labels('btn btn-primary dropdown-toggle', ['Subscribe'])}</div>`;
    return [...(c === 'dropdown' ? [row(200, `a .${c} beside a field`, FIELD + drop), row(200, `a .${c} before a field`, drop + FIELD)] : []), row(300, `two .${c}`, drop + drop)];
  }),
  ...['<select class="form-select" aria-label="x"></select>', `<div class="form-floating">${FIELD}<label>x</label></div>`, `<div class="input-group">${FIELD}</div>`].map((f) => row(190, `a .btn beside ${f.slice(0, 26)}`, f + labels('btn btn-primary', ['Subscribe']))),
).flatMap((html) => ['ltr', 'rtl'].map((dir) => `<div dir="${dir}">${html}</div>`)).join('');
// From 600px up, where there is room, a button is as wide in company as alone.
// On a phone too (data-phone) when its size sets the padding, or its company
// is hidden.
const COMPANY = [
  ...['btn btn-primary', 'm3-btn m3-btn--filled'].flatMap((c) => [
    `<div data-company="${c}"><p>${labels(c, ['Save'])}</p><p>${labels(c, ['Save', 'Save'])}</p></div>`,
    ...['<input type="hidden" class="form-control">', `<button class="${c}" hidden>Save</button>`, ...(c.startsWith('btn') ? [`<button class="${c} d-none">Save</button>`] : [])].flatMap((h) => [h + labels(c, ['Save']), labels(c, ['Save']) + h]).map((html) => `<div data-company="${c}, the other hidden" data-phone><p>${labels(c, ['Save'])}</p><p>${html}</p></div>`),
  ]),
  ...['btn-sm', 'btn-lg', 'btn-link'].map((c) => `<div data-company="${c}" data-phone><p>${labels(`btn ${c}`, ['Save'])}</p><p>${labels(`btn ${c}`, ['Save', 'Save'])}</p></div>`),
].join('');

// A theme's minimum width for a button holds in a table too.
const OK = ['btn btn-primary', 'btn btn-primary btn-sm', 'm3-btn', 'm3-btn m3-btn--xs'].map((c) => `<div data-same="${c}"><button class="${c}">Ok</button><table class="table"><tr><td><button class="${c}">Ok</button></td></tr></table></div>`).join('');
const SQUEEZED = Object.entries(SHORT).map(([name, html]) => `<div class="d-flex" style="width: 300px" data-word="${name} in a flex row">${html}<input class="form-control" aria-label="x"></div>
<div class="d-flex" style="width: 300px" data-word="${name} after a field"><input class="form-control" aria-label="x">${html}</div>
<table class="table" style="width: 300px" data-word="${name} in a table"><tbody><tr><td>${html}</td><td>${LINES}</td><td>${LINES}</td></tr></tbody></table>`).join('');

/* global document, NodeFilter */
async function whole(browser, theme) {
  const page = await browser.newPage({ viewport: { width: 500, height: 900 }, reducedMotion: 'reduce' });
  try {
    await page.setContent(themes.adapt(`<!doctype html><html lang="en"><head><style>THEME</style><style>${FREEZE}</style></head><body>${SQUEEZED}${BROKEN}${OK}${TIGHT}${ROWS}${COMPANY}</body></html>`, theme).replace('THEME', () => themes.css(theme)));
    const found = await page.evaluate((word) => [...document.querySelectorAll('[data-word]')].flatMap((e) => {
      const texts = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        if (texts.currentNode.data !== word) continue;
        const range = document.createRange();
        range.selectNodeContents(texts.currentNode);
        const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        if (lines !== 1) return [`${e.dataset.word}: "${word}" is split over ${lines} lines`];
        const text = range.getBoundingClientRect(), box = texts.currentNode.parentElement.getBoundingClientRect();
        return text.left < box.left - 1 || text.right > box.right + 1 ? [`${e.dataset.word}: "${word}" runs out of its box`] : [];
      }
      return [`${e.dataset.word}: no text to measure`];
    }).concat([...document.querySelectorAll('[data-broken]')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => `${e.dataset.broken}: the table is ${e.scrollWidth}px wide in ${e.clientWidth}px`), [...document.querySelectorAll('[data-tight]')].flatMap((e) => {
      const links = [...e.querySelectorAll('a')], boxes = links.map((l) => l.getBoundingClientRect());
      const over = Math.max(...boxes.slice(1).map((b, i) => (b.top >= boxes[i].bottom - 1 ? 0 : Math.min(b.right, boxes[i].right) - Math.max(b.left, boxes[i].left))));
      const room = e.getBoundingClientRect();
      const out = e.matches('[data-fits]') ? Math.max(...boxes.map((b) => Math.max(b.right - room.right, room.left - b.left))) : 0;
      const split = links.filter((l) => { const g = document.createRange(); g.selectNodeContents(l); return new Set([...g.getClientRects()].map((b) => Math.round(b.top))).size > 1; });
      // Joined page links share a line.
      return [...(over > 1.5 ? [`${e.dataset.tight}: a link lies ${Math.round(over)}px over the next`] : []), ...(out > 1 ? [`${e.dataset.tight}: runs ${Math.round(out)}px out of its room`] : []), ...split.map((l) => `${e.dataset.tight}: "${l.textContent}" is split`)];
    }), [...document.querySelectorAll('[data-row]')].flatMap((e) => {
      const past = (a, b) => Math.max(a.right - b.right, b.left - a.left);
      const room = e.getBoundingClientRect();
      const out = Math.max(...[...e.children].map((c) => past(c.getBoundingClientRect(), room)));
      return [...(out > 1 ? [`${e.dataset.row}: runs ${Math.round(out)}px out of its room`] : []), ...[...e.querySelectorAll('button')].flatMap((b) => {
        const g = document.createRange();
        g.selectNodeContents(b);
        const over = past(g.getBoundingClientRect(), b.getBoundingClientRect());
        return [...(over > 1 ? [`${e.dataset.row}: "${b.textContent}" runs ${Math.round(over)}px over its button's edge`] : []), ...(g.getClientRects().length > 1 ? [`${e.dataset.row}: "${b.textContent}" is split`] : [])];
      })];
    }), [...document.querySelectorAll('[data-same]')].flatMap((e) => {
      const [alone, inTable] = [...e.querySelectorAll('button')].map((b) => b.getBoundingClientRect().width);
      return Math.abs(alone - inTable) < 1 ? [] : [`.${e.dataset.same} in a table is ${inTable}px wide, alone ${alone}px`];
    })), WORD);
    for (const [width, those] of [[500, '[data-phone]'], [600, ''], [1280, '']]) {
      await page.setViewportSize({ width, height: 900 });
      found.push(...await page.evaluate(([at, only]) => [...document.querySelectorAll(`[data-company]${only}`)].flatMap((e) => {
        const [alone, ...others] = [...e.querySelectorAll('button')].filter((b) => b.checkVisibility()).map((b) => b.getBoundingClientRect().width);
        return others.length && others.every((w) => Math.abs(w - alone) < 1) ? [] : [`${e.dataset.company}: ${others.join('px and ')}px wide in company at ${at}px, alone ${alone}px`];
      }), [width, those]));
    }
    return found;
  } finally {
    await page.close();
  }
}

async function run(names = [], shots) {
  const list = themes.BUILDS.flatMap((b) => themes.built(b)).filter((t) => !names.length || names.includes(t.name));
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const browser = await launch();
  const failures = [];
  try {
    for (const theme of list) {
      const memory = { '/theme.css': themes.css(theme) };
      for (const c of CONDITIONS) memory[`/${c.name}.html`] = themes.adapt(PAGE(c.css, theme.build), theme);
      const server = await serve(ROOT, memory);
      try {
        const found = await check(browser, theme, server.port, shots);
        // The squeezed rows and tables are Bootstrap's own markup.
        const bootstrap = theme.build === 'bootstrap';
        if (bootstrap) found.push(...(await whole(browser, theme)).map((f) => `${theme.name}: ${f}`));
        failures.push(...found);
        console.log(`[text] ${theme.label}: ${found.length ? `${found.length} finding(s)` : `${SPECIMENS.filter((s) => buildFor(s) === theme.build).length} specimens keep their text under ${CONDITIONS.map((c) => c.name).join(', ')}, light and dark, ltr and rtl${bootstrap ? `, and ${Object.keys(SHORT).length} components keep a short word whole` : ''}`}`);
      } finally {
        server.close();
      }
    }
  } finally {
    await browser.close();
  }
  return failures;
}

module.exports = { run, PAGE, CONDITIONS, inspect };

if (require.main === module) {
  const args = process.argv.slice(2);
  const s = args.indexOf('--shots');
  const shots = s >= 0 ? path.resolve(args[s + 1]) : null;
  run(args.filter((a, i) => !a.startsWith('--') && (s < 0 || i !== s + 1)), shots).then((f) => {
    for (const x of f) console.log(`  ${x}`);
    process.exit(f.length ? 1 : 0);
  });
}
