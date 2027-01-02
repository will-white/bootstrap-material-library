// Docs: what the documentation names exists, with the meaning it gives it.
// No browser; the Sass examples compile on a pool of worker threads.
//
// Read: README.md, every page under docs/ (not docs/motion-reviews/, which are
// dated records), the newest section of CHANGELOG.md (older sections describe
// their own release) and the demo pages (demo/ and its folders: class attributes and
// <code> text).
//
//   classes      every `.m3-*` / `.ui-*` class and every Bootstrap class
//                named in code (`.btn`, class="..." in an HTML example) is
//                drawn by a built stylesheet; shorthand parts in code
//                (`__header`, `--expanded`, `--xs..--xl`) resolve against
//                the class named before them in the same paragraph;
//   properties   every `--md-*`, `--m3-*`, `--ui-*`, `--bs-*` and `--_*`
//                custom property is declared or read by a built stylesheet
//                (Material's names in dist/m3x.css, `--ui-*` in a ui theme);
//   Sass         every `$variable` is one src/ defines or cites, and every
//                `!default` in src/_config.scss is in the Sass API block of
//                docs/sass-api.md (and every line there is one of them); every mixin and
//                function named (`m3.focus-ring()`, `t.role()`) is defined in
//                src/; docs/sass-api.md's list of forwarded functions and mixins is
//                the public API of `@use "m3x/src" as m3`;
//   examples     every ```scss example that loads the package compiles in a
//                simulated install, and every Sass example that includes the
//                public API (`m3.`) compiles against it;
//   paths        every repository path (src/, test/, docs/, demo/, scripts/,
//                dist/, .github/) exists, placeholders (<name>, *) matching at
//                least one file;
//   links        every relative link in README.md, CLAUDE.md, docs/ (the review
//                records too) and all of CHANGELOG.md, an image and an HTML
//                href or src included, lands on a file in the repository, and
//                its #anchor on a heading or an <a id> there; every page under
//                docs/ is linked from docs/README.md;
//   package      every `m3x/...` specifier resolves through package.json
//                "exports" from a simulated install (the style condition, or
//                the sass condition for a Sass `@use`); `files` holds every
//                export target's directory;
//   scripts      every `npm run <script>` is in package.json, every
//                `node test/run.js <suite>` names a suite;
//   suites       docs/testing.md describes every suite test/run.js
//                runs, names no other, and says how many there are;
//   sizes        the README's size tables are within SIZE_SLACK of the
//                built files (full and core from dist/, button-only builds
//                compiled here); `node test/docs.js --sizes` prints the
//                current tables;
//   documented   every `.m3-*` class dist/m3x.css draws, and every `.ui-*` class
//                a ui theme draws that has no `.m3-*` twin, is named in a
//                document (shorthand and `{a,b}` lists count; `node
//                test/docs.js --undocumented` lists the rest);
//   identifiers  a bare kebab-case name in code (`tonal-spot`,
//                `surface-container-low`, `inset-grouped`) appears somewhere
//                in src/, scripts/ or a build, so a renamed role, variant or
//                token key cannot linger in the prose.
//
// An unknown name fails the suite naming the file and line. Names that are
// examples rather than claims are listed in ALLOW below, each with its
// reason; keep that list short and specific.
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');
const { pool } = require('./lib/sass-pool');
const { THEMES } = require('../scripts/build');
const { BUILDS, file: distFile } = require('../scripts/builds');
const { optimize } = require('../scripts/optimize');
const { docFiles } = require('./lib/docs-files');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const pkg = require('../package.json');

// Names the docs use as examples of the reader's own code, not as claims
// about the library. Each entry says where and why.
const ALLOW = {
  classes: new Set([
    'brand-cta', 'my-cta', 'sidebar', 'hero', 'section', 'compact-zone', // docs: the reader's own wrappers being themed
    'btn-brand', 'slow-motion', 'brutalist', 'callout', 'url-field', 'avatar', // docs: the reader's own classes in CSS examples
    'cat-support', // demo/catalog.html: an empty badge its stylesheet fills through [data-feature]
    'slide', // demo/bootstrap/landing.html: read by Bootstrap's carousel.js, drawn by no stylesheet
    'acme-btn', 'ax-btn', // docs: a build with $prefix renamed
    'sheet', // docs: the reader's own wrapper re-pointing the tint base
    'm3-surface-brand-strong', 'm3-surface-brand', 'm3-tone-brand', 'm3-text-brand', // docs: with $custom-colors: ("brand": ...), compiled by checkPublicApi
    'placeholder-lg', // docs: named as Bootstrap's size that is deliberately not shipped
    'text-black-50', 'text-white-50', // docs, CHANGELOG: the same
  ]),
  properties: new Set([
    '--share-anchor', // docs: the anchor name a cascading menu example invents
    '--md-extended-color-brand', // docs: emitted only with $custom-colors: ("brand": ...), compiled by checkPublicApi
    '--m3-space-4', // docs: a pre-1.0 global name, emitted only through $legacy-global-aliases at :root (checked below)
  ]),
  // Sass variables of the design systems the themes cite, named in
  // docs/theming.md tables as the source of a value.
  sass: new Set([]),
  // Parts of other libraries' classes, cited as a source.
  parts: new Set([
    '__inner-circle', // docs/motion.md: material-components-web's mdc-radio__inner-circle
  ]),
  // Generated, not committed: npm run pages writes site/, test/visual.js
  // writes failures to test/.visual-out/, scripts/mutate.js reports to
  // test/.mutants/.
  paths: new Set([
    'site/', 'test/.visual-out/', 'test/.mutants/', 'test/.mutants/report.md',
    'src/themes/acme/', // docs/theming.md: what scripts/new-theme.js acme would write
    'docs/motion-reviews/known-issues.md', // docs/motion.md: named as removed
  ]),
  // Bare kebab-case words in code that are CSS or HTML vocabulary, M3 spec
  // names or values, not names this library defines.
  identifiers: new Set([
    'emil-design-eng', 'improve-animations', 'animation-performance', 'review-animations', 'apple-design', // docs/motion.md: the skills CLAUDE.md names
  ]),
};

// How far a size in the README may drift from the build before it is stale.
const SIZE_SLACK = 0.04;

// ---------------------------------------------------------------------------
// What exists.

const builds = Object.entries(THEMES).filter(([, t]) => fs.existsSync(path.join(DIST, distFile(t.out[0], 'bootstrap'))));
const cssOf = (file) => fs.readFileSync(path.join(DIST, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '');
const material = cssOf(distFile('m3x', 'bootstrap'));
const ui = builds.filter(([n]) => n !== 'material').map(([, t]) => cssOf(distFile(t.out[0], 'bootstrap'))).join('\n');
const classesIn = (css) => new Set([...css.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]));
const propsIn = (css) => new Set([...css.matchAll(/(--[\w-]+)/g)].map((m) => m[1]));
const CLASSES = new Set([...classesIn(material), ...classesIn(ui)]);
const PROPS = { material: propsIn(material), ui: propsIn(ui) };

function walk(dir, out = []) {
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const SRC = walk('src').filter((f) => f.endsWith('.scss'));
const SRC_TEXT = SRC.map(read).join('\n');
let CORPUS = [SRC_TEXT, ...walk('scripts').map(read), material, ui].join('\n');
const DEFINED = new Set([...SRC_TEXT.matchAll(/@(?:mixin|function)\s+([\w-]+)/g)].map((m) => m[1]));
// What src/index.scss forwards under a prefix (`components/text-field` as
// `field-*`) is public under the prefixed name (`field-input-filled`).
const FORWARDED = [...read('src/index.scss').matchAll(/@forward "([\w/-]+)" as ([\w-]+)\*;/g)].flatMap((m) => {
  const file = m[1].replace(/([\w-]+)$/, '_$1.scss');
  const text = fs.existsSync(path.join(ROOT, 'src', file)) ? read(`src/${file}`) : '';
  return [...text.matchAll(/@(?:mixin|function)\s+([\w-]+)/g)].map((x) => m[2] + x[1]);
});
CORPUS += `\n${FORWARDED.join('\n')}`;

// Every file under these, for path checks (dist/ is listed as built).
const FILES = new Set(['README.md', 'CHANGELOG.md', 'CLAUDE.md', 'package.json', 'package-lock.json', '.gitignore',
  ...['src', 'test', 'docs', 'demo', 'scripts', '.github'].filter((d) => fs.existsSync(path.join(ROOT, d))).flatMap((d) => walk(d)),
  ...fs.readdirSync(DIST).map((f) => `dist/${f}`)]);

// ---------------------------------------------------------------------------
// What the docs say.

function changelogTop() {
  const text = read('CHANGELOG.md');
  const start = text.search(/^## /m);
  const next = text.slice(start + 3).search(/^## /m);
  return { text: next < 0 ? text : text.slice(0, start + 3 + next), offset: 0 };
}

const DOCS = [
  ...docFiles().map((file) => ({ file, text: read(file) })),
  { file: 'CHANGELOG.md', text: changelogTop().text },
];

// The README and the pages under docs/, for a statement that may move between
// them: `matches(re)` is every match of a global regex, with its file.
const PAGES = DOCS.filter((d) => d.file !== 'CHANGELOG.md');
const matches = (re) => PAGES.flatMap((d) => [...d.text.matchAll(re)].map((m) => ({ m, file: d.file })));

// How many of each were checked, for the summary line: a page that stops
// being read shows up as a smaller number.
const checked = { classes: 0, properties: 0, paths: 0, links: 0 };

const lineAt = (text, i) => text.slice(0, i).split('\n').length;

// Code in a Markdown document: fenced blocks and inline spans, each with its
// line, its paragraph (blank-line separated, a table row counting as one)
// and, for blocks, the language.
function code(text) {
  const blocks = [];
  const spans = [];
  const fence = /^```(\w*)\n([\s\S]*?)^```/gm;
  let m;
  const masked = text.replace(fence, (all, lang, body, i) => {
    blocks.push({ lang, body, line: lineAt(text, i) + 1 });
    return all.replace(/[^\n]/g, ' ');
  });
  // Paragraph ids: count blank lines (and table rows) before each offset.
  const paraStarts = [0];
  for (const p of masked.matchAll(/\n\s*\n|\n(?=\|)/g)) paraStarts.push(p.index + p[0].length);
  const paraOf = (i) => {
    let lo = 0;
    let hi = paraStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (paraStarts[mid] <= i) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  const span = /(`+)([^`][\s\S]*?)\1/g;
  while ((m = span.exec(masked))) spans.push({ text: m[2].trim(), line: lineAt(text, m.index), para: paraOf(m.index), at: m.index });
  return { blocks, spans, masked };
}

// ---------------------------------------------------------------------------
// Matching names that carry placeholders: `--m3-sys-space-1..8`,
// `--md-sys-motion-spring-{fast,default,slow}-{spatial,effects}`,
// `dist/<name>.compat.css`, `.m3-only-*`, `--md-sys-state-focus-indicator-*`.

const placeholder = /[*<{]|\.\.(?=\d)|\d\.\./;
function pattern(name) {
  let re = '';
  for (let i = 0; i < name.length; i++) {
    const c = name[i];
    if (c === '*') re += '[\\w.-]*';
    else if (c === '<') {
      const j = name.indexOf('>', i);
      re += '[\\w.-]+';
      i = j < 0 ? i : j;
    } else if (c === '{') {
      const j = name.indexOf('}', i);
      re += `(?:${name.slice(i + 1, j).split(',').map((s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('|')})`;
      i = j;
    } else if (/\d/.test(c) && name.slice(i).match(/^\d+\.\.\d+/)) {
      const r = name.slice(i).match(/^\d+\.\.\d+/)[0];
      re += '\\d+';
      i += r.length - 1;
    } else re += c.replace(/[.*+?^$()|[\]\\/]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}
function has(set, name) {
  if (set.has(name)) return true;
  if (!placeholder.test(name)) return false;
  const re = pattern(name);
  for (const x of set) if (re.test(x)) return true;
  return false;
}

// ---------------------------------------------------------------------------
// Checks.

const TOKEN_PREFIX = /^--(md|m3|ui|bs|_)[-\w]/;

function checkProperty(name, where, failures) {
  checked.properties++;
  name = name.replace(/[/].*$/, '').replace(/-$/, '-*');
  if (/\{[^{}]*,/.test(name)) {
    for (const one of expand(name)) checkProperty(one, where, failures);
    return;
  }
  // `--<prefix>-tooltip-show-delay`: any theme's prefix.
  if (/^--<(p|prefix)>-/.test(name)) {
    const rest = name.replace(/^--<(p|prefix)>-/, '');
    if (!has(PROPS.material, `--m3-${rest}`) && !has(PROPS.ui, `--ui-${rest}`)) failures.push(`${where}: custom property ${name} is in no built stylesheet under any prefix`);
    return;
  }
  if (ALLOW.properties.has(name)) return;
  const set = name.startsWith('--ui-') ? PROPS.ui : name.startsWith('--_') ? new Set([...PROPS.material, ...PROPS.ui]) : PROPS.material;
  if (!has(set, name)) failures.push(`${where}: custom property ${name} is in no built stylesheet`);
}

// Every class the docs name, for the undocumented-API listing.
const MENTIONED = new Set();

// `.m3-elevation-{0,1,2}` lists names: every one must exist.
function expand(name) {
  const m = name.match(/\{([^{}]*,[^{}]*)\}/);
  if (!m) return [name];
  return m[1].split(',').flatMap((alt) => expand(name.replace(m[0], alt)));
}

function checkClass(name, where, failures) {
  checked.classes++;
  if (ALLOW.classes.has(name)) return;
  // `.<p>-btn`: the prefix placeholder.
  for (const concrete of expand(name.replace(/^<(p|prefix)>-/, 'm3-'))) {
    MENTIONED.add(concrete);
    if (!has(CLASSES, concrete)) failures.push(`${where}: class .${concrete} is in no built stylesheet`);
  }
}

const FILE_EXT = /^(css|min|core|scss|js|json|md|html|png|map|tokens|github|visual-out|woff2|svg)$/;
// Classes in CSS-ish text: `.name` not preceded by a word character, a
// slash or a dot (file names, member access, decimals).
function classesInText(t) {
  return [...t.replace(/https?:\/\/\S+/g, '').matchAll(/(?<![\w/.$@>)-])\.(<(?:p|prefix)>-[\w-]+|[a-zA-Z_][\w-]*(?:\{[\w,.-]+\}[\w-]*)*)(?![\w-]*\()/g)]
    .map((m) => m[1].replace(/-$/, '-*').replace(/\*$/, '*'))
    .filter((n) => !FILE_EXT.test(n));
}

// Shorthand parts in an inline span: `__header`, `--expanded`, `--xs..--xl`,
// `--filled/--tonal`, `__group--priority-low`.
const SHORTHAND = /^(?:(?:--|__)[a-z][\w-]*?(?:(?:--|__)[a-z][\w-]*)*)(?:\s*(?:\/|\.\.)\s*(?:--|__)[a-z][\w-]*)*$/;

function resolveShorthand(part, base) {
  if (!base) return null;
  const root = base.replace(/(__|--).*$/, '');
  const element = base.replace(/--[\w-]*$/, '');
  const candidates = part.startsWith('__') ? [root + part, element + part] : [base + part, element + part, root + part];
  return candidates.find((c) => CLASSES.has(c)) || null;
}

function checkDoc({ file, text }, failures, collect) {
  const { blocks, spans, masked } = code(text);
  const at = (line) => `${file}:${line}`;

  // Classes and properties outside code, too: prose names them in bold.
  const prose = masked.replace(/`[^`]*`/g, (s) => s.replace(/[^\n]/g, ' '));
  for (const m of prose.matchAll(/(?<![\w/.-])\.((?:m3|ui)-[\w-]*(?:\{[\w,.-]+\}[\w-]*)*[\w}])/g)) checkClass(m[1], at(lineAt(text, m.index)), failures);
  for (const m of prose.matchAll(/(?<![\w-])(--(?:md|m3|ui|bs)-[\w-]*\w)/g)) checkProperty(m[1], at(lineAt(text, m.index)), failures);

  // Inline spans. A shorthand part resolves against the classes named in
  // its section (the part it follows first, then the nearest classes before
  // it, then after it), or the component named by the words after it
  // ("`--fixed` snackbars").
  const heads = [0, ...[...masked.matchAll(/^#{1,6} /gm)].map((m) => m.index)];
  const sectionOf = (i) => heads.filter((h) => h <= i).pop();
  const named = [
    ...[...text.matchAll(/(?<![\w/.-])\.((?:m3|ui)-[\w-]*\w)/g)].map((m) => ({ at: m.index, cls: m[1] })),
    ...[...text.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/).map((cls) => ({ at: m.index, cls }))),
  ].filter((c) => CLASSES.has(c.cls)).sort((a, b) => a.at - b.at);
  let last = null;
  let para = -1;
  for (const s of spans) {
    if (s.para !== para) {
      para = s.para;
      last = null;
    }
    const where = at(s.line);
    collect.spans.push(s.text);
    if (SHORTHAND.test(s.text) && !TOKEN_PREFIX.test(s.text)) {
      const sec = sectionOf(s.at);
      const inSection = named.filter((c) => sectionOf(c.at) === sec);
      const before = inSection.filter((c) => c.at < s.at).reverse().map((c) => c.cls);
      const after = inSection.filter((c) => c.at > s.at).map((c) => c.cls);
      const words = masked.slice(s.at + s.text.length + 2, s.at + s.text.length + 60).match(/[a-z][a-z-]*/g) || [];
      const fromWords = words.slice(0, 3).map((w) => `m3-${w.replace(/e?s$/, '')}`);
      for (const part of s.text.split(/\s*(?:\/|\.\.)\s*/)) {
        if (ALLOW.parts.has(part)) continue;
        const bases = [...(last ? [last] : []), ...before, ...after, ...fromWords];
        const hit = bases.map((b) => resolveShorthand(part, b)).find(Boolean);
        if (!hit) failures.push(`${where}: \`${part}\` is no part of ${bases.length ? bases.slice(0, 3).map((b) => `.${b}`).join(', ') : '(no class named in its section)'} in any build`);
        else {
          MENTIONED.add(hit);
          if (part.startsWith('__')) last = hit;
        }
      }
      continue;
    }
    checkSpanOrBlock(s.text, where, failures, collect);
  }

  for (const b of blocks) {
    const where = at(b.line);
    collect.blocks.push({ ...b, file });
    if (b.lang === 'html') {
      for (const m of b.body.matchAll(/class="([^"]*)"/g)) for (const c of m[1].split(/\s+/).filter(Boolean)) checkClass(c, `${file}:${b.line + lineAt(b.body, m.index) - 1}`, failures);
      for (const m of b.body.matchAll(/(--(?:md|m3|ui|bs|_)[\w-]*\w)/g)) checkProperty(m[1], `${file}:${b.line + lineAt(b.body, m.index) - 1}`, failures);
    } else if (b.lang === 'js' || b.lang === 'bash' || b.lang === '') {
      checkSpanOrBlock(b.body, where, failures, collect, { classes: false });
    } else {
      checkSpanOrBlock(b.body, where, failures, collect);
    }
  }
}

// The Sass and token sources of the design systems the themes follow
// (devDependencies), where docs/theming.md and docs/motion.md cite a value's
// source by its own name ($input-disabled-bg, $duration-moderate-02,
// $colorNeutralForeground3Hover).
let EXTERNAL;
function external() {
  if (EXTERNAL === undefined) {
    const parts = [];
    const scan = (dir) => {
      if (!fs.existsSync(dir)) return;
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name !== 'node_modules') scan(p);
        } else if (/\.(scss|js)$/.test(e.name) && !/\.min\.js$/.test(e.name)) {
          // JS token objects ({ colorNeutralForeground3Hover: ... }) read as
          // the $name the docs give them.
          parts.push(fs.readFileSync(p, 'utf8').replace(/\b([a-z][a-zA-Z0-9]+)(?=\s*:)/g, '$$$1'));
        }
      }
    };
    scan(path.join(ROOT, 'node_modules/bootstrap/scss'));
    const carbon = path.join(ROOT, 'node_modules/@carbon');
    for (const d of fs.existsSync(carbon) ? fs.readdirSync(carbon) : []) scan(path.join(carbon, d, 'scss'));
    scan(path.join(ROOT, 'node_modules/@fluentui/tokens/lib'));
    EXTERNAL = parts.join('\n');
  }
  return EXTERNAL;
}

const anchorCache = new Map();
function anchors(doc) {
  if (!anchorCache.has(doc)) {
    const set = new Set();
    const seen = new Map();
    const text = read(doc).replace(/^```[\s\S]*?^```/gm, '');
    for (const m of text.matchAll(/<a (?:id|name)="([^"]+)"/g)) set.add(m[1]);
    for (const m of text.matchAll(/^#{1,6}\s+(.*)$/gm)) {
      let slug = m[1].trim().toLowerCase().replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
      const n = seen.get(slug) || 0;
      seen.set(slug, n + 1);
      if (n) slug += `-${n}`;
      set.add(slug);
    }
    anchorCache.set(doc, set);
  }
  return anchorCache.get(doc);
}

// Relative links: [text](target), ![alt](target), [label]: target and an HTML
// href or src outside code. The target resolves from the linking file to a
// file or directory of the repository, spelled exactly as it is on disk (a
// case-insensitive disk would let a wrong case through), and an anchor to a
// heading or an <a id> of a Markdown file.
function checkLinks(failures) {
  const dirs = new Set(['.']);
  for (const f of FILES) for (let d = path.posix.dirname(f); d !== '.'; d = path.posix.dirname(d)) dirs.add(d);
  const linked = new Set();
  for (const file of [...docFiles({ records: true }), 'CHANGELOG.md', 'CLAUDE.md']) {
    const text = read(file);
    const { masked } = code(text);
    const prose = masked.replace(/(`+)[^`][\s\S]*?\1(?!`)/g, (s) => s.replace(/[^\n]/g, ' '));
    const found = [
      ...prose.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g),
      ...prose.matchAll(/^ {0,3}\[[^\]]+\]:\s+<?([^\s>]+)/gm),
      ...prose.matchAll(/<[a-z][^>]*?\s(?:href|src)="([^"]*)"/g),
    ];
    for (const m of found) {
      if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(m[1])) continue;
      checked.links++;
      const where = `${file}:${lineAt(text, m.index)}`;
      const hash = m[1].indexOf('#');
      const p = hash < 0 ? m[1] : m[1].slice(0, hash);
      const anchor = hash < 0 ? '' : m[1].slice(hash + 1);
      const doc = p ? path.posix.join(path.posix.dirname(file), p).replace(/\/$/, '') : file;
      if (file === 'docs/README.md') linked.add(doc);
      if (!FILES.has(doc) && !dirs.has(doc)) failures.push(`${where}: link to missing ${doc}`);
      else if (hash >= 0 && doc.endsWith('.md') && !anchors(doc).has(anchor)) failures.push(`${where}: link to #${anchor}, which ${doc} has no heading for`);
    }
  }
  for (const d of docFiles()) if (d.startsWith('docs/') && d !== 'docs/README.md' && !linked.has(d)) failures.push(`docs/README.md: does not link to ${d}`);
}

const PATH = /(?<![\w./-])((?:src|test|docs|demo|scripts|dist|\.github)\/[\w.<>*{},/-]*[\w>*/])/g;

function checkSpanOrBlock(t, where, failures, collect, { classes = true } = {}) {
  // Paths.
  for (const m of t.matchAll(PATH)) {
    checked.paths++;
    let p = m[1];
    if (ALLOW.paths.has(p) || [...ALLOW.paths].some((a) => p.startsWith(a))) continue;
    if (p.endsWith('/')) {
      if (![...FILES].some((f) => f.startsWith(p)) && !placeholder.test(p)) failures.push(`${where}: no directory ${p}`);
      else if (placeholder.test(p) && ![...FILES].some((f) => pattern(p.slice(0, -1)).test(f.slice(0, f.lastIndexOf('/'))))) failures.push(`${where}: nothing matches ${p}`);
      continue;
    }
    if (!has(FILES, p) && !(placeholder.test(p) && [...FILES].some((f) => pattern(`${p}*`).test(f)))) {
      // A directory without a trailing slash (`src/components`).
      if (![...FILES].some((f) => f.startsWith(`${p}/`))) failures.push(`${where}: no file ${p}`);
    }
  }
  // npm scripts and suites.
  for (const m of t.matchAll(/npm run ([\w:-]+)/g)) if (!pkg.scripts[m[1]]) failures.push(`${where}: npm run ${m[1]}: no such script in package.json`);
  for (const m of t.matchAll(/node test\/run\.js((?: +[\w-]+)+)/g)) {
    for (const s of m[1].trim().split(/\s+/).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--jobs')) if (!SUITES.includes(s)) failures.push(`${where}: node test/run.js ${s}: no such suite`);
  }
  // Package specifiers.
  for (const m of t.matchAll(/(?<![\w/@.-])(pkg:)?(m3x(?:\/[\w.<>*/-]*[\w>*])?)(?![\w.-])/g)) {
    const spec = m[2];
    if (spec === 'm3x' && !m[1] && !/["']m3x["']|install m3x/.test(t)) continue; // the name in prose
    const plain = !m[1] && /^m3x\/src(\/|$)/.test(spec);
    collect.specifiers.push({ spec, sass: Boolean(m[1]) || plain || /@use\s+["'](pkg:)?m3x/.test(t.slice(Math.max(0, m.index - 10), m.index + 1)), plain, where });
  }
  // Custom properties.
  for (const m of t.matchAll(/(?<![\w-])(--(?:md|m3|ui|bs|_|<p>|<prefix>)[\w*<>{},.-]*[\w*>}])/g)) checkProperty(m[1], where, failures);
  // Classes.
  if (classes) {
    for (const c of classesInText(t)) {
      if (/^(m3|ui|<p>|<prefix>)-/.test(c) || /^[a-z]/.test(c)) checkClass(c, where, failures);
    }
  }
  // Sass variables (not `${...}` template literals or JSON paths into a
  // token export).
  for (const m of t.matchAll(/(?<![\w$])\$([a-zA-Z][\w-]*\*?)/g)) {
    const name = m[1].replace(/-$/, '-*');
    if (ALLOW.sass.has(name) || /^(extensions|value|type|description)$/.test(name)) continue;
    const re = new RegExp(`\\$${name.replace(/\*$/, '[\\w-]+')}(?![\\w-])`);
    if (!re.test(SRC_TEXT) && !re.test(external())) failures.push(`${where}: Sass variable $${name} is not in src/ or the design systems' own sources in node_modules`);
  }
  // Mixins and functions through a namespace: m3.x, m.x, t.x, fn.x.
  // (m3.x, the public API, is checked against the module by checkPublicApi.)
  for (const m of t.matchAll(/(@include\s+)?(?<![\w.$-])(m|t|fn|base|neutral|catalog)\.([a-z][\w-]*)(\s*\()?/g)) {
    if (!m[1] && !m[4] && !/^[\w]+\.[\w-]+$/.test(t.trim())) continue;
    m.splice(1, 1);
    if (!DEFINED.has(m[2])) failures.push(`${where}: ${m[1]}.${m[2]} is no mixin or function in src/`);
  }
  // Bare kebab-case identifiers.
  const bare = t.trim();
  if (/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(bare) && !ALLOW.identifiers.has(bare) && !CORPUS.includes(bare)) failures.push(`${where}: \`${bare}\` appears nowhere in src/, scripts/ or a build`);
}

// ---------------------------------------------------------------------------

const SUITES = (() => {
  const m = read('test/run.js').match(/const SUITES = \[([\s\S]*?)\];/);
  return [...m[1].matchAll(/'([\w-]+)'/g)].map((x) => x[1]);
})();

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const number = (n) => (n <= 20 ? WORDS[n] : `${['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty'][Math.floor(n / 10)]}${n % 10 ? `-${WORDS[n % 10]}` : ''}`);

function checkSuites(failures) {
  const section = read('docs/testing.md');
  const described = [...section.matchAll(/^- \*\*([\w -]+)\*\* \(`test\/([\w-]+)\.js`/gm)];
  const names = described.map((m) => m[2]);
  for (const m of described) {
    if (m[1].replace(/ /g, '-') !== m[2]) failures.push(`docs/testing.md: **${m[1]}** is described as test/${m[2]}.js`);
    if (!SUITES.includes(m[2])) failures.push(`docs/testing.md: ${m[2]} is not a suite in test/run.js`);
  }
  for (const s of SUITES) if (!names.includes(s)) failures.push(`docs/testing.md: suite ${s} (test/run.js) is not described`);
  const count = section.match(/runs ([\w-]+) suites/);
  if (!count || count[1] !== number(SUITES.length)) failures.push(`docs/testing.md: says "${count ? count[1] : '?'}" suites; test/run.js has ${number(SUITES.length)}`);
}

// The Sass API block of docs/sass-api.md lists exactly the configuration
// src/_config.scss takes.
function checkConfig(failures) {
  const config = new Set([...read('src/_config.scss').matchAll(/^\$([\w-]+):[^;]*?!default/gms)].map((m) => m[1]));
  const block = read('docs/sass-api.md').match(/^# Sass API[\s\S]*?```scss\n([\s\S]*?)```/m);
  if (!block) return failures.push('docs/sass-api.md: no ```scss block under "# Sass API"');
  const listed = new Set([...block[1].matchAll(/^\s*\$([\w-]+):/gm)].map((m) => m[1]));
  for (const v of config) if (!listed.has(v)) failures.push(`docs/sass-api.md: $${v} (src/_config.scss) is not listed`);
  for (const v of listed) if (!config.has(v)) failures.push(`docs/sass-api.md: $${v} is not a !default in src/_config.scss`);
}

// Sizes: README tables "| Theme | Default, minified | gzip | With Bootstrap, minified | gzip |"
// and the button-only one.
const KB = (n) => Math.round(n / 1024);
// In the README's order.
const TITLE = { material: 'Material', neutral: 'Neutral', apple: 'Apple', fluent: 'Fluent 2', bootstrap: 'Bootstrap', carbon: 'Carbon' };
async function measure(compile) {
  const rows = {};
  const jobs = [];
  for (const [name, t] of builds) {
    const full = fs.readFileSync(path.join(DIST, distFile(t.out[0], 'bootstrap', true)));
    const core = fs.readFileSync(path.join(DIST, distFile(t.out[0], 'core', true)));
    rows[name] = { full: [full.length, zlib.gzipSync(full).length], core: [core.length, zlib.gzipSync(core).length] };
    for (const [key, build] of [['button', 'bootstrap'], ['buttonCore', 'core']]) {
      jobs.push(compile(`@use "${BUILDS[build].entry(name).replace('.scss', '')}" with ($components: ("button",));`, { style: 'compressed' }).then((css) => {
        rows[name][key] = [Buffer.byteLength(css), zlib.gzipSync(css).length];
      }));
    }
  }
  await Promise.all(jobs);
  return rows;
}

function sizeTables(rows) {
  const t1 = ['| Theme | Default, minified | gzip | With Bootstrap, minified | gzip |', '|---|---|---|---|---|'];
  const t2 = ['| Theme | `$components: ("button")` | gzip | with the Bootstrap layer | gzip |', '|---|---|---|---|---|'];
  for (const name of Object.keys(TITLE).filter((n) => rows[n])) {
    const r = rows[name];
    t1.push(`| ${TITLE[name] || name} | ${KB(r.core[0])} KB | ${KB(r.core[1])} KB | ${KB(r.full[0])} KB | ${KB(r.full[1])} KB |`);
    t2.push(`| ${TITLE[name] || name} | ${KB(r.buttonCore[0])} KB | ${KB(r.buttonCore[1])} KB | ${KB(r.button[0])} KB | ${KB(r.button[1])} KB |`);
  }
  return [t1.join('\n'), t2.join('\n')];
}

// "~28KB minified, about 3% of the bundle" and "$enable-shape-library: false
// takes its button-only build to 161 KB".
async function checkShapeFigures(compile, failures) {
  // The default build (test/components.js holds that dist/ is this entry's
  // output).
  const full = fs.readFileSync(path.join(DIST, distFile('m3x', 'core', true)), 'utf8').replace(/\n*\/\*# sourceMappingURL=[^*]*\*\/\n*$/, '');
  const [without, coreButton] = await Promise.all([
    compile('@use "src/index" with ($enable-shape-library: false);', { style: 'compressed' }),
    compile('@use "src/index" with ($components: ("button",), $enable-shape-library: false);', { style: 'compressed' }),
  ]);
  // The difference between two dist builds: the one without the library
  // through the same optimizer.
  const lib = full.length - optimize({ css: without }, null).min.css.length;
  const said = matches(/largest single block of CSS m3x emits \(~(\d+)KB minified,\s+about (\d+)% of the bundle\)/g);
  if (!said.length) failures.push('docs: the shape library\'s size ("~NKB minified, about N% of the bundle") is missing');
  for (const { m, file } of said) {
    if (Math.abs(+m[1] - KB(lib)) > 1) failures.push(`${file}: the shape library is ${KB(lib)}KB minified, not ~${m[1]}KB`);
    if (Math.abs(+m[2] - (100 * lib) / full.length) > 1) failures.push(`${file}: the shape library is ${((100 * lib) / full.length).toFixed(1)}% of the bundle, not about ${m[2]}%`);
  }
  for (const { m, file } of matches(/\(~(\d+)KB\)/g)) if (Math.abs(+m[1] - KB(lib)) > 1) failures.push(`${file}: the shape library is ${KB(lib)}KB minified, not ~${m[1]}KB`);
  const builds = matches(/button-only build to (\d+) KB/g);
  if (!builds.length) failures.push(`docs: no page says what $enable-shape-library: false takes the button-only build to (${KB(coreButton.length)} KB)`);
  for (const { m, file } of builds) if (Math.abs(+m[1] - KB(coreButton.length)) > Math.max(1, KB(coreButton.length) * SIZE_SLACK)) failures.push(`${file}: $enable-shape-library: false takes the button-only build to ${KB(coreButton.length)} KB, not ${m[1]} KB`);
}

function checkSizes(rows, failures) {
  const readme = read('README.md');
  const close = (doc, real) => Math.abs(doc - KB(real)) <= Math.max(1, KB(real) * SIZE_SLACK);
  for (const [name, r] of Object.entries(rows)) {
    const title = TITLE[name];
    const full = readme.match(new RegExp(`^\\| ${title} \\| (\\d+) KB \\| (\\d+) KB \\| (\\d+) KB \\| (\\d+) KB \\|$`, 'gm')) || [];
    if (full.length !== 2) {
      failures.push(`README.md: expected two size rows for ${title}, found ${full.length}`);
      continue;
    }
    const [a, b] = full.map((row) => row.slice(title.length + 3).match(/\d+/g).map(Number));
    const want = [[a, [...r.core, ...r.full], 'whole'], [b, [...r.buttonCore, ...r.button], 'button-only']];
    for (const [doc, real, label] of want) {
      const cols = ['min', 'gzip', 'with Bootstrap min', 'with Bootstrap gzip'];
      doc.forEach((d, i) => {
        if (!close(d, real[i])) failures.push(`README.md: ${title} ${label} ${cols[i]} says ${d} KB, the build is ${KB(real[i])} KB (node test/docs.js --sizes)`);
      });
    }
  }
}

// Package specifiers through `exports`, from a simulated install.
function checkSpecifiers(specs, failures) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm3x-docs-'));
  try {
    fs.mkdirSync(path.join(dir, 'node_modules'));
    fs.symlinkSync(ROOT, path.join(dir, 'node_modules', 'm3x'), 'dir');
    fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"consumer","private":true}\n');
    const names = builds.map(([n]) => n);
    const files = builds.map(([, t]) => t.out[0]);
    const ids = new Map();
    for (const s of specs) {
      const subs = /<name>/.test(s.spec) ? (/themes\//.test(s.spec) ? names : files).map((n) => s.spec.replace('<name>', n)) : [s.spec];
      for (const id of subs) ids.set(`${s.sass ? 'sass' : 'style'} ${id}`, { ...s, id });
    }
    // `@use "m3x/src/..."` without pkg: is found on a node_modules load path,
    // not through exports: it names a file or a directory's index.
    for (const s of [...ids.values()].filter((x) => x.plain)) {
      const rel = s.id.replace(/^m3x\/?/, '');
      const isFile = (f) => fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).isFile();
      const ok = ['.scss', '/index.scss', '/_index.scss'].some((ext) => isFile(rel + ext)) || isFile(rel.replace(/([\w-]+)$/, '_$1.scss'));
      if (!ok) failures.push(`${s.where}: Sass ${s.id} names no file under node_modules/m3x`);
    }
    // One node process per condition resolves every id.
    for (const cond of ['style', 'sass']) {
      const list = [...ids.values()].filter((s) => (cond === 'sass') === s.sass && !s.plain && !s.id.endsWith('/'));
      if (!list.length) continue;
      const script = `for (const id of ${JSON.stringify(list.map((s) => s.id))}) { try { const f = require.resolve(id); console.log(id + '\\t' + (require('fs').existsSync(f) ? 'ok' : 'missing ' + f)); } catch (e) { console.log(id + '\\t' + e.code); } }`;
      const out = execFileSync(process.execPath, [`--conditions=${cond}`, '-e', script], { cwd: dir, encoding: 'utf8' });
      const result = new Map(out.trim().split('\n').map((l) => l.split('\t')));
      for (const s of list) {
        const r = result.get(s.id);
        // Sass resolves a bare directory (m3x/src/themes/neutral) to its index.
        const sassDir = cond === 'sass' && r !== 'ok' && /^m3x\/src(\/|$)/.test(s.id) && fs.existsSync(path.join(ROOT, s.id.replace(/^m3x\/?/, ''), 'index.scss'));
        if (r !== 'ok' && !sassDir) failures.push(`${s.where}: ${s.sass ? 'Sass ' : ''}${s.id} does not resolve through package.json exports (${r})`);
      }
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  // `files` holds every export target.
  const values = (x) => (typeof x === 'string' ? [x] : Object.values(x).flatMap(values));
  const targets = values(pkg.exports).map((s) => s.slice(2).split('/')[0]).filter((s) => s && s !== 'package.json' && !s.includes('*'));
  for (const t of new Set(targets)) if (!pkg.files.includes(t)) failures.push(`package.json: exports point into ${t}/, which "files" leaves out`);
}

// Sass examples: those that @use the package compile; those that include
// the public API as m3 compile with it loaded.
async function checkExamples(blocks, compile, failures) {
  const jobs = [];
  for (const b of blocks.filter((x) => x.lang === 'scss')) {
    const where = `${b.file}:${b.line}`;
    let source = b.body;
    if (/\.\.\.|…/.test(source)) continue; // an outline, not an example (the Sass API block is checked by checkConfig)
    // pkg:m3x and m3x/src resolve as a consumer's would: pkg: through
    // exports' sass condition (checked by checkSpecifiers), m3x/src through
    // node_modules.
    source = source
      .replace(/(["'])pkg:m3x\/themes\/([\w-]+)\/compat\1/g, '"src/themes/$2/compat"')
      .replace(/(["'])pkg:m3x\/themes\/([\w-]+)\1/g, '"src/themes/$2/index"')
      .replace(/(["'])(?:pkg:m3x|m3x\/src)\1/g, '"src/index"')
      .replace(/(["'])m3x\/src\/themes\/([\w<>-]+)\1/g, '"src/themes/$2/index"');
    const uses = [...source.matchAll(/@use\s+"([^"]+)"/g)].map((m) => m[1]);
    if (!uses.length) {
      if (!/\bm3\./.test(source)) continue;
      source = `@use "src/index" as m3 with ($components: ("button",));\n${source}`;
    }
    // Several @use of one module with different configs are alternatives:
    // compile each line on its own.
    const lines = source.split('\n');
    const useLines = lines.filter((l) => /^@use /.test(l));
    const rest = lines.filter((l) => !/^@use /.test(l)).join('\n');
    const variants = useLines.length > 1 && !rest.trim() ? useLines : [source];
    for (const v of variants) {
      // A comment that lists what the example emits (`// --acme-sys-color-primary,
      // .ax-btn`) is a claim about the output.
      const promised = variants.length === 1 ? [...v.matchAll(/\/\/([^\n]*)/g)].flatMap((c) => [...c[1].matchAll(/(?<![\w-])(--[a-z][\w-]*|\.[a-z][\w-]*)/g)].map((x) => x[1])) : [];
      jobs.push(compile(v, {}).then((css) => {
        for (const name of promised) if (!css.includes(name)) failures.push(`${where}: the example's comment names ${name}, which its build does not emit`);
      }, (e) => failures.push(`${where}: example does not compile: ${e.message.split('\n')[0]}\n    ${v.split('\n')[0]}`)));
    }
  }
  await Promise.all(jobs);
}

// docs/sass-api.md's list of forwarded functions and mixins is real public API.
async function checkPublicApi(compile, failures) {
  // The custom colour docs/color.md configures emits the roles and utilities it
  // names.
  const custom = await compile('@use "src/index" with ($components: ("button",), $custom-colors: ("brand": #ff6f00));', {});
  for (const name of ['--md-extended-color-brand', '--md-extended-color-on-brand', '--md-extended-color-brand-container', '--md-extended-color-on-brand-container', '.m3-surface-brand-strong', '.m3-surface-brand', '.m3-tone-brand', '.m3-text-brand']) {
    if (!new RegExp(`${name.replace('.', '\\.')}(?![\\w-])`).test(custom)) failures.push(`docs/color.md: $custom-colors: ("brand": ...) emits no ${name}`);
  }

  const para = read('docs/sass-api.md').match(/Functions and mixins are forwarded[\s\S]*?\n\n/);
  if (!para) return failures.push('docs/sass-api.md: the "Functions and mixins are forwarded" paragraph is missing');
  const named = [...para[0].matchAll(/`([a-z][\w-]*)\(/g)].map((m) => m[1]).concat([...para[0].matchAll(/\(`([a-z][\w-]*)`,/g)].map((m) => m[1]));
  const css = await compile('@use "sass:meta"; @use "sass:map"; @use "sass:string"; @use "src/index" as m3 with ($components: ("button",)); /*! API #{map.keys(meta.module-functions("m3"))}, #{map.keys(meta.module-mixins("m3"))} */', {});
  const api = new Set(css.match(/API ([^*]*)\*\//)[1].split(/,\s*/).map((s) => s.trim()));
  for (const n of new Set(named)) if (!api.has(n)) failures.push(`docs/sass-api.md: ${n}() is not a function or mixin of @use "m3x/src" as m3`);
  for (const { m, file } of matches(/(?:@include |\b)m3\.([a-z][\w-]*)/g)) if (!api.has(m[1]) && !/^(css|min)$/.test(m[1])) failures.push(`${file}: m3.${m[1]} is not public API of @use "m3x/src" as m3`);
}

// Demo pages: class attributes name classes of the stylesheet the page links,
// or the page's own. Another build having the class is no help to the page: a
// Bootstrap class on a page with the core build draws nothing.
const DEMOS = walk('demo').filter((f) => f.endsWith('.html'));
function checkDemos(failures) {
  const sheets = new Map();
  for (const f of DEMOS) {
    const html = read(f);
    const linked = [...html.matchAll(/<link rel="stylesheet"[^>]*href="([^"]*\/dist\/[^"]*)"/g)].map((m) => path.posix.join(path.posix.dirname(f), m[1]));
    if (linked.length !== 1) { failures.push(`${f}: links ${linked.length} of the library's stylesheets, not one`); continue; }
    const [sheet] = linked;
    if (!fs.existsSync(path.join(ROOT, sheet))) { failures.push(`${f}: links ${sheet}, which the build does not write`); continue; }
    if (!sheets.has(sheet)) sheets.set(sheet, classesIn(cssOf(path.posix.relative('dist', sheet))));
    const drawn = sheets.get(sheet);
    const own = new Set();
    for (const st of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) for (const c of classesIn(st[1])) own.add(c);
    const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
    const body = html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, (s) => s.replace(/[^\n]/g, ' ')).replace(/<style[^>]*>[\s\S]*?<\/style>/g, (s) => s.replace(/[^\n]/g, ' '));
    for (const m of body.matchAll(/class="([^"]*)"/g)) {
      for (const c of m[1].split(/\s+/).filter(Boolean)) {
        if (own.has(c) || drawn.has(c) || ALLOW.classes.has(c)) continue;
        // A hook for the page's script, not a style.
        if (new RegExp(`['".]${c}\\b`).test(scripts)) continue;
        failures.push(`${f}:${lineAt(html, m.index)}: class ${c} is not in ${sheet}, which the page links, nor the page's own`);
      }
    }
    for (const m of body.matchAll(/<code>([\s\S]*?)<\/code>/g)) {
      const t = m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
      const where = `${f}:${lineAt(html, m.index)}`;
      for (const c of classesInText(t)) if (/^(m3|ui)-/.test(c)) checkClass(c, where, failures);
      for (const p of t.matchAll(/(?<![\w-])(--(?:md|m3|ui|bs)-[\w*<>-]*[\w*>])/g)) checkProperty(p[1], where, failures);
    }
  }
}

// Classes a build draws that no document names (wildcards such as
// `.m3-only-*` count as naming what they match).
function undocumented() {
  const wild = [...MENTIONED].filter((n) => placeholder.test(n) && !/^(m3|ui|<p>|<prefix>)-[*<]/.test(n)).map(pattern);
  const named = (c) => MENTIONED.has(c) || wild.some((re) => re.test(c));
  const m3 = [...classesIn(material)].filter((c) => c.startsWith('m3-') && !named(c));
  const uiOnly = [...classesIn(ui)].filter((c) => c.startsWith('ui-') && !classesIn(material).has(c.replace(/^ui-/, 'm3-')) && !named(c) && !named(c.replace(/^ui-/, 'm3-')));
  return [...m3, ...uiOnly].sort();
}

async function run() {
  const failures = [];
  const collect = { spans: [], blocks: [], specifiers: [] };
  for (const d of DOCS) checkDoc(d, failures, collect);
  for (const c of undocumented()) failures.push(`.${c} is drawn by a build but named in no document (docs/components/ and docs/utilities.md list every class)`);
  checkLinks(failures);
  checkSuites(failures);
  checkConfig(failures);
  checkDemos(failures);
  checkSpecifiers(collect.specifiers, failures);
  if (!pkg.files.includes('dist') || !pkg.files.includes('src')) failures.push('package.json: "files" must hold src and dist');

  const sass = pool(Math.min(4, os.cpus().length));
  try {
    const compile = (source, options) => sass.compile(source, options);
    await Promise.all([
      checkExamples(collect.blocks, compile, failures),
      checkPublicApi(compile, failures),
      measure(compile).then((rows) => checkSizes(rows, failures)),
      checkShapeFigures(compile, failures),
    ]);
  } finally {
    await sass.close();
  }
  console.log(`docs: ${failures.length ? `${failures.length} failure(s)` : 'OK'} (${DOCS.length} documents and ${DEMOS.length} demo pages: ${collect.spans.length} code spans, ${collect.blocks.length} code blocks, ${Object.entries(checked).map(([k, n]) => `${n} ${k}`).join(', ')})`);
  return failures;
}

module.exports = { run };
if (require.main === module) {
  if (process.argv.includes('--undocumented')) {
    const collect = { spans: [], blocks: [], specifiers: [] };
    for (const d of DOCS) checkDoc(d, [], collect);
    console.log(undocumented().join('\n'));
  } else if (process.argv.includes('--sizes')) {
    const sass = pool(Math.min(4, os.cpus().length));
    measure((s, o) => sass.compile(s, o)).then((rows) => {
      console.log(sizeTables(rows).join('\n\n'));
      return sass.close();
    });
  } else run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
}
