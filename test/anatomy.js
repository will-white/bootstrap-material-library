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
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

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
      const server = await serve(themes.ROOT, { '/t.css': themes.css(theme), '/a.html': page(theme.prefix) });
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
      } finally {
        await pg.close();
        server.close();
      }
    }
  } finally {
    await b.close();
  }
  if (!failures.length) console.log(`[anatomy] ${counts.join(', ')}: segmented thumbs, alert actions, round handles, textarea labels, select chevrons, dial hands and time fields line up (ltr and rtl): ok`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { if (f.length) { console.error(f.join('\n')); process.exit(1); } });
