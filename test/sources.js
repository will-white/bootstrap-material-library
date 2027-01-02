// Sourced values: what the Fluent 2, Carbon and Apple themes emit, against
// the design systems' own published sources (packages are dev dependencies,
// read as published):
//
//   Fluent 2  @fluentui/tokens   webLightTheme / webDarkTheme
//   Carbon    @carbon/themes     white / g100, tag, notification and button
//                                tokens; @carbon/colors, @carbon/type,
//                                @carbon/motion, @carbon/layout
//   Apple     test/fixtures/apple/sources.json: Apple publishes no token
//             package, so the values that have an exact machine-readable
//             source are extracted into a fixture, each with its file and
//             WebKit commit or HIG page: the HIG's system colours (iOS 26,
//             with their Increased contrast variants) and system grays,
//             Dynamic Type sizes, SF Pro tracking and control sizes;
//             WebKit's current iOS system colours (LayoutTests), control
//             metrics (RenderTheme*) and the switch thumb's spring. Values
//             marked ~ in the Apple theme have no such source and are not
//             checked; AA values are checked against the derivation their
//             comment states.
//   Charts    the series palettes of those three and of Bootstrap
//             ($blue-400 and the rest, from bootstrap's own Sass)
//
// Each row names where a role's value comes from, per scheme. A role whose
// theme comment marks it `~` (no equivalent in the design system) or `AA` (a
// deliberate accessibility deviation) names the palette step it uses
// instead, so the comment and this table say the same thing. A token that
// changes upstream, or a value edited away from its source, fails here.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// --- reading the built CSS ----------------------------------------------------
function block(css, re) {
  const i = css.search(re);
  if (i < 0) return '';
  const open = css.indexOf('{', i);
  let depth = 0;
  let j = open;
  for (; j < css.length; j++) {
    if (css[j] === '{') depth++;
    else if (css[j] === '}' && --depth === 0) break;
  }
  return css.slice(open, j);
}

function emitted(file) {
  const css = fs.readFileSync(path.join(ROOT, 'dist', file), 'utf8');
  const first = new Map();
  for (const m of css.matchAll(/--ui-([\w-]+):\s*([^;]+);/g)) if (!first.has(m[1])) first.set(m[1], m[2].trim());
  // A spring is declared over a stand-in for browsers without linear(); the
  // value checked is the spring.
  for (const m of block(css, /@supports \(transition-timing-function: linear\(0, 1\)\)/).matchAll(/--ui-([\w-]+):\s*([^;]+);/g)) first.set(m[1], m[2].trim());
  const dark = new Map([...block(css, /@media \(prefers-color-scheme: dark\)/).matchAll(/--ui-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  return (role, scheme) => (scheme === 'dark' && dark.has(role) ? dark.get(role) : first.get(role));
}

const norm = (v) => String(v).toLowerCase().replace(/\s+/g, '');
const px = (v) => {
  const s = String(v);
  if (s.endsWith('rem')) return parseFloat(s) * 16;
  if (s.endsWith('px')) return parseFloat(s);
  return NaN;
};
const alphaPct = (rgba) => `${Math.round(parseFloat(String(rgba).split(',').pop()) * 100)}%`;

function check(failures, label, got, want) {
  if (got === undefined) failures.push(`${label}: not emitted`);
  else if (want === undefined) failures.push(`${label}: the source names no such token`);
  else if (norm(got) !== norm(want)) failures.push(`${label}: emits ${got}, the source says ${want}`);
}

// --- Fluent 2 -------------------------------------------------------------------
// role -> [light token, dark token]; one name means both.
const FLUENT_COLOURS = {
  'color-accent': ['colorBrandForeground1', 'colorCompoundBrandBackground'], // AA dark
  'color-on-accent': ['colorNeutralForegroundOnBrand', 'colorNeutralForegroundInverted'],
  'color-accent-container': 'colorBrandBackground2',
  'color-on-accent-container': 'colorBrandForeground2',
  'color-secondary': 'colorNeutralForeground2',
  'color-secondary-container': 'colorSubtleBackgroundSelected',
  'color-on-secondary-container': 'colorNeutralForeground1',
  'color-tertiary': ['colorPaletteBerryForeground1', 'colorPaletteBerryForeground2'], // AA dark
  'color-tertiary-container': 'colorPaletteBerryBackground1',
  'color-on-tertiary-container': 'colorPaletteBerryForeground2',
  'color-danger': ['colorStatusDangerForeground1', 'colorStatusDangerForeground3'], // AA dark
  'color-danger-container': 'colorStatusDangerBackground1',
  'color-danger-fill': 'colorPaletteRedBackground3',
  'color-on-danger-fill': 'colorNeutralForegroundOnBrand',
  'color-on-danger-container': 'colorStatusDangerForeground2',
  'color-success': 'colorStatusSuccessForeground1',
  'color-success-container': 'colorStatusSuccessBackground1',
  'color-on-success-container': 'colorStatusSuccessForeground2',
  'color-warning': 'colorStatusWarningForeground1',
  'color-warning-container': 'colorStatusWarningBackground1',
  'color-on-warning-container': 'colorStatusWarningForeground2',
  'color-info': ['colorBrandForegroundLink', 'colorBrandForeground2'], // ~ no info status
  'color-surface': ['colorNeutralBackground1', 'colorNeutralBackground2'],
  'color-surface-container': ['colorNeutralBackground3', 'colorNeutralBackground1'],
  'color-surface-high': 'colorNeutralBackground2Hover',
  'color-surface-highest': ['colorNeutralBackground1Selected', 'colorSubtleBackgroundHover'], // ~ dark
  'color-text': 'colorNeutralForeground1',
  'color-text-muted': 'colorNeutralForeground3',
  'color-text-tertiary': 'colorNeutralForeground4',
  'color-border': 'colorNeutralStroke1',
  'color-border-subtle': 'colorNeutralStroke2',
  'color-stroke-accessible': 'colorNeutralStrokeAccessible',
  'color-inverse-surface': 'colorNeutralBackgroundInverted',
  'color-on-inverse-surface': 'colorNeutralForegroundInverted',
  'color-inverse-accent': 'colorBrandForegroundInverted',
  'accent-hover-color': ['colorBrandBackgroundHover', 'colorCompoundBrandBackgroundHover'],
  'accent-pressed-color': ['colorBrandBackgroundPressed', 'colorBrandForeground2Hover'], // AA dark
  'inverse-accent-hover-color': 'colorBrandForegroundInvertedHover',
  'inverse-accent-pressed-color': 'colorBrandForegroundInvertedPressed',
  'focus-ring-color': 'colorStrokeFocus2',
};

function fluent() {
  const failures = [];
  const { webLightTheme: L, webDarkTheme: D } = require('@fluentui/tokens');
  const get = emitted('fluent.css');
  let n = 0;
  for (const [role, src] of Object.entries(FLUENT_COLOURS)) {
    const [l, d] = Array.isArray(src) ? src : [src, src];
    check(failures, `fluent ${role} light (${l})`, get(role, 'light'), L[l]);
    check(failures, `fluent ${role} dark (${d})`, get(role, 'dark'), D[d]);
    n += 2;
  }
  const same = {
    'radius-xs': 'borderRadiusSmall', 'radius-sm': 'borderRadiusMedium', 'radius-lg': 'borderRadiusLarge',
    'radius-xl': 'borderRadiusXLarge', 'radius-full': 'borderRadiusCircular',
    'focus-ring-width': 'strokeWidthThick',
    'space-1': 'spacingHorizontalXS', 'space-2': 'spacingHorizontalS', 'space-3': 'spacingHorizontalM',
    'space-4': 'spacingHorizontalL', 'space-5': 'spacingHorizontalXXL', 'space-6': 'spacingHorizontalXXXL',
    'motion-enter-duration': 'durationNormal', 'motion-enter-easing': 'curveDecelerateMid',
    'motion-exit-duration': 'durationFast', 'motion-exit-easing': 'curveEasyEase',
    'motion-move-duration': 'durationSlow', 'motion-move-easing': 'curveDecelerateMax',
    'motion-press-duration': 'durationFaster', 'motion-press-easing': 'curveEasyEase',
    'motion-dialog-duration': 'durationGentle', 'motion-dialog-enter-easing': 'curveDecelerateMid',
    'motion-dialog-exit-easing': 'curveAccelerateMin', 'motion-popover-duration': 'durationSlower',
    'motion-switch-duration': 'durationNormal',
  };
  for (const [role, tok] of Object.entries(same)) {
    const got = get(role, 'light');
    const want = L[tok];
    // Sizes may be written in rem; compare them in px.
    if (!Number.isNaN(px(got)) && !Number.isNaN(px(want))) {
      if (px(got) !== px(want)) failures.push(`fluent ${role} (${tok}): emits ${got}, the source says ${want}`);
    } else check(failures, `fluent ${role} (${tok})`, got, want);
    n++;
  }
  // Elevation and scrim: both schemes. The ramp is the five shadows Fluent's
  // components draw ($shadow28 only rings an active avatar); each surface
  // picks its level (test/elevation.js checks the rendered surfaces).
  const shadows = { 'elevation-1': 'shadow2', 'elevation-2': 'shadow4', 'elevation-3': 'shadow8', 'elevation-4': 'shadow16', 'elevation-5': 'shadow64' };
  for (const [role, tok] of Object.entries(shadows)) {
    check(failures, `fluent ${role} light (${tok})`, get(role, 'light'), L[tok]);
    check(failures, `fluent ${role} dark (${tok})`, get(role, 'dark'), D[tok]);
    n += 2;
  }
  check(failures, 'fluent opacity-scrim light (colorBackgroundOverlay)', get('opacity-scrim', 'light'), alphaPct(L.colorBackgroundOverlay));
  check(failures, 'fluent opacity-scrim dark (colorBackgroundOverlay)', get('opacity-scrim', 'dark'), alphaPct(D.colorBackgroundOverlay));
  n += 2;
  // Type ramp: size and line height in px, weight.
  const type = {
    'display-large': ['fontSizeHero1000', 'lineHeightHero1000', 'fontWeightSemibold'],
    'display-medium': ['fontSizeHero900', 'lineHeightHero900', 'fontWeightSemibold'],
    'display-small': ['fontSizeHero800', 'lineHeightHero800', 'fontWeightSemibold'],
    'headline-medium': ['fontSizeHero700', 'lineHeightHero700', 'fontWeightSemibold'],
    'headline-small': ['fontSizeBase600', 'lineHeightBase600', 'fontWeightSemibold'],
    'title-large': ['fontSizeBase500', 'lineHeightBase500', 'fontWeightSemibold'],
    'title-medium': ['fontSizeBase400', 'lineHeightBase400', 'fontWeightSemibold'],
    'body-medium': ['fontSizeBase300', 'lineHeightBase300', 'fontWeightRegular'],
    'body-small': ['fontSizeBase200', 'lineHeightBase200', 'fontWeightRegular'],
    'label-large': ['fontSizeBase300', 'lineHeightBase300', 'fontWeightSemibold'],
    'label-small': ['fontSizeBase100', 'lineHeightBase100', 'fontWeightRegular'],
  };
  for (const [scale, [size, lh, weight]] of Object.entries(type)) {
    if (px(get(`type-${scale}-size`, 'light')) !== px(L[size])) failures.push(`fluent type ${scale} size: emits ${get(`type-${scale}-size`, 'light')}, ${size} is ${L[size]}`);
    if (px(get(`type-${scale}-line-height`, 'light')) !== px(L[lh])) failures.push(`fluent type ${scale} line height: emits ${get(`type-${scale}-line-height`, 'light')}, ${lh} is ${L[lh]}`);
    if (String(get(`type-${scale}-weight`, 'light')) !== String(L[weight])) failures.push(`fluent type ${scale} weight: emits ${get(`type-${scale}-weight`, 'light')}, ${weight} is ${L[weight]}`);
    n += 3;
  }
  return { failures, n };
}

// --- Carbon -------------------------------------------------------------------
// role -> [light source, dark source]; one source means both. A source is
// theme.<token> (white / g100), tag.<token>, notification.<token>,
// button.<token> (the component token's whiteTheme / g100 value), or
// colors.<step> (the palette, for ~ and AA values).
const CARBON_COLOURS = {
  'color-accent': ['theme.interactive', 'theme.linkPrimary'], // AA dark
  'color-on-accent': ['theme.textOnColor', 'colors.gray100'], // AA dark
  'color-accent-container': ['notification.notificationBackgroundInfo', 'theme.highlight'],
  'color-on-accent-container': ['colors.blue80', 'tag.tagColorBlue'], // ~ light
  'color-secondary': ['button.buttonSecondary', 'theme.textSecondary'], // AA dark
  'color-secondary-container': ['theme.layerAccent01', 'theme.layerSelected01'],
  'color-on-secondary-container': 'theme.textPrimary',
  'color-tertiary': ['colors.purple70', 'colors.purple40'],
  'color-tertiary-container': ['tag.tagBackgroundPurple', 'colors.purple90'], // ~ dark
  'color-on-tertiary-container': ['colors.purple80', 'tag.tagColorPurple'], // ~ light
  'color-danger': ['theme.supportError', 'theme.textError'],
  'color-danger-container': 'tag.tagBackgroundRed',
  'color-on-danger-container': 'tag.tagColorRed',
  'color-success': ['colors.green60', 'theme.supportSuccess'], // AA light
  'color-success-container': 'tag.tagBackgroundGreen',
  'color-on-success-container': 'tag.tagColorGreen',
  'color-warning': ['colors.yellow60', 'theme.supportWarning'], // AA light
  'color-warning-container': ['notification.notificationBackgroundWarning', 'colors.yellow80'], // ~ dark
  'color-on-warning-container': ['colors.yellow80', 'colors.yellow20'], // ~
  'color-info': 'theme.supportInfo',
  'color-info-container': 'tag.tagBackgroundCyan',
  'color-on-info-container': 'tag.tagColorCyan',
  'color-surface': 'theme.background',
  'color-surface-low': 'theme.layer01',
  'color-surface-container': 'theme.layer01',
  'color-surface-high': ['theme.layerHover01', 'theme.layer02'],
  'color-surface-highest': 'theme.layerAccent01',
  'color-text': 'theme.textPrimary',
  'color-text-muted': 'theme.textSecondary',
  'color-border': 'theme.borderStrong01',
  'color-border-subtle': 'theme.borderSubtle01',
  'color-inverse-surface': 'theme.backgroundInverse',
  'color-on-inverse-surface': 'theme.textInverse',
  'color-inverse-accent': 'theme.linkInverse',
  'accent-hover-color': ['button.buttonPrimaryHover', 'theme.linkPrimaryHover'], // AA dark
  'accent-pressed-color': ['button.buttonPrimaryActive', 'colors.blue20'], // ~ dark
  'inverse-accent-hover-color': 'theme.linkInverseHover',
  'inverse-accent-pressed-color': 'theme.linkInverseActive',
  'focus-ring-color': 'theme.focus',
};

function carbon() {
  const failures = [];
  const themes = require('@carbon/themes');
  const colors = require('@carbon/colors');
  const type = require('@carbon/type');
  const motion = require('@carbon/motion');
  const layout = require('@carbon/layout');
  const get = emitted('carbon.css');
  const groups = { tag: themes.tagTokens, notification: themes.notificationTokens, button: themes.buttonTokens };
  const value = (src, scheme) => {
    const [kind, name] = src.split('.');
    if (kind === 'theme') return (scheme === 'light' ? themes.white : themes.g100)[name];
    if (kind === 'colors') return colors[name];
    const tok = groups[kind] && groups[kind][name];
    return tok && tok[scheme === 'light' ? 'whiteTheme' : 'g100'];
  };
  let n = 0;
  for (const [role, src] of Object.entries(CARBON_COLOURS)) {
    const [l, d] = Array.isArray(src) ? src : [src, src];
    check(failures, `carbon ${role} light (${l})`, get(role, 'light'), value(l, 'light'));
    check(failures, `carbon ${role} dark (${d})`, get(role, 'dark'), value(d, 'dark'));
    n += 2;
  }
  // Productive type sets: size, line height (Carbon's ratio, to the px),
  // weight and tracking.
  const sets = {
    'display-large': 'productiveHeading07', 'display-medium': 'productiveHeading06', 'display-small': 'productiveHeading05',
    'headline-large': 'productiveHeading05', 'headline-medium': 'productiveHeading04', 'headline-small': 'productiveHeading03',
    'title-large': 'productiveHeading03', 'title-medium': 'headingCompact02', 'title-small': 'headingCompact01',
    'body-large': 'bodyCompact01', 'body-medium': 'body01', 'body-small': 'helperText01',
    'label-large': 'bodyCompact01', 'label-medium': 'label01',
  };
  for (const [scale, set] of Object.entries(sets)) {
    const s = type[set];
    const size = px(s.fontSize);
    const got = (p) => get(`type-${scale}-${p}`, 'light');
    if (px(got('size')) !== size) failures.push(`carbon type ${scale} size: emits ${got('size')}, ${set} is ${s.fontSize}`);
    if (Math.round(px(got('line-height'))) !== Math.round(size * s.lineHeight)) failures.push(`carbon type ${scale} line height: emits ${got('line-height')}, ${set} is ${s.lineHeight} x ${size}px`);
    if (String(got('weight')) !== String(s.fontWeight ?? 400)) failures.push(`carbon type ${scale} weight: emits ${got('weight')}, ${set} is ${s.fontWeight ?? 400}`);
    const tracking = s.letterSpacing ? s.letterSpacing : 'normal';
    if (norm(got('tracking')) !== norm(tracking)) failures.push(`carbon type ${scale} tracking: emits ${got('tracking')}, ${set} is ${s.letterSpacing}`);
    n += 4;
  }
  // Motion: productive durations and curves; the modal's expressive ones.
  const e = motion.easings;
  const m = {
    'motion-exit-duration': motion.fast02, 'motion-exit-easing': e.exit.productive,
    'motion-move-duration': motion.moderate02, 'motion-move-easing': e.standard.productive,
    'motion-press-duration': motion.fast01, 'motion-press-easing': e.standard.productive,
    'motion-color-duration': motion.fast02, 'motion-color-easing': e.standard.productive,
    'motion-enter-easing': e.entrance.productive, 'motion-enter-duration': motion.moderate01,
    'motion-modal-duration': motion.moderate02, 'motion-modal-enter-easing': e.entrance.expressive,
    'motion-modal-exit-easing': e.exit.expressive,
  };
  for (const [role, want] of Object.entries(m)) {
    check(failures, `carbon ${role}`, get(role, 'light'), want);
    n++;
  }
  // Layout: the spacing scale ($spacing-02..10) and component sizes.
  const sp = layout.spacing;
  const lay = {
    'space-1': sp[1], 'space-2': sp[2], 'space-3': sp[3], 'space-4': sp[4], 'space-5': sp[5], 'space-6': sp[6], 'space-7': sp[8], 'space-8': sp[9],
    'control-height-sm': layout.sizes.Small, 'control-height': layout.sizes.Medium, 'control-height-lg': layout.sizes.Large,
  };
  for (const [role, want] of Object.entries(lay)) {
    if (px(get(role, 'light')) !== px(want)) failures.push(`carbon ${role}: emits ${get(role, 'light')}, the source says ${want}`);
    n++;
  }
  // $overlay rgba(0, 0, 0, .6) as the scrim's opacity.
  check(failures, 'carbon opacity-scrim (overlay)', get('opacity-scrim', 'light'), alphaPct(themes.white.overlay));
  n++;
  // Elevation: level 1 (a tile) is flat; every floating level is the
  // box-shadow mixin (utilities/_box-shadow.scss: 0 2px 6px $shadow) over
  // each theme's $shadow, rgba(0,0,0,.3) in white and .8 in g100.
  const mixin = fs.readFileSync(path.join(ROOT, 'node_modules/@carbon/styles/scss/utilities/_box-shadow.scss'), 'utf8').match(/@mixin box-shadow\s*\{\s*box-shadow:\s*([^;]+);/)[1];
  for (const [scheme, t] of [['light', themes.white], ['dark', themes.g100]]) {
    check(failures, `carbon elevation-1 ${scheme} (a tile: flat)`, get('elevation-1', scheme) ?? get('elevation-1', 'light'), 'none');
    for (const level of [2, 3, 4, 5]) check(failures, `carbon elevation-${level} ${scheme} (box-shadow, $shadow)`, get(`elevation-${level}`, scheme), mixin.replace('theme.$shadow', t.shadow).replace(/,\s*/g, ', '));
    n += 5;
  }
  return { failures, n };
}

// --- Apple ----------------------------------------------------------------------
// role -> [light, dark] or [light, dark, light-high, dark-high]. A source is
//   hig.<Name>[.<column>]   HIG Color, System colors (Default / Increased
//                           contrast, light / dark)
//   gray.<systemGrayN>[.<column>]  HIG Color, iOS system grays
//   wk.<-apple-system-colour>      WebKit LayoutTests, current iOS
// where a column suffix picks that column instead of the role's own scheme,
// or a derivation of one:
//   aa(<source>, <n>)       mixed with n% black (the theme's AA shades)
//   tint(<source>, <hex>, <n>)     n% of the source over <hex> (containers)
//   over(<rgba source>, <source>)  a translucent colour composited over an
//                           opaque one
// Roles marked AA in the theme name the palette entry they derive from.
const APPLE_COLOURS = {
  'color-accent': ['aa(hig.Blue.light-high, 13)', 'hig.Blue.dark-high', 'aa(hig.Blue.light-high, 24)', 'hig.Blue.dark-high'],
  'color-surface-tint': ['aa(hig.Blue.light-high, 13)', 'hig.Blue.dark-high'],
  'color-accent-container': ['tint(hig.Blue.light, #ffffff, 14)', 'tint(hig.Blue.dark, #000000, 24)'],
  'color-on-accent-container': ['aa(hig.Blue.light-high, 24)'],
  'color-inverse-accent': ['hig.Blue.dark-high', 'aa(hig.Blue.light-high, 13)'],
  'focus-ring-color': ['aa(hig.Blue.light, 15)', 'hig.Blue.dark', 'hig.Blue.light-high', 'hig.Blue.dark-high'],
  'color-tertiary': ['hig.Indigo.light-high', 'hig.Indigo.dark-high', 'aa(hig.Indigo.light-high, 24)', 'hig.Indigo.dark-high'],
  'color-tertiary-container': ['tint(hig.Indigo.light, #ffffff, 14)', 'tint(hig.Indigo.dark, #000000, 28)'],
  'color-on-tertiary-container': ['aa(hig.Indigo.light-high, 24)'],
  'color-danger': ['aa(hig.Red.light-high, 13)', 'hig.Red.dark-high', 'aa(hig.Red.light-high, 24)', 'hig.Red.dark-high'],
  'color-danger-container': ['tint(hig.Red.light, #ffffff, 14)', 'tint(hig.Red.dark, #1c1c1e, 26)'],
  'color-on-danger-container': ['aa(hig.Red.light-high, 24)'],
  'color-success': ['aa(hig.Green.light-high, 13)', 'hig.Green.dark', 'aa(hig.Green.light-high, 24)', 'hig.Green.dark-high'],
  'color-success-container': ['tint(hig.Green.light, #ffffff, 16)', 'tint(hig.Green.dark, #1c1c1e, 24)'],
  'color-on-success-container': ['aa(hig.Green.light-high, 24)'],
  'color-warning': ['aa(hig.Orange.light-high, 13)', 'hig.Orange.dark', 'aa(hig.Orange.light-high, 24)', 'hig.Orange.dark-high'],
  'color-warning-container': ['tint(hig.Orange.light, #ffffff, 16)', 'tint(hig.Orange.dark, #1c1c1e, 24)'],
  'color-on-warning-container': ['aa(hig.Orange.light-high, 24)'],
  'color-info': ['aa(hig.Teal.light-high, 13)', 'hig.Teal.dark', 'aa(hig.Teal.light-high, 24)', 'hig.Teal.dark-high'],
  'color-info-container': ['tint(hig.Teal.light, #ffffff, 16)', 'tint(hig.Teal.dark, #1c1c1e, 24)'],
  'color-on-info-container': ['aa(hig.Teal.light-high, 24)'],
  'color-surface': ['wk.-apple-system-background', 'wk.-apple-system-background'],
  'color-surface-lowest': ['wk.-apple-system-background', 'wk.-apple-system-background'],
  'color-background': ['wk.-apple-system-background', 'wk.-apple-system-background'],
  'color-surface-dim': ['wk.-apple-system-grouped-background', 'wk.-apple-system-grouped-background'],
  'color-surface-bright': ['wk.-apple-system-secondary-grouped-background', 'wk.-apple-system-secondary-grouped-background'],
  'color-surface-low': ['wk.-apple-system-secondary-background', 'wk.-apple-system-secondary-background'],
  'color-surface-container': ['wk.-apple-system-secondary-background', 'wk.-apple-system-secondary-background'],
  'color-text': ['wk.-apple-system-label', 'wk.-apple-system-label'],
  'color-on-background': ['wk.-apple-system-label', 'wk.-apple-system-label'],
  'color-secondary-container': ['gray.systemGray5', 'gray.systemGray5'],
  'color-surface-high': ['gray.systemGray5', 'gray.systemGray5'],
  'color-surface-highest': ['gray.systemGray5', 'gray.systemGray5'], // AA: not systemGray4
  'color-inverse-surface': ['gray.systemGray6.dark', 'gray.systemGray6.light'],
  // AA light: Increased contrast systemGray; high contrast: dark systemGray3.
  'color-secondary': ['gray.systemGray.light-high', 'gray.systemGray', 'gray.systemGray3.dark', 'gray.systemGray.dark-high'],
  'color-border': ['gray.systemGray', 'gray.systemGray', 'gray.systemGray.light-high', 'gray.systemGray.dark-high'],
  // Hairlines: the separator over the grouped cell it divides.
  'color-border-subtle': [
    'over(wk.-apple-system-separator, wk.-apple-system-secondary-grouped-background)',
    'over(wk.-apple-system-separator, wk.-apple-system-secondary-grouped-background)',
    'gray.systemGray.light', 'gray.systemGray.dark',
  ],
  // AA: dark systemGray2 in light mode; dark secondaryLabel over
  // secondarySystemBackground in dark mode.
  'color-text-muted': ['gray.systemGray2.dark', 'over(wk.-apple-system-secondary-label, wk.-apple-system-secondary-background)', 'gray.systemGray3.dark', 'gray.systemGray.dark-high'],
  'color-control-thumb': [undefined, 'gray.systemGray2'],
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
// An rgba() over an opaque #rrggbb, to the nearest 8-bit channel.
function over(rgba, base) {
  const [r, g, b, a] = rgba.match(/[\d.]+/g).map(Number);
  return hex([r, g, b].map((c, i) => c * a + rgb(base)[i] * (1 - a)));
}
// A CSS colour as 0-255 channels: #rrggbb, or rgb() in percentages (Sass's
// color.mix output).
function channels(css) {
  const s = String(css).trim();
  if (s.startsWith('#')) return rgb(s);
  const m = s.match(/^rgb\(([\d.]+)%,\s*([\d.]+)%,\s*([\d.]+)%\)$/);
  return m ? m.slice(1).map((v) => (parseFloat(v) * 255) / 100) : null;
}

// SpringSolver::solve() (WebKit, Source/WebCore/platform/graphics/
// SpringSolver.h), sampled as the theme samples its springs: 20 equal steps
// over the duration, four decimals, closed at 1.
function springLinear({ mass, stiffness, damping, initialVelocity }, seconds, steps = 20) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const solve = (t) => {
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      const B = (zeta * w0 - initialVelocity) / wd;
      return 1 - Math.exp(-t * zeta * w0) * (Math.cos(wd * t) + B * Math.sin(wd * t));
    }
    return 1 - (1 + (w0 - initialVelocity) * t) * Math.exp(-t * w0);
  };
  const xs = ['0'];
  for (let i = 1; i < steps; i++) xs.push(String(Math.round(solve((i / steps) * seconds) * 10000) / 10000));
  xs.push('1');
  return `linear(${xs.join(', ')})`;
}

function apple() {
  const failures = [];
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'apple', 'sources.json'), 'utf8'));
  const css = fs.readFileSync(path.join(ROOT, 'dist', 'apple.css'), 'utf8');
  const get = emitted('apple.css');
  // High contrast: the prefers-contrast blocks, falling back to the scheme's own.
  const vars = (text) => new Map([...text.matchAll(/--ui-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const high = { light: vars(block(css, /@media \(prefers-contrast: more\) \{/)), dark: vars(block(css, /@media \(prefers-contrast: more\) and \(prefers-color-scheme: dark\)/)) };
  const at = (role, scheme) => {
    const [base, hc] = scheme.split('-');
    return hc ? high[base].get(role) ?? get(role, base) : get(role, base);
  };
  const wk = fx['webkit-system-colors'].colors;
  const hig = fx['hig-system-colors'].colors;
  const grays = fx['hig-system-grays'].colors;
  // A source (see APPLE_COLOURS) for a scheme, as #rrggbb (or the fixture's
  // rgba() for a translucent WebKit colour); undefined if the fixture has none.
  const value = (src, scheme) => {
    let m = /^aa\((.+), (\d+)\)$/.exec(src);
    if (m) {
      const c = value(m[1], scheme);
      return c && hex(rgb(c).map((v) => v * (1 - m[2] / 100)));
    }
    m = /^tint\((.+), (#[0-9a-f]{6}), (\d+)\)$/.exec(src);
    if (m) {
      const c = value(m[1], scheme);
      return c && hex(rgb(c).map((v, i) => (v * m[3] + rgb(m[2])[i] * (100 - m[3])) / 100));
    }
    m = /^over\((.+), (.+)\)$/.exec(src);
    if (m) {
      const [top, base] = [value(m[1], scheme), value(m[2], scheme)];
      return top && base && over(top, base);
    }
    const [kind, name, column] = src.split('.');
    if (kind === 'wk') return wk[name] && wk[name][scheme.split('-')[0]];
    if (kind === 'hig') return hig[name] && hig[name][column || scheme];
    return grays[name] && grays[name][column || scheme];
  };
  let n = 0;
  const schemes = ['light', 'dark', 'light-high', 'dark-high'];
  for (const [role, srcs] of Object.entries(APPLE_COLOURS)) {
    srcs.forEach((src, i) => {
      if (!src) return;
      const label = `apple ${role} ${schemes[i]} (${src})`;
      const got = at(role, schemes[i]);
      const want = value(src, schemes[i]);
      if (src.startsWith('tint(')) {
        // Sass's color.mix() emits fractional channels: compare to the 8-bit step.
        const [g, w] = [channels(got), want && rgb(want)];
        if (got === undefined) failures.push(`${label}: not emitted`);
        else if (!w) failures.push(`${label}: the source names no such colour`);
        else if (!g || g.some((v, j) => Math.abs(v - w[j]) > 0.5)) failures.push(`${label}: emits ${got}, the source gives ${want}`);
      } else check(failures, label, got, want);
      n++;
    });
  }
  // WebKit's current iOS system colours are the HIG's Default columns.
  for (const [name, wkName] of [['Blue', 'blue'], ['Green', 'green'], ['Indigo', 'indigo'], ['Orange', 'orange'], ['Red', 'red'], ['Teal', 'teal']]) {
    for (const scheme of ['light', 'dark']) {
      check(failures, `apple fixture: HIG ${name} ${scheme} vs WebKit -apple-system-${wkName}`, wk[`-apple-system-${wkName}`][scheme], hig[name] && hig[name][scheme]);
      n++;
    }
  }

  // The switch thumb: WebKit's spring, over WebKit's duration.
  const sw = fx['webkit-switch-motion'];
  check(failures, `apple motion-switch-easing (${sw.spring.file} thumbMoveSpring)`, get('motion-switch-easing', 'light'), springLinear(sw.spring, sw.duration.seconds));
  check(failures, `apple motion-switch-duration (${sw.duration.file} ${sw.duration.symbol})`, get('motion-switch-duration', 'light'), `${Math.round(sw.duration.seconds * 1000)}ms`);
  n += 2;

  // Component metrics: the token's fallback at the point of use, in px.
  const fallback = (token) => { const m = css.match(new RegExp(`var\\(--ui-${token}, ([^)]+)\\)`)); return m && m[1]; };
  for (const [token, src] of Object.entries(fx.webkit)) {
    const got = token === 'focus-ring-width' ? get(token, 'light') : fallback(token);
    if (got === undefined || got === null) failures.push(`apple ${token}: not emitted`);
    else if (px(got) !== src.value) failures.push(`apple ${token}: emits ${got}, ${src.file} ${src.symbol} is ${src.value}px`);
    n++;
  }
  const size = fx['hig-control-size'];
  const sizes = { 'target-size': size.default, 'control-height-sm': size.minimum };
  for (const [role, want] of Object.entries(sizes)) {
    if (px(get(role, 'light')) !== want) failures.push(`apple ${role}: emits ${get(role, 'light')}, the HIG control size is ${want}pt`);
    n++;
  }
  for (const token of ['list-item-height', 'menu-item-height']) {
    if (px(fallback(token)) !== size.default) failures.push(`apple ${token}: emits ${fallback(token)}, the HIG default control size is ${size.default}pt`);
    n++;
  }

  // Type: Dynamic Type at the default size, SF Pro tracking (1pt = 1px).
  const styles = fx['hig-text-styles'].styles;
  const tracking = fx['hig-tracking'].points;
  const WEIGHT = { Regular: 400, Medium: 500, Semibold: 600, Bold: 700, Heavy: 800 };
  const type = {
    'display-large': ['Large Title', true], 'display-medium': ['Large Title'], 'display-small': ['Title 1'],
    'headline-large': ['Title 1', true], 'headline-medium': ['Title 2', true], 'headline-small': ['Title 3', true],
    'title-large': ['Title 3', true], 'title-medium': ['Headline'], 'title-small': ['Subhead', true],
    'body-large': ['Body'], 'body-medium': ['Subhead'], 'body-small': ['Footnote'],
    'label-large': ['Body'], 'label-medium': ['Footnote'], 'label-small': ['Caption 2'],
  };
  for (const [scale, [style, emphasized]] of Object.entries(type)) {
    const s = styles[style];
    const got = (p) => get(`type-${scale}-${p}`, 'light');
    if (!s) { failures.push(`apple type ${scale}: the HIG table has no ${style}`); continue; }
    if (px(got('size')) !== s.size) failures.push(`apple type ${scale} size: emits ${got('size')}, ${style} is ${s.size}pt`);
    if (px(got('line-height')) !== s.leading) failures.push(`apple type ${scale} line height: emits ${got('line-height')}, ${style} leading is ${s.leading}pt`);
    const weight = WEIGHT[emphasized ? s.emphasized : s.weight];
    if (String(got('weight')) !== String(weight)) failures.push(`apple type ${scale} weight: emits ${got('weight')}, ${style}${emphasized ? ' emphasized' : ''} is ${emphasized ? s.emphasized : s.weight}`);
    const want = tracking[s.size];
    if (want === undefined) failures.push(`apple type ${scale} tracking: the fixture has no SF Pro tracking for ${s.size}pt`);
    else if (px(got('tracking')) !== want) failures.push(`apple type ${scale} tracking: emits ${got('tracking')}, SF Pro at ${s.size}pt is ${want}pt`);
    n += 4;
  }
  return { failures, n };
}

// --- Chart palettes -------------------------------------------------------------
// The series colours each theme takes from its system, by name. The Carbon
// steps are the ones @carbon/charts 1.27.28 scss/_color-palette.scss names
// (14-colour palette, mono-2, diverge-1), the colours @carbon/colors'.
// Fluent's are DataVizPalette qualitative.1-8 of @fluentui/react-charts
// 9.3.30 utilities/colors, as that file resolves them. Neither charts package
// is installed, so those two lists are transcriptions.
const CHART_FLUENT = ['#637cef', '#e3008c', '#2aa0a4', '#9373c0', '#13a10e', '#3a96dd', '#ca5010', '#57811b'];
const CHART_CARBON = {
  categorical: [
    ['purple70', 'cyan50', 'teal70', 'magenta70', 'red50', 'red90', 'green60', 'blue80'],
    ['purple60', 'cyan40', 'teal60', 'magenta40', 'red50', 'red10', 'green30', 'blue50'],
  ],
  sequential: [
    ['blue20', 'blue30', 'blue40', 'blue50', 'blue60', 'blue70', 'blue80'],
    ['blue80', 'blue70', 'blue60', 'blue50', 'blue40', 'blue30', 'blue20'],
  ],
  diverging: [
    ['cyan80', 'cyan50', 'cyan30', 'white', 'red30', 'red50', 'red80'],
    ['cyan10', 'cyan40', 'cyan60', 'white', 'red60', 'red40', 'red10'],
  ],
};
const CHART_APPLE = ['Blue', 'Red', 'Cyan', 'Orange', 'Purple', 'Green', 'Indigo', 'Mint'];
const CHART_BOOTSTRAP = ['blue', 'red', 'cyan', 'orange', 'purple', 'green', 'indigo', 'teal'];
const CHART_BOOTSTRAP_SHADES = {
  light: [500, 500, 600, 500, 500, 500, 500, 600],
  dark: [400, 500, 600, 600, 400, 500, 400, 600],
  'light-high': [600, 600, 700, 600, 600, 600, 600, 700],
  'dark-high': [300, 400, 500, 500, 300, 400, 300, 500],
};

// (token, high contrast?) -> [light, dark] as built.
function chartValues(file) {
  const css = fs.readFileSync(path.join(ROOT, 'dist', file), 'utf8');
  const blocks = (selector) => css.split(`${selector} {`).slice(1).map((t) => t.split('}')[0]).filter((t) => t.includes('--_chart-'));
  const high = blocks('[data-contrast=high]').pop() || '';
  const [staticHigh = ''] = blocks('[data-contrast=high]');
  const standard = blocks(':root').find((t) => t.includes('light-dark(')) || '';
  return (name, forced) => {
    const plain = new RegExp(`var\\(--ui-chart-${name}, (#[0-9a-f]+)\\)`).exec(css);
    if (plain) return [plain[1], plain[1]];
    // One block at a time: a colour that is the same in both schemes is
    // declared plain, not as a pair.
    const pair = new RegExp(`--_chart-${name}-default: light-dark\\((#[0-9a-f]+), (#[0-9a-f]+)\\)`).exec(forced ? high : standard);
    if (pair) return [pair[1], pair[2]];
    const one = new RegExp(`--_chart-${name}-default: (#[0-9a-f]+);`).exec(forced ? staticHigh : css);
    return one ? [one[1], one[1]] : [];
  };
}

// Bootstrap mixes its shades in Sass, so its own source computes them.
function bootstrapShades() {
  const sass = require('sass');
  const rows = [];
  for (const [column, shades] of Object.entries(CHART_BOOTSTRAP_SHADES)) {
    CHART_BOOTSTRAP.forEach((hue, i) => {
      const parts = ['red', 'green', 'blue'].map((ch) => `math.round(color.channel($${hue}-${shades[i]}, "${ch}"))`);
      rows.push(`.${column}-${i} { v: ${parts.join(' ')}; }`);
    });
  }
  const out = sass.compileString(`@use "sass:color"; @use "sass:math"; @import "functions"; @import "variables"; ${rows.join(' ')}`, {
    loadPaths: [path.join(ROOT, 'node_modules/bootstrap/scss')],
    logger: sass.Logger.silent,
  }).css;
  return (column, i) => {
    const m = new RegExp(`\\.${column}-${i} \\{\\s*v: (\\d+) (\\d+) (\\d+);`).exec(out);
    return m && '#' + m.slice(1).map((v) => Number(v).toString(16).padStart(2, '0')).join('');
  };
}

function charts() {
  const failures = [];
  let n = 0;
  const same = (label, got, want) => want.forEach((w, i) => { check(failures, `${label} ${i ? 'dark' : 'light'}`, got[i], w); n++; });

  const fluentAt = chartValues('fluent.css');
  CHART_FLUENT.forEach((c, i) => same(`fluent chart categorical-${i + 1}`, fluentAt(`categorical-${i + 1}`), [c, c]));

  const colors = require('@carbon/colors');
  const carbonAt = chartValues('carbon.css');
  const step = (name) => (name === 'white' ? '#ffffff' : colors[name]);
  for (const [family, [light, dark]] of Object.entries(CHART_CARBON)) {
    light.forEach((name, i) => same(`carbon chart ${family}-${i + 1}`, carbonAt(`${family}-${i + 1}`), [step(name), step(dark[i])]));
  }

  const hig = require('./fixtures/apple/sources.json')['hig-system-colors'].colors;
  const appleAt = chartValues('apple.css');
  CHART_APPLE.forEach((name, i) => {
    same(`apple chart categorical-${i + 1} (HIG ${name})`, appleAt(`categorical-${i + 1}`), [hig[name].light, hig[name].dark]);
    same(`apple chart categorical-${i + 1}, high contrast (HIG ${name})`, appleAt(`categorical-${i + 1}`, true), [hig[name]['light-high'], hig[name]['dark-high']]);
  });

  const shade = bootstrapShades();
  const bootstrapAt = chartValues('bootstrap.css');
  CHART_BOOTSTRAP.forEach((hue, i) => {
    same(`bootstrap chart categorical-${i + 1} ($${hue})`, bootstrapAt(`categorical-${i + 1}`), [shade('light', i), shade('dark', i)]);
    same(`bootstrap chart categorical-${i + 1}, high contrast ($${hue})`, bootstrapAt(`categorical-${i + 1}`, true), [shade('light-high', i), shade('dark-high', i)]);
  });
  return { failures, n };
}

async function run() {
  const failures = [];
  const counts = [];
  for (const [name, fn, file] of [['fluent', fluent, 'fluent.css'], ['carbon', carbon, 'carbon.css'], ['apple', apple, 'apple.css']]) {
    if (!fs.existsSync(path.join(ROOT, 'dist', file))) continue;
    const r = fn();
    failures.push(...r.failures);
    counts.push(`${name} ${r.n}`);
  }
  if (['fluent', 'carbon', 'apple', 'bootstrap'].every((name) => fs.existsSync(path.join(ROOT, 'dist', `${name}.css`)))) {
    const r = charts();
    failures.push(...r.failures);
    counts.push(`chart palettes ${r.n}`);
  }
  console.log(`[sources] values checked against the published sources: ${counts.join(', ')}: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
