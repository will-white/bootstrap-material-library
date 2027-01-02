// Component selection ($components, src/_catalog.scss): building only some
// components. For every built theme:
//
//   default      the build with no $components, through the build's
//                optimizer (scripts/build.js finish()), is byte-identical
//                to its file in dist/, with the Bootstrap layer and without;
//   button only  ($components: ("button")) is much smaller than the full
//                build, carries the button's classes (and Bootstrap's .btn)
//                but no unrelated component's, opens with the same @layer
//                statement, and paints a page of buttons with the same
//                computed styles as the full build, in light and dark;
//   each alone   every catalog component builds on its own (with what it
//                depends on) without a Sass error, keeps the @layer
//                statement, and reads no custom property without a fallback
//                that the build does not declare (test/static.js deadVars).
//                Core builds in every theme, the strictest case (no --bs-*
//                declarations); with the Bootstrap layer in COMPAT_THEMES;
//   paints alone every component's own markup (its specimens, cut out of
//                test/fixtures/sink.html and demo/catalog.html by
//                test/lib/specimens.js) computes the same styles, ::before
//                and ::after included, in light and dark, under the build of
//                that component alone as under the full build: the core
//                build in every theme, and the
//                build with the Bootstrap layer against dist/<file> in
//                COMPAT_THEMES, where the specimens also hold the Bootstrap
//                markup the component's selection re-skins. This is the
//                proof of the catalog's dependency lists: a part drawn by a
//                component the catalog does not pull in paints differently.
//                Content a component merely can hold (a badge on an icon
//                button) is cut out of the specimen first; the HOLDS table
//                in test/lib/specimens.js lists it;
//   specimens    every component has specimens, every class block in the
//                specimen table is one its build draws, and every prefixed
//                class a build draws belongs to a component in that table or
//                emits in every single-component build (the foundations);
//   unknown      a name the catalog does not have fails the build, and the
//                error lists the valid names.
//
// It also checks the catalog itself: one entry per src/components partial.
//
// Sass compiles run a few at a time in sass-embedded's native compiler, or
// on worker threads without it (test/lib/sass-pool.js), and
// pages paint in a few tabs of one browser while the builds they need are
// still compiling.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { launch, serve } = require('./lib/browser');
const { finishAll } = require('./lib/settle');
const themes = require('./lib/themes');
const { BUILDS } = require('../scripts/builds');
const { catalog, resolve } = require('./lib/catalog');
const { pool } = require('./lib/sass-pool');
const { OWN, HOLDS, extract } = require('./lib/specimens');
const { deadVars } = require('./static');
const { finish } = require('../scripts/build');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

// Themes whose single-component builds are also made, checked and painted
// with the Bootstrap layer on.
const COMPAT_THEMES = ['neutral'];

// Tabs painting at once. A tab spends most of its time waiting for frames,
// so there are twice as many as cores.
const TABS = Math.max(4, Math.min(8, 2 * os.cpus().length));

const entry = (theme, core) => BUILDS[core ? 'core' : 'bootstrap'].entry(theme.name).replace(/\.scss$/, '');

const source = (theme, { components, core = false } = {}) => {
  const config = components ? ` with ($components: (${components.map((c) => `"${c}"`).join(', ')}${components.length === 1 ? ',' : ''}))` : '';
  return `@use "${entry(theme, core)}"${config};`;
};

// dist files end with a source-map comment the compiler does not write.
const dist = (file) => fs.readFileSync(path.join(DIST, file), 'utf8').replace(/\n*\/\*# sourceMappingURL=[^*]*\*\/\n*$/, '');
const order = (css) => (css.match(/@layer [\w-]+(, ?[\w-]+)+;/) || [''])[0];

function classNames(css) {
  return new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '').matchAll(/\.(-?[a-z_][\w-]*)/gi)].map((m) => m[1]));
}

// The button fixture: every button the button component draws, with and
// without an icon, in every state that needs no interaction, and Bootstrap's.
const BUTTONS = `<button class="m3-btn">Default</button>
<button class="m3-btn m3-btn--filled">Filled</button>
<button class="m3-btn m3-btn--tonal">Tonal</button>
<button class="m3-btn m3-btn--elevated">Elevated</button>
<button class="m3-btn m3-btn--outlined">Outlined</button>
<button class="m3-btn m3-btn--text">Text</button>
<button class="m3-btn m3-btn--filled m3-btn--xs">XS</button>
<button class="m3-btn m3-btn--filled m3-btn--small">Small</button>
<button class="m3-btn m3-btn--filled m3-btn--medium m3-btn--square">Medium square</button>
<button class="m3-btn m3-btn--filled m3-btn--large">Large</button>
<button class="m3-btn m3-btn--outlined m3-btn--xl">XL</button>
<button class="m3-btn m3-btn--filled"><span class="m3-icon">send</span>Send</button>
<button class="m3-btn m3-btn--tonal" aria-pressed="false">Italic</button>
<button class="m3-btn m3-btn--tonal" aria-pressed="true"><span class="m3-icon">star</span>Starred</button>
<button class="m3-btn m3-btn--outlined m3-btn--square m3-btn--medium" aria-pressed="true">Square selected</button>
<button class="m3-btn m3-btn--filled" disabled>Disabled</button>
<button class="m3-btn m3-btn--outlined" disabled>Disabled outlined</button>
<a class="m3-btn m3-btn--filled" href="#">Anchor</a>
<button class="btn btn-primary">BS primary</button>
<button class="btn btn-outline-secondary">BS outline</button>
<button class="btn btn-link">BS link</button>
<button class="btn btn-primary btn-lg">BS lg</button>
<input type="checkbox" class="btn-check" id="bc" checked><label class="btn btn-outline-primary" for="bc">BS check</label>`;

const OPEN = `<script>addEventListener('DOMContentLoaded',()=>{for(const p of document.querySelectorAll('[popover]')){try{p.showPopover()}catch{}}for(const d of document.querySelectorAll('dialog[data-modal]')){try{d.showModal()}catch{}}})<\/script>`;

const page = (css, body, main) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="${css}">${OPEN}</head><body><main style="${main}">${body}</main></body></html>`;

const PROPS = [
  'display', 'position', 'box-sizing', 'width', 'height', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'border-top-width', 'border-bottom-width',
  'border-top-color', 'border-top-left-radius', 'background-color', 'background-image', 'color', 'opacity', 'box-shadow',
  'font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'align-items', 'justify-content',
  'row-gap', 'column-gap', 'transition-property', 'transition-duration', 'cursor', 'font-variation-settings',
  'clip-path', 'mask-image', 'visibility', 'transform', 'flex-direction', 'outline-style',
];
const PSEUDO = ['content', 'display', 'position', 'background-color', 'opacity', 'border-top-left-radius', 'inset', 'width', 'height', 'mask-image', 'transform'];

// Runs in the page: every element under <main>, with ::before and ::after,
// each row its values joined into one string. A pseudo-element whose
// content is none (or normal) generates no box, so its row is the content
// value alone.
function shoot({ PROPS, PSEUDO }) {
  const rows = [];
  let i = 0;
  for (const el of document.querySelectorAll('main, main *')) {
    const key = `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}#${i++}`;
    const cs = getComputedStyle(el);
    rows.push(key, PROPS.map((p) => cs.getPropertyValue(p)).join('\u0001'));
    for (const pseudo of ['::before', '::after']) {
      const ps = getComputedStyle(el, pseudo);
      const content = ps.getPropertyValue('content');
      rows.push(`${key}${pseudo}`, content === 'none' || content === 'normal' ? content : PSEUDO.map((p) => ps.getPropertyValue(p)).join('\u0001'));
    }
  }
  return rows;
}

function compare(full, small) {
  const before = new Map();
  for (let i = 0; i < full.length; i += 2) before.set(full[i], full[i + 1]);
  const diffs = [];
  for (let i = 0; i < small.length; i += 2) {
    const key = small[i];
    const props = key.includes('::') ? PSEUDO : PROPS;
    const was = before.get(key);
    if (was === undefined) { diffs.push(`${key}: not on the full build's page`); continue; }
    if (was === small[i + 1]) continue;
    const a = was.split('\u0001');
    const b = small[i + 1].split('\u0001');
    if (a.length !== b.length) { diffs.push(`${key} content: ${a[0]} -> ${b[0]}`); continue; }
    for (let p = 0; p < props.length; p++) if (a[p] !== b[p]) diffs.push(`${key} ${props[p]}: ${a[p]} -> ${b[p]}`);
  }
  return diffs;
}

// A few tabs of one browser, handed out first come first served. paint(url)
// loads the page in light, then switches it to dark: [lightRows, darkRows].
async function tabs(browser, count) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await context.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
  const free = [];
  for (let i = 0; i < count; i++) free.push(await context.newPage());
  const waiting = [];
  return {
    async paint(href) {
      const tab = free.length ? free.pop() : await new Promise((r) => waiting.push(r));
      try {
        const shots = [];
        for (const scheme of ['light', 'dark']) {
          await tab.emulateMedia({ colorScheme: scheme });
          if (scheme === 'light') await tab.goto(href, { waitUntil: 'load' });
          // Let two frames pass (scroll-driven timelines resolve on a
          // frame, not on a style flush), then finish what the change
          // started.
          await tab.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          await tab.evaluate(finishAll);
          shots.push(await tab.evaluate(shoot, { PROPS, PSEUDO }));
        }
        return shots;
      } finally {
        if (waiting.length) waiting.shift()(tab);
        else free.push(tab);
      }
    },
    close: () => context.close(),
  };
}

async function run() {
  const started = Date.now();
  const failures = [];
  const list = themes.built('bootstrap');
  if (!list.length) return ['no theme in dist/: run npm run build'];

  // The catalog: one entry per component partial, every dependency known,
  // and a specimen table entry for each.
  const names = catalog().map((c) => c.name);
  const partials = fs.readdirSync(path.join(ROOT, 'src/components')).filter((f) => /^_.+\.scss$/.test(f)).map((f) => f.slice(1, -5));
  for (const p of partials) if (!names.includes(p)) failures.push(`src/components/_${p}.scss is not in the catalog (src/_catalog.scss)`);
  for (const n of names) if (!partials.includes(n)) failures.push(`catalog component "${n}" has no src/components/_${n}.scss`);
  for (const { name, deps } of catalog()) for (const d of deps) if (!names.includes(d)) failures.push(`catalog: "${name}" depends on unknown "${d}"`);
  for (const n of names) if (!OWN[n]) failures.push(`test/lib/specimens.js: no class blocks (OWN) for catalog component "${n}"`);
  for (const n of Object.keys(OWN)) if (!names.includes(n)) failures.push(`test/lib/specimens.js: OWN names "${n}", which the catalog does not have`);
  const deps = Object.fromEntries(names.map((n) => [n, resolve([n])]));

  // Queue every build now; the pool runs os.cpus().length at a time, in
  // this order, while the browser paints the ones already done.
  const sass = pool();
  const compile = (theme, opts, style = 'expanded') => {
    const job = sass.compile(source(theme, opts), { style });
    job.catch(() => {});
    return job;
  };
  // The default build as scripts/build.js writes it: both styles, optimized.
  const built = (theme, opts) => {
    const job = Promise.all([compile(theme, opts), compile(theme, opts, 'compressed')])
      .then(([css, min]) => finish({ css }, { css: min }).css);
    job.catch(() => {});
    return job;
  };
  const jobs = new Map();
  for (const theme of list) {
    const hasCore = fs.existsSync(path.join(DIST, themes.theme(theme.name).file));
    const modes = COMPAT_THEMES.includes(theme.name) ? ['core', 'compat'] : ['core'];
    jobs.set(theme.name, {
      full: built(theme),
      core: hasCore ? built(theme, { core: true }) : null,
      // Compressed: its size is the one compared, and the browser and the
      // class checks read it as well as the expanded form.
      button: compile(theme, { components: ['button'] }, 'compressed'),
      alone: Object.fromEntries(modes.map((mode) => [mode, Object.fromEntries(names.map((n) => [n, compile(theme, { components: [n], core: mode === 'core' })]))])),
      unknown: compile(theme, { components: ['button', 'no-such-component'], core: true }),
    });
  }

  // The optimizer runs in this process and holds it for seconds at a time:
  // every full build is done before the first page asks this process for
  // anything.
  await Promise.allSettled([...jobs.values()].flatMap((job) => [job.full, job.core]));

  const browser = await launch();
  const memory = {};
  const server = await serve(ROOT, memory);
  let pages;
  const report = [];
  let painted = 0;
  try {
    pages = await tabs(browser, TABS);
    const specimens = await extract(browser, { deps });
    for (const n of names) if (!(specimens.core[n] || []).length) failures.push(`"${n}" has no specimen in ${specimens.sources.join(' or ')}`);
    for (const [holder, list] of Object.entries(HOLDS)) {
      if (!names.includes(holder)) failures.push(`test/lib/specimens.js: HOLDS names "${holder}", which the catalog does not have`);
      for (const n of list) if (!specimens.used.has(`${holder}>${n}`)) failures.push(`test/lib/specimens.js: HOLDS says "${holder}" can hold "${n}", but no specimen needs it (remove the entry)`);
    }

    let serial = 0;
    const serveBoth = (css, body, main) => {
      const id = serial++;
      memory[`/c/${id}.css`] = css;
      memory[`/p/${id}.html`] = page(`/c/${id}.css`, body, main);
      return { href: `http://127.0.0.1:${server.port}/p/${id}.html`, drop: () => { delete memory[`/c/${id}.css`]; delete memory[`/p/${id}.html`]; } };
    };

    // Paints `body` under both stylesheets and compares every element.
    const paintBoth = async (label, fullCss, smallCss, body, main) => {
      const a = serveBoth(fullCss, body, main);
      const b = serveBoth(smallCss, body, main);
      try {
        const [full, small] = await Promise.all([pages.paint(a.href), pages.paint(b.href)]);
        const out = [];
        ['light', 'dark'].forEach((scheme, i) => {
          const diffs = compare(full[i], small[i]);
          if (diffs.length) {
            out.push(`${label} ${scheme}: ${diffs.length} computed value(s) differ from the full build`);
            for (const d of diffs.slice(0, 8)) out.push(`    ${d}`);
            if (diffs.length > 8) out.push(`    ... and ${diffs.length - 8} more`);
          }
        });
        painted += 2;
        return { failures: out, compared: small[0].length / 6 };
      } finally {
        a.drop();
        b.drop();
      }
    };

    // The pages are served by this process, which also parses every build.
    // Builds that finish together would be parsed in one go, for seconds on
    // a slow machine, and a page asking for its stylesheet would time out. So
    // they take turns, with the server answering in between.
    let line = Promise.resolve();
    const turn = () => (line = line.then(() => new Promise((r) => setImmediate(r))));

    const perTheme = list.map(async (theme) => {
      const p = theme.prefix;
      const job = jobs.get(theme.name);
      const coreFile = themes.theme(theme.name).file;
      const full = dist(theme.file);
      const fullCore = job.core ? dist(coreFile) : null;
      const layers = order(full);
      const out = [];
      const checks = [];

      // 1. Default selection: byte-identical to dist.
      checks.push((async () => {
        if (await job.full !== full) out.push(`${theme.name}: the build with the Bootstrap layer differs from dist/${theme.file} (run npm run build if src changed)`);
        if (job.core && await job.core !== fullCore) out.push(`${theme.name}: the default core build differs from dist/${coreFile}`);
      })());

      // 2. Button only.
      let buttonReport = '';
      checks.push((async () => {
        const small = await job.button;
        const smallMin = small.length;
        const fullMin = fs.statSync(themes.minified(theme)).size;
        if (smallMin > fullMin * 0.6) out.push(`${theme.name}: the button-only build is ${smallMin} bytes minified, not much smaller than ${theme.file}'s ${fullMin}`);
        if (order(small) !== layers) out.push(`${theme.name}: the button-only build's layer statement "${order(small)}" differs from "${layers}"`);
        const classes = classNames(small);
        for (const c of [`${p}-btn`, `${p}-icon`, 'btn', 'btn-primary', 'btn-check']) if (!classes.has(c)) out.push(`${theme.name}: the button-only build has no .${c}`);
        for (const c of [`${p}-slider`, `${p}-chip`, `${p}-card`, `${p}-dialog`, `${p}-menu`, `${p}-field`, `${p}-tabs`, `${p}-icon-btn`, 'form-range', 'modal', 'dropdown-menu', 'card', 'nav-link']) {
          if (classes.has(c)) out.push(`${theme.name}: the button-only build carries .${c}, which belongs to another component`);
        }
        const paint = await paintBoth(`${theme.name} button-only`, full, small, themes.adapt(BUTTONS, theme), 'display:flex;flex-wrap:wrap;gap:8px;padding:16px');
        out.push(...paint.failures);
        if (paint.compared < 20) out.push(`${theme.name} button-only: only ${paint.compared} elements compared; the page may not have rendered`);
        buttonReport = `button-only ${Math.round(smallMin / 1024)} KB of ${Math.round(fullMin / 1024)} KB`;
      })());

      // 3. Every component alone: it builds, keeps the layer statement,
      //    reads no dead var(), and paints its specimens as the full build.
      const counts = { alone: 0, specimens: 0, elements: 0 };
      const singles = {};
      for (const [mode, builds] of Object.entries(job.alone)) {
        const reference = mode === 'core' ? fullCore : full;
        for (const name of names) {
          checks.push((async () => {
            const label = `${theme.name}${mode === 'core' ? ' core' : ''} with only "${name}"`;
            let css;
            try {
              css = await builds[name];
            } catch (e) {
              out.push(`${label}: ${e.message.split('\n')[0]}`);
              return;
            }
            await turn();
            counts.alone++;
            if (mode === 'core') singles[name] = css;
            if (order(css) !== layers) out.push(`${label}: layer statement "${order(css)}" differs from "${layers}"`);
            const dead = [...deadVars(css)];
            if (dead.length) out.push(`${label} (${deps[name].join(', ')}): var() without a fallback of undeclared ${dead.slice(0, 4).join(', ')}${dead.length > 4 ? ` and ${dead.length - 4} more` : ''}`);
            const specs = specimens[mode][name] || [];
            if (!reference || !specs.length) return;
            const body = themes.adapt(specs.map((s) => `<div>${s}</div>`).join('\n'), theme);
            const paint = await paintBoth(`${label} (${deps[name].join(', ')})`, reference, css, body, 'display:block;padding:16px');
            out.push(...paint.failures);
            const others = Object.keys(specimens.foreign[mode][name] || {});
            if (paint.failures.length && others.length) out.push(`    its specimens hold parts drawn by ${others.join(', ')}: a part the component draws with them is a missing dependency (src/_catalog.scss); content it merely holds goes in HOLDS (test/lib/specimens.js)`);
            counts.specimens += specs.length;
            counts.elements += paint.compared;
          })());
        }
      }

      // 4. An unknown name fails, listing the valid ones.
      checks.push((async () => {
        try {
          await job.unknown;
          out.push(`${theme.name}: $components with an unknown name builds`);
        } catch (e) {
          if (!/unknown component "no-such-component"/.test(e.message) || !e.message.includes(names.join(', '))) out.push(`${theme.name}: the unknown-name error does not name it and list the valid names: ${e.message.split('\n')[0]}`);
        }
      })());

      await Promise.all(checks);

      // 5. The specimen table covers what the builds draw: each block it
      //    names is drawn by that component's build, and every prefixed
      //    class the build draws is a component's or a foundation (drawn by
      //    every single-component build).
      if (Object.keys(singles).length === names.length) {
        const drawn = {};
        for (const [n, css] of Object.entries(singles)) {
          await turn();
          drawn[n] = new Set([...classNames(css)].filter((c) => c.startsWith(`${p}-`)));
        }
        const inBlock = (c, b) => c === `${p}-${b}` || c.startsWith(`${p}-${b}__`) || c.startsWith(`${p}-${b}--`);
        const owned = (c) => Object.values(OWN).some((blocks) => blocks.some((b) => inBlock(c, b)));
        const foundation = new Set([...drawn[names[0]]].filter((c) => names.every((n) => drawn[n].has(c))));
        for (const [name, blocks] of Object.entries(OWN)) {
          for (const b of blocks) if (![...drawn[name]].some((c) => inBlock(c, b))) out.push(`${theme.name}: test/lib/specimens.js gives "${name}" the class block .${p}-${b}, which its build does not draw`);
        }
        const stray = [...classNames(fullCore || full)].filter((c) => c.startsWith(`${p}-`) && !owned(c) && !foundation.has(c));
        if (stray.length) out.push(`${theme.name}: ${stray.length} class(es) drawn by no component in test/lib/specimens.js OWN and not by every build: ${stray.slice(0, 6).map((c) => `.${c}`).join(' ')}`);
      }

      report.push(`${theme.name} ${buttonReport}, ${counts.alone} single builds, ${counts.specimens} specimens (${counts.elements} elements)`);
      return out;
    });
    for (const out of await Promise.all(perTheme)) failures.push(...out);
  } finally {
    if (pages) await pages.close();
    await browser.close();
    server.close();
    await sass.close();
  }
  console.log(`[components] ${names.length} components; ${report.join('; ')}; ${painted} pages in ${Math.round((Date.now() - started) / 1000)}s: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
