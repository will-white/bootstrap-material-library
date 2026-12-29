// The Markdown the documentation is made of, as paths from the repository
// root: README.md, then every page under docs/, nested folders included.
// docs/motion-reviews/ holds dated records of past reviews, which describe
// the library as it was: pass { records: true } to take them in.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const RECORDS = 'docs/motion-reviews';

function docFiles({ records = false } = {}) {
  const out = ['README.md'];
  const walk = (dir) => {
    if (dir === RECORDS && !records) return;
    const entries = fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const e of entries) if (e.isFile() && e.name.endsWith('.md')) out.push(`${dir}/${e.name}`);
    for (const e of entries) if (e.isDirectory()) walk(`${dir}/${e.name}`);
  };
  walk('docs');
  return out;
}

module.exports = { docFiles };
