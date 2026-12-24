// The component catalog (src/_catalog.scss), read through Sass so the tests
// and the build share one list: [{ name, deps }] in emission order, and
// resolve(selection), the selection with every dependency added.
const path = require('path');
const sass = require('sass');

const ROOT = path.resolve(__dirname, '../..');

let cached;
function catalog() {
  if (cached) return cached;
  const out = [];
  sass.compileString('@use "sass:meta"; @use "src/catalog"; @each $name, $deps in catalog.$catalog { @debug "#{$name} #{meta.inspect($deps)}"; }', {
    loadPaths: [ROOT],
    logger: {
      debug(message) {
        const [name, ...rest] = message.split(' ');
        out.push({ name, deps: [...rest.join(' ').matchAll(/"([^"]+)"/g)].map((m) => m[1]) });
      },
    },
  });
  cached = out;
  return out;
}

function resolve(selection) {
  const deps = new Map(catalog().map((c) => [c.name, c.deps]));
  const wanted = new Set();
  const add = (n) => {
    if (wanted.has(n)) return;
    wanted.add(n);
    deps.get(n).forEach(add);
  };
  selection.forEach(add);
  return catalog().map((c) => c.name).filter((n) => wanted.has(n));
}

module.exports = { catalog, resolve };
