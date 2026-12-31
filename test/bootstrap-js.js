// Bootstrap's own JavaScript on this library's stylesheet.
//
// The README says an existing bootstrap.bundle.js keeps working. Its plugins
// lean on the stylesheet in ways no static check sees: they read an element's
// transition-duration to decide when an animation is over, measure boxes to
// place menus, and expect their state classes (.show, .collapsing, .fade,
// .carousel-item-start) to show and hide things. So this suite loads the real
// bundle, on every built theme, and uses each plugin as a person would, with
// the mouse and the keyboard.
//
//   works     after each step, what should be on screen is (rendered, opaque,
//             inside the viewport, not covered) and what should be gone is,
//             with nothing left behind (backdrop, scroll lock, .collapsing);
//   finished  when Bootstrap reports the end of a transition (shown, hidden,
//             slid), the element's own animations have finished: one still
//             running is cut short when Bootstrap hides the element.
//
// Stock bootstrap.css runs the same scenarios as the control: when one fails
// there, the mistake is the suite's, and only that is reported. The scenarios
// run in real time, so one that fails is run twice more, and only what it
// shows every time is a finding.
//
//   node test/bootstrap-js.js [theme ...]
const fs = require('fs');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');

// How long to wait for what must happen: long, since other suites share the
// machine. What never happens still fails.
const PATIENCE = 6000;
// Bootstrap counts from the call and the browser from the next frame, a few
// frames later on a loaded machine: less than this left to run is not a cut.
const GRACE = 80;
const VIEWPORT = { width: 1000, height: 700 };

const text = (n) => Array.from({ length: n }, (_, i) => `<p>Paragraph ${i + 1} of a long body.</p>`).join('');
const menu = (extra = '') => `<ul class="dropdown-menu ${extra}"><li><a class="dropdown-item" href="#one">One</a></li><li><a class="dropdown-item" href="#two">Two</a></li><li><a class="dropdown-item disabled" aria-disabled="true">Off</a></li><li><a class="dropdown-item" href="#three">Three</a></li></ul>`;
const dropdown = (wrap, attrs = '', menuClass = '') => `<div class="${wrap}" style="position:absolute;left:400px;top:300px"><button class="btn btn-primary dropdown-toggle" id="t" type="button" data-bs-toggle="dropdown" aria-expanded="false" ${attrs}>Menu</button>${menu(menuClass)}</div>`;
const modal = (id, body, dialogClass = '', attrs = '') => `<div class="modal fade" id="${id}" tabindex="-1" aria-labelledby="${id}-t" aria-hidden="true" ${attrs}><div class="modal-dialog ${dialogClass}"><div class="modal-content"><div class="modal-header"><h1 class="modal-title fs-5" id="${id}-t">Title</h1><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div><div class="modal-body">${body}</div><div class="modal-footer"><button type="button" class="btn btn-primary" id="${id}-ok" data-bs-dismiss="modal">OK</button></div></div></div></div>`;
const opener = (id, plugin = 'modal') => `<button class="btn btn-primary" id="t" type="button" data-bs-toggle="${plugin}" data-bs-target="#${id}">Open</button>`;
const tabs = (kind, fade) => `<div class="nav ${kind}" role="tablist">${['a', 'b', 'c'].map((k, i) => `<button class="nav-link${i ? '' : ' active'}" id="tab-${k}" data-bs-toggle="tab" data-bs-target="#p-${k}" type="button" role="tab" aria-selected="${!i}">${k}</button>`).join('')}</div><div class="tab-content">${['a', 'b', 'c'].map((k, i) => `<div class="tab-pane ${fade ? 'fade' : ''} ${i ? '' : `${fade ? 'show' : ''} active`}" id="p-${k}" role="tabpanel" tabindex="0">Panel ${k}</div>`).join('')}</div>`;
const accordion = `<div class="accordion" id="acc">${['a', 'b'].map((k, i) => `<div class="accordion-item"><h2 class="accordion-header"><button class="accordion-button${i ? ' collapsed' : ''}" id="h-${k}" type="button" data-bs-toggle="collapse" data-bs-target="#c-${k}" aria-expanded="${!i}">${k}</button></h2><div id="c-${k}" class="accordion-collapse collapse${i ? '' : ' show'}" data-bs-parent="#acc"><div class="accordion-body">${text(3)}</div></div></div>`).join('')}</div>`;
const carousel = (fade = '') => `<div id="car" class="carousel slide ${fade}" style="width:600px"><div class="carousel-indicators">${[0, 1, 2].map((i) => `<button type="button" data-bs-target="#car" data-bs-slide-to="${i}" ${i ? '' : 'class="active" aria-current="true"'} aria-label="Slide ${i + 1}"></button>`).join('')}</div><div class="carousel-inner">${[0, 1, 2].map((i) => `<div class="carousel-item${i ? '' : ' active'}" id="s${i}"><div style="height:200px">Slide ${i}</div></div>`).join('')}</div><button class="carousel-control-prev" type="button" data-bs-target="#car" data-bs-slide="prev"><span class="carousel-control-prev-icon"></span></button><button class="carousel-control-next" type="button" data-bs-target="#car" data-bs-slide="next"><span class="carousel-control-next-icon"></span></button></div>`;
const drawer = (side, attrs = '') => `${opener('oc', 'offcanvas')}<div class="offcanvas offcanvas-${side}" tabindex="-1" id="oc" aria-label="Drawer" ${attrs}><div class="offcanvas-header"><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button></div><div class="offcanvas-body">Body</div></div>`;

// Events Bootstrap fires without waiting for the element's own transition: a
// menu's and a tab's at once, a toast's before its fade in (it takes .showing,
// which holds it transparent, off in the same step).
const UNTIMED = /dropdown|bs\.tab$|scrollspy|shown\.bs\.toast/;

// Which side of its trigger a floating box is on.
const SIDES = { top: 'top', bottom: 'bottom', left: 'left', right: 'right' };

// Each scenario: a page, the script that readies it, and what a person does.
// `u` (below) acts and asserts.
const SCENARIOS = [
  { name: 'alert: dismissing fades it out and removes it', html: `<div class="alert alert-warning alert-dismissible fade show" id="a" role="alert">Note<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button></div>`, async go(u) {
    await u.shown('#a');
    await u.during('#a', 'closed.bs.alert', () => u.click('#a .btn-close'));
    await u.absent('#a');
  } },
  { name: 'button: a toggle shows that it is on', html: '<button class="btn btn-outline-primary" id="b" type="button" data-bs-toggle="button">Bold</button>', async go(u) {
    const off = await u.paint('#b');
    await u.click('#b');
    await u.away();
    if ((await u.paint('#b')) === off) u.fail('looks the same pressed and not pressed');
    await u.click('#b');
    await u.away();
    if ((await u.paint('#b')) !== off) u.fail('does not go back to how it looked');
  } },
  { name: 'collapse: opens, closes, and opens again', html: `<button class="btn btn-primary" id="t" type="button" data-bs-toggle="collapse" data-bs-target="#c" aria-expanded="false">More</button><div class="collapse" id="c"><div class="card card-body">${text(3)}</div></div>`, async go(u) {
    await u.gone('#c');
    for (let i = 0; i < 2; i++) {
      await u.during('#c', 'shown.bs.collapse', () => u.click('#t'));
      await u.shown('#c');
      await u.during('#c', 'hidden.bs.collapse', () => u.click('#t'));
      await u.gone('#c');
    }
    await u.absent('.collapsing');
  } },
  { name: 'collapse: the height moves rather than jumping', html: `<button class="btn btn-primary" id="t" type="button" data-bs-toggle="collapse" data-bs-target="#c">More</button><div class="collapse" id="c"><div style="height:200px">Body</div></div>`, async go(u) {
    const seen = await u.sample('#c', 'height', 'shown.bs.collapse', () => u.click('#t'));
    if (!seen.some((h) => h > 5 && h < 195)) u.fail(`no height between closed and open was painted (${seen.length} frames)`);
  } },
  { name: 'accordion: opening one item closes the other', html: accordion, async go(u) {
    await u.shown('#c-a');
    await u.during('#c-b', 'shown.bs.collapse', () => u.click('#h-b'));
    await u.quiet('#c-a');
    await u.shown('#c-b');
    await u.gone('#c-a');
    if ((await u.paint('#h-a')) === (await u.paint('#h-b'))) u.fail('an open header looks like a closed one');
  } },
  ...[
    ['down', 'dropdown', '', '', 'bottom'], ['up', 'dropup', '', '', 'top'], ['end', 'dropend', '', '', 'right'], ['start', 'dropstart', '', '', 'left'],
    ['down, aligned to the end', 'dropdown', '', 'dropdown-menu-end', 'bottom'],
    ['down, aligned to the end from a breakpoint up', 'dropdown', '', 'dropdown-menu-md-end', 'bottom'],
  ].map(([label, wrap, attrs, cls, side]) => ({ name: `dropdown: opens ${label}, and closes on Escape, on a click outside and on a choice`, html: dropdown(wrap, attrs, cls), async go(u) {
    for (const close of [() => u.key('Escape'), () => u.page.mouse.click(20, 680), () => u.click('.dropdown-menu a[href="#one"]')]) {
      await u.gone('.dropdown-menu');
      await u.during('#t', 'shown.bs.dropdown', () => u.click('#t'));
      await u.shown('.dropdown-menu');
      await u.side('.dropdown-menu', '#t', side);
      if (cls) await u.aligned('.dropdown-menu', '#t', 'right');
      else if (side === 'bottom') await u.aligned('.dropdown-menu', '#t', 'left');
      await u.during('#t', 'hidden.bs.dropdown', close);
      await u.quiet('.dropdown-menu');
      await u.gone('.dropdown-menu');
    }
  } })),
  { name: 'dropdown: the arrow keys open it and move through it, past a disabled item', html: dropdown('dropdown'), async go(u) {
    await u.page.focus('#t');
    await u.key('ArrowDown');
    await u.shown('.dropdown-menu');
    for (const want of ['#one', '#two', '#three']) {
      if (want !== '#one') await u.key('ArrowDown');
      await u.focused(`a[href="${want}"]`);
    }
    await u.key('Escape');
    await u.focused('#t');
  } },
  { name: 'dropdown: flips up where there is no room below', html: `<div class="dropdown" style="position:fixed;left:400px;bottom:10px"><button class="btn btn-primary dropdown-toggle" id="t" type="button" data-bs-toggle="dropdown">Menu</button>${menu()}</div>`, async go(u) {
    await u.during('#t', 'shown.bs.dropdown', () => u.click('#t'));
    await u.shown('.dropdown-menu');
    await u.side('.dropdown-menu', '#t', 'top');
  } },
  { name: 'navbar: the toggler opens the collapsed links on a phone, and a menu inside them', width: 400, html: `<nav class="navbar navbar-expand-lg bg-body-tertiary"><div class="container-fluid"><a class="navbar-brand" href="#">Brand</a><button class="navbar-toggler" id="t" type="button" data-bs-toggle="collapse" data-bs-target="#n" aria-label="Menu"><span class="navbar-toggler-icon"></span></button><div class="collapse navbar-collapse" id="n"><ul class="navbar-nav"><li class="nav-item"><a class="nav-link" href="#">Link</a></li><li class="nav-item dropdown"><a class="nav-link dropdown-toggle" id="d" href="#" role="button" data-bs-toggle="dropdown">More</a>${menu()}</li></ul></div></div></nav>`, async go(u) {
    await u.gone('#n');
    await u.during('#n', 'shown.bs.collapse', () => u.click('#t'));
    await u.shown('#n');
    await u.during('#d', 'shown.bs.dropdown', () => u.click('#d'));
    await u.shown('.dropdown-menu');
    await u.during('#n', 'hidden.bs.collapse', () => u.click('#t'));
    await u.gone('#n');
  } },
  { name: 'modal: opens over a backdrop, holds focus, and closes on Escape, the backdrop and its button', html: opener('m') + modal('m', 'Body') + text(40), async go(u) {
    for (const close of [() => u.key('Escape'), () => u.page.mouse.click(10, 690), () => u.click('#m .btn-close')]) {
      await u.gone('#m');
      await u.during('#m', 'shown.bs.modal', () => u.click('#t'), '#m .modal-dialog');
      await u.shown('#m .modal-content');
      await u.covers('.modal-backdrop');
      await u.behind('#t');
      for (let i = 0; i < 4; i++) await u.key('Tab');
      if (!(await u.page.evaluate(() => document.getElementById('m').contains(document.activeElement)))) u.fail('Tab leaves the open dialog');
      await u.during('#m', 'hidden.bs.modal', close, '#m .modal-dialog');
      await u.gone('#m');
      await u.clean();
      await u.focused('#t');
    }
  } },
  { name: 'modal: a static backdrop keeps it open', html: opener('m') + modal('m', 'Body', '', 'data-bs-backdrop="static" data-bs-keyboard="false"'), async go(u) {
    await u.during('#m', 'shown.bs.modal', () => u.click('#t'));
    // Bootstrap says shown on its own timer, a frame or so before the entrance
    // ends, and that end would cut a nudge begun in between: click it at rest.
    await u.page.waitForFunction(() => !document.querySelector('#m .modal-dialog').getAnimations().length);
    const widths = await u.page.evaluate(() => {
      const dialog = document.querySelector('#m .modal-dialog');
      const seen = [dialog.getBoundingClientRect().width];
      window.__nudge = new Promise((done) => {
        const t0 = performance.now();
        const frame = () => { seen.push(dialog.getBoundingClientRect().width); if (performance.now() - t0 < 1500) requestAnimationFrame(frame); else done(seen); };
        requestAnimationFrame(frame);
      });
    }).then(() => u.page.mouse.click(10, 690)).then(() => u.page.evaluate(() => window.__nudge));
    if (Math.max(...widths) < widths[0] + 2) u.fail('does not answer a click on its backdrop');
    if (Math.abs(widths.at(-1) - widths[0]) > 0.5) u.fail(`does not settle back (${widths[0]}px, then ${widths.at(-1)}px)`);
    await u.key('Escape');
    await u.page.waitForTimeout(400);
    await u.shown('#m .modal-content');
  } },
  { name: 'modal: a long body scrolls to its end', html: opener('m') + modal('m', text(60)), async go(u) {
    await u.during('#m', 'shown.bs.modal', () => u.click('#t'));
    await u.page.mouse.move(500, 350);
    await u.page.mouse.wheel(0, 9000);
    await u.page.waitForTimeout(250);
    await u.shown('#m-ok');
  } },
  { name: 'modal: .modal-dialog-scrollable keeps its title and actions on screen', html: opener('m') + modal('m', text(60), 'modal-dialog-scrollable'), async go(u) {
    await u.during('#m', 'shown.bs.modal', () => u.click('#t'));
    await u.shown('#m-t');
    await u.shown('#m-ok');
    if (!(await u.page.evaluate(() => { const b = document.querySelector('#m .modal-body'); return b.scrollHeight > b.clientHeight + 100; }))) u.fail('its body does not scroll');
  } },
  { name: 'modal: one opened from another replaces it', html: opener('m') + modal('m', '<button class="btn btn-primary" id="next" type="button" data-bs-target="#n" data-bs-toggle="modal">Next</button>') + modal('n', 'Second'), async go(u) {
    await u.during('#m', 'shown.bs.modal', () => u.click('#t'));
    await u.during('#n', 'shown.bs.modal', () => u.click('#next'));
    await u.shown('#n .modal-content');
    await u.gone('#m');
    await u.during('#n', 'hidden.bs.modal', () => u.key('Escape'));
    await u.clean();
  } },
  { name: 'modal: a tooltip, popover and menu inside it show above it', html: opener('m') + modal('m', `<button class="btn btn-secondary" id="tip" data-bs-toggle="tooltip" title="Tip">Tip</button> <button class="btn btn-secondary" id="pop" type="button" data-bs-toggle="popover" data-bs-title="T" data-bs-content="Content">Pop</button> <span class="dropdown"><button class="btn btn-secondary dropdown-toggle" id="dd" type="button" data-bs-toggle="dropdown">Menu</button>${menu()}</span>`), async go(u) {
    await u.during('#m', 'shown.bs.modal', () => u.click('#t'));
    await u.during('#tip', 'shown.bs.tooltip', () => u.page.hover('#tip'), '.tooltip');
    await u.shown('.tooltip');
    await u.during('#pop', 'shown.bs.popover', () => u.click('#pop'), '.popover');
    await u.shown('.popover');
    await u.during('#pop', 'hidden.bs.popover', () => u.click('#pop'), '.popover');
    await u.during('#dd', 'shown.bs.dropdown', () => u.click('#dd'));
    await u.shown('.dropdown-menu');
  } },
  ...['start', 'end', 'top', 'bottom'].map((side) => ({ name: `offcanvas: slides in from the ${side} over a backdrop and leaves`, html: drawer(side), async go(u) {
    const edge = { start: 'left', end: 'right' }[side] || side;
    await u.gone('#oc');
    for (const close of [() => u.key('Escape'), () => u.click('#oc .btn-close')]) {
      await u.during('#oc', 'shown.bs.offcanvas', () => u.click('#t'));
      await u.shown('#oc');
      await u.covers('.offcanvas-backdrop');
      await u.atEdge('#oc', edge);
      await u.during('#oc', 'hidden.bs.offcanvas', close);
      await u.gone('#oc');
      await u.clean();
    }
  } })),
  ...Object.keys(SIDES).flatMap((side) => ['tooltip', 'popover'].map((plugin) => ({ name: `${plugin}: shows on the ${side} of its trigger and leaves`, html: `<button class="btn btn-secondary" id="t" type="button" style="position:absolute;left:450px;top:320px" data-bs-toggle="${plugin}" data-bs-placement="${side}" ${plugin === 'tooltip' ? 'title="A tip"' : 'data-bs-title="Title" data-bs-content="Some content."'}>Info</button>`, async go(u) {
    const [show, hide] = plugin === 'tooltip' ? [() => u.page.hover('#t'), () => u.away()] : [() => u.click('#t'), () => u.click('#t')];
    await u.during('#t', `shown.bs.${plugin}`, show, `.${plugin}`);
    await u.shown(`.${plugin}`);
    await u.side(`.${plugin}`, '#t', side);
    await u.during('#t', `hidden.bs.${plugin}`, hide, `.${plugin}`);
    await u.absent(`.${plugin}`);
  } }))),
  { name: 'tooltip: keyboard focus shows it, and long HTML content wraps', html: `<button class="btn btn-secondary" id="t" type="button" style="position:absolute;left:450px;top:320px" data-bs-toggle="tooltip" data-bs-html="true" title="<b>Bold</b> and a sentence long enough that it has to take more than one line of the tooltip">Info</button>`, async go(u) {
    await u.during('#t', 'shown.bs.tooltip', () => u.key('Tab'), '.tooltip');
    await u.shown('.tooltip');
    const { width, height } = await u.box('.tooltip');
    if (width > 400 || height < 30) u.fail(`the text does not wrap (${Math.round(width)}x${Math.round(height)})`);
  } },
  ...[['nav-tabs', true], ['nav-pills', false], ['nav-underline', true]].map(([kind, fade]) => ({ name: `tabs: .${kind} switches panels by click and by arrow key`, html: tabs(kind, fade), async go(u) {
    await u.shown('#p-a');
    const on = await u.paint('#tab-a');
    await u.during('#tab-b', 'shown.bs.tab', () => u.click('#tab-b'));
    await u.panel('#p-b');
    await u.gone('#p-a');
    await u.leave();
    if ((await u.paint('#tab-a')) === on) u.fail('the tab left behind still looks selected');
    await u.during('#tab-c', 'shown.bs.tab', () => u.key('ArrowRight'));
    await u.panel('#p-c');
    await u.gone('#p-b');
    await u.focused('#tab-c');
  } })),
  { name: 'tabs: a list group switches panels', html: tabs('list-group', true).replace(/nav list-group/, 'list-group').replace(/nav-link/g, 'list-group-item list-group-item-action'), async go(u) {
    await u.during('#tab-b', 'shown.bs.tab', () => u.click('#tab-b'));
    await u.panel('#p-b');
    await u.gone('#p-a');
  } },
  { name: 'toast: shows, closes on its button, and hides itself after its delay', html: `<div class="toast-container position-fixed bottom-0 end-0 p-3"><div class="toast" id="to" role="status" data-bs-delay="600"><div class="toast-header"><strong class="me-auto">App</strong><button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button></div><div class="toast-body">Saved.</div></div></div>`, async go(u) {
    await u.gone('#to');
    await u.during('#to', 'shown.bs.toast', () => u.call('Toast', '#to', 'show', { autohide: false }));
    await u.shown('#to');
    await u.during('#to', 'hidden.bs.toast', () => u.click('#to .btn-close'));
    await u.gone('#to');
    await u.dispose('Toast', '#to');
    await u.leave(); // the pointer on a toast holds it open
    await u.during('#to', 'shown.bs.toast', () => u.call('Toast', '#to', 'show', { autohide: true }));
    await u.during('#to', 'hidden.bs.toast', () => {}, null, 600);
    await u.gone('#to');
  } },
  ...['', 'carousel-fade'].map((fade) => ({ name: `carousel${fade ? ' (fading)' : ''}: next, previous and an indicator each show one slide`, html: carousel(fade), async go(u) {
    let at = 0;
    for (const [control, to] of [['.carousel-control-next', 1], ['.carousel-control-prev', 0], ['[data-bs-slide-to="2"]', 2]]) {
      await u.during('#car', 'slid.bs.carousel', () => u.click(`#car ${control}`), `#s${to}`);
      await u.quiet(`#s${at}`);
      await u.shown(`#s${to}`);
      await u.gone(`#s${at}`);
      await u.absent('.carousel-item-start, .carousel-item-end, .carousel-item-next, .carousel-item-prev');
      at = to;
    }
  } })),
  { name: 'scrollspy: the link of the section in view is the marked one', html: `<ul class="nav nav-pills" id="nav">${[1, 2, 3].map((i) => `<li class="nav-item"><a class="nav-link" id="l${i}" href="#sec${i}">${i}</a></li>`).join('')}</ul><div data-bs-spy="scroll" data-bs-target="#nav" id="spy" tabindex="0" style="height:200px;overflow:auto;position:relative">${[1, 2, 3].map((i) => `<div id="sec${i}" style="height:300px">Section ${i}</div>`).join('')}</div>`, async go(u) {
    const plain = await u.paint('#l3');
    await u.during('#spy', 'activate.bs.scrollspy', () => u.page.evaluate(() => { const s = document.getElementById('spy'); s.scrollTop = s.scrollHeight; }), '#l3');
    await u.page.waitForFunction(() => document.getElementById('l3').classList.contains('active'), null, { timeout: PATIENCE });
    await u.quiet('#nav');
    if ((await u.paint('#l3')) === plain) u.fail('the marked link looks like the others');
  } },
];

// What a person on the page can do and see. `fail` collects findings.
function user(page, findings) {
  const at = (sel) => page.locator(sel).first();
  const fail = (why) => findings.push(why);
  // Runs in the page: is this on screen? '' when it is, else what is wrong.
  // Its opacity is every ancestor's too, and the point at its centre must
  // be its own (nothing drawn over it).
  const look = (el) => {
    if (!el) return 'is not in the page';
    if (!el.checkVisibility({ visibilityProperty: true })) return 'is not rendered';
    let o = 1;
    for (let n = el; n; n = n.parentElement) o *= +getComputedStyle(n).opacity;
    if (o < 0.85 && !el.closest('.disabled, :disabled')) return `is at ${Math.round(o * 100)}% opacity`;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return `is ${Math.round(r.width)}x${Math.round(r.height)}`;
    if (r.left < -1 || r.right > innerWidth + 1) return `runs off the side of the screen (${Math.round(r.left)}..${Math.round(r.right)} of ${innerWidth})`;
    const y = (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2;
    if (r.bottom <= 0 || r.top >= innerHeight) return 'is off the screen';
    // A tooltip takes no pointer; ask what is drawn there all the same.
    const inert = getComputedStyle(el).pointerEvents === 'none';
    if (inert) el.style.setProperty('pointer-events', 'auto', 'important');
    const hit = document.elementFromPoint((r.left + r.right) / 2, y);
    if (inert) el.style.removeProperty('pointer-events');
    if (!hit || !(el.contains(hit) || hit.contains(el))) return `is covered by <${hit ? hit.className || hit.tagName : 'nothing'}>`;
    return '';
  };
  const u = {
    page, fail,
    click: (sel) => page.click(sel, { timeout: PATIENCE }),
    key: (k) => page.keyboard.press(k),
    leave: async () => { await page.mouse.move(2, VIEWPORT.height - 2); await u.quiet('body'); },
    away: async () => { await page.evaluate(() => document.activeElement.blur()); await u.leave(); },
    box: (sel) => at(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; }),
    async shown(sel) {
      await u.quiet(sel);
      const why = await page.evaluate(`(${look})(document.querySelector(${JSON.stringify(sel)}))`);
      if (why) fail(`${sel} should be on screen and ${why}`);
    },
    // The next tab panel comes in once the last has faded out.
    async panel(sel) {
      try {
        await page.waitForFunction((s) => document.querySelector(s).matches('.active:not(.fade), .active.show'), sel, { timeout: PATIENCE });
      } catch { fail(`${sel} was not switched to within ${PATIENCE}ms`); }
      await u.shown(sel);
    },
    async gone(sel) {
      await u.quiet(sel);
      const why = await page.evaluate(`(${look})(document.querySelector(${JSON.stringify(sel)}))`);
      if (!why) fail(`${sel} should be hidden and is on screen`);
    },
    async absent(sel) {
      const n = await page.locator(sel).count();
      if (n) fail(`${sel} is left in the page (${n})`);
    },
    async clean() {
      await u.absent('.modal-backdrop, .offcanvas-backdrop');
      if (await page.evaluate(() => document.body.style.overflow === 'hidden' || document.body.classList.contains('modal-open'))) fail('the page is still locked against scrolling');
    },
    async covers(sel) {
      const ok = await page.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; const r = el.getBoundingClientRect(); const c = getComputedStyle(el); return r.left <= 0 && r.top <= 0 && r.right >= document.documentElement.clientWidth && r.bottom >= innerHeight && +c.opacity > 0 && c.backgroundColor !== 'rgba(0, 0, 0, 0)'; }, sel);
      if (!ok) fail(`${sel} does not dim the whole screen`);
    },
    // What is behind an open dialog cannot be reached with the pointer.
    async behind(sel) {
      const reach = await at(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
      if (reach) fail(`${sel} can still be clicked behind the open dialog`);
    },
    async focused(sel) {
      try {
        await page.waitForFunction((s) => document.activeElement && document.activeElement.matches(s), sel, { timeout: PATIENCE });
      } catch {
        fail(`focus should be on ${sel} and is on ${await page.evaluate(() => { const a = document.activeElement; return `<${a.tagName.toLowerCase()}${a.id ? `#${a.id}` : ''}>`; })}`);
      }
    },
    async side(sel, trigger, side) {
      const [a, t] = [await u.box(sel), await u.box(trigger)];
      const ok = { top: a.bottom <= t.top + 1, bottom: a.top >= t.bottom - 1, left: a.right <= t.left + 1, right: a.left >= t.right - 1 }[side];
      if (!ok) fail(`${sel} should be on the ${side} of its trigger (it is at ${Math.round(a.left)},${Math.round(a.top)} ${Math.round(a.width)}x${Math.round(a.height)}, the trigger at ${Math.round(t.left)},${Math.round(t.top)} ${Math.round(t.width)}x${Math.round(t.height)})`);
    },
    async aligned(sel, trigger, edge) {
      const [a, t] = [await u.box(sel), await u.box(trigger)];
      if (Math.abs(a[edge] - t[edge]) > 2) fail(`${sel} should line up with the ${edge} of its trigger and is ${Math.round(a[edge] - t[edge])}px off`);
    },
    // Against its edge of the screen; a theme may float it a little way in.
    async atEdge(sel, edge) {
      const a = await u.box(sel);
      const gap = { left: a.left, top: a.top, right: VIEWPORT.width - a.right, bottom: VIEWPORT.height - a.bottom };
      const near = Object.entries(gap).sort((x, y) => x[1] - y[1]);
      if (gap[edge] > 24 || gap[edge] > near[0][1] + 1) fail(`${sel} is ${Math.round(gap[edge])}px from the ${edge} edge`);
    },
    // Everything that says "selected": colours, borders, shadow, weight, the
    // pseudo-elements that draw an indicator.
    paint: (sel) => at(sel).evaluate((el) => [null, '::before', '::after'].map((p) => { const c = getComputedStyle(el, p); return [c.color, c.backgroundColor, c.backgroundImage, c.borderColor, c.borderBottomColor, c.borderBottomWidth, c.boxShadow, c.fontWeight, c.opacity, p && c.content, p && c.transform, p && c.rotate].join('|'); }).join('||')),
    // Waits for the subtree's transitions (not endless animations) to end.
    async quiet(sel) {
      // A change made just now starts its transition in the next frame.
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      try {
        await page.waitForFunction((s) => { const el = document.querySelector(s); return !el || !el.getAnimations({ subtree: true }).some((a) => a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity); }, sel, { timeout: PATIENCE });
      } catch { fail(`${sel} is still animating after ${PATIENCE}ms`); }
    },
    // Acts, waits for Bootstrap's event, and asks whether what it was waiting
    // for (`animated`, else the event's element) has really finished.
    async during(sel, event, act, animated, after = 0) {
      await page.evaluate(({ sel, event, animated }) => {
        window.__done = new Promise((resolve) => {
          document.querySelector(sel).addEventListener(event, () => {
            const el = document.querySelector(animated || sel); // gone already: nothing was cut
            const left = !el ? [] : el.getAnimations().filter((a) => a.playState === 'running').map((a) => {
              const { endTime } = a.effect.getComputedTiming();
              return { what: a.transitionProperty || a.animationName, ms: endTime - a.currentTime };
            });
            resolve(left.filter((a) => a.ms !== Infinity));
          }, { once: true });
        });
      }, { sel, event, animated });
      await act();
      const left = await page.evaluate((ms) => Promise.race([window.__done, new Promise((r) => setTimeout(() => r(null), ms))]), PATIENCE + after);
      if (!left) return fail(`${event} did not fire within ${PATIENCE + after}ms`);
      const cut = left.filter((a) => a.ms > GRACE);
      if (cut.length && !UNTIMED.test(event)) fail(`${event} fired with ${cut.map((a) => `${a.what} ${Math.round(a.ms)}ms`).join(', ')} still to run on ${animated || sel}`);
    },
    async sample(sel, prop, event, act) {
      await page.evaluate(({ sel, prop, event }) => {
        const el = document.querySelector(sel);
        window.__seen = [];
        let on = true;
        const tick = () => { if (el.classList.contains('collapsing')) window.__seen.push(parseFloat(getComputedStyle(el)[prop])); if (on) requestAnimationFrame(tick); };
        tick();
        window.__done = new Promise((r) => el.addEventListener(event, () => { on = false; r(true); }, { once: true }));
      }, { sel, prop, event });
      await act();
      const ok = await page.evaluate((ms) => Promise.race([window.__done, new Promise((r) => setTimeout(() => r(false), ms))]), PATIENCE);
      if (!ok) fail(`${event} did not fire within ${PATIENCE}ms`);
      return page.evaluate(() => window.__seen);
    },
    call: (plugin, sel, method, config) => page.evaluate(({ plugin, sel, method, config }) => { window.bootstrap[plugin].getOrCreateInstance(document.querySelector(sel), config)[method](); }, { plugin, sel, method, config }),
    dispose: (plugin, sel) => page.evaluate(({ plugin, sel }) => window.bootstrap[plugin].getInstance(document.querySelector(sel)).dispose(), { plugin, sel }),
  };
  return u;
}

// Known differences, each with its reason (a fragment of the scenario, a
// pattern of the finding), in every theme. One that no theme shows any more
// fails, so the list cannot outlive its reasons.
const KNOWN = [];

const PAGE = (html) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/theme.css"></head><body>${html}
<script src="/bootstrap.js"></script><script>
for (const el of document.querySelectorAll('[data-bs-toggle="tooltip"]')) new bootstrap.Tooltip(el);
for (const el of document.querySelectorAll('[data-bs-toggle="popover"]')) new bootstrap.Popover(el);
</script></body></html>`;

async function check(browser, name, css, bundle, used) {
  const memory = { '/theme.css': css, '/bootstrap.js': bundle };
  SCENARIOS.forEach((s, i) => { memory[`/${i}.html`] = PAGE(s.html); });
  const server = await serve(themes.ROOT, memory);
  const failures = [];
  try {
    const attempt = async (i, s) => {
      const page = await browser.newPage({ viewport: { ...VIEWPORT, width: s.width || VIEWPORT.width }, reducedMotion: 'no-preference' });
      const findings = [];
      page.on('pageerror', (e) => findings.push(`the page threw ${e.message}`));
      try {
        await page.goto(`http://127.0.0.1:${server.port}/${i}.html`);
        await s.go(user(page, findings));
      } catch (e) {
        findings.push(e.message.split('\n')[0]);
      } finally {
        await page.close();
      }
      return new Set(findings);
    };
    for (const [i, s] of SCENARIOS.entries()) {
      let findings = [...(await attempt(i, s))];
      const known = (f) => KNOWN.some((k) => s.name.includes(k.scenario) && k.finding.test(f) && used && used.add(k));
      findings = findings.filter((f) => !known(f));
      // Numbers (pixels, ms) vary between runs of the same fault.
      const kind = (f) => f.replace(/[\d.]+/g, '#');
      for (let again = 0; findings.length && again < 2; again++) {
        const next = new Set([...(await attempt(i, s))].map(kind));
        findings = findings.filter((f) => next.has(kind(f)));
      }
      failures.push(...findings.map((f) => `${name}: ${s.name}: ${f}`));
    }
  } finally {
    server.close();
  }
  return failures;
}

async function run(names = []) {
  const bundle = fs.readFileSync(require.resolve('bootstrap/dist/js/bootstrap.bundle.js'), 'utf8');
  const list = themes.built('bootstrap').filter((t) => !names.length || names.includes(t.name));
  const browser = await launch();
  try {
    const used = new Set();
    const stock = fs.readFileSync(require.resolve('bootstrap/dist/css/bootstrap.css'), 'utf8');
    const [control, ...found] = await Promise.all([
      check(browser, 'stock bootstrap.css (the control)', stock, bundle),
      ...list.map((t) => check(browser, t.name, themes.css(t), bundle, used)),
    ]);
    if (control.length) return control;
    const failures = found.flat();
    for (const k of KNOWN) if (!used.has(k)) failures.push(`KNOWN in test/bootstrap-js.js lists "${k.scenario}" ${k.finding}, which no theme shows any more: remove it`);
    if (!failures.length) console.log(`[bootstrap-js] bootstrap.bundle.js on ${list.length} themes: ${SCENARIOS.length} scenarios work, end when they say they do and leave nothing behind`);
    return failures;
  } finally {
    await browser.close();
  }
}

module.exports = { run };
if (require.main === module) {
  run(process.argv.slice(2)).then((f) => { f.forEach((x) => console.log(`  ${x}`)); process.exit(f.length ? 1 : 0); })
    .catch((e) => { console.error(e); process.exit(1); });
}
