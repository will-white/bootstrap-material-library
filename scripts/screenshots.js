// Screenshots of every theme, light and dark, into docs/screenshots/.
//   npm run build && node scripts/screenshots.js [theme...]
// One small gallery of common components, written once in Material's
// vocabulary and rewritten per theme (test/lib/themes.js adapt()).
const path = require('path');
const { launch, serve } = require('../test/lib/browser');
const themes = require('../test/lib/themes');

const OUT = path.join(themes.ROOT, 'docs/screenshots');

const seg = (name, labels, checked) => `<fieldset class="m3-segmented">${labels.map((l, i) => `<label class="m3-segmented__segment"><input class="m3-segmented__input" type="radio" name="${name}"${i === checked ? ' checked' : ''}><span class="m3-segmented__label">${l}</span></label>`).join('')}</fieldset>`;

const body = `
<header class="m3-top-app-bar"><span class="m3-top-app-bar__title">Library</span></header>
<main>
<div class="row">
  <button class="m3-btn">Filled</button>
  <button class="m3-btn m3-btn--tonal">Tonal</button>
  <button class="m3-btn m3-btn--outlined">Outlined</button>
  <button class="m3-btn m3-btn--text">Text</button>
  ${seg('range', ['Day', 'Week', 'Month'], 1)}
</div>
<div class="row">
  <input type="checkbox" role="switch" class="m3-switch" checked aria-label="Wi-Fi">
  <input type="checkbox" role="switch" class="m3-switch" aria-label="Bluetooth">
  <input type="checkbox" class="m3-checkbox" checked aria-label="Remember">
  <input type="checkbox" class="m3-checkbox" aria-label="Subscribe">
  <input type="radio" class="m3-radio" name="r" checked aria-label="One">
  <input type="radio" class="m3-radio" name="r" aria-label="Two">
  <input type="range" class="m3-slider" style="inline-size: 200px" aria-label="Volume">
  <span class="m3-chip m3-chip--assist">Assist chip</span>
</div>
<div class="row top">
  <ul class="m3-list m3-list--dividers col">
    <li class="m3-list__subheader">Settings</li>
    <li class="m3-list-item"><span class="m3-list-item__body"><span class="m3-list-item__headline">Wi-Fi</span><span class="m3-list-item__supporting">Home network</span></span><span class="m3-list-item__trailing">On</span></li>
    <li class="m3-list-item"><span class="m3-list-item__body"><span class="m3-list-item__headline">Bluetooth</span><span class="m3-list-item__supporting">2 devices</span></span><span class="m3-list-item__trailing">On</span></li>
    <li class="m3-list-item"><span class="m3-list-item__body"><span class="m3-list-item__headline">Notifications</span></span></li>
  </ul>
  <dialog open class="m3-dialog m3-dialog--static"><h2 class="m3-dialog__title">Delete photo?</h2><div class="m3-dialog__content">This photo will be deleted from all your devices.</div><div class="m3-dialog__actions"><button class="m3-btn m3-btn--text">Cancel</button><button class="m3-btn m3-btn--text">Delete</button></div></dialog>
  <div class="stack col">
    <label class="m3-field m3-field--outlined"><input class="m3-field__input" placeholder=" " value="Riley Chen"><span class="m3-field__label">Name</span></label>
    <label class="m3-field m3-field--filled"><input class="m3-field__input" placeholder=" " value="riley@example.com"><span class="m3-field__label">Email</span><span class="m3-field__supporting">We never share it</span></label>
    <div class="m3-progress" style="--m3-progress-value: 40" role="progressbar" aria-valuenow="40"><div class="m3-progress__bar"></div></div>
  </div>
</div>
<div class="row top">
  <div class="m3-card m3-card--elevated col"><div class="m3-card__slot"><h3 class="m3-title-medium" style="margin:0 0 4px">Elevated card</h3><p class="m3-body-medium" style="margin:0">Cards hold related content and actions.</p></div></div>
  <div class="m3-card m3-card--outlined col"><div class="m3-card__slot"><h3 class="m3-title-medium" style="margin:0 0 4px">Outlined card</h3><p class="m3-body-medium" style="margin:0">The theme decides the stroke and corner.</p></div></div>
</div>
</main>
<nav class="m3-nav-bar"><a class="m3-nav-bar__item active" aria-current="page" href="#"><span class="m3-nav-bar__icon">&#9733;</span><span class="m3-nav-bar__label">Favorites</span></a><a class="m3-nav-bar__item" href="#"><span class="m3-nav-bar__icon">&#9719;</span><span class="m3-nav-bar__label">Recents</span></a><a class="m3-nav-bar__item" href="#"><span class="m3-nav-bar__icon">&#9881;</span><span class="m3-nav-bar__label">Settings</span></a></nav>`;

function page(theme, scheme) {
  const bg = theme.material ? 'var(--md-sys-color-surface)' : `var(--${theme.prefix}-color-surface)`;
  return themes.adapt(`<!doctype html><html lang="en" data-theme="${scheme}"><head><meta charset="utf-8"><link rel="stylesheet" href="/t.css"><style>
  body { margin: 0; background: ${bg}; }
  main { padding: 16px 24px; }
  .row { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; margin-block: 16px; }
  .row.top { align-items: flex-start; }
  .col { inline-size: 320px; margin: 0; }
  .stack { display: grid; gap: 16px; }
  </style></head><body class="m3-body-medium">${body}</body></html>`, theme);
}

(async () => {
  const pick = process.argv.slice(2);
  const list = themes.built('bootstrap').filter((t) => !pick.length || pick.includes(t.name));
  const b = await launch();
  try {
    for (const theme of list) {
      for (const scheme of ['light', 'dark']) {
        const server = await serve(themes.ROOT, { '/t.css': themes.css(theme), '/s.html': page(theme, scheme) });
        const pg = await b.newPage({ colorScheme: scheme, viewport: { width: 1120, height: 800 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
        await pg.goto(`http://127.0.0.1:${server.port}/s.html`);
        await pg.waitForTimeout(300);
        const file = path.join(OUT, `${theme.name}-${scheme}.png`);
        await pg.screenshot({ path: file, fullPage: true });
        console.log(path.relative(themes.ROOT, file));
        await pg.close();
        server.close();
      }
    }
  } finally {
    await b.close();
  }
})();
