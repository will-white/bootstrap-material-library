// Theme anatomy, on every built theme: the geometry an anatomy variant adds
// (t.anatomy; docs/theming.md, "Anatomy variants") must line up with the base
// markup it decorates.
//
//   segmented  where a theme draws a sliding thumb behind the selected
//              segment, the thumb sits exactly under the checked segment, in
//              ltr and rtl, for 2 to 5 segments; with nothing checked it is
//              hidden; multi-select groups get no thumb; moving the
//              selection never changes the control's width
//   alert      where a theme lays dialog actions out edge to edge, the
//              actions span the dialog's full width and three or more stack
//   slider     a theme with round handles ("slider-thumb-round") clips the
//              handle to a circle: the corners of its box are not painted
//              with the active colour
//   textarea   where a field's floated label sits inside its container
//              (the filled anatomy), a multi-line field's first line starts
//              below the label, in ltr and rtl
//   field      a labelled field, at every density, ltr and rtl, filled,
//              outlined and .form-floating: the floated label never touches
//              the value and is on its text column; a prefix of any length
//              ends right before the value and shares its baseline; a unit
//              or currency suffix fits its reserve; affixes are hidden while
//              the label rests in their place, and only then; a prefix does
//              not collapse a shrink-to-fit field; the label at rest and
//              floated carries the small text's tracking
//   fit        a select's value, at every size, and a nav pill's label are
//              centred in their control, and no field, select or pill is
//              shorter than its text, at every density
//   scroll     a scrolled textarea's text never paints over its floated
//              label (filled field, .form-floating, disabled too), and the
//              label leaves the focus outline whole
//   column     every control -- labelled field, .form-control, select, date
//              input, .form-floating, a field in a carousel -- starts its
//              value on one column, supporting text included
//   affix line a prefix and suffix sit on a textarea's first line
//   placeholder  hidden while a label rests on its line, shown on focus and
//              in a field without a label
//   tracking   card, sheet, carousel and table text, <small>, .small and
//              .fs-* take the tracking of their own type style; .fs-* lines
//              do not overlap
//   chevron    a select's chevron (.<p>-select, --filled, Bootstrap's
//              .form-select, the dense toolbar's select) is drawn inside the
//              padding it reserves at the inline end, in ltr and rtl
//   dial       the time picker's selector circle sits on the checked number
//              and its pin on the face's centre, in ltr and rtl (the face
//              does not mirror)
//   time field the hour and minute boxes are wide enough for their digits
//   centred    a tooltip is centred on its anchor, a --fixed snackbar and a
//              --fixed toolbar on the viewport, the dense toolbar's swatch
//              bar under its icon, in ltr and rtl
//   badge      a badge in a badge anchor, and Bootstrap's
//              .start-100.translate-middle badge, overhang the anchor's
//              inline-end corner, in ltr and rtl
//   listbox    a list box (size="3", multiple) shows the rows it asks for,
//              not every option
//   mirror     .<p>-icon--mirror, and the date picker's previous/next
//              arrows, are mirrored in rtl and not in ltr; Bootstrap's
//              carousel chevrons point outward and its next slide enters
//              from the inline end
//   bootstrap  Bootstrap 5.3's documentation markup (the #bs-docs section of
//              test/fixtures/sink.html) lays out as Bootstrap does: a
//              horizontal list group is one row, a numbered one shows its
//              numbers, a .card-group is one row at sm and up, a
//              .card-img-overlay lies over its image, stacked progress bars
//              fill their segments, a .form-floating in an .input-group
//              grows and its .has-validation feedback wraps below, the
//              validation tooltips float under their field, a fieldset in
//              a .row takes the gutter, a floating field's placeholder is
//              hidden while its label rests, the active .nav-underline link
//              is underlined, table variants paint the cells of any table
//              element (.table-active, .caption-top included), and a
//              responsive .offcanvas-lg is a static, visible container at lg
//              and up and a hidden panel below, in ltr and rtl
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');
const { buildFor } = require('./lib/native');

// The fixture's Bootstrap documentation markup.
function bootstrapDocs() {
  const sink = fs.readFileSync(path.join(themes.ROOT, 'test/fixtures/sink.html'), 'utf8');
  const m = sink.match(/<section id="bs-docs">[\s\S]*?\n<\/section>/);
  if (!m) throw new Error('test/fixtures/sink.html has no <section id="bs-docs">');
  return m[0];
}

function bootstrapPage(theme, dir) {
  return themes.adapt(`<!doctype html><html lang="en" dir="${dir}"><head><meta charset="utf-8"><link rel="stylesheet" href="/t.css">
<style>*, *::before, *::after { transition: none !important; animation: none !important; }</style></head>
<body style="margin:24px"><div id="sink">${bootstrapDocs()}</div></body></html>`, theme);
}

// Runs in the page at the given viewport width: what Bootstrap's own
// stylesheet would lay out, measured.
function bootstrapGeometry() {
  const f = [];
  const q = (geo, sel = '') => document.querySelector(`[data-geo="${geo}"]${sel}`);
  const box = (el) => el.getBoundingClientRect();
  const cs = (el, pseudo) => getComputedStyle(el, pseudo);
  const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;
  const wide = innerWidth >= 992;

  // Floating label at rest: the placeholder is transparent, so the two never
  // overlap (forms/_floating-labels.scss: `&::placeholder { color: transparent }`).
  const fl = q('floating-placeholder', ' > .form-control');
  const ph = cs(fl, '::placeholder').color;
  if (!/rgba\(.*,\s*0\)$|transparent/.test(ph)) f.push(`floating label: the placeholder paints ${ph} under the resting label`);

  // .input-group > .form-floating grows; .has-validation feedback wraps below.
  const ig = q('input-group-floating');
  const ff = ig.querySelector('.form-floating');
  const fb = ig.querySelector('.invalid-feedback');
  const igr = box(ig);
  const ffr = box(ff);
  const edge = document.dir === 'rtl' ? near(ffr.left, igr.left) : near(ffr.right, igr.right);
  if (!edge) f.push(`input group: the .form-floating ends ${Math.round(document.dir === 'rtl' ? ffr.left - igr.left : igr.right - ffr.right)}px short of the group's end`);
  if (cs(fb).display === 'none') f.push('input group: .has-validation feedback is not shown');
  else if (box(fb).top < ffr.bottom - 0.5) f.push(`input group: .has-validation feedback sits beside the field (top ${Math.round(box(fb).top - igr.top)}px, the field ends at ${Math.round(ffr.bottom - igr.top)}px)`);

  // Validation tooltips: absolutely placed under their field, painted.
  for (const tip of q('validation-tooltips').querySelectorAll('.valid-tooltip, .invalid-tooltip')) {
    const input = tip.previousElementSibling;
    const c = cs(tip);
    if (c.display === 'none') { f.push(`${tip.className}: not shown`); continue; }
    if (c.position !== 'absolute') f.push(`${tip.className}: position ${c.position}, not absolute`);
    if (/rgba\(.*,\s*0\)$/.test(c.backgroundColor)) f.push(`${tip.className}: no background`);
    if (box(tip).top < box(input).bottom - 0.5) f.push(`${tip.className}: starts above its field's bottom edge`);
  }

  // A fieldset in a .row is a column like any other: the gutter pads it.
  const fs = q('fieldset-gutter');
  const probe = document.createElement('div');
  probe.style.width = 'calc(var(--bs-gutter-x) * 0.5)';
  fs.append(probe);
  const half = probe.getBoundingClientRect().width;
  probe.remove();
  for (const side of ['paddingInlineStart', 'paddingInlineEnd']) {
    if (!(half > 0) || !near(parseFloat(cs(fs)[side]), half, 0.5)) { f.push(`fieldset in a .row: ${side} ${cs(fs)[side]}, the gutter's half is ${half}px`); break; }
  }

  // Tables: variants on any table element paint its cells; .table-active
  // tints; .caption-top puts the caption first.
  const transparent = (c) => /rgba\(.*,\s*0\)$|transparent/.test(c);
  // Every cell of a dark striped table reads against the colour behind it
  // (the striped rows' tint included, where it is a background layer).
  const rgb = (c) => { const k = document.createElement('canvas').getContext('2d'); k.fillStyle = c; k.fillRect(0, 0, 1, 1); return [...k.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => { const l = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * l(c[0]) + 0.7152 * l(c[1]) + 0.0722 * l(c[2]); };
  for (const c of q('table-dark-striped').querySelectorAll('th, td')) {
    const k = document.createElement('canvas').getContext('2d');
    const layers = [cs(c).backgroundColor, ...[...cs(c).backgroundImage.matchAll(/linear-gradient\((rgba?\([^)]*\)|[a-z]+)/g)].map((m) => m[1])];
    for (const l of layers) { k.fillStyle = l; k.fillRect(0, 0, 1, 1); }
    const bg = [...k.getImageData(0, 0, 1, 1).data];
    if (bg[3] < 230) { f.push(`.table-dark: a ${c.tagName.toLowerCase()} has no opaque background (${layers.join(' / ')})`); break; }
    const [a, b] = [lum(rgb(cs(c).color)), lum(bg)];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) { f.push(`.table-dark.table-striped: "${c.textContent}" at ${ratio.toFixed(2)}:1 on its cell`); break; }
  }
  const tv = q('table-variants');
  const cell = (sel) => tv.querySelector(sel);
  for (const [sel, what] of [['thead.table-light th', '<thead class="table-light">'], ['tr.table-primary td', '<tr class="table-primary">'], ['td.table-success', '<td class="table-success">']]) {
    if (transparent(cs(cell(sel)).backgroundColor)) f.push(`table: ${what} leaves its cells unpainted`);
  }
  const dthead = tv.nextElementSibling.querySelector('thead.table-dark th');
  if (transparent(cs(dthead).backgroundColor)) f.push('table: <thead class="table-dark"> leaves its cells unpainted');
  const active = cell('tr.table-active td');
  const plain = cell('tr:not([class]) th');
  if (cs(active).backgroundImage === cs(plain).backgroundImage && cs(active).backgroundColor === cs(plain).backgroundColor) f.push('table: .table-active paints nothing');
  if (box(tv.querySelector('caption')).top > box(tv.querySelector('thead')).top) f.push('table: .caption-top caption sits below the rows');

  // A horizontal list group is one row.
  const tops = [...q('list-horizontal').children].map((li) => Math.round(box(li).top));
  if (new Set(tops).size !== 1) f.push(`.list-group-horizontal: items on ${new Set(tops).size} rows`);

  // A numbered list group shows its numbers before each item's text.
  for (const li of q('list-numbered').children) {
    const b = cs(li, '::before');
    const text = [...li.childNodes].find((n) => n.nodeType === 3);
    const r = document.createRange();
    r.selectNodeContents(text);
    const start = document.dir === 'rtl' ? box(li).right - parseFloat(cs(li).paddingRight) - r.getBoundingClientRect().right : r.getBoundingClientRect().left - box(li).left - parseFloat(cs(li).paddingLeft);
    if (b.content === 'none' || !b.content.includes('counter') || start < 4) { f.push('.list-group-numbered: no number before the item'); break; }
  }

  // A card group is one row at sm and up.
  const cards = [...q('card-group').children].map(box);
  if (innerWidth >= 576 && !(cards.every((c) => near(c.top, cards[0].top)) && cards.every((c, i) => i === 0 || !near(c.left, cards[0].left)))) f.push('.card-group: cards stack at sm and up');

  // A card image overlay lies over the image.
  const ov = q('card-overlay');
  const ir = box(ov.querySelector('.card-img'));
  const orr = box(ov.querySelector('.card-img-overlay'));
  if (!(near(orr.top, ir.top) && orr.bottom <= ir.bottom + 1 && orr.height > 0)) f.push(`.card-img-overlay: starts ${Math.round(orr.top - ir.top)}px from the image's top, not over it`);

  // Stacked progress: each bar fills its segment.
  for (const seg of q('progress-stacked').children) {
    const bar = box(seg.firstElementChild).width;
    if (bar < 1 || !near(bar, box(seg).width)) f.push(`.progress-stacked: a ${Math.round(box(seg).width)}px segment's bar is ${Math.round(bar)}px wide`);
  }

  // The active underline nav link is underlined.
  const link = q('nav-underline').querySelector('.nav-link.active');
  const lc = cs(link);
  if (parseFloat(lc.borderBottomWidth) === 0 || transparent(lc.borderBottomColor)) f.push('.nav-underline: the active link has no underline');

  // A responsive offcanvas: at lg and up a static, visible container in the
  // flow; below, a fixed panel kept off-screen until shown.
  const oc = q('offcanvas-lg');
  const oc_ = cs(oc);
  const or = box(oc);
  if (wide) {
    if (oc_.position !== 'static' || oc_.visibility !== 'visible' || oc_.translate !== 'none' || oc_.transform !== 'none') f.push(`.offcanvas-lg at lg+: position ${oc_.position}, visibility ${oc_.visibility}, translate ${oc_.translate}, transform ${oc_.transform}`);
    if (or.left < -0.5 || or.right > innerWidth + 0.5 || or.width < 1) f.push(`.offcanvas-lg at lg+: laid out at ${Math.round(or.left)}..${Math.round(or.right)}px, outside a ${innerWidth}px viewport`);
    if (cs(oc.querySelector('.offcanvas-header')).display !== 'none') f.push('.offcanvas-lg at lg+: the header shows');
    if (!transparent(oc_.backgroundColor)) f.push(`.offcanvas-lg at lg+: background ${oc_.backgroundColor}, not transparent`);
  } else if (oc_.position !== 'fixed' || oc_.visibility !== 'hidden') f.push(`.offcanvas-lg below lg: position ${oc_.position}, visibility ${oc_.visibility}, not a hidden fixed panel`);
  return f;
}

function page(p) {
  const seg = (n, checked, dir, type = 'radio') => `<fieldset dir="${dir}" class="${p}-segmented" data-n="${n}" data-checked="${checked}" data-type="${type}">${Array.from({ length: n }, (_, i) => `<label class="${p}-segmented__segment"><input class="${p}-segmented__input" type="${type}" name="s${n}${dir}${checked}${type}" ${i === checked ? 'checked' : ''}><span class="${p}-segmented__label">${['Day', 'Week', 'Month', 'Year', 'Fortnight'][i]}</span></label>`).join('')}</fieldset>`;
  const groups = [];
  for (const dir of ['ltr', 'rtl']) {
    for (let n = 2; n <= 5; n++) for (let c = 0; c < n; c++) groups.push(seg(n, c, dir));
    groups.push(seg(3, -1, dir));
  }
  groups.push(seg(3, 1, 'ltr', 'checkbox'));
  const alert = (k) => `<dialog open class="${p}-dialog ${p}-dialog--static" data-k="${k}"><h2 class="${p}-dialog__title">Title</h2><div class="${p}-dialog__content">Message</div><div class="${p}-dialog__actions">${Array.from({ length: k }, (_, i) => `<button class="${p}-btn ${p}-btn--text">A${i}</button>`).join('')}</div></dialog>`;
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/t.css"></head><body style="margin:24px">
${groups.map((g) => `<div style="margin:8px 0">${g}</div>`).join('')}
<div style="display:flex;gap:16px;align-items:flex-start">${alert(2)}${alert(3)}</div>
<input type="range" class="${p}-slider" style="width:240px;margin:40px" value="50">
${['ltr', 'rtl'].map((dir) => `<div dir="${dir}" class="rtl-block" style="display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;margin:16px 0">
${['filled', 'outlined'].map((mod) => `<label class="${p}-field ${p}-field--${mod}" style="width:240px"><textarea class="${p}-field__input" data-textarea="${mod} ${dir}" placeholder=" " rows="3">First line\nSecond line</textarea><span class="${p}-field__label">Signature</span></label>`).join('')}<div class="form-floating" style="width:240px"><textarea class="form-control" data-textarea="form-floating ${dir}" placeholder=" " style="height:120px">First line\nSecond line</textarea><label>Comments</label></div>
${[`${p}-select`, `${p}-select ${p}-select--filled`, 'form-select'].map((c) => `<select class="${c}" data-chevron="${c} ${dir}" style="width:200px"><option></option></select>`).join('')}
<div class="${p}-toolbar ${p}-toolbar--dense"><select class="${p}-toolbar__select" data-chevron="${p}-toolbar__select ${dir}" style="width:120px"><option></option></select><select class="form-select" data-chevron="toolbar form-select ${dir}" style="width:120px"><option></option></select></div>
${[10, 2].map((h) => `<div class="${p}-time-picker__dial" data-dial="${h} ${dir}"><span class="${p}-time-picker__dial-hand"></span>${Array.from({ length: 12 }, (_, i) => `<label class="${p}-time-picker__dial-number"><input type="radio" name="h${h}${dir}" value="${i + 1}"${i + 1 === h ? ' checked' : ''}><span>${i + 1}</span></label>`).join('')}</div>`).join('')}
<div class="${p}-time-picker__fields">${['00', '30', '59'].map((v) => `<label class="${p}-time-picker__field"><input class="${p}-time-picker__input" data-time="${v} ${dir}" value="${v}" aria-label="Minute"><span class="${p}-time-picker__hint">Minute</span></label>`).join('')}</div>
</div>`).join('')}
</body></html>`;
}

// Labelled fields (field, tracking in the header).
const PREFIXES = ['$', 'US$', 'https://'];
const SUFFIXES = ['kg', 'USD', '.com'];
function fieldPage(p) {
  const field = (mod, attrs, value, slots = '', style = 'width:240px') => `<label class="${p}-field ${p}-field--${mod}" ${attrs} style="${style}"><input class="${p}-field__input" placeholder=" " value="${value}"><span class="${p}-field__label">Agjpqy</span>${slots}</label>`;
  const affixes = (a, b) => `<span class="${p}-field__prefix">${a}</span><span class="${p}-field__suffix">${b}</span>`;
  const scale = (name) => `<span data-scale="${name}" style="font-size:var(--_s);letter-spacing:var(--_t);--_s:var(${p === 'm3' ? '--md-sys-typescale' : `--${p}-type`}-${name}-size);--_t:var(${p === 'm3' ? '--md-sys-typescale' : `--${p}-type`}-${name}-tracking)">s</span>`;
  const track = (name, html) => `<div data-track="${name}">${html}</div>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="/t.css"><style>*, *::before, *::after { transition: none !important; }</style></head><body>
${['ltr', 'rtl'].map((dir) => [0, -1, -2, -3].map((d) => `<div dir="${dir}" style="${p === 'm3' ? '--m3-sys-density' : `--${p}-density`}:${d};display:flex;flex-wrap:wrap;gap:24px">
${['filled', 'outlined'].map((mod) => field(mod, `data-field="${mod} ${dir} density ${d}"`, '12') + PREFIXES.map((a, i) => field(mod, `data-field="${mod} ${a} ${SUFFIXES[i]} ${dir} density ${d}"`, '12', affixes(a, SUFFIXES[i]))).join('')).join('')}
<div class="form-floating" data-field="form-floating ${dir} density ${d}" style="width:240px"><input class="form-control" placeholder="x" value="12"><label>Agjpqy</label></div>
${[`${p}-select`, `${p}-select ${p}-select--filled`, 'form-select', 'form-select form-select-sm', 'form-select form-select-lg'].map((c) => `<select class="${c}" data-fit="${c} ${dir} density ${d}" data-centred style="width:200px"><option>Agjpqy</option></select>`).join('')}
${['form-control', 'form-control form-control-sm', 'form-control form-control-lg', `${p}-datetime`].map((c) => `<input class="${c}"${c.endsWith('datetime') ? ' type="date"' : ' value="Agjpqy"'} data-fit="${c} ${dir} density ${d}" style="width:200px">`).join('')}
${['filled', 'outlined'].map((mod) => `<label class="${p}-field ${p}-field--${mod}" data-affix-line="${mod} textarea ${dir} density ${d}" style="width:240px"><textarea class="${p}-field__input" placeholder=" ">HH</textarea><span class="${p}-field__label">L</span>${affixes('HH', 'HH')}</label>`).join('')}
<ul class="nav nav-pills"><li class="nav-item"><a class="nav-link active" href="#" data-fit="nav pill ${dir} density ${d}" data-centred>Agjpqy</a></li></ul></div>`).join('')).join('')}
${['filled', 'outlined'].map((mod) => `<div>${field(mod, `data-rest="${mod}"`, '', affixes('$', 'kg'))}<label class="${p}-field ${p}-field--${mod}" data-bare="${mod}" style="width:240px"><input class="${p}-field__input" placeholder=" " aria-label="Amount">${affixes('$', 'kg')}</label>
<div style="display:inline-flex">${field(mod, `data-shrink="${mod}"`, '12', affixes('$', 'kg'), '')}</div></div>`).join('')}
<label class="${p}-field ${p}-field--filled" style="width:240px"><textarea class="${p}-field__input" data-scroll="filled" placeholder=" " style="field-sizing:fixed;height:90px">${'HHHHHHHH\n'.repeat(12)}</textarea><span class="${p}-field__label">Notes</span></label>
<div class="form-floating" style="width:240px"><textarea class="form-control" data-scroll="form-floating" placeholder=" " style="field-sizing:fixed;height:90px">${'HHHHHHHH\n'.repeat(12)}</textarea><label>Notes</label></div>
<div class="form-floating" style="width:240px"><textarea class="form-control" data-scroll="form-floating disabled" placeholder=" " disabled style="field-sizing:fixed;height:90px">${'HHHHHHHH\n'.repeat(12)}</textarea><label>Notes</label></div>
${['filled', 'outlined'].map((mod) => `<label class="${p}-field ${p}-field--${mod}" style="width:240px"><input class="${p}-field__input" data-placeholder="${mod}" placeholder="0.00"><span class="${p}-field__label">Amount</span></label><label class="${p}-field ${p}-field--${mod}" style="width:240px"><input class="${p}-field__input" data-placeholder-bare="${mod}" placeholder="0.00" aria-label="Amount"></label>`).join('')}
${['filled', 'outlined'].map((mod) => `<label class="${p}-field ${p}-field--${mod}" style="width:240px"><input class="${p}-field__input" data-column="${mod} field" placeholder=" " value="x"><span class="${p}-field__label">L</span><span class="${p}-field__supporting" data-column="${mod} supporting text">S</span></label><div class="${p}-carousel"><label class="${p}-field ${p}-field--${mod}"><input class="${p}-field__input" data-column="${mod} field in a carousel" placeholder=" " value="x"><span class="${p}-field__label">L</span></label></div>`).join('')}
<div class="${p}-carousel ${p}-carousel--hero"><label class="${p}-field ${p}-field--filled"><input class="${p}-field__input" data-column="filled field in a hero carousel" placeholder=" " value="x"><span class="${p}-field__label">L</span></label></div>
${['body-medium', 'body-small', 'headline-large', 'title-small'].map(scale).join('')}
${track('body-medium', `<div class="${p}-card"><div class="${p}-card__slot"><p>Card</p></div></div>`)}${track('body-medium', `<div class="${p}-carousel"><div class="${p}-carousel__item"><p>Item</p></div></div>`)}
${track('body-medium', '<table class="table"><tbody><tr><td><span>Cell</span></td></tr></tbody></table>')}${track('body-medium', '<div class="card"><div class="card-body"><p>Card</p></div></div>')}
${track('body-small', '<small>Small</small>')}${track('body-small', '<span class="small">Small</span>')}${track('headline-large', '<p class="fs-1">Big</p>')}${track('title-small', '<p class="fs-6">Text</p>')}
</body></html>`;
}

// Runs in the page.
function fieldGeometry() {
  const f = [];
  const rect = (el) => el.getBoundingClientRect();
  const px = parseFloat;
  const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  // A style's tracking, at another font size where it is set in em.
  const tracking = (name, size = '') => {
    const probe = document.querySelector(`[data-scale="${name}"]`);
    if (size) probe.style.fontSize = size;
    return getComputedStyle(probe).letterSpacing;
  };
  for (const w of document.querySelectorAll('[data-field]')) {
    const at = w.dataset.field;
    const rtl = getComputedStyle(w).direction === 'rtl';
    const input = w.querySelector('input');
    const label = w.querySelector('[class*="__label"], label');
    const [prefix, suffix] = ['prefix', 'suffix'].map((s) => w.querySelector(`[class*="__${s}"]`));
    const c = getComputedStyle(input);
    const box = rect(input);
    const start = (r) => (rtl ? box.right - r.right : r.left - box.left);
    const end = (r) => (rtl ? r.left - box.left : box.right - r.right);
    const size = (r) => r.right - r.left;
    const valueStart = px(c.paddingInlineStart) + px(c.borderInlineStartWidth);
    const valueEnd = px(c.paddingInlineEnd) + px(c.borderInlineEndWidth);
    const top = box.top + px(c.borderTopWidth) + px(c.paddingTop);
    const bottom = box.bottom - px(c.borderBottomWidth) - px(c.paddingBottom);
    const valueTop = (top + bottom) / 2 - px(c.lineHeight) / 2;
    if (Math.abs(rect(w).width - box.width) > 0.5) f.push(`${at}: the input is ${box.width}px wide in a ${rect(w).width}px field`);
    // The label's line box may reach into the value's by its half-leading
    // (1px); its glyphs may not.
    const l = text(label);
    if (l.top >= box.top && l.bottom > valueTop + 1) f.push(`${at}: the floated label ends ${(l.bottom - valueTop).toFixed(1)}px into the value's line`);
    if (l.top >= box.top && valueTop + px(c.lineHeight) > box.bottom - px(c.borderBottomWidth) + 0.5) f.push(`${at}: the value overflows the field`);
    const column = prefix ? start(text(prefix)) : valueStart;
    if (Math.abs(start(l) - column) > 0.6) f.push(`${at}: the floated label starts at ${start(l).toFixed(1)}px, the text column at ${column.toFixed(1)}px`);
    const small = px(tracking('body-small')) || 0;
    const got = (px(getComputedStyle(label).letterSpacing) || 0) * (px(getComputedStyle(label).scale) || 1);
    if (Math.abs(got - small) > 0.05) f.push(`${at}: the floated label's tracking is ${got.toFixed(2)}px, small text's is ${small}px`);
    if (!prefix) continue;
    const gap = valueStart - start(text(prefix)) - size(text(prefix));
    if (gap < 1.5 || gap > 6) f.push(`${at}: ${gap.toFixed(1)}px between the prefix and the value`);
    const room = end(text(suffix)) + size(text(suffix));
    if (room > valueEnd) f.push(`${at}: the suffix reaches ${(room - valueEnd).toFixed(1)}px into the value`);
    if (px(getComputedStyle(prefix).opacity) !== 1) f.push(`${at}: the prefix is hidden beside a value`);
  }
  for (const [name, want] of [['rest', '0'], ['bare', '1']]) {
    for (const w of document.querySelectorAll(`[data-${name}]`)) {
      for (const a of w.querySelectorAll('[class*="__prefix"], [class*="__suffix"]')) {
        const got = getComputedStyle(a).opacity;
        if (got !== want) f.push(`empty ${w.dataset[name]} field ${name === 'rest' ? 'under its resting label' : 'without a label'}: "${a.textContent}" has opacity ${got}, expected ${want}`);
      }
    }
  }
  for (const el of document.querySelectorAll('[data-fit]')) {
    const c = getComputedStyle(el);
    const line = px(c.lineHeight);
    const borders = px(c.borderTopWidth) + px(c.borderBottomWidth);
    const height = rect(el).height;
    if (height - borders < line - 0.1) f.push(`${el.dataset.fit}: ${height}px tall around a ${line}px line`);
    if (!('centred' in el.dataset)) continue;
    // Both draw their line from the top of the content box.
    const off = px(c.borderTopWidth) + px(c.paddingTop) + line / 2 - height / 2;
    if (Math.abs(off) > 0.6) f.push(`${el.dataset.fit}: its text is ${off.toFixed(1)}px off centre`);
  }
  const column = (el) => px(getComputedStyle(el).borderInlineStartWidth) + px(getComputedStyle(el).paddingInlineStart);
  const base = column(document.querySelector('[data-column="outlined field"]'));
  for (const el of document.querySelectorAll('[data-fit], [data-column], .form-floating > .form-control')) {
    const name = el.dataset.fit || el.dataset.column || 'form-floating';
    if (name.startsWith('nav pill')) continue;
    if (Math.abs(column(el) - base) > 0.1) f.push(`${name}: its text starts at ${column(el)}px, an outlined field's at ${base}px`);
  }
  const clear = (el) => /rgba\(.*,\s*0\)$|transparent/.test(getComputedStyle(el, '::placeholder').color);
  for (const el of document.querySelectorAll('[data-placeholder]')) {
    if (!clear(el)) f.push(`${el.dataset.placeholder}: the placeholder paints under the resting label`);
    el.focus();
    if (clear(el)) f.push(`${el.dataset.placeholder}: the placeholder is hidden on focus`);
    el.blur();
  }
  for (const el of document.querySelectorAll('[data-placeholder-bare]')) {
    if (clear(el)) f.push(`${el.dataset.placeholderBare}: the placeholder of a field without a label is hidden`);
  }
  for (const el of document.querySelectorAll('[class^="fs-"]')) {
    const c = getComputedStyle(el);
    if (px(c.lineHeight) < px(c.fontSize)) f.push(`.${el.className}: ${c.fontSize} text on a ${c.lineHeight} line`);
  }
  for (const w of document.querySelectorAll('[data-shrink]')) {
    if (rect(w).width < 120) f.push(`shrink-to-fit ${w.dataset.shrink} field with a prefix collapses to ${rect(w).width}px`);
  }
  for (const w of document.querySelectorAll('[data-track]')) {
    const el = [...w.querySelectorAll('*')].pop();
    const got = getComputedStyle(el).letterSpacing;
    const want = tracking(w.dataset.track, getComputedStyle(el).fontSize);
    if (got !== want) f.push(`${w.firstElementChild.className || el.localName} text: tracking ${got}, ${w.dataset.track}'s is ${want}`);
  }
  return f;
}

// Scrolls each textarea a line and a half and looks for its text (painted
// red, the label's glyphs left out) above where its first line starts.
async function scrollChecks(pg) {
  const f = [];
  for (const h of await pg.$$('[data-scroll]')) {
    const { name, room } = await h.evaluate((el) => {
      const c = getComputedStyle(el);
      el.style.setProperty('color', 'rgb(255, 0, 0)', 'important');
      el.nextElementSibling.style.setProperty('color', 'transparent', 'important');
      el.scrollTop = parseFloat(c.lineHeight) * 1.5;
      return { name: el.dataset.scroll, room: parseFloat(c.borderTopWidth) + parseFloat(c.paddingTop) };
    });
    const png = PNG.sync.read(await h.screenshot());
    const red = (from, to) => {
      let n = 0;
      for (let i = Math.round(from) * png.width * 4; i < Math.round(to) * png.width * 4; i += 4) {
        if (png.data[i] > 180 && png.data[i + 1] < 90 && png.data[i + 2] < 90) n++;
      }
      return n;
    };
    if (!red(room, png.height)) f.push(`${name}: the scrolled textarea shows no text`);
    // The label's own box ends within a pixel of the first line.
    const over = red(0, room - 1);
    if (over) f.push(`${name}: scrolled text paints over the floated label (${over} pixels)`);
    if (name !== 'form-floating') continue;
    // Focused, and in each validation state: the outline above the label is
    // as thick and as clean as beside it.
    for (const state of ['', 'is-invalid', 'is-valid', 'empty']) {
      const pad = await h.evaluate((el, cls) => {
        el.classList.remove('is-invalid', 'is-valid');
        if (cls === 'empty') el.value = '';
        else if (cls) el.classList.add(cls);
        el.focus({ preventScroll: true });
        for (const a of document.getAnimations()) a.finish();
        return Math.round(parseFloat(getComputedStyle(el).paddingLeft));
      }, state);
      const lit = PNG.sync.read(await h.screenshot());
      const at = (x, y) => lit.data.subarray((y * lit.width + x) * 4, (y * lit.width + x) * 4 + 3).join();
      for (let y = 0; y < 5; y++) {
        const beside = at(pad - 1, y);
        for (let x = pad; x < lit.width - pad - 16; x++) {
          if (at(x, y) === beside) continue;
          f.push(`${name}: focused ${state}, row ${y} is ${at(x, y)} above the label and ${beside} beside it`);
          break;
        }
      }
    }
    await h.evaluate((el) => el.blur());
  }
  return f;
}

// The rows a textarea's first line and its affixes paint: prefix red, value
// blue, suffix green, all the same capitals.
async function affixLineChecks(pg) {
  const f = [];
  await pg.addStyleTag({
    content: `[data-affix-line] > * { background: #fff !important; border-color: #fff !important; }
[data-affix-line] > [class*="__label"] { visibility: hidden; }
[data-affix-line] > textarea { color: #00f !important; }
[data-affix-line] > [class*="__prefix"] { color: #f00 !important; background: none !important; }
[data-affix-line] > [class*="__suffix"] { color: #0f0 !important; background: none !important; }`,
  });
  for (const h of await pg.$$('[data-affix-line]')) {
    const at = await h.getAttribute('data-affix-line');
    const png = PNG.sync.read(await h.screenshot());
    const rows = (channel) => {
      const hit = [];
      for (let i = 0; i < png.data.length; i += 4) {
        const others = [0, 1, 2].filter((c) => c !== channel).map((c) => png.data[i + c]);
        if (png.data[i + channel] > 150 && Math.max(...others) < 120) hit.push(Math.floor(i / 4 / png.width));
      }
      return hit.length ? `${hit[0]}-${hit[hit.length - 1]}` : 'none';
    };
    const [prefix, suffix, value] = [rows(0), rows(1), rows(2)];
    if (value === 'none') f.push(`${at}: the textarea shows no text`);
    if (prefix !== value) f.push(`${at}: the prefix paints rows ${prefix}, the first line ${value}`);
    if (suffix !== value) f.push(`${at}: the suffix paints rows ${suffix}, the first line ${value}`);
  }
  return f;
}

// Direction-dependent geometry, one copy per direction (centred, badge,
// listbox, mirror in the header).
function dirPage(p) {
  const opts = Array.from({ length: 12 }, (_, i) => `<option>Item ${i}</option>`).join('');
  const block = (dir) => `<section dir="${dir}" data-dir="${dir}" style="margin:16px 0;padding-block-start:200px;padding-inline:240px">
<span class="${p}-tooltip-anchor" data-tip="plain ${dir}"><button class="${p}-icon-btn" type="button" aria-label="Undo">U</button><span class="${p}-tooltip" role="tooltip">Undo the last change</span></span>
<span class="${p}-tooltip-anchor" data-tip="rich ${dir}" style="margin-inline-start:120px"><button class="${p}-btn" type="button">Rich</button><span class="${p}-tooltip ${p}-tooltip--rich" role="tooltip"><span class="${p}-tooltip__title">Title</span>A rich tooltip with a longer supporting line of text</span></span>
<div class="${p}-snackbar ${p}-snackbar--fixed" data-fixed="snackbar ${dir}" style="inset-block-end:${dir === 'rtl' ? 120 : 200}px">Saved to drafts</div>
<div class="${p}-toolbar ${p}-toolbar--fixed" data-fixed="toolbar ${dir}" style="--_offset:${dir === 'rtl' ? 280 : 360}px"><button class="${p}-icon-btn" type="button" aria-label="A">A</button><button class="${p}-icon-btn" type="button" aria-label="B">B</button></div>
<div class="${p}-toolbar ${p}-toolbar--dense"><button class="${p}-icon-btn ${p}-toolbar__swatch" type="button" data-swatch="${dir}" aria-label="Text color"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect width="24" height="24" fill="currentColor"/></svg></button></div>
<span class="${p}-badge-anchor" data-badge="anchor ${dir}" style="margin:16px"><button class="${p}-icon-btn" type="button" aria-label="Inbox">I</button><span class="${p}-badge">3</span></span>
<button type="button" class="btn position-relative" data-badge="bootstrap ${dir}" style="margin:16px">Inbox<span class="position-absolute top-0 start-100 translate-middle badge">9</span></button>
<select class="${p}-select" size="3" data-listbox="3 ${p}-select ${dir}">${opts}</select>
<select class="form-select" size="3" data-listbox="3 form-select ${dir}">${opts}</select>
<select class="${p}-select" multiple data-listbox="4 multiple ${dir}">${opts}</select>
<span class="${p}-icon ${p}-icon--mirror" data-mirror="icon ${dir}">arrow_back</span>
<svg class="${p}-icon--mirror" data-mirror="svg ${dir}" viewBox="0 0 24 24" width="24" height="24"><path d="M4 12 12 4v16z"/></svg>
<span class="${p}-icon" data-plain="icon ${dir}">search</span>
<div class="${p}-date-picker"><div class="${p}-date-picker__nav"><span class="${p}-date-picker__arrows"><button class="${p}-icon-btn" type="button" aria-label="Previous month"><svg data-mirror="date-picker previous ${dir}" viewBox="0 0 24 24" width="24" height="24"><path d="M15 6 9 12l6 6z"/></svg></button><button class="${p}-icon-btn" type="button" aria-label="Next month"><span class="${p}-icon" data-mirror="date-picker next ${dir}">chevron_right</span></button></span></div></div>
<div class="carousel slide" style="width:300px"><div class="carousel-inner"><div class="carousel-item active">A</div><div class="carousel-item carousel-item-next" data-slide="next ${dir}">B</div><div class="carousel-item carousel-item-prev" data-slide="prev ${dir}">C</div></div>
<button class="carousel-control-prev" type="button"><span class="carousel-control-prev-icon" data-chev="prev ${dir}"></span></button><button class="carousel-control-next" type="button"><span class="carousel-control-next-icon" data-chev="next ${dir}"></span></button></div>
</section>`;
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/t.css"></head><body style="margin:24px">${block('ltr')}${block('rtl')}</body></html>`;
}

async function dirChecks(pg) {
  return pg.evaluate(() => {
    const f = [];
    const mid = (r) => r.left + r.width / 2;
    for (const a of document.querySelectorAll('[data-tip]')) {
      const t = a.querySelector('[role="tooltip"]').getBoundingClientRect();
      const r = a.getBoundingClientRect();
      if (Math.abs(mid(t) - mid(r)) > 1) f.push(`tooltip ${a.dataset.tip}: centre ${(mid(t) - mid(r)).toFixed(1)}px off its anchor's`);
    }
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) f.push(`page scrolls sideways: ${document.documentElement.scrollWidth}px wide in a ${document.documentElement.clientWidth}px viewport`);
    const vw = document.documentElement.clientWidth;
    for (const e of document.querySelectorAll('[data-fixed]')) {
      const r = e.getBoundingClientRect();
      if (Math.abs(mid(r) - vw / 2) > 1) f.push(`${e.dataset.fixed} --fixed: centre ${(mid(r) - vw / 2).toFixed(1)}px off the viewport's`);
    }
    for (const b of document.querySelectorAll('[data-swatch]')) {
      const cs = getComputedStyle(b, '::before');
      if (cs.content === 'none' || cs.display === 'none') continue;
      // The bar's box: its inset from the button's left edge plus its translate.
      const w = parseFloat(cs.width);
      const [tx = '0'] = cs.translate === 'none' ? [] : cs.translate.split(' ');
      const shift = tx.endsWith('%') ? (parseFloat(tx) / 100) * w : parseFloat(tx);
      const left = parseFloat(cs.left) + shift;
      const icon = b.querySelector('svg').getBoundingClientRect();
      const br = b.getBoundingClientRect();
      const barMid = br.left + b.clientLeft + left + w / 2;
      if (Math.abs(barMid - mid(icon)) > 1) f.push(`toolbar swatch ${b.dataset.swatch}: bar centre ${(barMid - mid(icon)).toFixed(1)}px off its icon's`);
    }
    for (const a of document.querySelectorAll('[data-badge]')) {
      const r = a.getBoundingClientRect();
      const b = a.querySelector('.badge, [class$="-badge"]').getBoundingClientRect();
      const rtl = a.dataset.badge.endsWith('rtl');
      const edge = rtl ? r.left : r.right;
      if (!(b.left < edge - 0.5 && b.right > edge + 0.5 && b.top < r.top)) f.push(`badge ${a.dataset.badge}: ${Math.round(b.left - r.left)}..${Math.round(b.right - r.left)}px across a ${Math.round(r.width)}px anchor, top ${Math.round(b.top - r.top)}px: not over its inline-end corner`);
    }
    for (const s of document.querySelectorAll('[data-listbox]')) {
      const rows = +s.dataset.listbox.split(' ')[0];
      const o = s.options[0].getBoundingClientRect().height;
      const cs = getComputedStyle(s);
      const inner = s.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const shown = o ? inner / o : NaN;
      if (!(Math.abs(shown - rows) < 0.75)) f.push(`listbox ${s.dataset.listbox}: ${Math.round(s.getBoundingClientRect().height)}px tall, ${shown.toFixed(1)} rows of ${o.toFixed(1)}px, asks for ${rows}`);
    }
    const flipped = (e) => {
      const cs = getComputedStyle(e);
      const sx = cs.scale === 'none' ? 1 : parseFloat(cs.scale.split(' ')[0]);
      const m = cs.transform === 'none' ? 1 : new DOMMatrix(cs.transform).a;
      return sx * m < 0;
    };
    for (const e of document.querySelectorAll('[data-mirror]')) {
      const rtl = e.dataset.mirror.endsWith('rtl');
      if (flipped(e) !== rtl) f.push(`mirror ${e.dataset.mirror}: ${flipped(e) ? 'mirrored' : 'not mirrored'}`);
      // A reflection that transitions animates through scale 0 when the
      // direction or the element changes (motion rule 4).
      const tp = getComputedStyle(e).transitionProperty.split(',').map((x) => x.trim());
      const td = getComputedStyle(e).transitionDuration.split(',').some((x) => parseFloat(x) > 0);
      if (td && tp.some((x) => ['all', 'scale', 'transform'].includes(x))) f.push(`mirror ${e.dataset.mirror}: transitions ${tp.join(', ')}`);
    }
    for (const e of document.querySelectorAll('[data-plain]')) {
      if (flipped(e)) f.push(`plain ${e.dataset.plain}: mirrored without --mirror`);
    }
    // The next slide waits at the inline end (+x in ltr, -x in rtl), the
    // previous at the inline start.
    for (const e of document.querySelectorAll('[data-slide]')) {
      const cs = getComputedStyle(e);
      if (cs.transform === 'none') continue;
      const [kind, dir] = e.dataset.slide.split(' ');
      const x = new DOMMatrix(cs.transform).e;
      const want = (kind === 'next' ? 1 : -1) * (dir === 'rtl' ? -1 : 1);
      if (Math.sign(x) !== want) f.push(`carousel ${e.dataset.slide} slide waits at x=${Math.round(x)}px, not the inline ${kind === 'next' ? 'end' : 'start'}`);
    }
    // A chevron's tip: the drawn corner (bottom-right of its box) turned by
    // its rotation; the prev chevron points to the inline start.
    for (const e of document.querySelectorAll('[data-chev]')) {
      const cs = getComputedStyle(e);
      if (cs.rotate === 'none') continue;
      const [kind, dir] = e.dataset.chev.split(' ');
      const a = (parseFloat(cs.rotate) + 45) * Math.PI / 180;
      const tipX = Math.cos(a); // the bottom-right corner points along +45deg
      const want = (kind === 'next' ? 1 : -1) * (dir === 'rtl' ? -1 : 1);
      if (Math.sign(Math.round(tipX * 100)) !== want) f.push(`carousel ${e.dataset.chev} chevron points ${tipX > 0 ? 'right' : 'left'}`);
    }
    return f;
  });
}

// Does the built theme draw round slider handles? Read from the stylesheet,
// not the Sass: a round handle is clipped by the circle traced in many
// points (slider "-round-clip"), a bar handle by a short polygon.
function roundHandle(theme) {
  const css = themes.css(theme);
  const points = [...css.matchAll(/clip-path:\s*polygon\(([^;]*?var\(--_reach\)[^;]*)\);/g)]
    .map((m) => m[1].split(',').length);
  return points.some((n) => n > 40);
}

// Decodes a screenshot in the page: returns a pixel reader (r,g,b) in CSS px.
async function pixels(pg, clip) {
  const shot = await pg.screenshot({ clip });
  const data = await pg.evaluate(async ({ data, w, h }) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return [...ctx.getImageData(0, 0, w, h).data];
  }, { data: shot.toString('base64'), w: Math.round(clip.width), h: Math.round(clip.height) });
  const w = Math.round(clip.width);
  return (x, y) => data.slice((y * w + x) * 4, (y * w + x) * 4 + 3);
}

// Fields, selects and the time picker, each in ltr and rtl.
async function rtlChecks(pg, p) {
  const out = await pg.evaluate((p) => {
    const f = [];
    // A floated label inside the container must end above the first line.
    for (const ta of document.querySelectorAll('[data-textarea]')) {
      ta.scrollIntoView({ block: 'center' });
      const l = ta.nextElementSibling.getBoundingClientRect();
      const r = ta.getBoundingClientRect();
      const cs = getComputedStyle(ta);
      if (l.top < r.top) continue; // on the outline, through a notch
      const text = r.top + parseFloat(cs.borderTopWidth) + parseFloat(cs.paddingTop);
      if (l.bottom > text + 0.5) f.push(`textarea ${ta.dataset.textarea}: floated label ends at ${(l.bottom - r.top).toFixed(1)}px, the first line starts at ${(text - r.top).toFixed(1)}px`);
    }
    // The selector circle (the hand's ::after) on the checked number, the
    // pin (::before) on the face's centre: the pseudo-elements' boxes in the
    // hand's frame, through the hand's translate and rotate.
    const len = (v, basis) => (v.endsWith('%') ? (parseFloat(v) / 100) * basis : parseFloat(v) || 0);
    const centre = (hand, pseudo) => {
      const c = getComputedStyle(hand, pseudo);
      const w = parseFloat(c.width);
      const h = parseFloat(c.height);
      const [tx = '0', ty = '0'] = c.translate === 'none' ? [] : c.translate.split(' ');
      return [parseFloat(c.left) + w / 2 + len(tx, w), parseFloat(c.top) + h / 2 + len(ty, h)];
    };
    for (const d of document.querySelectorAll('[data-dial]')) {
      const hand = d.querySelector(`.${p}-time-picker__dial-hand`);
      const hc = getComputedStyle(hand);
      const hw = hand.offsetWidth;
      const hh = hand.offsetHeight;
      const [ox, oy] = hc.transformOrigin.split(' ').map(parseFloat);
      const [htx = '0', hty = '0'] = hc.translate === 'none' ? [] : hc.translate.split(' ');
      const a = (parseFloat(hc.rotate) || 0) * Math.PI / 180;
      const dr = d.getBoundingClientRect();
      const toPage = ([x, y]) => {
        const dx = x - ox;
        const dy = y - oy;
        return [
          dr.left + d.clientLeft + hand.offsetLeft + ox + len(htx, hw) + dx * Math.cos(a) - dy * Math.sin(a),
          dr.top + d.clientTop + hand.offsetTop + oy + len(hty, hh) + dx * Math.sin(a) + dy * Math.cos(a),
        ];
      };
      const [h, dir] = d.dataset.dial.split(' ');
      const n = d.querySelector('input:checked').closest(`.${p}-time-picker__dial-number`).getBoundingClientRect();
      const [cx, cy] = toPage(centre(hand, '::after'));
      const nx = n.left + n.width / 2;
      const ny = n.top + n.height / 2;
      if (Math.hypot(cx - nx, cy - ny) > 1) f.push(`dial ${dir}: selector circle at (${Math.round(cx - dr.left)}, ${Math.round(cy - dr.top)}), ${h} at (${Math.round(nx - dr.left)}, ${Math.round(ny - dr.top)})`);
      const [px, py] = toPage(centre(hand, '::before'));
      const fx = dr.left + dr.width / 2;
      const fy = dr.top + dr.height / 2;
      if (Math.hypot(px - fx, py - fy) > 1) f.push(`dial ${dir} (${h}): pin at (${Math.round(px - dr.left)}, ${Math.round(py - dr.top)}), the face's centre at (${Math.round(fx - dr.left)}, ${Math.round(fy - dr.top)})`);
    }
    for (const i of document.querySelectorAll('[data-time]')) {
      if (i.scrollWidth > i.clientWidth) f.push(`time field ${i.dataset.time}: digits ${i.scrollWidth}px wide in a ${i.clientWidth}px box`);
    }
    return f;
  }, p);
  // The chevron is the only ink in an empty select: find its columns on the
  // middle rows and hold them to the padding reserved at the inline end.
  for (const s of await pg.$$('[data-chevron]')) {
    await s.scrollIntoViewIfNeeded();
    const g = await s.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
        bl: parseFloat(cs.borderLeftWidth), br: parseFloat(cs.borderRightWidth),
        end: parseFloat(cs.paddingInlineEnd), rtl: cs.direction === 'rtl', id: el.dataset.chevron,
      };
    });
    const px = await pixels(pg, { x: g.x, y: g.y, width: g.w, height: g.h });
    const mid = Math.floor(g.h / 2);
    const bg = px(g.rtl ? g.w - Math.ceil(g.br) - 2 : Math.ceil(g.bl) + 1, mid); // the inline start
    const ink = [];
    for (let y = mid - 2; y <= mid + 1; y++) {
      for (let x = Math.ceil(g.bl); x < g.w - Math.ceil(g.br); x++) {
        const c = px(x, y);
        if (Math.abs(c[0] - bg[0]) + Math.abs(c[1] - bg[1]) + Math.abs(c[2] - bg[2]) > 48) ink.push(x);
      }
    }
    if (!ink.length) { out.push(`chevron ${g.id}: no chevron drawn`); continue; }
    const lo = Math.min(...ink);
    const hi = Math.max(...ink) + 1;
    const inside = g.rtl ? hi <= g.bl + g.end + 0.5 : lo >= g.w - g.br - g.end - 0.5;
    if (!inside) out.push(`chevron ${g.id}: drawn at ${lo}..${hi}px of ${g.w}px, outside the ${g.end}px it reserves at the inline end`);
  }
  return out;
}

async function run() {
  const failures = [];
  const counts = [];
  const b = await launch();
  try {
    for (const theme of themes.built()) {
      // Each page under the build that draws it: the core one unless the page
      // holds Bootstrap's markup.
      const pages = { '/a.html': page(theme.prefix), '/b.html': dirPage(theme.prefix), '/fields.html': fieldPage(theme.prefix), '/bs-ltr.html': bootstrapPage(theme, 'ltr'), '/bs-rtl.html': bootstrapPage(theme, 'rtl') };
      for (const [k, html] of Object.entries(pages)) pages[k] = html.replace('/t.css', `/${buildFor(html)}.css`);
      const server = await serve(themes.ROOT, { ...pages, '/core.css': themes.css(theme), '/bootstrap.css': themes.css(themes.theme(theme.name, 'bootstrap')) });
      const pg = await b.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
      try {
        await pg.goto(`http://127.0.0.1:${server.port}/a.html`);
        const r = await pg.evaluate((p) => {
          const out = { thumbs: 0, seg: [], alerts: [] };
          for (const s of document.querySelectorAll(`.${p}-segmented`)) {
            const cs = getComputedStyle(s, '::before');
            const n = +s.dataset.n;
            const checked = +s.dataset.checked;
            const type = s.dataset.type;
            const drawn = cs.content !== 'none' && cs.display !== 'none' && cs.position === 'absolute';
            if (!drawn) continue;
            out.thumbs++;
            const id = `${type} n=${n} checked=${checked} ${s.dir}`;
            if (type !== 'radio') { out.seg.push(`${id}: multi-select group draws a thumb`); continue; }
            if (checked < 0) {
              if (parseFloat(cs.opacity) !== 0) out.seg.push(`${id}: thumb visible with nothing selected`);
              continue;
            }
            // Moving the selection must not resize the control (a wider
            // selected label would shift every segment under the thumb).
            const inputs = [...s.querySelectorAll(`.${p}-segmented__input`)];
            const widths = new Set(inputs.map((i) => { i.checked = true; return s.getBoundingClientRect().width.toFixed(2); }));
            inputs.forEach((i, k) => { i.checked = k === checked; });
            if (widths.size > 1) out.seg.push(`${id}: control width changes with the selection (${[...widths].join(', ')}px)`);
            // The thumb's box: its laid-out position plus its translate.
            const sr = s.getBoundingClientRect();
            const bl = parseFloat(getComputedStyle(s).borderLeftWidth);
            const w = parseFloat(cs.width);
            const start = parseFloat(cs.insetInlineStart);
            const tx = cs.translate === 'none' ? 0 : parseFloat(cs.translate.split(' ')[0]) / (cs.translate.includes('%') ? 100 / w : 1);
            const left = s.dir === 'rtl' ? sr.right - bl - start - w + tx : sr.left + bl + start + tx;
            const label = s.querySelectorAll(`.${p}-segmented__segment`)[checked].getBoundingClientRect();
            if (Math.abs(left - label.left) > 1 || Math.abs(w - label.width) > 1) {
              out.seg.push(`${id}: thumb at ${Math.round(left - sr.left)}+${Math.round(w)}, checked segment at ${Math.round(label.left - sr.left)}+${Math.round(label.width)}`);
            }
          }
          for (const d of document.querySelectorAll(`.${p}-dialog`)) {
            const a = d.querySelector(`.${p}-dialog__actions`);
            if (getComputedStyle(a).display !== 'grid') continue;
            const dr = d.getBoundingClientRect();
            const ar = a.getBoundingClientRect();
            const k = +d.dataset.k;
            if (Math.abs(ar.left - dr.left) > 1 || Math.abs(ar.right - dr.right) > 1) out.alerts.push(`${k} actions: row ${Math.round(ar.left - dr.left)}..${Math.round(ar.right - dr.left)} inside a ${Math.round(dr.width)}px alert, not edge to edge`);
            const tops = [...a.children].map((c) => Math.round(c.getBoundingClientRect().top));
            const stacked = new Set(tops).size === tops.length;
            if ((k >= 3) !== stacked) out.alerts.push(`${k} actions: ${stacked ? 'stacked' : 'side by side'}`);
          }
          return out;
        }, theme.prefix);
        failures.push(...r.seg.map((f) => `${theme.name}: segmented ${f}`), ...r.alerts.map((f) => `${theme.name}: alert ${f}`));
        // Every font stack the theme declares must parse as a font-family:
        // the build writes the stack unquoted, and one name that is not a
        // valid identifier (".SFNSText-Regular", "Web (West European)")
        // drops the whole declaration and the text falls back to serif.
        const fonts = await pg.evaluate(() => {
          const bad = [];
          for (const sheet of document.styleSheets) {
            let rules;
            try { rules = sheet.cssRules; } catch (e) { continue; }
            const walk = (list) => {
              for (const rule of list) {
                if (rule.cssRules) walk(rule.cssRules);
                if (!rule.style) continue;
                for (const prop of rule.style) {
                  if (!/^--.*-(font|font-plain|font-brand)$/.test(prop)) continue;
                  const v = rule.style.getPropertyValue(prop).trim();
                  if (v.startsWith('var(')) continue;
                  if (!CSS.supports('font-family', v)) bad.push(`${prop}: ${v}`);
                }
              }
            };
            walk(rules);
          }
          return [...new Set(bad)];
        });
        failures.push(...fonts.map((f) => `${theme.name}: font stack does not parse: ${f}`));
        counts.push(`${theme.name} ${r.thumbs} thumbs`);

        failures.push(...(await rtlChecks(pg, theme.prefix)).map((f) => `${theme.name}: ${f}`));

        const pb = await b.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
        try {
          await pb.goto(`http://127.0.0.1:${server.port}/b.html`);
          failures.push(...(await dirChecks(pb)).map((f) => `${theme.name}: ${f}`));
        } finally {
          await pb.close();
        }

        // Round handle: the box corner just outside the circle must not be
        // painted like the handle's centre.
        if (roundHandle(theme)) {
          const r2 = await pg.evaluate((p) => {
            const i = document.querySelector(`input.${p}-slider`);
            i.scrollIntoView({ block: 'center' });
            const probe = document.createElement('div');
            probe.style.width = getComputedStyle(i).getPropertyValue('--_thumb-width');
            document.body.append(probe);
            const d = probe.getBoundingClientRect().width;
            probe.remove();
            const r = i.getBoundingClientRect();
            const v = i.valueAsNumber / 100; // default range 0..100
            return { d, cx: r.left + d / 2 + (r.width - d) * v, cy: r.top + r.height / 2 };
          }, theme.prefix);
          const shot = await pg.screenshot({ clip: { x: r2.cx - r2.d / 2, y: r2.cy - r2.d / 2, width: r2.d, height: r2.d } });
          const [centre, corner] = await pg.evaluate(async ({ data, d }) => {
            const img = new Image();
            img.src = `data:image/png;base64,${data}`;
            await img.decode();
            const c = document.createElement('canvas');
            c.width = img.width;
            c.height = img.height;
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const s = img.width / d;
            const at = (x, y) => [...ctx.getImageData(Math.floor(x * s), Math.floor(y * s), 1, 1).data].slice(0, 3).join(',');
            return [at(d / 2, d / 2), at(d * 0.08, d * 0.08)];
          }, { data: shot.toString('base64'), d: r2.d });
          if (centre === corner) failures.push(`${theme.name}: round slider handle paints its box corner (${corner}) like its centre`);
        }

        await pg.goto(`http://127.0.0.1:${server.port}/fields.html`);
        failures.push(...(await pg.evaluate(fieldGeometry)).map((f) => `${theme.name}: field: ${f}`));
        failures.push(...(await scrollChecks(pg)).map((f) => `${theme.name}: field: ${f}`));
        failures.push(...(await affixLineChecks(pg)).map((f) => `${theme.name}: field: ${f}`));

        // Bootstrap's documentation markup, wide and narrow, ltr and rtl.
        for (const dir of ['ltr', 'rtl']) {
          for (const width of [1280, 800]) {
            await pg.setViewportSize({ width, height: 900 });
            await pg.goto(`http://127.0.0.1:${server.port}/bs-${dir}.html`);
            failures.push(...(await pg.evaluate(bootstrapGeometry)).map((f) => `${theme.name}: bootstrap ${dir} ${width}px: ${f}`));
          }
        }
      } finally {
        await pg.close();
        server.close();
      }
    }
  } finally {
    await b.close();
  }
  if (!failures.length) console.log(`[anatomy] ${counts.join(', ')}: segmented thumbs, alert actions, round handles, textarea labels, field labels and affixes at every density, body tracking, select and pill centring, scrolled textareas, placeholders, select chevrons, dial hands, time fields, centred tooltips and bars, badges, list boxes, mirrored icons and Bootstrap's documentation markup line up (ltr and rtl): ok`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { if (f.length) { console.error(f.join('\n')); process.exit(1); } });
