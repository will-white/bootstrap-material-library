// npm run watch: rebuild themes whenever anything under src/ changes.
// `npm run watch` watches all six; `npm run watch -- carbon fluent` only the
// ones named. Each rebuild writes the files `npm run build` does, but skips
// the optimizer: the same rules, larger files, sooner. `npm test` and
// `npm pack` rebuild what a watch left behind.
const fs = require('fs');
const path = require('path');
const { THEMES, buildAll } = require('./build');

const SRC = path.resolve(__dirname, '../src');
const names = process.argv.slice(2).filter((a) => !a.startsWith('-'));
const targets = names.length ? names : Object.keys(THEMES);
for (const name of targets) if (!THEMES[name]) throw new Error(`unknown theme "${name}"; one of ${Object.keys(THEMES).join(', ')}`);

let timer = null;
let changed = new Set();
let building = false;
async function rebuild() {
  // A change during a build waits for it: two builds would share files.
  if (building) return;
  building = true;
  const files = [...changed];
  changed = new Set();
  console.log(`\n${files.slice(0, 3).join(', ')}${files.length > 3 ? ` and ${files.length - 3} more` : ''} changed`);
  await buildAll(targets, { fast: true });
  building = false;
  if (changed.size) rebuild();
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
