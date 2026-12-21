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
const fs = require('fs');
const path = require('path');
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
</body></html>`;
}

// Does the theme declare round slider handles?
function roundHandle(theme) {
  const file = path.join(themes.ROOT, 'src/themes', theme.name, '_components.scss');
  if (!fs.existsSync(file)) return false;
  // Apple merges Neutral's map, so follow one @use of another theme.
  const src = fs.readFileSync(file, 'utf8');
  if (/"slider-thumb-round":\s*true/.test(src)) return true;
  const base = /@use "\.\.\/(\w+)\/components"/.exec(src);
  return base ? roundHandle({ name: base[1] }) : false;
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
  if (!failures.length) console.log(`[anatomy] ${counts.join(', ')}: segmented thumbs, alert actions and round handles line up: ok`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { if (f.length) { console.error(f.join('\n')); process.exit(1); } });
