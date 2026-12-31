// Per-component specimens for test/components.js: the markup of each catalog
// component, cut out of the one-of-everything fixture (test/fixtures/
// sink.html) and the catalog demo (demo/catalog.html), so that a build of
// that component alone can be painted against the full build.
//
// Which component draws an element is decided by its classes, never by its
// place on the page. Each class names a group of components, any one of
// which draws it:
//
//   OWN        the class blocks each library component draws: a class is
//              <prefix>-<block>, or <prefix>-<block>__* or --* (BEM). A
//              block can belong to more than one component (.m3-btn-check,
//              the hidden input of a toggle, comes with button, icon-button
//              and button-group).
//   bootstrap  (with the Bootstrap layer only) Bootstrap 5.3's classes, each
//              with the components whose selection emits its re-skin: the
//              "Emits with" table in docs/theming.md, "The Bootstrap layer".
//              Classes that emit whatever the selection (.btn-close, alerts,
//              .fade, the grid, the utilities) belong to no component.
//
// A component's specimens are its roots: each element it draws that no
// ancestor of which it draws, with its subtree, wrapped in its ancestors up
// to the nearest one any component draws (so contrast tiers, surfaces
// and fixed-width boxes keep their context). Specimens that differ only in
// text, ids and labels count once.
//
// In a specimen, the component and its dependencies (src/_catalog.scss) are
// "in". An element with a class none of whose components is in is:
//
//   held       when each such class belongs to content the component (or a
//              dependency) can hold -- HOLDS below: a badge on an icon
//              button, the button a tooltip is anchored to -- or to a
//              component the specimen sits inside (a toolbar's option input
//              in the menu it opens). Held content is not a dependency: it
//              is cut out of the specimen, subtree and all, before either
//              build paints it. An element that is in AND held (an icon
//              button that is also a toolbar's swatch, a .btn that is also
//              a dropdown's toggle) is a composition, and the specimen is
//              left out;
//   a part     otherwise. It stays and must paint as in the full build: if
//              it does not, the component draws one of its parts with a
//              component the catalog does not pull in -- a missing
//              dependency.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');

const OWN = {
  'button': ['btn', 'btn-check', 'btn-group'],
  'icon-button': ['icon-btn', 'btn-check'],
  'fab': ['fab'],
  'segmented-button': ['segmented'],
  'badge': ['badge', 'badge-anchor'],
  'progress': ['progress', 'progress-circle', 'spinner'],
  'snackbar': ['snackbar'],
  'tooltip': ['tooltip', 'tooltip-anchor'],
  'card': ['card'],
  'carousel': ['carousel'],
  'dialog': ['dialog'],
  'divider': ['divider'],
  'list': ['list', 'list-item'],
  'sheet': ['sheet'],
  'navigation-bar': ['nav-bar'],
  'navigation-drawer': ['drawer'],
  'navigation-rail': ['rail'],
  'tabs': ['tabs'],
  'top-app-bar': ['top-app-bar'],
  'bottom-app-bar': ['bottom-app-bar'],
  'checkbox': ['checkbox'],
  'radio': ['radio'],
  'switch': ['switch'],
  'chip': ['chip'],
  'menu': ['menu'],
  'slider': ['slider', 'slider-field'],
  'datetime': ['datetime'],
  'text-field': ['field'],
  'search': ['search'],
  'select': ['select'],
  'toolbar': ['toolbar'],
  'button-group': ['button-group', 'btn-check'],
  'split-button': ['split-button'],
  'fab-menu': ['fab-menu'],
  'loading-indicator': ['loading-indicator'],
  'date-picker': ['date-picker'],
  'time-picker': ['time-picker'],
  'color-palette': ['color-palette'],
  'layout': ['pane-layout', 'pane', 'adaptive-layout', 'adaptive-nav', ...['compact', 'medium', 'expanded', 'large', 'extra-large'].flatMap((s) => [`hide-${s}`, `only-${s}`])],
  'icon': ['icon'],
  'disclosure': ['disclosure'],
  'alert': ['alert'],
  'breadcrumb': ['breadcrumb'],
  'pagination': ['pagination'],
  'chart': ['chart', 'chart-palette'],
  'table': ['table', 'table-scroll'],
  'skeleton': ['skeleton'],
};

// Content a component can hold that is not one of its parts (see the
// header). Each entry is a decision, made where the component's documented
// markup works without the held component: the consumer who puts one there
// selects it too. Entries marked (Bootstrap) come from the Bootstrap layer's
// markup and matter only with it.
const HOLDS = {
  // An anchor wraps whatever it badges or explains.
  'badge': ['icon-button'],
  'tooltip': ['button', 'icon-button'],
  'tabs': ['badge'],
  // Body and action slots.
  'card': ['button'],
  'dialog': ['date-picker'],
  // Its actions: buttons of any kind, or none.
  'alert': ['button'],
  'sheet': ['button'],
  // Trailing actions; (Bootstrap) a navbar's .offcanvas and its search form
  // (.form-control beside a .btn, the navbar docs' colour-scheme markup).
  'top-app-bar': ['button', 'select', 'sheet', 'text-field'],
  // An item takes leading content; a divider between groups is the divider
  // component (the menu itself only spaces a bare <hr>); (Bootstrap) a
  // dropdown opens from a .btn it does not draw.
  'menu': ['icon', 'divider', 'button'],
  'navigation-drawer': ['divider'],
  // Leading and trailing slots take an icon, an avatar, a control.
  'list': ['icon', 'switch'],
  // A cell holds what the data is: a checkbox that selects its row, a
  // skeleton while the row loads.
  'table': ['checkbox', 'skeleton'],
  // The trailing slot takes a bare icon (a dependency) or an icon button; a
  // field can frame a select; (Bootstrap) an .input-group or .form-floating
  // holds a .form-control or a .form-select, and can hold a .btn.
  'text-field': ['icon-button', 'select', 'button'],
  'select': ['text-field', 'button'],
  // The suggestion panel's content.
  'search': ['list'],
  // Controls a bar carries beside its own: a FAB (floating bar), a split
  // button, a color palette behind a swatch; (Bootstrap) a .btn-group, and a
  // .form-select, which takes the bar's compact look with the toolbar but
  // is drawn by select.
  'toolbar': ['fab', 'split-button', 'color-palette', 'button-group', 'select'],
  // A toolbar's split control: its action half is an icon button.
  'split-button': ['icon-button'],
  // (Bootstrap) a .btn that is also a .dropdown-toggle: the caret is the
  // dropdown's (menu).
  'button': ['menu'],
  // (Bootstrap) a .btn-group can hold a split dropdown and its menu.
  'button-group': ['split-button', 'menu'],
};

// The Bootstrap classes each component's selection emits (docs/theming.md,
// "The Bootstrap layer"), as a function the page runs. It returns one group
// per class: the components any one of which emits that class's re-skin
// (.btn-group emits with button-group or split-button). Kept in step with
// the @if selection.on(...) gates in src/compat/bootstrap/.
function bootstrapOwners(el, prefix) {
  const out = [];
  const add = (...names) => out.push(names);
  const formCheckKind = (wrapper) => {
    const input = wrapper.querySelector('.form-check-input');
    if (wrapper.classList.contains('form-switch')) return ['switch'];
    if (input && input.type === 'radio') return ['radio'];
    return ['checkbox', 'switch'];
  };
  for (const c of el.classList) {
    if (/^btn(-(primary|secondary|success|danger|warning|info|light|dark|link|sm|lg|check)|-outline-\w+)?$/.test(c)) add('button');
    if (/^(btn-group|btn-group-vertical|btn-group-sm|btn-group-lg|btn-toolbar)$/.test(c)) add('button-group', 'split-button');
    if (c === 'dropdown-toggle-split') add('split-button');
    if (c === 'badge') add('badge');
    if (/^card(-|$)/.test(c)) add('card');
    if (/^list-group(-|$)/.test(c)) add('list');
    if (/^(dropdown|dropup|dropend|dropstart)(-|$)/.test(c) && c !== 'dropdown-toggle-split') add('menu');
    // A navbar's .navbar-nav is a .nav of .nav-links.
    if (/^(nav|nav-link|nav-item)$/.test(c)) add(...(el.closest('.navbar') ? ['tabs', 'top-app-bar'] : ['tabs']));
    if (/^(nav-tabs|nav-pills|nav-underline|nav-fill|nav-justified|tab-content|tab-pane)$/.test(c)) add('tabs');
    if (/^navbar(-|$)/.test(c)) add('top-app-bar');
    if (/^modal(-|$)/.test(c)) add('dialog');
    if (/^offcanvas(-|$)/.test(c)) add('sheet');
    if (/^(tooltip|popover|bs-tooltip|bs-popover)(-|$)/.test(c)) add('tooltip');
    if (/^(progress|spinner-border|spinner-grow)(-|$)/.test(c)) add('progress');
    if (/^toast(-|$)/.test(c)) add('snackbar');
    if (/^form-control(-|$)/.test(c)) add('text-field');
    if (/^form-select(-|$)/.test(c)) {
      add('select');
      // A dense toolbar's compact look for it emits with the toolbar.
      if (el.closest(`.${prefix}-toolbar--dense`)) add('toolbar');
    }
    if (/^(input-group|form-floating)(-|$)/.test(c)) add('text-field', 'select');
    if (c === 'form-range') add('slider');
    if (/^carousel(-|$)/.test(c)) add('carousel');
    if (c === 'form-check-input') add(...(el.type === 'radio' ? ['radio'] : el.closest('.form-switch') ? ['switch'] : ['checkbox', 'switch']));
    if (/^(form-check|form-check-inline|form-check-reverse|form-switch)$/.test(c)) add(...formCheckKind(el));
    if (c === 'form-check-label') add(...formCheckKind(el.closest('.form-check') || el));
  }
  return out;
}

// Runs in the page: per mode (core, compat) and component, the specimens'
// HTML; the parts drawn by components outside the selection that stayed in
// (foreign); and how many specimens were compositions (composed).
function extractInPage({ OWN, HOLDS, deps, prefix, bootstrapOwners }) {
  // eslint-disable-next-line no-new-func
  const bsOwners = new Function(`return (${bootstrapOwners})`)();
  const blocks = Object.entries(OWN).flatMap(([name, list]) => list.map((b) => [name, b]));
  const libOwners = (el) => {
    const out = [];
    for (const c of el.classList) {
      if (!c.startsWith(`${prefix}-`)) continue;
      const n = c.slice(prefix.length + 1);
      const group = blocks.filter(([, b]) => n === b || n.startsWith(`${b}__`) || n.startsWith(`${b}--`)).map(([name]) => name);
      if (group.length) out.push([...new Set(group)]);
    }
    return out;
  };
  const result = {};
  const used = new Set();
  const foreign = {};
  const composed = {};
  for (const mode of ['core', 'compat']) {
    const owners = new Map();
    for (const el of document.body.querySelectorAll('*')) {
      owners.set(el, mode === 'compat' ? [...libOwners(el), ...bsOwners(el, prefix)] : libOwners(el));
    }
    const ownedBy = (el, name) => (owners.get(el) || []).some((g) => g.includes(name));
    result[mode] = {};
    foreign[mode] = {};
    composed[mode] = {};
    for (const name of Object.keys(OWN)) {
      const kept = {};
      let skipped = 0;
      const allowed = new Set(deps[name]);
      const specimens = [];
      const shapes = new Set();
      for (const el of document.body.querySelectorAll('*')) {
        if (!ownedBy(el, name)) continue;
        let inside = false;
        for (let a = el.parentElement; a; a = a.parentElement) if (ownedBy(a, name)) { inside = true; break; }
        if (inside) continue;
        // Components the root sits inside: their parts placed in this
        // component (a toolbar's option inputs in a menu it opens) are the
        // enclosing component's, not this one's.
        const around = new Set();
        for (let a = el.parentElement; a; a = a.parentElement) for (const g of owners.get(a) || []) g.forEach((n) => around.add(n));
        // The subtree, with held content cut out. What an element may hold
        // is decided by its holders: the components (this one and its
        // dependencies) that draw it or one of its ancestors in the
        // specimen. An element drawn by this component (or a dependency)
        // and also by a held or enclosing one is a composition -- an icon
        // button that is also a toolbar's swatch, a .btn that is also a
        // dropdown's toggle -- and is cut out too, or, if it is the root,
        // the specimen is skipped.
        const clone = el.cloneNode(true);
        const src = [el, ...el.querySelectorAll('*')];
        const dst = [clone, ...clone.querySelectorAll('*')];
        const holders = new Map([[el.parentElement, []]]);
        const cut = new Set();
        let composition = false;
        for (let i = 0; i < src.length; i++) {
          if (cut.has(src[i].parentElement)) { cut.add(src[i]); continue; }
          // Each class is drawn when any one of its group is built.
          const groups = owners.get(src[i]);
          const own = groups.flat().filter((n) => allowed.has(n));
          const inherited = holders.get(src[i].parentElement) || [];
          holders.set(src[i], own.length ? [...new Set([...own, ...inherited])] : inherited);
          const missing = groups.filter((g) => !g.some((n) => allowed.has(n)));
          if (!missing.length) continue;
          const mine = own.length ? holders.get(src[i]) : inherited;
          const heldBy = (n) => mine.filter((h) => (HOLDS[h] || []).includes(n));
          const aside = (n) => heldBy(n).length > 0 || around.has(n);
          const excused = missing.every((g) => g.some(aside));
          if (excused) for (const g of missing) for (const n of g) for (const h of heldBy(n)) used.add(`${h}>${n}`);
          if (excused && i === 0) {
            composition = true;
            break;
          } else if (excused) {
            cut.add(src[i]);
            dst[i].remove();
          } else {
            for (const g of missing) if (!g.some(aside)) kept[g.join('|')] = (kept[g.join('|')] || 0) + 1;
          }
        }
        if (composition) { skipped++; continue; }
        // The context: ancestors up to the nearest drawn element.
        let html = clone.outerHTML;
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          if (owners.get(a).length) break;
          if (a.tagName === 'SECTION' || a.tagName === 'MAIN' || a.id === 'sink') continue;
          const shell = a.cloneNode(false);
          shell.removeAttribute('id');
          shell.innerHTML = '<!--X-->';
          html = shell.outerHTML.replace('<!--X-->', html);
        }
        // One specimen per structure: the same markup with other text,
        // ids or labels proves nothing new.
        const shape = html.replace(/>[^<]+</g, '>x<').replace(/\s(id|for|name|aria-label|aria-labelledby|aria-describedby|href|title|alt|placeholder)="[^"]*"/g, ' $1');
        if (!shapes.has(shape)) {
          shapes.add(shape);
          specimens.push(html);
        }
      }
      result[mode][name] = specimens;
      foreign[mode][name] = kept;
      composed[mode][name] = skipped;
    }
  }
  return { specimens: result, foreign, composed, used: [...used] };
}

// The fixtures, parsed by Chromium with scripts off. Returns specimens in
// Material's vocabulary (.m3-*): themes.adapt() rewrites them per theme.
async function extract(browser, { deps }) {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const out = { core: {}, compat: {}, foreign: { core: {}, compat: {} }, composed: { core: {}, compat: {} }, used: new Set(), sources: [] };
  try {
    for (const file of ['test/fixtures/sink.html', 'demo/catalog.html']) {
      const page = await context.newPage();
      await page.route('**://**', (r) => r.abort());
      await page.setContent(fs.readFileSync(path.join(ROOT, file), 'utf8'), { waitUntil: 'domcontentloaded' });
      const got = await page.evaluate(extractInPage, { OWN, HOLDS, deps, prefix: 'm3', bootstrapOwners: bootstrapOwners.toString() });
      await page.close();
      for (const mode of ['core', 'compat']) {
        for (const [name, list] of Object.entries(got.specimens[mode])) (out[mode][name] = out[mode][name] || []).push(...list);
        for (const [name, n] of Object.entries(got.composed[mode])) out.composed[mode][name] = (out.composed[mode][name] || 0) + n;
        for (const [name, kept] of Object.entries(got.foreign[mode])) {
          const into = (out.foreign[mode][name] = out.foreign[mode][name] || {});
          for (const [n, count] of Object.entries(kept)) (into[n] = into[n] || {})[file] = count;
        }
      }
      got.used.forEach((u) => out.used.add(u));
      out.sources.push(file);
    }
  } finally {
    await context.close();
  }
  return out;
}

module.exports = { OWN, HOLDS, bootstrapOwners, extract };
