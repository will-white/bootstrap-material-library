// Static: the base is design-neutral. Base, component, compat and utility
// partials (and the shared mixins and build) may not contain:
//   - M3's names: --md-*, $sys-prefix, the library's --<prefix>-sys-* tier
//   - raw colours: #hex, rgb()/hsl()/oklch()/lab() literals, named colours
//   - theme-specific values: lengths and durations (12px, 2.5rem, 200ms,
//     fn.rem(40)), easing curves, font stacks
//   - theme branches: comparisons against the theme's name
// Values belong in src/themes/<name>/; the base reads roles (t.role(),
// t.ref()) and component tokens. Comments are ignored.
//
// A line marked `// static-ok: <reason>` is skipped; the reason is required.
//
// Allowed: 0 in any unit, percentages, unitless numbers (anatomy ratios such
// as a glyph's proportions), structural keywords (transparent, currentColor,
// none, inherit) and forced-colors system colours (Canvas, ButtonText...).
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const SCOPE = ['src/_mixins.scss', 'src/_build.scss', 'src/_catalog.scss', 'src/_selection.scss', 'src/base', 'src/components', 'src/compat', 'src/utilities'];

// Partials not yet moved onto theme roles. The full split (phase 2) empties
// this list; anything here is reported, not failed.
const PENDING = new Set(
  fs.existsSync(path.join(__dirname, 'fixtures/static-pending.json'))
    ? require('./fixtures/static-pending.json')
    : [],
);

const RULES = [
  [/--md-/, 'M3 token name (--md-*)'],
  [/\$sys-prefix/, "M3 system prefix ($sys-prefix)"],
  [/-sys-[a-z]/, 'library system tier name (--<prefix>-sys-*)'],
  [/(^|[\s:(,])#[0-9a-fA-F]{3,8}\b/, 'raw hex colour'],
  [/\b(rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(\s*[\d.]/, 'raw colour function'],
  [/:\s*(white|black|red|blue|green|gray|grey)\s*[;,)]/, 'named colour'],
  [/fn\.rem\(\s*[\d.]+\s*\)/, 'length literal via fn.rem()'],
  [/(^|[^\w$#.-])(?!0(px|rem|em|ms|s)\b)\d*\.?\d+(px|rem|em|ms|s)\b/, 'length or duration literal'],
  [/cubic-bezier\(|linear\(\s*0/, 'easing curve literal'],
  [/\b(Roboto|Helvetica|Arial|"Segoe UI"|-apple-system|SF Pro)\b/, 'font stack'],
  [/["(]motion-(duration|easing|spring)-/, "a theme's motion token name (use a motion role and slot)"],
  [/name\(\)\s*==|==\s*"(material|neutral|apple|fluent|bootstrap|carbon)"/, 'theme-name branch'],
];

// Every .scss under the scope, nested directories included, so a partial
// added in a subfolder is checked too.
function files() {
  const out = [];
  const walk = (entry) => {
    const p = path.join(ROOT, entry);
    if (fs.statSync(p).isDirectory()) {
      for (const f of fs.readdirSync(p).sort()) {
        const child = path.join(entry, f);
        if (fs.statSync(path.join(ROOT, child)).isDirectory()) walk(child);
        else if (f.endsWith('.scss')) out.push(child);
      }
    } else out.push(entry);
  };
  SCOPE.forEach(walk);
  return out;
}

// Custom properties the consumer supplies, read without a fallback on
// purpose: an anchor name a menu attaches to.
const CONSUMER_SUPPLIED = /^--[a-z0-9]+-menu-anchor$/;

// The custom properties a stylesheet reads with var() and no fallback that
// it never declares (test/components.js runs it on single-component builds).
function deadVars(text) {
  const declared = new Set([...text.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  const dead = new Set();
  for (const m of text.matchAll(/var\((--[\w-]+)\)/g)) {
    if (!declared.has(m[1]) && !CONSUMER_SUPPLIED.test(m[1])) dead.add(m[1]);
  }
  return dead;
}

// Built CSS: a var() with no fallback must name a property the stylesheet
// declares. One that nothing declares is dead -- a misspelt role in a theme
// map, a generated name that went wrong -- and computes to its initial value
// without any error at build time.
function undeclared() {
  const { built, css } = require('./lib/themes');
  const out = [];
  const fs = require('fs');
  const path = require('path');
  for (const theme of built()) {
    // The core build too: without the Bootstrap layer nothing may lean on a
    // property only that layer declares.
    const core = path.join(__dirname, '..', 'dist', theme.file.replace(/\.css$/, '.core.css'));
    for (const [file, text] of [[theme.file, css(theme)], ...(fs.existsSync(core) ? [[path.basename(core), fs.readFileSync(core, 'utf8')]] : [])]) {
    for (const name of deadVars(text)) out.push(`${file}: var(${name}) has no fallback and nothing declares ${name}`);
    }
  }
  return out;
}

// Every :hover rule in every built theme sits inside @media (hover: hover),
// so a tap on a touch screen never leaves a hover state behind (m.hover,
// m.hover-selector). Hover that moves something is held to
// (pointer: fine) as well by the motion suite (R9).
function ungatedHover() {
  const { built, css } = require('./lib/themes');
  const out = [];
  for (const theme of built()) {
    const text = css(theme).replace(/\/\*[\s\S]*?\*\//g, '');
    const stack = [];
    let start = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '{') {
        stack.push(text.slice(start, i).trim());
        start = i + 1;
      } else if (ch === '}') {
        const prelude = stack.pop();
        if (prelude && !prelude.startsWith('@') && prelude.includes(':hover') && !stack.some((c) => /\(hover:\s*hover\)/.test(c))) {
          out.push(`${theme.file}: ${prelude.replace(/\s+/g, ' ').slice(0, 100)} is not inside @media (hover: hover)`);
        }
        start = i + 1;
      } else if (ch === ';' && !stack.length) start = i + 1;
    }
  }
  return out;
}

// A custom property set to a linear() easing is set first, outside any
// @supports, to a stand-in for browsers without linear(): a cubic-bezier
// that is not ease-in (both control points on or below the diagonal). Material's springs and
// the base's (spring:, stand-in:) roles both work this way; a bare linear()
// would leave those browsers on `ease`.
function springStandIns() {
  const { built, css } = require('./lib/themes');
  const out = [];
  for (const theme of built()) {
    const text = css(theme).replace(/\/\*[\s\S]*?\*\//g, '');
    const first = new Map();
    for (const m of text.matchAll(/(--[\w-]+):\s*([^;}]+)[;}]/g)) if (!first.has(m[1])) first.set(m[1], [m[2].trim(), m.index]);
    for (const m of text.matchAll(/(--[\w-]+):\s*linear\(/g)) {
      const [value, at] = first.get(m[1]);
      const bez = /^cubic-bezier\(([^)]+)\)$/.exec(value);
      if (!bez) out.push(`${theme.file}: ${m[1]} has no cubic-bezier stand-in before its linear() spring (first set to ${value.slice(0, 40)})`);
      else if (at >= m.index) out.push(`${theme.file}: ${m[1]}'s stand-in comes after its spring`);
      else if (((n) => n[1] <= n[0] && n[3] <= n[2])(bez[1].split(',').map(Number))) out.push(`${theme.file}: ${m[1]}'s stand-in ${value} is ease-in`);
    }
  }
  return out;
}

// Strip // and /* */ comments, keeping line numbers.
function code(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .split('\n')
    .map((l) => {
      let inStr = null;
      for (let i = 0; i < l.length; i++) {
        const c = l[i];
        if (inStr) { if (c === inStr && l[i - 1] !== '\\') inStr = null; continue; }
        if (c === '"' || c === "'") inStr = c;
        else if (c === '/' && l[i + 1] === '/' && l[i - 1] !== ':') return l.slice(0, i);
      }
      return l;
    });
}

async function run() {
  const failures = [];
  const pending = [];
  let checked = 0;
  for (const file of files()) {
    const raw = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const rawLines = raw.split('\n');
    const lines = code(raw);
    const hits = [];
    lines.forEach((line, i) => {
      // Feature queries test syntax, they do not style anything.
      if (/^\s*@supports\b/.test(line)) return;
      // A structural number that only looks like a design value carries its
      // reason on the line: `// static-ok: <reason>` (a reason is required).
      if (/\/\/\s*static-ok:\s*\S/.test(rawLines[i] || '')) return;
      for (const [re, what] of RULES) {
        if (re.test(line)) hits.push(`${file}:${i + 1} ${what}: ${line.trim().slice(0, 100)}`);
      }
    });
    if (PENDING.has(file)) {
      pending.push(`${file} (${hits.length})`);
      continue;
    }
    checked++;
    failures.push(...hits);
  }
  const hover = ungatedHover();
  if (!hover.length) console.log('[static] every :hover rule in every built theme is inside @media (hover: hover): ok');
  failures.push(...hover);
  const springs = springStandIns();
  if (!springs.length) console.log('[static] every linear() spring in every built theme has a cubic-bezier stand-in before it: ok');
  failures.push(...springs);
  const dead = undeclared();
  if (!dead.length) console.log('[static] every var() without a fallback in every built theme names a declared property: ok');
  failures.push(...dead);
  if (pending.length) console.log(`[static] not yet split from Material (reported only): ${pending.join(', ')}`);
  if (!failures.length) console.log(`[static] ${checked} base/component partials carry no M3 names, raw colours or theme values: ok`);
  if (process.env.STATIC_ALL) return failures;
  return failures.length > 40 ? [...failures.slice(0, 40), `... and ${failures.length - 40} more`] : failures;
}

module.exports = { run, deadVars };
if (require.main === module) {
  run().then((f) => { f.forEach((x) => console.log('  ' + x)); process.exit(f.length ? 1 : 0); });
}
