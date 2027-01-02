// The themes the suites run against, and how to adapt the one-of-everything
// fixture (written in Material's vocabulary: .m3-*, --m3-*) to each.
//
//   name      theme name (src/themes/<name>, dist/<file>.css)
//   out       the name its files in dist/ start with
//   prefix    class and component-token prefix (.ui-btn, --ui-btn-height)
//   material  true for the theme that speaks M3's own token vocabulary
//   target    the design system's minimum touch target in CSS px, where it
//             asks for more than WCAG's 24 (test/a11y.js)
//   focusRatio  the change of contrast keyboard focus must paint at standard
//             contrast, where the design system's own ring is translucent
//             and asks less than 3:1 (test/a11y.js); prefers-contrast: more
//             and forced colours still ask 3:1
//   stateFloor  the contrast a label must keep while hovered or pressed
//             (test/feedback.js), where the design system's own state layer
//             asks less than WCAG's 4.5:1 (docs/theming.md, "State
//             contrast")
//   title     the name the README, the demo and docs/motion.md use
//   unofficial  an interpretation of someone else's design system: its
//             _theme.scss, the demo and the README say so (test/checklist.js)
const fs = require('fs');
const path = require('path');
const { BUILDS, file } = require('../../scripts/builds');

const ROOT = path.resolve(__dirname, '../..');

const THEMES = [
  // M3 draws hover and press as a state layer of the content colour (8% and
  // 10%, m3.material.io/foundations/interaction/states/state-layers) over
  // role pairs it holds to 4.5:1 at rest only: an accent label on its
  // surface or a filled button lands near 4.3:1 while pressed. The build keeps
  // M3's state layer; it must still hold 3:1.
  { name: 'material', title: 'Material', out: 'm3x', prefix: 'm3', material: true, stateFloor: 3 },
  { name: 'neutral', title: 'Neutral', out: 'neutral', prefix: 'ui' },
  // The HIG (Accessibility > Mobility) gives a default control size, 44x44pt,
  // and a minimum, 28x28pt. A control is held to the default; the parts of one
  // compact control (test/a11y.js, COMPACT) to the minimum.
  { name: 'apple', title: 'Apple', out: 'apple', prefix: 'ui', target: 44, compact: 28, unofficial: true },
  // Bootstrap 5.3's ring is $focus-ring-color, $primary at
  // $focus-ring-opacity .25 (scss/_variables.scss), the same in dark mode:
  // about 1.4:1 on white, 1.3:1 on #212529 and 1.2:1 on dark's raised
  // surfaces (a picker on #2b3035). The theme draws it solid under
  // prefers-contrast: more, where the suite asks 3:1.
  { name: 'bootstrap', title: 'Bootstrap', out: 'bootstrap', prefix: 'ui', unofficial: true, focusRatio: 1.15 },
  { name: 'carbon', title: 'Carbon', out: 'carbon', prefix: 'ui', unofficial: true },
  { name: 'fluent', title: 'Fluent 2', out: 'fluent', prefix: 'ui', unofficial: true },
];

// The built themes, each with the stylesheet of the build asked for (npm run
// build makes both; scripts/builds.js has the names):
//
//   built()             the library's own classes alone: what a native suite
//                       tests, on native markup
//   built('bootstrap')  with the Bootstrap layer: what a suite about
//                       Bootstrap's markup, or a page that mixes in some of
//                       it, asks for
//
// Each entry is a theme's from THEMES, with `build`, `file` (its name in
// dist/) and `label` for messages. M3X_THEMES (comma-separated names)
// narrows both: scripts/mutate.js changes one theme's stylesheets and need
// not test the others.
const of = (theme, build = 'core') => ({ ...theme, build, file: file(theme.out, build), label: build === 'core' ? theme.name : `${theme.name} with ${build[0].toUpperCase()}${build.slice(1)}` });
const exists = (theme) => fs.existsSync(path.join(ROOT, 'dist', theme.file));

function built(build = 'core') {
  const only = process.env.M3X_THEMES && process.env.M3X_THEMES.split(',');
  return THEMES.map((t) => of(t, build)).filter((t) => exists(t) && (!only || only.includes(t.name)));
}

// One theme, for the suites about one design system.
const theme = (name, build) => of(THEMES.find((t) => t.name === name), build);

// An entry's stylesheet, or its minified twin's path.
function css(entry) {
  return fs.readFileSync(path.join(ROOT, 'dist', entry.file), 'utf8');
}
const minified = (entry) => path.join(ROOT, 'dist', file(entry.out, entry.build, true));

// Rewrites Material-vocabulary markup for a theme with another prefix:
// classes (m3-btn -> ui-btn) and component tokens (--m3-btn-* -> --ui-btn-*).
function adapt(html, theme) {
  if (theme.prefix === 'm3') return html;
  return html
    .replace(/(["\s.])m3-/g, `$1${theme.prefix}-`)
    // Material's system globals (--m3-sys-space-2) are the theme's roles
    // (--ui-space-2), as the demo maps them.
    .replace(/--m3-sys-/g, `--${theme.prefix}-`)
    .replace(/--m3-/g, `--${theme.prefix}-`);
}

module.exports = { THEMES, BUILDS: Object.keys(BUILDS), of, theme, built, css, minified, adapt, ROOT };
