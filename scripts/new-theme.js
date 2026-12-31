// Scaffolds a theme built on Neutral and registers it with the build and the
// test suites:
//
//   node scripts/new-theme.js <name> ["Title"]
//
// The new theme compiles straight away with Neutral's values. It then needs
// its own values, sources and documentation before `npm test` passes: the
// script prints the list, and test/checklist.js names whatever is missing.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

const header = (title, rest) => `// ============================================================================
// ${title} theme: TODO one line on what this theme is. If it interprets
// someone else's design system, say UNOFFICIAL and that it is not affiliated
// with or endorsed by them, and bundle none of their fonts, icons or logos.
//
// Sources: TODO name every specification or package the values come from.
// Mark an approximation with ~ and a deliberate accessibility deviation
// with AA, inline.
${rest}// ============================================================================
`;

function files(name, title) {
  return {
    '_theme.scss': `${header(title, '')}
@use "sass:map";
@use "../neutral/theme" as neutral;
@use "components";

// Role values are not inherited (see neutral.extend): this starts from a copy
// of Neutral's. Replace each with the design system's own value, sourced.
$values: map.merge(neutral.$values, (
  // "color-accent": (light: #..., dark: #...),
));

// Anatomy variants (docs/theming.md, "Anatomy"); Neutral's apply otherwise.
$anatomy: ();

$theme: neutral.extend((
  "name": "${name}",
  "lists": map.get(neutral.$theme, "lists"),
  "values": $values,
  "anatomy": $anatomy,
  "components": components.$tokens,
));
`,
    '_components.scss': `// ============================================================================
// ${title} component values, merged over Neutral's. List only what differs,
// each with its source.
// ============================================================================

@use "../../config" as c;

@function -r($role) {
  @return var(--#{c.$prefix}-#{$role});
}

$tokens: (
  // "btn-shape": -r("radius-md"),
);
`,
    '_select.scss': `// Selects the ${title} theme for this build (loaded before the base).
@use "theme" as x;
@use "../../base/theme" with ($active: x.$theme);
`,
    'index.scss': `// ============================================================================
// m3x ${title} theme -- dist/${name}.css
//   @use "pkg:m3x/themes/${name}" with ($prefix: "acme");
// Classes and variables use the prefix \`ui\` (.ui-btn, --ui-btn-*,
// --ui-color-accent) unless configured otherwise.
// ============================================================================

@forward "../../config" with (
  $prefix: "ui" !default
);
@forward "select";

@use "sass:meta";
@use "../../base/values";
@use "../../build";

@include build.all(meta.get-mixin("emit", "values"));
`,
    'compat.scss': `// ============================================================================
// m3x ${title} theme with the Bootstrap layer -- dist/${name}.compat.css
//   @use "pkg:m3x/themes/${name}/compat" with ($prefix: "acme");
// index.scss plus everything a Bootstrap 5.3 page uses
// (docs/bootstrap-interop.md).
// ============================================================================

@forward "index" with ($enable-bootstrap-compat: true);
`,
  };
}

function check(name) {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error(`theme name "${name}": lowercase letters, digits and hyphens`);
}

// Writes the theme's five files to src/themes/<name> (or `dir`).
function scaffold(name, title = name[0].toUpperCase() + name.slice(1), dir = path.join(ROOT, 'src/themes', name)) {
  check(name);
  if (fs.existsSync(dir)) throw new Error(`${path.relative(ROOT, dir)} already exists`);
  fs.mkdirSync(dir, { recursive: true });
  for (const [file, text] of Object.entries(files(name, title))) fs.writeFileSync(path.join(dir, file), text);
  return dir;
}

// Adds the theme to scripts/build.js and test/lib/themes.js.
function register(name, title) {
  const insert = (file, anchor, line) => {
    const p = path.join(ROOT, file);
    const s = fs.readFileSync(p, 'utf8');
    const i = s.indexOf(anchor);
    if (i < 0) throw new Error(`${file}: cannot find where to register the theme`);
    fs.writeFileSync(p, s.slice(0, i) + line + s.slice(i));
  };
  insert('scripts/build.js', '};\n\nfunction compile', `  ${name}: { entry: 'src/themes/${name}/index.scss', out: ['${name}'] },\n`);
  const lib = fs.readFileSync(path.join(ROOT, 'test/lib/themes.js'), 'utf8');
  const last = lib.lastIndexOf("prefix: 'ui'");
  const end = lib.indexOf('\n', last) + 1;
  fs.writeFileSync(
    path.join(ROOT, 'test/lib/themes.js'),
    lib.slice(0, end) + `  { name: '${name}', title: '${title}', out: '${name}', prefix: 'ui' }, // add unofficial: true for someone else's system\n` + lib.slice(end),
  );
}

if (require.main === module) {
  const [name, title] = process.argv.slice(2);
  if (!name) {
    console.error('usage: node scripts/new-theme.js <name> ["Title"]');
    process.exit(2);
  }
  try {
    const t = title || name[0].toUpperCase() + name.slice(1);
    const dir = scaffold(name, t);
    register(name, t);
    console.log(`Created ${path.relative(ROOT, dir)}/ and registered "${name}" in scripts/build.js and test/lib/themes.js.

Next (test/checklist.js checks each):
  1. Fill in _theme.scss: its header and Sources, then every role value.
     List component differences in _components.scss.
  2. npm run build -- ${name}
  3. demo/themes.html: an <option value="${name}"> (label it "(unofficial)" if
     it is) and an entry for ${name} in the THEMES object.
  4. README.md: the themes table and the two size tables (dist/${name}.css;
     node test/docs.js --sizes prints them).
  5. docs/motion.md: the theme's motion values and any exceptions.
  6. node scripts/screenshots.js, for docs/screenshots/${name}-light.png and -dark.png.
  7. npm test`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

module.exports = { scaffold, register, files };
