// One Sass compiler thread for test/lib/sass-pool.js: compiles a source
// string against the repository root and posts back the CSS or the error.
const path = require('path');
const { parentPort } = require('worker_threads');
const sass = require('sass');

const ROOT = path.resolve(__dirname, '../..');

parentPort.on('message', ({ id, source, options }) => {
  try {
    const { css } = sass.compileString(source, { loadPaths: [ROOT], silenceDeprecations: ['if-function'], ...options });
    parentPort.postMessage({ id, css });
  } catch (e) {
    parentPort.postMessage({ id, error: e.message });
  }
});
