// Shrinks a compiled stylesheet without changing what it does: the build's
// last step (scripts/build.js), for the files in dist/.
//
// Sass writes every rule where its mixin was included, so the same
// declarations recur in rule after rule and the same @media wrapper opens
// once per component. This pass regroups them:
//
//   1. merges rules with the same selector, rules with the same
//      declarations (their selector lists joined), and at-rules with the
//      same prelude (@media, @supports, @container, @scope, @starting-style);
//   2. moves declarations that several rules share into one rule over all
//      their selectors, where that saves several times the selector text it
//      repeats (WORTH);
//   3. drops a declaration repeated verbatim later in its own rule, rules
//      and conditional blocks left empty, and the whitespace Sass leaves
//      after commas in standard properties' values (tighten()).
//
// Every move stays inside its cascade layer and condition, never crosses
// @layer, @import or an at-rule this file does not know, and is made only
// where it cannot change which declaration wins on any element: for every
// property family the moved declarations set (family(): a property, its
// shorthands and longhands, its logical or physical twin and its prefixed
// alias are one family), every rule passed on the way that sets the same
// family
//
//   - styles a different box (its selectors end in other pseudo-elements),
//   - or differs in specificity from every moved selector, so the cascade
//     never reaches source order between them,
//   - or sits under a mutually exclusive media query (reduce /
//     no-preference, light / dark).
//
// Joining two selector lists is done only when both are valid in exactly the
// same browsers (validity()): a selector a browser does not know invalidates
// its whole list there, so a :has() rule never joins a plain one.
//
// The pass runs on Sass's compressed output and replays the result onto
// the expanded output node for node (pair(), rebuild()), so dist/<name>.css,
// which the browser suites load, and dist/<name>.min.css are the same
// stylesheet. test/optimize.js holds all of this to Sass's own output.
const postcss = require('postcss');

// --- selectors --------------------------------------------------------------

// Split a selector list on its top-level commas.
function splitList(sel) {
  const out = [];
  let depth = 0;
  let cur = '';
  let quote = null;
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (quote) {
      cur += ch;
      if (ch === '\\') cur += sel[++i];
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '\\') { cur += ch + sel[++i]; continue; }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// Pseudo-classes and -elements every supported browser parses (the floor in
// docs/browser-support.md: Chrome/Edge 99, Firefox 97, Safari 15.4). Anything else can
// invalidate the selector list it is in.
const SAFE_PSEUDO = new Set([
  'active', 'any-link', 'checked', 'default', 'disabled', 'empty', 'enabled', 'first-child', 'first-of-type',
  'focus', 'focus-visible', 'focus-within', 'hover', 'indeterminate', 'invalid', 'is', 'lang', 'last-child',
  'last-of-type', 'link', 'not', 'nth-child', 'nth-last-child', 'nth-last-of-type', 'nth-of-type', 'only-child',
  'only-of-type', 'optional', 'placeholder-shown', 'read-only', 'read-write', 'required', 'root', 'scope',
  'target', 'valid', 'visited', 'where',
  'after', 'backdrop', 'before', 'file-selector-button', 'first-letter', 'first-line', 'marker', 'placeholder', 'selection',
]);

// What can make a selector invalid somewhere: its unsafe pseudo names, an
// `of S` argument, an attribute flag.
function risks(sel) {
  const out = new Set();
  for (const m of sel.matchAll(/::?(-?[a-zA-Z][\w-]*)/g)) if (!SAFE_PSEUDO.has(m[1].toLowerCase())) out.add(m[0].toLowerCase());
  if (/:nth-(last-)?child\([^)]*\sof\s/i.test(sel)) out.add(':nth-child(of)');
  if (/\s[is]\s*\]/i.test(sel)) out.add('[flag]');
  return out;
}

// A selector split into its text outside forgiving :is()/:where()
// arguments and the arguments themselves.
function forgiving(sel) {
  let outer = '';
  const inner = [];
  for (let i = 0; i < sel.length;) {
    const m = /^:(is|where|-webkit-any|matches)\(/i.exec(sel.slice(i));
    if (m) {
      const end = readParens(sel, i + m[0].length - 1);
      inner.push(sel.slice(i + m[0].length, end - 1));
      outer += ':is()';
      i = end;
    } else {
      outer += sel[i++];
    }
  }
  return { outer, inner };
}

// The set of browsers a rule's selector list is valid in, as a key: lists
// with equal keys are valid in the same browsers. null when that cannot be
// told: a risky selector inside :is()/:where(), whose forgiving parsing keeps
// the list valid where the selector is not.
function validity(rule) {
  if (rule._validity !== undefined) return rule._validity;
  const all = new Set();
  let key = '';
  for (const sel of rule._sels) {
    const { outer, inner } = forgiving(sel);
    if (inner.some((arg) => risks(arg).size)) { key = null; break; }
    for (const x of risks(outer)) all.add(x);
  }
  if (key !== null) key = [...all].sort().join(' ');
  rule._validity = key;
  return key;
}

// Selectors Level 4 specificity of one complex selector as "a,b,c", or null
// when it can differ between browsers (a risky argument of :is(), dropped by
// forgiving parsing where unsupported).
function readParens(sel, i) {
  let depth = 0;
  let quote = null;
  for (let j = i; j < sel.length; j++) {
    const ch = sel[j];
    if (quote) {
      if (ch === '\\') j++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '\\') { j++; continue; }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')' && --depth === 0) return j + 1;
  }
  throw new Error(`optimize: unbalanced parentheses in ${sel}`);
}
const LEGACY_PSEUDO_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter']);
function specificityOf(sel) {
  let a = 0;
  let b = 0;
  let c = 0;
  const maxOf = (list) => {
    let best = [0, 0, 0];
    for (const s of splitList(list)) {
      const v = specificityOf(s);
      if (!v) return null;
      if (v[0] > best[0] || (v[0] === best[0] && (v[1] > best[1] || (v[1] === best[1] && v[2] > best[2])))) best = v;
    }
    return best;
  };
  let i = 0;
  const ident = () => {
    while (i < sel.length && /[\w\-\\\u0080-\uffff]/.test(sel[i])) i += sel[i] === '\\' ? 2 : 1;
  };
  while (i < sel.length) {
    const ch = sel[i];
    if (' \n\t>+~*,'.includes(ch)) { i++; continue; }
    if (ch === '#') { a++; i++; ident(); continue; }
    if (ch === '.') { b++; i++; ident(); continue; }
    if (ch === '[') {
      b++;
      let quote = null;
      for (i++; i < sel.length; i++) {
        const q = sel[i];
        if (quote) { if (q === '\\') i++; else if (q === quote) quote = null; continue; }
        if (q === '"' || q === "'") quote = q;
        else if (q === ']') { i++; break; }
      }
      continue;
    }
    if (ch === ':') {
      const element = sel[i + 1] === ':';
      const m = sel.slice(i).match(/^::?(-?[a-zA-Z][\w-]*)/);
      if (!m) return null;
      const name = m[1].toLowerCase();
      i += m[0].length;
      let arg = null;
      if (sel[i] === '(') {
        const end = readParens(sel, i);
        arg = sel.slice(i + 1, end - 1);
        i = end;
      }
      if (element || LEGACY_PSEUDO_ELEMENTS.has(name)) { c++; continue; }
      if (name === 'where') continue;
      let inner = null;
      if (name === 'is' || name === 'not' || name === 'has') {
        if (name === 'is' && risks(arg).size) return null;
        inner = maxOf(arg);
      } else if ((name === 'nth-child' || name === 'nth-last-child') && arg && /\sof\s/i.test(arg)) {
        b++;
        inner = maxOf(arg.replace(/^[\s\S]*?\sof\s/i, ''));
      } else if (SAFE_PSEUDO.has(name) || arg === null || name === 'dir' || name === 'state') {
        b++;
        continue;
      } else {
        return null; // an unknown functional pseudo-class
      }
      if (!inner) return null;
      a += inner[0];
      b += inner[1];
      c += inner[2];
      continue;
    }
    if (/[a-zA-Z_\-\\\u0080-\uffff]/.test(ch)) { c++; ident(); continue; }
    return null; // namespace prefixes, nesting: not in Sass's output
  }
  return [a, b, c];
}

// The box a selector styles: its subject's pseudo-element ('' for the
// element itself). Vendor aliases of one pseudo-element share a name.
const PSEUDO_ALIAS = { 'input-placeholder': 'placeholder', 'file-upload-button': 'file-selector-button', 'details-marker': 'marker' };
function subjectOf(sel) {
  let depth = 0;
  let last = '';
  let quote = null;
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (quote) { if (ch === '\\') i++; else if (ch === quote) quote = null; continue; }
    if (ch === '\\') { i++; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(' || ch === '[') { depth++; continue; }
    if (ch === ')' || ch === ']') { depth--; continue; }
    if (depth) continue;
    if (' >+~'.includes(ch)) { last = ''; continue; }
    if (ch === ':') {
      const m = sel.slice(i).match(/^::?(-?[a-zA-Z][\w-]*)/);
      const name = m[1].toLowerCase();
      if (sel[i + 1] === ':' || LEGACY_PSEUDO_ELEMENTS.has(name)) {
        const bare = name.replace(/^-(webkit|moz|ms|o)-/, '');
        last = `::${PSEUDO_ALIAS[bare] || bare}`;
      }
      i += m[0].length - 1;
    }
  }
  return last;
}

// --- properties -------------------------------------------------------------

// A family per property: two properties that can ever affect the same
// computed value (a shorthand and its longhands, a logical property and its
// physical twin, a property and its vendor alias) are always in the same
// family; unrelated properties sometimes are too, which only costs a merge.
// Mostly the first word of the name; the exceptions below.
const FAMILY = {
  top: 'inset', right: 'inset', bottom: 'inset', left: 'inset',
  width: 'size', height: 'size', 'inline-size': 'size', 'block-size': 'size', 'aspect-ratio': 'size',
  // `grid` once reset the gutters too
  gap: 'grid', 'row-gap': 'grid', 'column-gap': 'grid',
  columns: 'column', 'line-height': 'font',
  // white-space is a shorthand of text-wrap-mode and white-space-collapse
  white: 'white-space', 'text-wrap': 'white-space',
  'word-wrap': 'overflow-wrap', 'overflow-wrap': 'overflow-wrap',
  'text-underline': 'text-decoration', 'text-autospace': 'text-spacing',
  'vertical-align': 'baseline', 'alignment-baseline': 'baseline', 'dominant-baseline': 'baseline',
  'inset-area': 'position', corner: 'radius', 'color-adjust': 'print', page: 'break',
  'content-visibility': 'content', 'color-scheme': 'color-scheme', 'outline-offset': 'outline-offset',
};
function family(prop) {
  if (prop.startsWith('--')) return prop;
  const p = prop.toLowerCase().replace(/^-(webkit|moz|ms|o)-/, '');
  if (FAMILY[p]) return FAMILY[p];
  if (/^(min|max)-/.test(p)) return 'size';
  const words = p.split('-');
  // align-items / justify-items / place-items, and -content, -self
  if (['align', 'justify', 'place'].includes(words[0])) return `align-${words[words.length - 1]}`;
  if (words[0] === 'border' && words[words.length - 1] === 'radius') return 'radius';
  // text-decoration-color, text-emphasis-style, ...: their shorthand's
  if (words[0] === 'text') return FAMILY[`text-${words[1]}`] || `text-${words[1]}`;
  return FAMILY[words[0]] || words[0];
}

// --- nodes --------------------------------------------------------------------

const declKey = (d) => `${d.prop}:${d.value}${d.important ? '!important' : ''}`;
const isRule = (n) => n.type === 'rule' && n.nodes.every((d) => d.type === 'decl');
// At-rules whose blocks hold rules and may be merged when their preludes
// match; at-rules with no cascaded declarations, which rules may pass.
const MERGE_AT = new Set(['media', 'supports', 'container', 'scope', 'starting-style']);
const INERT_AT = new Set(['keyframes', 'font-face', 'property', 'counter-style', 'font-palette-values', 'font-feature-values', 'position-try', 'page']);
// A block that holds nothing but rules and such blocks: one that holds
// @keyframes, @font-face, @layer... stays where it is.
function isBlock(n) {
  if (n.type !== 'atrule' || !MERGE_AT.has(n.name) || !n.nodes) return false;
  if (n._pure === undefined) n._pure = n.nodes.every((c) => isRule(c) || isBlock(c));
  return n._pure;
}

// What a node can conflict on: for each property family it sets, the boxes
// (subjects) and specificities of the selectors that set it. For a block,
// the union over the rules inside it. `all` counts as family '*'.
function selectorFacts(r) {
  if (!r._selFacts) {
    const subjects = new Set();
    const specs = new Set();
    let unknownSpec = false;
    for (const sel of r._sels || splitList(r.selector)) {
      subjects.add(subjectOf(sel));
      const v = specificityOf(sel);
      if (v) specs.add(v.join(','));
      else unknownSpec = true;
    }
    r._selFacts = { subjects, specs, unknownSpec };
  }
  return r._selFacts;
}
function addFacts(byFamily, decls, sel) {
  for (const d of decls) {
    const f = d.prop.toLowerCase() === 'all' ? '*' : family(d.prop);
    let e = byFamily.get(f);
    if (!e) byFamily.set(f, (e = { subjects: new Set(), specs: new Set(), unknownSpec: false }));
    for (const v of sel.subjects) e.subjects.add(v);
    for (const v of sel.specs) e.specs.add(v);
    if (sel.unknownSpec) e.unknownSpec = true;
  }
  return byFamily;
}
function facts(n) {
  if (n._facts) return n._facts;
  const f = { byFamily: new Map(), scoped: n.type === 'atrule' && n.name === 'scope' };
  const addRule = (r) => addFacts(f.byFamily, r.nodes.filter((d) => d.type === 'decl'), selectorFacts(r));
  if (n.type === 'rule') addRule(n);
  else if (n.nodes) n.walkRules((r) => { if (r.parent.name !== 'keyframes') addRule(r); });
  n._facts = f;
  return f;
}
function forget(n) {
  delete n._block;
  for (let p = n; p && p.type !== 'root'; p = p.parent) delete p._facts;
}
const blockOf = (r) => (r._block ??= r.nodes.map(declKey).join(';'));

function excludesMedia(a, b) {
  const feature = (n) => {
    if (n.type !== 'atrule' || n.name !== 'media') return null;
    return n.params.replace(/\s+/g, '').match(/^\((prefers-reduced-motion|prefers-color-scheme|prefers-contrast|prefers-reduced-transparency|forced-colors|hover|pointer|scripting):([a-z-]+)\)$/);
  };
  const x = feature(a);
  const y = feature(b);
  return !!(x && y && x[1] === y[1] && x[2] !== y[2]);
}

const intersects = (a, b) => {
  for (const v of a) if (b.has(v)) return true;
  return false;
};

// May `m` (a rule or block, or the facts of declarations being moved) and
// `x`, a sibling, trade places?
function independent(m, x, mf = facts(m)) {
  if (x.type === 'comment') return true;
  if (x.type === 'atrule' && INERT_AT.has(x.name)) return true;
  if (x.type !== 'rule' && !isBlock(x)) return false; // @layer, @import, anything unknown
  if (x.type === 'rule' && !isRule(x)) return false;
  if (m && excludesMedia(m, x)) return true;
  return independentFacts(mf, facts(x));
}
function independentFacts(mf, xf) {
  for (const [f, a] of mf.byFamily) {
    const rivals = [];
    if (f === '*') {
      for (const [g, b] of xf.byFamily) if (!g.startsWith('--')) rivals.push(b);
    } else {
      if (xf.byFamily.has(f)) rivals.push(xf.byFamily.get(f));
      if (!f.startsWith('--') && xf.byFamily.has('*')) rivals.push(xf.byFamily.get('*'));
    }
    for (const b of rivals) {
      // @scope adds proximity to the cascade: only no shared family will do.
      if (mf.scoped || xf.scoped) return false;
      if (intersects(a.subjects, b.subjects) && (a.unknownSpec || b.unknownSpec || intersects(a.specs, b.specs))) return false;
    }
  }
  return true;
}

// --- the passes -------------------------------------------------------------

function newRule(sels, raws) {
  const r = postcss.rule({ selector: sels.join(','), raws: { ...raws } });
  r._sels = sels;
  return r;
}

function setSelectors(rule, sels, xsels) {
  rule._joined = true;
  delete rule._selFacts;
  rule._sels = sels;
  rule._xsels = xsels;
  rule.selector = sels.join(',');
  delete rule._validity;
  forget(rule);
}

// Selectors of b not already in a, appended (both lists, compressed and
// expanded, kept in step).
function joinSelectors(a, b) {
  const sels = a._sels.slice();
  const xsels = a._xsels.slice();
  b._sels.forEach((s, i) => {
    if (!sels.includes(s)) {
      sels.push(s);
      xsels.push(b._xsels[i]);
    }
  });
  return [sels, xsels];
}

// A declaration repeated verbatim later in its own rule does nothing.
function dedupe(rule, stats) {
  forget(rule);
  const seen = new Set();
  for (let i = rule.nodes.length - 1; i >= 0; i--) {
    const d = rule.nodes[i];
    if (d.type !== 'decl') continue;
    const k = declKey(d);
    if (seen.has(k)) { d.remove(); stats.duplicates++; } else seen.add(k);
  }
}

// How far back merging looks for a partner (siblings).
const REACH = 400;

function merge(container, stats) {
  let changed = true;
  while (changed) {
    changed = false;
    const nodes = container.nodes.slice();
    next: for (let i = 1; i < nodes.length; i++) {
      const b = nodes[i];
      if (!b.parent) continue;
      const rule = isRule(b);
      if (!rule && !isBlock(b)) continue;
      let up = true; // b can still move up to here
      const between = [];
      for (let j = i - 1; j >= 0 && i - j <= REACH; j--) {
        const a = nodes[j];
        if (!a.parent) continue;
        let kind = null;
        if (rule && isRule(a)) {
          if (a.selector === b.selector) kind = 'selector';
          else if (blockOf(a) === blockOf(b) && validity(a) !== null && validity(a) === validity(b)) kind = 'declarations';
        } else if (!rule && isBlock(a) && a.name === b.name && a.params === b.params) kind = 'block';
        if (kind && (up || between.every((x) => independent(a, x)))) {
          // `keep` takes the other's content; a's content stays first.
          const keep = up ? a : b;
          const drop = up ? b : a;
          if (kind === 'declarations') {
            setSelectors(keep, ...joinSelectors(a, b));
            stats.declarations++;
          } else {
            if (up) for (const n of b.nodes.slice()) a.append(n);
            else for (const n of a.nodes.slice().reverse()) b.prepend(n);
            if (kind === 'selector') { dedupe(keep, stats); stats.selectors++; } else { stats.blocks++; }
          }
          drop.remove();
          forget(keep);
          if (kind === 'block') optimizeContainer(keep, stats);
          changed = true;
          continue next;
        }
        if (up && !independent(b, a)) {
          up = false;
          if (a.type !== 'rule' && !isBlock(a) && !(a.type === 'atrule' && INERT_AT.has(a.name)) && a.type !== 'comment') break;
        }
        between.push(a);
      }
    }
  }
}

// Declarations several rules share, moved into one rule over all their
// selectors, placed in front of one of them.
// A rule that only sets custom properties, public ones among them, is a
// token table (a scheme, a contrast tier, a surface): it stays whole, so the
// expanded file still reads as one block per tier.
const isTable = (r) => r.nodes.every((d) => d.prop.startsWith('--')) && r.nodes.some((d) => !d.prop.startsWith('--_'));
const extractable = (n) => isRule(n) && validity(n) !== null && !isTable(n);

function extract(container, stats) {
  for (let round = 0; round < 4; round++) {
    const rules = container.nodes.filter(extractable);
    if (rules.length < 2) return;
    const index = new Map(); // declaration -> rules holding it
    for (const r of rules) {
      r._keys = r.nodes.map(declKey);
      for (const k of new Set(r._keys)) {
        if (!index.has(k)) index.set(k, []);
        index.get(k).push(r);
      }
    }
    // Candidate groups: what consecutive holders of a declaration share.
    const candidates = new Map();
    for (const [k, holders] of index) {
      if (holders.length < 2) continue;
      for (let h = 1; h < holders.length; h++) {
        const x = holders[h - 1];
        const y = holders[h];
        if (validity(x) !== validity(y)) continue;
        const ys = new Set(y._keys);
        const group = x._keys.filter((key) => ys.has(key));
        const id = group.join(';');
        if (!candidates.has(id)) candidates.set(id, group);
      }
    }
    const scored = [];
    for (const group of candidates.values()) {
      const size = group.reduce((s, k) => s + k.length + 1, 0);
      if (size < 24) continue;
      // Rules holding all of it.
      let holders = index.get(group[0]);
      for (const k of group.slice(1)) {
        const set = new Set(index.get(k));
        holders = holders.filter((r) => set.has(r));
      }
      if (holders.length < 2) continue;
      scored.push({ group, size, estimate: (holders.length - 1) * size });
    }
    scored.sort((p, q) => q.estimate - p.estimate);
    let applied = 0;
    for (const { group, size } of scored) if (tryExtract(container, group, size, stats)) applied++;
    for (const r of rules) delete r._keys;
    if (!applied) return;
  }
}

// An extraction is made only when it saves several times the selector text
// it repeats: a new selector list is new text to gzip, where the
// declarations it replaces were repeats gzip already shrank, so a smaller
// saving makes the minified file smaller and the gzipped one larger.
const WORTH = 4;

function tryExtract(container, group, size, stats) {
  const keys = new Set(group);
  const groupFamilies = new Set(group.map((k) => family(k.slice(0, k.indexOf(':', k.startsWith('--') ? 2 : 0)))));
  // Holders: rules with the whole group, in the same order. Whether the
  // group can leave a holder forwards (`up`: no other declaration of a group
  // family before a group declaration) or backwards (`down`: none after).
  let holders = [];
  const can = new Map();
  for (const r of container.nodes) {
    if (!extractable(r)) continue;
    const ks = r.nodes.map(declKey);
    if (!group.every((k) => ks.includes(k))) continue;
    const seq = ks.filter((k) => keys.has(k));
    if (seq.length !== group.length || seq.some((k, i) => k !== group[i])) continue;
    let seen = 0;
    let up = true;
    let down = true;
    for (const d of r.nodes) {
      if (keys.has(declKey(d))) { seen++; continue; }
      const all = d.prop.toLowerCase() === 'all';
      const touches = groupFamilies.has(family(d.prop))
        || (all && [...groupFamilies].some((f) => !f.startsWith('--')))
        || (groupFamilies.has('all') && !d.prop.startsWith('--'));
      if (!touches) continue;
      if (seen < group.length) up = false;
      if (seen > 0) down = false;
    }
    if (!up && !down) continue;
    holders.push(r);
    can.set(r, { up, down });
  }
  if (holders.length < 2) return false;
  // One validity class: keep the largest.
  const classes = new Map();
  for (const r of holders) classes.set(validity(r), (classes.get(validity(r)) || []).concat([r]));
  holders = [...classes.values()].sort((p, q) => q.length - p.length)[0];
  if (holders.length < 2) return false;

  // The new rule goes in front of one holder, the anchor; every other
  // holder's group must be able to move to it, past whatever stands
  // between. A chosen holder keeps only its other declarations: a group
  // passes those, not the group that went with it.
  const position = new Map(holders.map((r) => [r, container.index(r)]));
  const residual = new Map();
  const rest = (r) => {
    if (!residual.has(r)) residual.set(r, { byFamily: addFacts(new Map(), r.nodes.filter((d) => !keys.has(declKey(d))), selectorFacts(r)) });
    return residual.get(r);
  };
  const reaches = (r, from, to, chosen) => {
    const moved = { byFamily: addFacts(new Map(), r.nodes.filter((d) => keys.has(declKey(d))), selectorFacts(r)) };
    for (let p = from; p <= to; p++) {
      const x = container.nodes[p];
      if (chosen.has(x) ? !independentFacts(moved, rest(x)) : !independent(null, x, moved)) return false;
    }
    return true;
  };
  const choose = (a) => {
    const anchor = holders[a];
    if (!can.get(anchor).up) return null;
    const chosen = new Set([anchor]);
    for (let i = a + 1; i < holders.length; i++) {
      const r = holders[i];
      if (can.get(r).up && reaches(r, position.get(anchor), position.get(r) - 1, chosen)) chosen.add(r);
    }
    for (let i = a - 1; i >= 0; i--) {
      const r = holders[i];
      if (can.get(r).down && reaches(r, position.get(r) + 1, position.get(anchor) - 1, chosen)) chosen.add(r);
    }
    return chosen;
  };
  const step = Math.max(1, Math.floor(holders.length / 12));
  let best = null;
  let anchor = null;
  let chosen = null;
  for (let a = 0; a < holders.length; a += step) {
    const set = choose(a);
    if (!set || set.size < 2) continue;
    const list = holders.filter((r) => set.has(r));
    // Bytes: the group once instead of n times, against every selector once
    // more; a holder left empty disappears.
    const selBytes = list.reduce((sum, r) => sum + r.selector.length + 1, 0);
    const emptied = list.filter((r) => r.nodes.length === group.length);
    const gain = (list.length - 1) * size - selBytes - 2 + emptied.reduce((sum, r) => sum + r.selector.length + 2, 0);
    if (gain > selBytes * WORTH && (!best || gain > best)) { best = gain; anchor = holders[a]; chosen = list; }
  }
  if (!chosen) return false;

  let sels = [];
  let xsels = [];
  for (const r of chosen) {
    r._sels.forEach((s, i) => {
      if (!sels.includes(s)) { sels.push(s); xsels.push(r._xsels[i]); }
    });
  }
  const rule = newRule(sels, anchor.raws);
  rule._joined = true;
  rule.source = anchor.source;
  rule._xsels = xsels;
  rule._twinOf = anchor._twin || anchor._twinOf; // the anchor's expanded formatting
  for (const d of anchor.nodes) {
    if (!keys.has(declKey(d))) continue;
    const copy = postcss.decl({ prop: d.prop, value: d.value, important: d.important, raws: { ...d.raws }, source: d.source });
    copy._twin = d._twin;
    rule.append(copy);
  }
  container.insertBefore(anchor, rule);
  for (const r of chosen) {
    for (const d of r.nodes.slice()) if (keys.has(declKey(d))) d.remove();
    if (!r.nodes.length) r.remove();
    else forget(r);
    delete r._block;
  }
  forget(rule);
  stats.extracted += chosen.length;
  return true;
}

function optimizeContainer(container, stats) {
  for (const n of container.nodes) {
    if (n.type === 'atrule' && n.nodes && n.name !== 'keyframes' && !INERT_AT.has(n.name)) optimizeContainer(n, stats);
    if (n.type === 'rule') dedupe(n, stats);
  }
  merge(container, stats);
  extract(container, stats);
  merge(container, stats);
  for (const n of container.nodes.slice()) {
    if (n.type === 'rule' && !n.nodes.length) n.remove();
    else if (isBlock(n) && !n.nodes.length) n.remove();
  }
}

// Whitespace Sass's compressed style leaves in a standard property's value
// after a comma or an opening parenthesis, or before a closing one, where
// CSS grammar ignores it. Strings, url() and custom properties (whose value
// is their text) are left as they are.
function tighten(value) {
  if (!/[,(]\s|\s\)/.test(value) || value.includes('\\')) return value; // an escape may end in a space
  let out = '';
  let quote = null;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (quote) {
      out += ch;
      if (ch === '\\') out += value[++i];
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; out += ch; continue; }
    if (/url\($/i.test(out + ch)) { // copy url(...) whole
      const end = value.indexOf(')', i);
      out += value.slice(i, end + 1);
      i = end;
      continue;
    }
    if (/\s/.test(ch) && (/[,(]$/.test(out) || /^\s*\)/.test(value.slice(i)))) continue;
    out += ch;
  }
  return out;
}

// --- the expanded twin ------------------------------------------------------

// Pairs every node of the compressed tree with the same node of the
// expanded one. Sass emits both from one tree, so they correspond exactly;
// anything else is a build error, not something to guess around.
function pair(c, x, where = 'root') {
  if (c.type !== x.type) throw new Error(`optimize: ${where}: ${c.type} vs ${x.type}`);
  c._twin = x;
  if (c.type === 'rule') {
    c._sels = splitList(c.selector);
    c._xsels = splitList(x.selector);
    if (c._sels.length !== c._xsels.length) throw new Error(`optimize: ${where}: selector lists differ: ${c.selector} / ${x.selector}`);
  }
  if (c.type === 'decl' && c.prop !== x.prop) throw new Error(`optimize: ${where}: ${c.prop} vs ${x.prop}`);
  if (c.type === 'atrule' && c.name !== x.name) throw new Error(`optimize: ${where}: @${c.name} vs @${x.name}`);
  const cn = c.nodes || [];
  const xn = x.nodes || [];
  if (cn.length !== xn.length) throw new Error(`optimize: ${where}: ${cn.length} vs ${xn.length} children`);
  cn.forEach((n, i) => pair(n, xn[i], `${where} > ${n.selector || (n.name && `@${n.name}`) || n.prop || n.type}`));
}

// The expanded tree in the compressed tree's final shape.
function rebuild(c, depth = 0) {
  if (c.type === 'decl' || c.type === 'comment') return c._twin.clone();
  const t = c._twin || c._twinOf;
  let x;
  if (c.type === 'root') x = postcss.root({ raws: { ...t.raws } });
  else if (c.type === 'atrule') x = postcss.atRule({ name: t.name, params: t.params, raws: { ...t.raws }, source: t.source });
  else x = postcss.rule({ selector: c._joined ? c._xsels.join(`,\n${'  '.repeat(depth)}`) : t.selector, raws: { ...t.raws }, source: t.source });
  for (const n of c.nodes || []) x.append(rebuild(n, c.type === 'root' ? depth : depth + 1));
  return x;
}

// optimize({ css, map }, { css, map } | null, { from, to })
//   -> { min: { css, map }, expanded: { css, map } | null, stats }
// `compressed` and `expanded` are Sass's two outputs of one compile; the
// maps, when given, are Sass's, and the results' maps point through them to
// the Sass sources.
function optimize(compressed, expanded, { from = 'input.css', to = 'output.css' } = {}) {
  const parse = (o) => postcss.parse(o.css, { from, map: o.map ? { prev: o.map } : false });
  const c = parse(compressed);
  const x = expanded && parse(expanded);
  if (x) pair(c, x);
  else c.walkRules((r) => { r._sels = splitList(r.selector); r._xsels = r._sels; });
  const stats = { selectors: 0, declarations: 0, blocks: 0, extracted: 0, duplicates: 0, whitespace: 0 };
  optimizeContainer(c, stats);
  const xr = x && rebuild(c);
  if (xr) xr.raws = x.raws;
  c.walkDecls((d) => {
    if (d.prop.startsWith('--')) return;
    const v = tighten(d.value);
    if (v !== d.value) { stats.whitespace += d.value.length - v.length; d.value = v; }
  });
  const out = (root, map, file) => {
    const r = root.toResult({ to: file, map: map ? { inline: false, annotation: false, sourcesContent: false } : false });
    return { css: r.css, map: r.map ? r.map.toJSON() : null };
  };
  return { min: out(c, compressed.map, to.replace(/(\.min)?\.css$/, '.min.css')), expanded: xr ? out(xr, expanded.map, to) : null, stats };
}

module.exports = { optimize, splitList, specificityOf, subjectOf, family, risks, tighten };
