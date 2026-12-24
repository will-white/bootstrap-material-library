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
//             WebKit commit or HIG page: WebKit's iOS 18 system colours
//             (LayoutTests) and control metrics (RenderTheme*), the HIG's
//             system grays, Dynamic Type sizes, SF Pro tracking and control
//             sizes. Values marked ~ in the Apple theme have no such source
//             and are not checked.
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
  'color-tertiary': 'colorPaletteBerryForeground1',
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
  'color-border': 'colorNeutralStroke1',
  'color-border-subtle': 'colorNeutralStroke2',
  'color-stroke-accessible': 'colorNeutralStrokeAccessible',
  'color-inverse-surface': 'colorNeutralBackgroundInverted',
  'color-on-inverse-surface': 'colorNeutralForegroundInverted',
  'color-inverse-accent': 'colorBrandForegroundInverted',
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
  // Elevation and scrim: both schemes.
  const shadows = { 'elevation-1': 'shadow2', 'elevation-2': 'shadow4', 'elevation-3': 'shadow16', 'elevation-4': 'shadow28', 'elevation-5': 'shadow64' };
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
  return { failures, n: n + 1 };
}

// --- Apple ----------------------------------------------------------------------
// role -> [light, dark] or [light, dark, light-high, dark-high]; a source is
// wk.<-apple-system-colour> (WebKit LayoutTests, iOS 18) or
// gray.<systemGrayN>[.<scheme>] (HIG Color, system grays; a scheme suffix
// picks that column instead of the role's own scheme). Roles marked AA in
// the theme name the palette entry they use instead.
const APPLE_COLOURS = {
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
  'color-surface-highest': ['gray.systemGray4', 'gray.systemGray4'],
  'color-inverse-surface': ['gray.systemGray6.dark', 'gray.systemGray6.light'],
  // AA light: Increased contrast systemGray; high contrast: dark systemGray3.
  'color-secondary': ['gray.systemGray.light-high', 'gray.systemGray', 'gray.systemGray3.dark', 'gray.systemGray.dark-high'],
  'color-border': ['gray.systemGray', 'gray.systemGray', 'gray.systemGray.light-high', 'gray.systemGray.dark-high'],
  // AA: dark systemGray2 in light mode; dark mode is checked below.
  'color-text-muted': ['gray.systemGray2.dark', undefined, 'gray.systemGray3.dark', 'gray.systemGray.dark-high'],
  'color-control-thumb': [undefined, 'gray.systemGray2'],
};

// An rgba() over an opaque #rrggbb, to the nearest 8-bit channel.
function over(rgba, hex) {
  const [r, g, b, a] = rgba.match(/[\d.]+/g).map(Number);
  const bg = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `#${[r, g, b].map((c, i) => Math.round(c * a + bg[i] * (1 - a)).toString(16).padStart(2, '0')).join('')}`;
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
  const grays = fx['hig-system-grays'].colors;
  const value = (src, scheme) => {
    const [kind, name, column] = src.split('.');
    if (kind === 'wk') return wk[name] && wk[name][scheme.split('-')[0]];
    return grays[name] && grays[name][column || scheme];
  };
  let n = 0;
  const schemes = ['light', 'dark', 'light-high', 'dark-high'];
  for (const [role, srcs] of Object.entries(APPLE_COLOURS)) {
    srcs.forEach((src, i) => {
      if (!src) return;
      check(failures, `apple ${role} ${schemes[i]} (${src})`, at(role, schemes[i]), value(src, schemes[i]));
      n++;
    });
  }
  // Dark muted text (AA): dark secondaryLabel composited over
  // secondarySystemBackground.
  const label2 = wk['-apple-system-secondary-label'].dark;
  check(failures, 'apple color-text-muted dark (secondary-label over secondary-background)', get('color-text-muted', 'dark'), over(label2, wk['-apple-system-secondary-background'].dark));
  n++;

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

async function run() {
  const failures = [];
  const counts = [];
  for (const [name, fn, file] of [['fluent', fluent, 'fluent.css'], ['carbon', carbon, 'carbon.css'], ['apple', apple, 'apple.css']]) {
    if (!fs.existsSync(path.join(ROOT, 'dist', file))) continue;
    const r = fn();
    failures.push(...r.failures);
    counts.push(`${name} ${r.n}`);
  }
  console.log(`[sources] values checked against the published sources: ${counts.join(', ')}: ${failures.length ? `${failures.length} failure(s)` : 'ok'}`);
  return failures;
}

module.exports = { run };
if (require.main === module) run().then((f) => { f.forEach((x) => console.error(x)); process.exit(f.length ? 1 : 0); });
