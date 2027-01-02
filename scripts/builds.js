// The two builds of a theme, and the only place that knows what their files
// are called. scripts/build.js writes dist/ by it and the suites find a
// stylesheet by it (test/lib/themes.js):
//
//   core        the library's own classes alone: the default
//   bootstrap   the same with the Bootstrap layer (src/compat/) on top
//
//   suffix      dist/<out><suffix>.css and .min.css
//   entry       the Sass entry point
const BUILDS = {
  core: { suffix: '', entry: (name) => (name === 'material' ? 'src/index.scss' : `src/themes/${name}/index.scss`) },
  bootstrap: { suffix: '.compat', entry: (name) => `src/themes/${name}/compat.scss` },
};

const file = (out, build, min = false) => `${out}${BUILDS[build].suffix}${min ? '.min' : ''}.css`;

module.exports = { BUILDS, file };
