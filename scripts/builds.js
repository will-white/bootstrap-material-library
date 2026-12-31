// The two builds of a theme, and the only place that knows what their files
// are called. scripts/build.js writes dist/ by it and the suites find a
// stylesheet by it (test/lib/themes.js), so making the core build the one
// without a suffix is a change to this table:
//
//   core        the library's own classes alone
//   bootstrap   the same with the Bootstrap layer (src/compat/) on top
//
//   suffix      dist/<out><suffix>.css and .min.css
//   entry       the Sass entry point
const BUILDS = {
  core: { suffix: '.core', entry: (name) => `src/themes/${name}/core.scss` },
  bootstrap: { suffix: '', entry: (name) => (name === 'material' ? 'src/index.scss' : `src/themes/${name}/index.scss`) },
};

const file = (out, build, min = false) => `${out}${BUILDS[build].suffix}${min ? '.min' : ''}.css`;

module.exports = { BUILDS, file };
