// npm run watch: rebuild themes whenever anything under src/ changes.
// `npm run watch` watches all six; `npm run watch -- carbon fluent` only the
// ones named. Each rebuild writes the same files as `npm run build`.
const fs = require('fs');
const path = require('path');
const { THEMES, build } = require('./build');

const SRC = path.resolve(__dirname, '../src');
const names = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const targets = names.length ? names : Object.keys(THEMES);
for (const name of targets) if (!THEMES[name]) throw new Error(`unknown theme "${name}"; one of ${Object.keys(THEMES).join(', ')}`);

let timer = null;
let changed = new Set();
function rebuild() {
  const files = [...changed];
  changed = new Set();
  console.log(`\n${files.slice(0, 3).join(', ')}${files.length > 3 ? ` and ${files.length - 3} more` : ''} changed`);
  for (const name of targets) {
    try {
      build(name);
    } catch (e) {
      console.error(`${name}: ${e.message}`);
    }
  }
}

fs.mkdirSync(path.resolve(__dirname, '../dist'), { recursive: true });
changed.add('(start)');
rebuild();
fs.watch(SRC, { recursive: true }, (_event, file) => {
  // The Material build regenerates this file itself; reacting to it would loop.
  if (!file || !file.endsWith('.scss') || file.endsWith('_shape-library.scss')) return;
  changed.add(file);
  clearTimeout(timer);
  timer = setTimeout(rebuild, 100);
});
console.log(`watching src/ for ${targets.join(', ')}`);
