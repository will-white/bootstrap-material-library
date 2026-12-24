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
//   chevron    a select's chevron (.<p>-select, --filled, Bootstrap's
//              .form-select, the dense toolbar's select) is drawn inside the
//              padding it reserves at the inline end, in ltr and rtl
//   dial       the time picker's selector circle sits on the checked number
//              and its pin on the face's centre, in ltr and rtl (the face
//              does not mirror)
//   time field the hour and minute boxes are wide enough for their digits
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
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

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
      const server = await serve(themes.ROOT, { '/t.css': themes.css(theme), '/a.html': page(theme.prefix), '/bs-ltr.html': bootstrapPage(theme, 'ltr'), '/bs-rtl.html': bootstrapPage(theme, 'rtl') });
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
  if (!failures.length) console.log(`[anatomy] ${counts.join(', ')}: segmented thumbs, alert actions, round handles, textarea labels, select chevrons, dial hands, time fields and Bootstrap's documentation markup line up (ltr and rtl): ok`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { if (f.length) { console.error(f.join('\n')); process.exit(1); } });
