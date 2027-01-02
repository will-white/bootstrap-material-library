# An Apache ECharts theme: design

Apache ECharts draws on a canvas from a JSON theme. It cannot read `var()`,
`light-dark()` or `color-mix()`, and its own colour code (zrender) parses only
`#hex`, `rgb()` / `rgba()`, `hsl()` and named colours. A theme that follows
m3x is therefore a script: read the chart values off a host, turn them into
`rgb()`, assemble a theme object, and do it again when the page's theme
changes.

This page is that script's design. The library ships the CSS half
(`.m3-chart`, `.m3-chart-palette`, [docs/components/chart.md](components/chart.md))
and no JavaScript, here or anywhere else. What the script relies on is held by
`test/chart.js` in headless Chromium, in every theme.

## 1. Decisions

| Decision | Why |
|---|---|
| The host resolves every chart token into a registered readout, `--_chart-<token>` (`@property`, inherited, `<color>`, `<length>` or `<number>`) | `getComputedStyle()` on an unregistered custom property substitutes `var()` and leaves the rest as text. A registered one computes: `light-dark()` and `color-mix()` are resolved on the host, `rem` becomes `px`, and an invalid value becomes the initial value instead of reaching the script |
| A readout is named after its token | The script's table is the token list, and `scripts/tokens.js` resolves readouts back to tokens by the same rule |
| The theme's `color` array reads `--_chart-series-1` to `-8` | Which family fills them is CSS: `.m3-chart--ordinal`, `.m3-chart--sequential`, `.m3-chart--diverging`, or a token. The script never changes |
| Categorical colours are fixed, not derived from a seed | Colour-vision safety belongs to absolute hues (section 7). A brand shows in the ramps, which run on `--m3-chart-accent-color` |
| Every colour goes through the canvas | A computed colour may read `oklch(...)` or `color(srgb ...)`, which zrender does not parse. Painting one pixel and reading it back gives 8-bit sRGB whatever the notation |
| One theme object per host, given to `echarts.init(el, theme)` | A chart on a coloured surface or a `[data-contrast]` subtree has values of its own |
| A retheme disposes and initialises again | The script keeps the consumer's option and applies it to the new instance |

## 2. From readouts to theme keys

| Readout | Theme keys |
|---|---|
| `--_chart-series-1` to `-8` | `color` |
| `--_chart-sequential-1` to `-7` | `visualMap.color`, which ECharts lists high to low, so reversed |
| `--_chart-diverging-1` to `-7` | `visualMap.color` when the map is diverging, reversed too |
| `--_chart-background-color` | `backgroundColor` |
| `--_chart-text-color` | `title.textStyle.color`, `markPoint.label.color` |
| `--_chart-label-color` | `textStyle.color`, `title.subtextStyle.color`, `legend.textStyle.color`, every axis's `axisLabel.color`, `visualMap.textStyle.color`, `dataZoom.textStyle.color`, `toolbox.iconStyle.borderColor` |
| `--_chart-axis-color` | every axis's `axisLine.lineStyle.color` and `axisTick.lineStyle.color`, `tooltip.axisPointer.lineStyle.color`, `dataZoom.borderColor` |
| `--_chart-grid-color` | every axis's `splitLine.lineStyle.color`, `radar.splitLine.lineStyle.color`, `dataZoom.dataBackground.areaStyle.color` |
| `--_chart-hover-color` | `tooltip.axisPointer.shadowStyle.color` |
| `--_chart-tooltip-container-color`, `-tooltip-content-color`, `-tooltip-shape` | `tooltip.backgroundColor`, `tooltip.textStyle.color`, `tooltip.borderRadius`; `tooltip.borderWidth: 0` |
| `--_chart-gap-color`, `-gap-width` | `bar.itemStyle.borderColor` and `borderWidth`, the same on `pie`, `funnel`, `sunburst` and `treemap` |
| `--_chart-line-width` | `line.lineStyle.width`, `radar.lineStyle.width` |
| `--_chart-marker-size` | `line.symbolSize`, `scatter.symbolSize` |
| `--_chart-mark-radius` | `bar.itemStyle.borderRadius`: `[r, r, 0, 0]` on vertical bars, `[0, r, r, 0]` on horizontal ones. A theme cannot know which, so it is an option |
| `--_chart-positive-color`, `-negative-color` | `candlestick.itemStyle.color`, `color0` and their borders |
| `--_chart-zoom-fill-color`, `-zoom-handle-color` | `dataZoom.fillerColor`, `dataZoom.handleStyle.color` |
| `--_chart-title-size`, `-title-weight`, `-label-size` | `title.textStyle.fontSize` and `fontWeight`, `textStyle.fontSize` |
| the host's `font-family` | `textStyle.fontFamily` |

The names on the right are ECharts 5's; check them against the version in use.

A colour scale or a legend outside the canvas needs no script:
`.m3-chart-palette` paints `.m3-chart-palette__swatch` cells from the same
readouts, with the same families (`.m3-chart-palette--ordinal`,
`.m3-chart-palette--sequential`, `.m3-chart-palette--diverging`), and
`.m3-chart-palette--ramp` joins them into a bar.

## 3. Reading

```js
const range = (n, name) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`);
// Readouts, without the leading --_.
const readouts = (names) => names.map((name) => `chart-${name}`);
const COLORS = readouts(['background-color', 'text-color', 'label-color', 'axis-color', 'grid-color', 'hover-color',
  'tooltip-container-color', 'tooltip-content-color', 'gap-color', 'positive-color', 'negative-color',
  'zoom-fill-color', 'zoom-handle-color', ...range(8, 'series'), ...range(7, 'sequential'), ...range(7, 'diverging')]);
const LENGTHS = readouts(['tooltip-shape', 'gap-width', 'line-width', 'marker-size', 'mark-radius', 'title-size', 'label-size']);

const ctx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });

// Any colour the canvas takes, as rgb() or rgba().
function rgb(value) {
  ctx.fillStyle = value;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return a === 255 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
}

function read(host) {
  const style = getComputedStyle(host);
  const value = (name) => style.getPropertyValue(`--_${name}`).trim();
  const out = { fontFamily: style.fontFamily, titleWeight: Number(value('chart-title-weight')) };
  for (const name of COLORS) out[name] = rgb(value(name));
  for (const name of LENGTHS) out[name] = parseFloat(value(name));
  return out;
}
```

- A translucent colour loses a little to premultiplied storage on readback:
  a few steps per channel at 5% alpha, which does not show at that alpha.
- Below the browsers that have `@property` (Chrome 85, Safari 16.4, Firefox
  128) a readout is unresolved text. The script needs those versions, or a
  table of its own to fall back to.

## 4. Mounting and retheming

```js
function mount(host, option) {
  let chart, current = option;
  const refresh = () => {
    chart?.dispose();
    chart = echarts.init(host, theme(read(host)));   // section 2's table
    chart.setOption(current);
  };
  refresh();
  const stop = watch(host, refresh);
  const resize = new ResizeObserver(() => chart.resize());
  resize.observe(host);
  return {
    get chart() { return chart; },
    setOption(next) { current = next; chart.setOption(next); },
    refresh,
    dispose() { stop(); resize.disconnect(); chart.dispose(); },
  };
}
```

Keep the consumer's option rather than calling `chart.getOption()`, which
returns it with the old theme's colours merged in. A new instance loses the
zoom window and the legend's selection; a retheme is rare and asked for, so
the first version accepts that.

`echarts.init` puts the canvas inside the host. Name the host, not the
canvas, and keep the data table beside it: the markup is in
[docs/components/chart.md](components/chart.md).

## 5. Noticing a change

A registered property can transition, so a change to any token above the host,
from any source, can fire `transitionend` with the readout's name:

```js
function watch(host, changed) {
  host.style.transition = COLORS.map((name) => `--_${name} 1ms linear`).join(', ');
  let frame = 0;
  const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(changed); };
  const onEnd = (e) => { if (e.target === host && e.propertyName.startsWith('--_')) schedule(); };
  host.addEventListener('transitionend', onEnd);
  const forced = matchMedia('(forced-colors: active)');
  forced.addEventListener('change', schedule);
  return () => {
    host.removeEventListener('transitionend', onEnd);
    forced.removeEventListener('change', schedule);
    cancelAnimationFrame(frame);
  };
}
```

This is the script's own bookkeeping, not motion: nothing on the page moves,
and the library's stylesheet declares no transition on the chart. Forced
colours do not change a readout, so they need their own listener, and the
theme should then use system colours (`CanvasText`, `Canvas`, `Highlight`).

## 6. What the design rests on

Measured in Chromium 158; `test/chart.js` holds the first five in every theme.

| Observation | Consequence |
|---|---|
| A registered `<color>` computes to an absolute colour: `oklch(...)` or `oklab(...)` for a palette step or a mix, `color(srgb r g b / a)` for a tint with transparent, `rgb(...)` for a hex | Readouts can be read once, and need the canvas to normalise them |
| A registered `<length>` computes to `px`, also from a `rem` token | `parseFloat()` is enough |
| `@property` with a `<length>` whose initial value is in `rem` is invalid and registers nothing; the readout then stays text (`1rem`) | The initial values are in `px`, worked out from `$root-font-size` at build time |
| `transitionend` fires on a readout with a 1ms transition when `data-theme` changes on the page | Section 5 |
| `data-theme`, `data-contrast` and a surface on any ancestor reach the readouts of the chart inside it | Read on the host |
| An unregistered custom property keeps `light-dark(...)` as text, which the canvas rejects | Why the readouts are registered |

## 7. Why the categorical palette is fixed

When m3x's own palette was made, rules that derive eight hues from the seed
were searched over 24 seed hues, measuring the worst separation between
neighbours under simulated protanopia and deuteranopia (OKLab distance x100;
`test/chart.js` asks for 6 and aims at 8):

| Rule | Worst separation |
|---|---|
| Eight rotations from the seed at one lightness | 2.5 |
| The same with lightness alternating by slot | 14 in light, 1.7 in dark: the range of lightness that reads on a dark page leaves no room to alternate |
| Eight fixed hues harmonised toward the seed by M3's rule (up to 15 degrees) | 1.7 for seeds from 0 to 135 degrees: it pulls together the neighbours a colour-blind reader confuses |
| Eight fixed hues, lightness and chroma tuned per scheme (Material and Neutral) | 11.9 in light, 10.7 in dark |

A system that publishes a palette keeps it as published, gates or not;
[docs/components/chart.md](components/chart.md#where-the-colours-come-from)
lists the misses.

## 8. If the script is ever shipped

- An optional ES module with `echarts` as a peer dependency. The stylesheet
  stays free of JavaScript.
- Tests mount a bar, a line, a pie and a heat map on `.m3-chart` hosts in
  both schemes, a coloured surface and forced contrast, and compare
  `chart.getOption().color` with the readouts.
- Open: whether series under 3:1 get direct labels by default, and how a
  server without `getComputedStyle()` themes a chart. The token export
  (`dist/m3x.tokens.json`) carries every chart token, with its `light-dark()`
  pair as text.
