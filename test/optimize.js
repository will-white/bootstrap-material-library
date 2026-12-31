// The build's optimizer (scripts/optimize.js), which regroups Sass's output
// for dist/ and must never change what it does:
//
//   decisions  small stylesheets where a regrouping would change the cascade
//              come back as they went in, and ones where it cannot are
//              regrouped: rules of equal specificity that could match the
//              same element keep their order; a shorthand and its longhand,
//              a logical property and its physical twin, a prefixed alias,
//              all keep theirs; a :has() rule never joins a plain one;
//              nothing crosses @layer; token tables stay whole; whitespace
//              is dropped only where CSS ignores it;
//   twins      dist/<file>.css and dist/<file>.min.css are the same
//              stylesheet, rule for rule (the browser suites load the
//              first, users ship the second);
//   paint      every element of the one-of-everything fixture, with its
//              ::before, ::after, ::marker and ::placeholder, computes
//              every CSS longhand the same under each theme's dist/ build
//              as under Sass's own output for it, light and dark, and in
//              light with every :hover, every :focus/:focus-visible/
//              :focus-within and every :active rule applied to whatever it
//              selects (the pseudo-class rewritten in both stylesheets to
//              one that always matches, so every state rule competes).
const fs = require('fs');
const path = require('path');
const postcss = require('postcss');
const sass = require('sass');
const { launch, serve } = require('./lib/browser');
const themes = require('./lib/themes');
const { BUILDS } = require('../scripts/builds');
const { optimize, splitList, specificityOf, tighten } = require('../scripts/optimize');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const min = (css) => optimize({ css }, null).min.css;

// [what, input, expected output]
const CASES = [
  ['equal specificity between: same-selector rules keep their order',
    '.a{color:red}.b{color:blue}.a{margin:0;color:green}', '.a{color:red}.b{color:blue}.a{margin:0;color:green}'],
  ['different specificity between: same-selector rules merge',
    '.a{color:red}.x .b{color:blue}.a{color:green}', '.a{color:red;color:green}.x .b{color:blue}'],
  ['unrelated property between: same-selector rules merge',
    '.a{color:red}.b{margin:0}.a{padding:0}', '.a{color:red;padding:0}.b{margin:0}'],
  ['shorthand between: kept apart', '.a{margin-top:1px}.b{margin:0}.a{margin-top:2px}', '.a{margin-top:1px}.b{margin:0}.a{margin-top:2px}'],
  ['logical twin between: kept apart', '.a{width:1px}.b{inline-size:2px}.a{width:3px}', '.a{width:1px}.b{inline-size:2px}.a{width:3px}'],
  ['prefixed alias between: kept apart', '.a{mask-image:none}.b{-webkit-mask-image:none}.a{mask-image:url(x.svg)}', '.a{mask-image:none}.b{-webkit-mask-image:none}.a{mask-image:url(x.svg)}'],
  ['all between: kept apart', '.a{color:red}.b{all:unset}.a{padding:0}', '.a{color:red}.b{all:unset}.a{padding:0}'],
  ['another pseudo-element between: merge', '.a::before{color:red}.b{color:blue}.a::before{content:""}', '.a::before{color:red;content:""}.b{color:blue}'],
  ['identical declarations: selector lists join', '.a{color:red}.b{color:red}', '.a,.b{color:red}'],
  [':has() never joins a plain selector', '.a{color:red}.b:has(.c){color:red}', '.a{color:red}.b:has(.c){color:red}'],
  [':has() joins :has()', '.a:has(.x){color:red}.b:has(.c){color:red}', '.a:has(.x),.b:has(.c){color:red}'],
  ['a risky selector outside a safe :is() joins its kind', '.a:is([x],[y]):has(.c){color:red}.b:has(.d){color:red}', '.a:is([x],[y]):has(.c),.b:has(.d){color:red}'],
  ['a risky selector inside :is() joins nothing', '.a{color:red}:is(.b:has(.c)){color:red}', '.a{color:red}:is(.b:has(.c)){color:red}'],
  ['@layer statement: a barrier', '.a{color:red}@layer x;.a{padding:0}', '.a{color:red}@layer x;.a{padding:0}'],
  ['@layer block: a barrier', '.a{color:red}@layer x{.b{color:blue}}.a{padding:0}', '.a{color:red}@layer x{.b{color:blue}}.a{padding:0}'],
  ['same @media blocks merge past what they do not touch', '@media (hover:hover){.a{color:red}}.b{margin:0}@media (hover:hover){.c{padding:0}}', '@media (hover:hover){.a{color:red}.c{padding:0}}.b{margin:0}'],
  ['exclusive @media blocks pass each other',
    '@media (prefers-reduced-motion:no-preference){.a{transition-duration:1s}}@media (prefers-reduced-motion:reduce){.a{transition-duration:0s}}@media (prefers-reduced-motion:no-preference){.b{transition-duration:1s}}',
    '@media (prefers-reduced-motion:no-preference){.a,.b{transition-duration:1s}}@media (prefers-reduced-motion:reduce){.a{transition-duration:0s}}'],
  ['overlapping @media blocks do not', '@media (min-width:1px){.a{color:red}}@media (min-width:2px){.a{color:blue}}@media (min-width:1px){.a{color:green}}',
    '@media (min-width:1px){.a{color:red}}@media (min-width:2px){.a{color:blue}}@media (min-width:1px){.a{color:green}}'],
  ['a block holding @keyframes stays put', '@media print{.a{color:red}}.b{color:blue}@media print{@keyframes k{to{opacity:0}}.c{color:red}}',
    '@media print{.a{color:red}}.b{color:blue}@media print{@keyframes k{to{opacity:0}}.c{color:red}}'],
  ['a repeated declaration: the later one stays', '.a{color:red;margin:0;color:red}', '.a{margin:0;color:red}'],
  ['shared declarations move into one rule',
    '.a{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif;color:red}.b{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif;color:blue}.c{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif;padding:0}',
    '.a,.b,.c{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}.a{color:red}.b{color:blue}.c{padding:0}'],
  ['shared declarations move down past their family set before them',
    '.a{font:inherit;font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}.b{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}.c{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}',
    '.a{font:inherit}.a,.b,.c{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}'],
  ['shared declarations stay in a rule that sets their family among them',
    '.a{font-size:12px;line-height:16px;font:inherit;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}.b{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}.c{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}',
    '.a{font-size:12px;line-height:16px;font:inherit;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}.b,.c{font-size:12px;line-height:16px;font-weight:500;letter-spacing:.1px;font-family:Roboto,sans-serif}'],
  ['shared declarations stay in a rule with `all` among them',
    '.a{color:red;margin:0;all:unset;padding:0;border:0}.b{color:red;margin:0;padding:0;border:0}.c{color:red;margin:0;padding:0;border:0}',
    '.a{color:red;margin:0;all:unset;padding:0;border:0}.b,.c{color:red;margin:0;padding:0;border:0}'],
  ['a custom property set between keeps same-selector rules apart',
    '.a{--X:1;--x:2}.b{--x:3}.a{--x:4}', '.a{--X:1;--x:2}.b{--x:3}.a{--x:4}'],
  ['token tables stay whole', ':root{--x-a:1;--x-b:2;--x-c:3;--x-d:4}.t{--x-a:1;--x-b:2;--x-c:3;--x-d:4;--x-e:5}', ':root{--x-a:1;--x-b:2;--x-c:3;--x-d:4}.t{--x-a:1;--x-b:2;--x-c:3;--x-d:4;--x-e:5}'],
  ['custom property values keep their text', '.a{--x: color-mix(in srgb, red, blue );color:color-mix(in srgb, red 10%, blue)}', '.a{--x: color-mix(in srgb, red, blue );color:color-mix(in srgb,red 10%,blue)}'],
];

const SPECIFICITY = [
  ['.a', '0,1,0'], ['input[type=date].m3-datetime', '0,2,1'], ['.a:is(.b,#c)::before', '1,1,1'], [':where(.a) .b:not(.c,.d.e)', '0,3,0'],
  ['a:hover', '0,1,1'], ['.x:nth-child(2n of .y.z)', '0,4,0'], ['*', '0,0,0'], ['.a::-webkit-slider-thumb', '0,1,1'], ['.a:has(> .b .c)', '0,3,0'],
  ['.a:before', '0,1,1'], [':is(.a:has(.b))', null], ['.a:dir(rtl)', '0,2,0'], [':host(.a)', null],
];

function decisions(failures) {
  for (const [what, input, want] of CASES) {
    const got = min(input);
    if (got !== want) failures.push(`decisions: ${what}:\n      in   ${input}\n      want ${want}\n      got  ${got}`);
  }
  for (const [sel, want] of SPECIFICITY) {
    const s = specificityOf(sel);
    if ((s ? s.join(',') : null) !== want) failures.push(`decisions: specificity of ${sel} is ${s}, not ${want}`);
  }
  for (const [value, want] of [['"a, b" , c', '"a, b" ,c'], ['url(a, b) x, y', 'url(a, b) x,y'], ['calc( 1px + 2px )', 'calc(1px + 2px)'], ['"\\2014 " , x', '"\\2014 " , x']]) {
    if (tighten(value) !== want) failures.push(`decisions: tighten(${value}) is ${tighten(value)}, not ${want}`);
  }
  if (splitList('a:is(b,c),d[x=","]').length !== 2) failures.push('decisions: splitList splits inside parentheses or strings');
}

// Rule for rule: the same at-rules, selectors and properties in the same
// order; values may differ only in Sass's two formattings.
function twins(failures) {
  let pairs = 0;
  for (const theme of themes.built('bootstrap')) {
    for (const t of themes.BUILDS.map((build) => themes.theme(theme.name, build))) {
      const { file } = t;
      const a = path.join(DIST, file);
      const b = themes.minified(t);
      if (!fs.existsSync(a) || !fs.existsSync(b)) continue;
      const shape = (f) => {
        const out = [];
        postcss.parse(fs.readFileSync(f, 'utf8')).walk((n) => {
          if (n.type === 'rule') out.push(`rule ${splitList(n.selector).map((s) => s.replace(/\s+/g, '')).join(',')}`);
          else if (n.type === 'atrule') out.push(`@${n.name} ${n.params.replace(/\s+/g, '')}`);
          else if (n.type === 'decl') out.push(`  ${n.prop}${n.important ? '!' : ''}`);
        });
        return out;
      };
      const x = shape(a);
      const y = shape(b);
      const at = x.findIndex((v, i) => v !== y[i]);
      if (at >= 0 || x.length !== y.length) failures.push(`twins: dist/${file} and its .min.css differ at node ${at}: ${x[at]} / ${y[at]}`);
      pairs++;
    }
  }
  return pairs;
}

// In the page: every longhand of every element and its pseudo-elements.
function capture() {
  for (let k = 0; k < 3; k++) {
    for (const a of document.getAnimations()) {
      if (a.timeline && a.timeline !== document.timeline) continue;
      try {
        if (a.effect.getComputedTiming().endTime === Infinity) { a.pause(); a.currentTime = 0; } else a.finish();
      } catch (e) { /* not finishable */ }
    }
  }
  const props = [...getComputedStyle(document.body)].filter((p) => !p.startsWith('--'));
  const rows = [];
  let i = 0;
  for (const el of document.querySelectorAll('body *')) {
    const key = `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).join('.')}` : ''}#${i++}`;
    for (const pe of ['', '::before', '::after', '::marker', '::placeholder']) {
      const cs = getComputedStyle(el, pe || null);
      if ((pe === '::before' || pe === '::after') && (cs.content === 'none' || cs.content === 'normal')) continue;
      if (pe === '::marker' && getComputedStyle(el).display !== 'list-item') continue;
      if (pe === '::placeholder' && !('placeholder' in el)) continue;
      rows.push(key + pe, props.map((p) => cs.getPropertyValue(p)).join('\u0001'));
    }
  }
  return { props, rows };
}

const STATES = { rest: [], hover: [':hover'], focus: [':focus-visible', ':focus-within', ':focus'], active: [':active'] };
// (Not the value in a minified "(hover:hover)".)
const always = (css, list) => list.reduce((out, p) => out.replace(new RegExp(`(?<!\\((?:any-)?hover)${p}(?![\\w-])`, 'g'), ':not(._)'), css);

async function paint(failures) {
  const OPEN = '<script>addEventListener("DOMContentLoaded",()=>{for(const p of document.querySelectorAll("[popover]")){try{p.showPopover()}catch{}}for(const d of document.querySelectorAll("dialog[data-modal]")){try{d.showModal()}catch{}}})<\/script>';
  const fixture = fs.readFileSync(path.join(ROOT, 'test/fixtures/sink.html'), 'utf8');
  const browser = await launch();
  const memory = {};
  const server = await serve(ROOT, memory);
  let compared = 0;
  const report = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    await context.route('**://**', (r) => (r.request().url().includes('127.0.0.1') ? r.continue() : r.abort()));
    const jobs = [];
    for (const theme of themes.built('bootstrap')) {
      const raw = sass.compile(path.join(ROOT, BUILDS.bootstrap.entry(theme.name)), { style: 'expanded', silenceDeprecations: ['if-function'] }).css;
      const built = fs.readFileSync(path.join(DIST, theme.file), 'utf8');
      const body = themes.adapt(fixture, theme).replace('<!--HEAD-->', '');
      for (const [state, list] of Object.entries(STATES)) {
        for (const [v, css] of [['raw', raw], ['dist', built]]) {
          memory[`/${theme.name}-${state}-${v}.css`] = always(css, list);
          memory[`/${theme.name}-${state}-${v}.html`] = body.replace('</head>', `<link rel="stylesheet" href="/${theme.name}-${state}-${v}.css">${OPEN}</head>`);
        }
        for (const scheme of state === 'rest' ? ['light', 'dark'] : ['light']) jobs.push({ theme, state, scheme });
      }
    }
    const shoot = async (url, scheme) => {
      const page = await context.newPage();
      try {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(url, { waitUntil: 'load' });
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        return await page.evaluate(capture);
      } finally {
        await page.close();
      }
    };
    const one = async ({ theme, state, scheme }) => {
      const base = `http://127.0.0.1:${server.port}/${theme.name}-${state}`;
      const [a, b] = await Promise.all([shoot(`${base}-raw.html`, scheme), shoot(`${base}-dist.html`, scheme)]);
      const label = `${theme.file} ${state} ${scheme}`;
      if (a.rows.length !== b.rows.length) return failures.push(`paint: ${label}: ${a.rows.length / 2} boxes under Sass's output, ${b.rows.length / 2} under dist/`);
      if (a.rows.length < 2000) return failures.push(`paint: ${label}: only ${a.rows.length / 2} boxes; the page may not have rendered`);
      const diffs = [];
      for (let i = 0; i < a.rows.length; i += 2) {
        if (a.rows[i] !== b.rows[i]) { diffs.push(`${a.rows[i]} / ${b.rows[i]}`); continue; }
        if (a.rows[i + 1] === b.rows[i + 1]) continue;
        const x = a.rows[i + 1].split('\u0001');
        const y = b.rows[i + 1].split('\u0001');
        a.props.forEach((p, j) => { if (x[j] !== y[j]) diffs.push(`${a.rows[i]} ${p}: ${x[j]} -> ${y[j]}`); });
      }
      compared += (a.rows.length / 2) * a.props.length;
      if (diffs.length) {
        failures.push(`paint: ${label}: ${diffs.length} computed value(s) differ from Sass's output`);
        for (const d of diffs.slice(0, 6)) failures.push(`    ${d}`);
      }
      return null;
    };
    // A few pages at a time.
    const queue = jobs.slice();
    await Promise.all(Array.from({ length: 3 }, async () => { while (queue.length) await one(queue.shift()); }));
    report.push(`${jobs.length} pages`);
  } finally {
    await browser.close();
    server.close();
  }
  return { compared, report };
}

async function run() {
  const failures = [];
  decisions(failures);
  const pairs = twins(failures);
  const { compared, report } = await paint(failures);
  console.log(`[optimize] ${CASES.length} decisions, ${pairs} dist pairs, ${report.join(', ')}, ${(compared / 1e6).toFixed(1)}M computed values: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run, capture, STATES, always };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
