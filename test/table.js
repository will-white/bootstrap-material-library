// Table and skeleton: what a table of data and a placeholder have to do that
// a picture of them does not show. On every built theme:
//
//   heights    a row and a header are as tall as their tokens say, shrink
//              with density, and a sort button fills its header cell at
//              either density, so the whole cell is the target;
//   columns    figures end where their column does, and so does the label of
//              the button that sorts them; a column of checkboxes is as
//              narrow as they are, each in the middle of its row, and one
//              stays where it is when it is ticked;
//   tokens     each colour token reaches the part it names;
//   sort       ascending, descending and none look different, up is up and down is down, and a change of order
//              moves nothing; its button answers hover, press and focus;
//   rows       a row answers the pointer only in a --row-hover table;
//              a stripe, a selection and a hovered selection each show; a
//              table nested in a cell takes none of it;
//   scroller   a table wider than the screen scrolls in .m3-table-scroll,
//              by the arrow keys too, before it breaks a word or widens the
//              page; a sticky header stays at the top, hides the rows under
//              it, and never covers what has focus;
//   print      the scroller opens out and the header is in the flow again;
//   forced     a selection, a sort order and a skeleton survive forced
//              colours, which drop fills;
//   skeleton   a line takes exactly the room of a line of the text around
//              it, at any size; every form shows on the page and on a raised
//              surface, and none of them moves.
//
//   node test/table.js [theme ...]
const { PNG } = require('pngjs');
const { launch } = require('./lib/browser');
const themes = require('./lib/themes');

const sort = (order) => `<th scope="col" aria-sort="${order}"><button class="m3-table__sort" type="button" id="s-${order}">Name</button></th>`;
const row = (i, attrs = '') => `<tr id="r${i}" ${attrs}><td class="m3-table__control"><input class="m3-checkbox" type="checkbox" id="c${i}" aria-label="Select ${i}"></td><th scope="row">Row ${i}</th><td class="m3-table__numeric" id="n${i}">${i * 7}</td></tr>`;
const rows = (n) => Array.from({ length: n }, (_, i) => row(i + 1)).join('');
const HEAD = '<thead><tr id="head"><td class="m3-table__control"></td><th scope="col" aria-sort="ascending" id="h"><button class="m3-table__sort" type="button" id="b">Name</button></th><th scope="col" class="m3-table__numeric" aria-sort="none" id="hn"><button class="m3-table__sort" type="button" id="bn">Total</button></th></tr></thead>';

const page = (theme, body) => themes.adapt(`<!doctype html><html lang="en"><head><style>${themes.css(theme)}</style><style>body { margin: 0; padding: 16px; }</style></head><body>${body}</body></html>`, theme);

const crop = async (p, sel) => PNG.sync.read(await p.locator(sel).screenshot());
const same = (a, b) => a.width === b.width && a.height === b.height && a.data.equals(b.data);
const near = (a, b, d = 0.6) => Math.abs(a - b) <= d;

// The box of an element's text, not of the element.
const helpers = () => {
  window.text = (sel) => {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector(sel));
    return range.getBoundingClientRect();
  };
  window.box = (sel) => document.querySelector(sel).getBoundingClientRect();
  window.fill = (sel) => getComputedStyle(document.querySelector(sel)).backgroundColor;
};

async function check(browser, theme, say) {
  const p = await browser.newPage({ viewport: { width: 700, height: 700 }, colorScheme: 'light' });
  const token = (name) => `--${theme.prefix}-table-${name}`;
  const density = theme.material ? '--m3-sys-density' : '--ui-density';
  const load = async (body) => {
    await p.mouse.move(0, 0);
    await p.setContent(page(theme, body));
    await p.evaluate(helpers);
  };

  // heights, columns
  await load(`<table class="m3-table">${HEAD}<tbody>${rows(2)}</tbody></table>`);
  const at = (d) => p.evaluate(([d, density]) => {
    document.body.style.setProperty(density, d);
    return { head: box('#head').height, row: box('#r1').height, cell: box('#h'), button: box('#b') };
  }, [d, density]);
  const full = await at(0);
  const dense = await at(-2);
  // A header already near its line of text stops there: the line, space-1
  // above and below, the rule.
  const floor = await p.evaluate(() => parseFloat(getComputedStyle(document.querySelector('#h')).lineHeight) + 8 + 1);
  if (!near(full.row - dense.row, 8) || !near(dense.head, Math.max(floor, full.head - 8))) say(`density -2 takes ${(full.row - dense.row).toFixed(1)}px off a row and ${(full.head - dense.head).toFixed(1)}px off the header, not 8px`);
  for (const [name, m] of [['', full], [' at density -2', dense]]) {
    const gaps = ['left', 'right', 'top'].map((s) => Math.abs(m.cell[s] - m.button[s])).concat(Math.max(0, m.cell.bottom - m.button.bottom - 1));
    if (Math.max(...gaps) > 0.6) say(`the sort button leaves ${Math.max(...gaps).toFixed(1)}px of its header cell uncovered${name}`);
  }
  const set = await p.evaluate(([density, r, h]) => {
    document.body.style.setProperty(density, 0);
    document.body.style.setProperty(r, '70px');
    document.body.style.setProperty(h, '80px');
    return [box('#r1').height, box('#head').height];
  }, [density, token('row-height'), token('header-height')]);
  if (!near(set[0], 70) || !near(set[1], 80)) say(`row-height 70px and header-height 80px draw ${set.join(' and ')}`);
  const cols = await p.evaluate(() => ({
    total: text('#bn').right, n1: text('#n1').right, n2: text('#n2').right, end: box('#n1').right,
    control: box('#r1 > td').width, box: box('#c1').width,
    pad: parseFloat(getComputedStyle(document.querySelector('#n1')).paddingRight),
  }));
  if (!near(cols.n1, cols.n2) || !near(cols.n1, cols.end - cols.pad)) say('figures do not end at the end of their column');
  if (!near(cols.total, cols.n1)) say(`the numeric header's label ends ${(cols.total - cols.n1).toFixed(1)}px from the figures below it`);
  if (!near(cols.control, cols.box + 2 * cols.pad, 1)) say(`a checkbox column is ${cols.control}px wide for a ${cols.box}px checkbox`);

  for (const state of ['empty', 'checked', 'indeterminate']) {
    const off = await p.evaluate((s) => {
      const c = document.querySelector('#c2');
      c.checked = s === 'checked'; c.indeterminate = s === 'indeterminate';
      const [a, b] = [c, c.closest('td')].map((el) => el.getBoundingClientRect());
      const d = (a.top + a.height / 2) - (b.top + b.height / 2);
      c.checked = false; c.indeterminate = false;
      return d;
    }, state);
    if (Math.abs(off) > 1.5) say(`${state === 'empty' ? 'an' : 'a'} ${state} checkbox sits ${off.toFixed(1)}px off the middle of its row`);
  }

  if (!await p.evaluate(() => { const s = getComputedStyle(document.querySelector('#n1')); return s.fontVariantNumeric === 'tabular-nums' && s.whiteSpace === 'nowrap'; })) say('figures are not tabular, or wrap');

  // tokens
  const TOKENS = [['content-color', '#n1', 'color'], ['container-color', '#t', 'backgroundColor'], ['caption-color', 'caption', 'color'], ['header-content-color', '#h', 'color'], ['header-content-color', '#b', 'color'],
    ['header-container-color', '#h', 'backgroundColor'], ['divider-color', '#n1', 'borderBottomColor'], ['row-selected-container-color', '#r3', 'backgroundColor'], ['row-selected-content-color', '#r3', 'color'], ['stripe-color', '#t2 .stripe', 'backgroundColor']];
  await load(`<div style="inline-size:500px"><table class="m3-table" id="t"><caption>Caption</caption>${HEAD}<tbody>${rows(2)}${row(3, 'aria-selected="true"')}</tbody></table></div><table class="m3-table m3-table--striped" id="t2"><tbody><tr class="${theme.name === 'bootstrap' ? 'stripe' : ''}"><td>1</td></tr><tr class="${theme.name === 'bootstrap' ? '' : 'stripe'}"><td>2</td></tr></tbody></table>`);
  for (const [name, sel, prop] of TOKENS) {
    const got = await p.evaluate(([t, s, prop]) => {
      document.body.style.setProperty(t, 'rgb(1, 2, 3)');
      const v = getComputedStyle(document.querySelector(s))[prop];
      document.body.style.removeProperty(t);
      return v;
    }, [token(name), sel, prop]);
    // A row's fill is a color-mix(), which computes to color(srgb ...).
    if (!/^rgb\(1, 2, 3\)$|^color\(srgb 0\.0039\d* 0\.0078\d* 0\.0117\d*/.test(got)) say(`${token(name)} does not reach ${sel} ${prop} (${got})`);
  }
  const frame = await p.evaluate(() => ({ width: box('#t').width, above: box('caption').bottom <= box('#head').top + 0.6, rule: getComputedStyle(document.querySelector('#n1')).borderBottomWidth }));
  if (!near(frame.width, 500)) say(`a table fills ${frame.width}px of 500px`);
  if (!frame.above) say('the caption is not above the table');
  if (frame.rule === '0px') say('no rule under a row');

  // sort
  const ORDERS = ['ascending', 'descending', 'none'];
  await load(`<table class="m3-table" style="inline-size:auto"><thead><tr>${ORDERS.map(sort).join('')}</tr></thead></table>`);
  const pictures = {};
  for (const o of ORDERS) pictures[o] = await crop(p, `#s-${o}`);
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) if (same(pictures[ORDERS[a]], pictures[ORDERS[b]])) say(`aria-sort="${ORDERS[a]}" and "${ORDERS[b]}" look the same`);
  const marks = await p.evaluate((o) => Object.fromEntries(o.map((x) => [x, ['::before', '::after'].map((ps) => {
    const s = getComputedStyle(document.querySelector(`#s-${x}`), ps);
    return s.content === 'none' || s.visibility === 'hidden' || s.display !== 'block' || s.borderRightWidth === '0px' || s.borderBottomWidth === '0px' || parseFloat(s.width) < 4 || parseFloat(s.height) < 4 || s.flexShrink !== '0' ? '-' : { '45deg': 'down', '225deg': 'up' }[s.rotate] || s.rotate;
  }).join(' ')])), ORDERS);
  for (const [o, want] of [['ascending', 'up -'], ['descending', '- down'], ['none', 'up down']]) if (marks[o] !== want) say(`aria-sort="${o}" draws "${marks[o]}", not "${want}"`);
  // The two share one place at the end of the label: apart in height only.
  const pair = await p.evaluate(() => {
    const el = document.querySelector('#s-none');
    const [b, a] = ['::before', '::after'].map((ps) => getComputedStyle(el, ps));
    return { back: -parseFloat(a.marginLeft), step: parseFloat(b.width) + parseFloat(getComputedStyle(el).columnGap), up: parseFloat(b.translate.split(' ')[1]), down: parseFloat(a.translate.split(' ')[1]), order: [b.order, a.order].join() };
  });
  if (!near(pair.back, pair.step) || !(pair.up < 0) || !(pair.down > 0) || pair.order !== '1,1') say(`the two chevrons of an unsorted column are not one above the other after its label (${JSON.stringify(pair)})`);
  const widths = await p.evaluate((o) => o.map((x) => box(`#s-${x}`).width), ORDERS);
  if (new Set(widths.map((w) => w.toFixed(1))).size > 1) say(`the sort button changes width with the order: ${widths.join(', ')}`);

  // The button answers the pointer, a press and the keyboard, and its ring
  // lies inside it, where the scroller and the next cell cannot cut it.
  const face = () => p.evaluate(() => { const s = getComputedStyle(document.querySelector('#s-none')); return { fill: s.backgroundColor, cursor: s.cursor, ring: s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth), offset: parseFloat(s.outlineOffset) }; });
  await p.addStyleTag({ content: '* { transition: none !important; }' });
  const idle = await face();
  await p.locator('#s-none').hover();
  const above = await face();
  await p.mouse.down();
  const down = await face();
  await p.mouse.up();
  await p.mouse.move(0, 0);
  await p.focus('#s-descending');
  await p.keyboard.press('Tab');
  const focused = await face();
  if (idle.cursor !== 'pointer') say(`the sort button's cursor is ${idle.cursor}`);
  if (above.fill === idle.fill) say('the sort button looks the same while hovered');
  if (down.fill === above.fill) say('the sort button looks the same pressed as hovered');
  if (!(focused.ring > 0) || focused.offset > -focused.ring + 0.01) say(`the focused sort button's ring is ${focused.ring}px wide at ${focused.offset}px, not inside it`);

  // rows
  const nested = '<tr id="outer"><td></td><td colspan="2"><table class="m3-table"><tbody><tr id="inner"><td>Nested</td></tr></tbody></table></td></tr>';
  const table = (cls) => `<table class="m3-table ${cls}">${HEAD}<tbody>${row(1)}${row(2)}${row(3, 'aria-selected="true"')}${row(4, 'aria-selected="true"')}${nested}</tbody></table>`;
  const hovered = async (sel) => {
    const rest = await p.evaluate((s) => fill(s), sel);
    await p.locator(sel).hover({ position: { x: 4, y: 4 } });
    const over = await p.evaluate((s) => fill(s), sel);
    await p.mouse.move(0, 0);
    return rest !== over;
  };
  await load(table(''));
  const plain = await p.evaluate(() => ({ r1: fill('#r1'), r2: fill('#r2'), r3: fill('#r3') }));
  if (await p.evaluate(() => getComputedStyle(document.querySelector('#r3')).printColorAdjust) !== 'exact') say('a selected row prints as any other');
  if (plain.r1 !== plain.r2) say('a plain table stripes its rows');
  if (plain.r1 === plain.r3) say('a selected row is filled as any other');
  if (await hovered('#r1')) say('a row answers the pointer in a table without --row-hover');
  await load(table('m3-table--row-hover m3-table--striped'));
  const striped = await p.evaluate(() => ({ r1: fill('#r1'), r2: fill('#r2'), r3: fill('#r3'), r4: fill('#r4'), inner: fill('#inner') }));
  if (striped.r1 === striped.r2) say('--striped does not tell two rows apart');
  if (striped.r3 !== plain.r3 || striped.r4 !== plain.r3) say('a stripe shows through, or replaces, a selection');
  if (!await hovered('#r1')) say('a row of a --row-hover table does not answer the pointer');
  if (!await hovered('#r3')) say('a selected row of a --row-hover table does not answer the pointer');
  await p.locator('#inner').hover();
  if (await p.evaluate(() => fill('#inner')) !== plain.r1 || striped.inner !== plain.r1) say('a nested table takes the outer one\'s stripe or hover');

  // scroller
  await p.setViewportSize({ width: 320, height: 700 });
  const wide = ['Reconciliation', 'Administration', 'Correspondence', 'Classification'];
  await load(`<div class="m3-table-scroll" id="w" role="region" aria-label="Wide" tabindex="0"><table class="m3-table"><tbody><tr>${wide.map((w, i) => `<td id="w${i}">${w}</td>`).join('')}</tr></tbody></table></div>`);
  const w = await p.evaluate(() => ({ page: document.documentElement.scrollWidth, inner: document.querySelector('#w').scrollWidth, outer: document.querySelector('#w').clientWidth, lines: [0, 1, 2, 3].map((i) => text(`#w${i}`).height / parseFloat(getComputedStyle(document.querySelector(`#w${i}`)).lineHeight)) }));
  if (w.page > 320) say(`a wide table in .m3-table-scroll widens a 320px page to ${w.page}px`);
  if (w.inner <= w.outer) say('a wide table does not scroll in .m3-table-scroll');
  if (w.lines.some((n) => n > 1.2)) say('a word breaks in a cell where the table could scroll');
  await p.keyboard.press('Tab');
  await p.keyboard.press('ArrowRight');
  await p.waitForFunction(() => document.querySelector('#w').scrollLeft > 0, null, { timeout: 3000 }).catch(() => say('the arrow keys do not scroll .m3-table-scroll'));
  await p.setViewportSize({ width: 700, height: 700 });

  const sticky = (cls) => `<div class="m3-table-scroll" id="w" role="region" aria-label="Long" tabindex="0" style="--m3-table-scroll-max-height:240px"><table class="m3-table ${cls}">${HEAD}<tbody>${rows(20)}</tbody></table></div>`;
  await load(sticky('m3-table--sticky-header'));
  const held = await p.evaluate(() => {
    const s = document.querySelector('#w');
    s.scrollTop = 200;
    // A positioned control in the row is what would paint over it.
    s.scrollTop += box('#c8').top + box('#c8').height / 2 - box('#head').top - box('#head').height / 2;
    const h = box('#head');
    const over = document.elementFromPoint(box('#c8').left + box('#c8').width / 2, h.top + h.height / 2);
    // Painted on a canvas, a colour of any syntax reads back with its alpha.
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.fillStyle = fill('#h');
    ctx.fillRect(0, 0, 1, 1);
    return { height: s.clientHeight, off: h.top - s.getBoundingClientRect().top, onTop: !!over.closest('thead'), alpha: ctx.getImageData(0, 0, 1, 1).data[3] };
  });
  if (!near(held.height, 240, 1)) say(`--m3-table-scroll-max-height: 240px gives a ${held.height}px scroller`);
  if (!near(held.off, 0, 1)) say(`a sticky header sits ${held.off.toFixed(1)}px from the top of a scrolled table`);
  if (!held.onTop) say('rows scroll over a sticky header');
  if (held.alpha !== 255) say('rows show through a sticky header');
  const covered = await p.evaluate(() => {
    document.querySelector('#w').scrollTop = 1e4;
    document.querySelector('#c8').focus({ preventScroll: true });
    document.querySelector('#c8').scrollIntoView({ block: 'nearest' });
    return box('#head').bottom - box('#c8').top;
  });
  if (covered > 0.6) say(`a sticky header covers ${covered.toFixed(1)}px of the control that has focus`);

  // print
  await p.emulateMedia({ media: 'print' });
  const print = await p.evaluate(() => ({ cut: document.querySelector('#w').getBoundingClientRect().height < document.querySelector('table').getBoundingClientRect().height - 1, pos: getComputedStyle(document.querySelector('thead')).position, over: getComputedStyle(document.querySelector('#w')).overflowX, row: getComputedStyle(document.querySelector('#r1')).breakInside }));
  if (print.cut) say('a scrolled table prints cut off');
  if (print.over !== 'visible') say('a table wider than the paper is cut by its scroller');
  if (print.row !== 'avoid') say('a row can split across two printed pages');
  if (print.pos !== 'static') say('a sticky header is still pinned in print');
  await p.emulateMedia({ media: 'screen' });
  await load(sticky(''));
  if (await p.evaluate(() => { document.querySelector('#w').scrollTop = 200; return near2(box('#head').top, box('#w').top); function near2(a, b) { return Math.abs(a - b) < 1; } })) say('a header sticks without --sticky-header');

  // skeleton
  const forms = ['text', 'circle', 'block'];
  const SIZES = ['m3-body-small', 'm3-body-medium', 'm3-headline-large'];
  const bones = forms.map((f) => `<span class="m3-skeleton m3-skeleton--${f}" id="k-${f}"></span>`).join('');
  for (const scheme of ['light', 'dark']) {
    await p.emulateMedia({ colorScheme: scheme });
    await load(`<div id="page" style="padding:8px">${bones}</div><div class="m3-card m3-card--filled" id="card" style="padding:8px">${bones.replace(/k-/g, 'q-')}</div>`);
    for (const f of [...forms.map((x) => `k-${x}`), ...forms.map((x) => `q-${x}`)]) {
      const png = await crop(p, `#${f}`);
      const px = (x, y) => [...png.data.subarray((y * png.width + x) * 4, (y * png.width + x) * 4 + 3)];
      const mid = px(png.width >> 1, png.height >> 1);
      const surface = await p.evaluate(([s]) => {
        const ctx = document.createElement('canvas').getContext('2d');
        for (const el of [document.body, document.querySelector(s)]) { ctx.fillStyle = getComputedStyle(el).backgroundColor; ctx.fillRect(0, 0, 1, 1); }
        return [...ctx.getImageData(0, 0, 1, 1).data.subarray(0, 3)];
      }, [f[0] === 'k' ? '#page' : '#card']);
      if (Math.max(...mid.map((v, i) => Math.abs(v - surface[i]))) < 8) say(`a ${f.slice(2)} skeleton does not show on ${f[0] === 'k' ? 'the page' : 'a filled card'} (${scheme}: ${mid} on ${surface})`);
    }
  }
  await p.emulateMedia({ colorScheme: 'light' });
  await load(SIZES.map((s, i) => `<div class="${s}" id="t${i}">Text</div><div class="${s}" id="b${i}" style="display:flow-root"><span class="m3-skeleton m3-skeleton--text"></span></div>`).join('') + `<div id="k" style="inline-size:200px">${bones}<span class="m3-skeleton m3-skeleton--text" id="part" style="--m3-skeleton-width:60%"></span><span class="m3-skeleton m3-skeleton--text" id="over" style="--m3-skeleton-width:300px"></span><div style="display:flex"><span class="m3-skeleton m3-skeleton--circle" id="row"></span><div style="flex:none;inline-size:190px"></div></div></div>`);
  const lines = await p.evaluate((n) => Array.from({ length: n }, (_, i) => [box(`#t${i}`).height, box(`#b${i}`).height]), SIZES.length);
  lines.forEach(([a, b], i) => { if (!near(a, b)) say(`a text skeleton in .${SIZES[i]} takes ${b.toFixed(1)}px where a line of text takes ${a.toFixed(1)}px`); });
  const shape = await p.evaluate(() => {
    const c = box('#k-circle');
    return { round: c.width === c.height && parseFloat(getComputedStyle(document.querySelector('#k-circle')).borderTopLeftRadius) >= c.width / 2, block: box('#k-block').height > box('#k-text').height, full: box('#k-text').width, part: box('#part').width, over: box('#over').width, squashed: box('#row').width < c.width - 0.6, moving: document.getAnimations().length };
  });
  if (!shape.round) say('a circle skeleton is not a circle');
  if (!shape.block) say('a block skeleton is no taller than a line');
  if (!near(shape.full, 200) || !near(shape.part, 120)) say(`--m3-skeleton-width: 100% and 60% of 200px draw ${shape.full}px and ${shape.part}px`);
  if (shape.over > 200.6) say('a skeleton is wider than its container');
  if (shape.squashed) say('a circle skeleton is squashed in a full row');
  if (shape.moving) say('a skeleton moves');

  // forced colours
  await p.emulateMedia({ forcedColors: 'active' });
  await load(`<table class="m3-table"><thead><tr>${ORDERS.map(sort).join('')}</tr></thead><tbody>${row(1)}${row(2)}${row(3, 'aria-selected="true"')}</tbody></table>${bones}`);
  const forced = {};
  for (const o of ORDERS) forced[o] = await crop(p, `#s-${o}`);
  if (same(forced.ascending, forced.descending) || same(forced.ascending, forced.none)) say('forced colours: the sort order does not show');
  const kept = await p.evaluate(() => ({ on: getComputedStyle(document.querySelector('#r3')).outlineStyle, off: getComputedStyle(document.querySelector('#r1')).outlineStyle, bones: ['text', 'circle', 'block'].map((f) => getComputedStyle(document.querySelector(`#k-${f}`)).borderTopWidth) }));
  if (kept.on === 'none' || kept.off !== 'none') say('forced colours: a selected row is not outlined, or every row is');
  if (kept.bones.some((b) => b === '0px')) say('forced colours: a skeleton has no edge');
  await p.close();
}

async function run() {
  const failures = [];
  const only = require.main === module ? process.argv.slice(2) : [];
  const browser = await launch();
  try {
    for (const theme of themes.built().filter((t) => !only.length || only.includes(t.name))) {
      const before = failures.length;
      await check(browser, theme, (msg) => failures.push(`${theme.name}: ${msg}`));
      console.log(`[table] ${theme.name}: ${failures.length === before ? 'ok' : `${failures.length - before} failure(s)`}`);
    }
  } finally {
    await browser.close();
  }
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.log('  ' + x)); process.exit(f.length ? 1 : 0); });
