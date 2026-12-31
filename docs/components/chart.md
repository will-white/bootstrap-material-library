# Chart

[m3x](../../README.md) / [Components](../../README.md#components) / Charts.
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

**m3x extension.** The library draws no chart. It gives a chart library the
theme's colours and sizes in a form a script can read: a canvas cannot read
`var()`, `light-dark()` or `color-mix()`, so `.m3-chart` resolves every chart
token into a registered custom property, and `getComputedStyle()` answers with
absolute values, whatever the scheme, contrast level or surface around the
chart.

| | |
|---|---|
| Classes | `.m3-chart`, the host a script draws into; `.m3-chart-palette` with `__swatch`, a strip of the same colours; on either: `--ordinal` / `--sequential` / `--diverging`; on the strip: `--ramp` |
| Tokens | `--m3-chart-*` ([below](#tokens); `src/components/_chart.scss`) |
| Bootstrap | none |
| Yours | the chart library and the script that reads the values; a name on the host and the numbers in a table; drawing again when the theme changes; a second cue beside colour (labels, dashes, marker shapes) |

```html
<figure>
  <figcaption id="orders-title">Orders per quarter, in thousands</figcaption>
  <div class="m3-chart" id="orders" role="img" aria-labelledby="orders-title"
       aria-describedby="orders-summary"><canvas></canvas></div>
  <p id="orders-summary">Orders grew every quarter, from 42 to 74.</p>
  <details class="m3-disclosure">
    <summary>The numbers</summary>
    <table>
      <thead><tr><th scope="col">Quarter</th><th scope="col">Orders</th></tr></thead>
      <tbody>
        <tr><th scope="row">Q1</th><td>42</td></tr>
        <tr><th scope="row">Q2</th><td>55</td></tr>
        <tr><th scope="row">Q3</th><td>61</td></tr>
        <tr><th scope="row">Q4</th><td>74</td></tr>
      </tbody>
    </table>
  </details>
</figure>
```

`role="img"` hides whatever is inside the host, so a chart the reader can
operate (a focusable zoom handle, a legend of buttons) needs those controls
outside it.

A strip shows a palette without a script, as a legend or a scale:

```html
<div class="m3-chart-palette m3-chart-palette--sequential m3-chart-palette--ramp"
     role="img" aria-label="Scale from few orders, pale, to many, strong">
  <span class="m3-chart-palette__swatch"></span>
  <span class="m3-chart-palette__swatch"></span>
  <span class="m3-chart-palette__swatch"></span>
  <span class="m3-chart-palette__swatch"></span>
  <span class="m3-chart-palette__swatch"></span>
  <span class="m3-chart-palette__swatch"></span>
  <span class="m3-chart-palette__swatch"></span>
</div>
```

## Reading the values

Each token has a readout on the host with the same name, `--_chart-<token>`:
`--m3-chart-grid-color` is read from `--_chart-grid-color`. Set the token,
read the readout. This draws the bars above:

```js
const host = document.getElementById('orders');
const canvas = host.querySelector('canvas');
const orders = [42, 55, 61, 74];

function draw() {
  const style = getComputedStyle(host);
  const value = (readout) => style.getPropertyValue(readout).trim();
  const label = parseFloat(value('--_chart-label-size'));      // lengths are in px

  const { width, height } = host.getBoundingClientRect();
  canvas.width = width * devicePixelRatio;
  canvas.height = height * devicePixelRatio;
  canvas.style.width = '100%';
  const ctx = canvas.getContext('2d');
  ctx.scale(devicePixelRatio, devicePixelRatio);
  ctx.font = `${label}px ${style.fontFamily}`;
  ctx.textAlign = 'center';

  const base = height - 2 * label;
  const step = width / orders.length;
  orders.forEach((n, i) => {
    const bar = (n / 80) * base;
    ctx.fillStyle = value('--_chart-series-1');
    ctx.fillRect(i * step + step / 4, base - bar, step / 2, bar);
    ctx.fillStyle = value('--_chart-label-color');
    ctx.fillText(`Q${i + 1}: ${n}`, (i + 0.5) * step, height - label / 2);
  });
  ctx.fillStyle = value('--_chart-axis-color');
  ctx.fillRect(0, base, width, 1);
}

draw();
new ResizeObserver(draw).observe(host);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
matchMedia('(prefers-contrast: more)').addEventListener('change', draw);
new MutationObserver(draw).observe(document.documentElement, {
  attributes: true, attributeFilter: ['data-theme', 'data-contrast', 'class', 'style'],
});
```

- **Read from the host**, never from `:root`: that is what makes a coloured surface, a
  forced `data-theme` or a `data-contrast` level around the chart count.
- **A canvas takes the colours as they are.** A computed colour may be
  written `oklch(...)` or `color(srgb ...)`, which some chart libraries' own
  parsers do not know. For those, paint one pixel and read it back;
  [docs/echarts.md](../echarts.md) has the function and the design of a full
  Apache ECharts theme.
- **Forced colours** do not change the readouts, and a canvas is not
  recoloured. Where `matchMedia('(forced-colors: active)')` matches, draw with
  system colours (`CanvasText`, `Canvas`, `Highlight`) instead.

## Families

| Family | Slots | For |
|---|---|---|
| categorical (default) | `--m3-chart-categorical-1` to `-8` | Which series is this? A fixed order: take the first *n*, never cycle past eight; fold the rest into "Other" |
| ordinal, `.m3-chart--ordinal` | series 1 to 6 (7 and 8 repeat 6) | Series with an order: age groups, satisfaction levels |
| sequential, `.m3-chart--sequential` | `--m3-chart-sequential-1` to `-7` | How much? Little to much: a heat map, a map of regions |
| diverging, `.m3-chart--diverging` | `--m3-chart-diverging-1` to `-7` | Which side of a middle, and how far? |

`--m3-chart-series-1` to `-8` are what a chart takes for its series. They are
the categorical colours until a modifier, on the host, points them at another
family; the strip has the same three (`.m3-chart-palette--ordinal`,
`.m3-chart-palette--sequential`, `.m3-chart-palette--diverging`), and
`.m3-chart-palette--ramp` joins its cells into one bar.

The categorical colours stay put on a coloured surface: a series keeps its colour.
The ordinal and sequential ramps run on `--m3-chart-accent-color`, so they
follow a surface or a seed. Carbon publishes every step of its sequential and
diverging ramps, so there those stay put: set the steps.

```css
#orders {
  --m3-chart-series-1: #0b57d0;        /* one series */
  --m3-chart-accent-color: #7b1fa2;    /* the sequential and ordinal ramps */
  --m3-chart-block-size: 24rem;
}
```

### Where the colours come from

| Theme | Series | Ramps |
|---|---|---|
| Material | m3x's own; M3 publishes no data palette | the primary; info, neutral, error |
| Neutral | the same eight | the accent; info, neutral, danger |
| Apple | the HIG's system colours, Default and Increased contrast: blue, red, cyan, orange, purple, green, indigo, mint. The order is m3x's | the accent; info, neutral, danger |
| Fluent 2 | `DataVizPalette` `qualitative.1` to `.8` (`@fluentui/react-charts`), the same in both schemes | the accent (Fluent publishes none); info, neutral, danger |
| Bootstrap | its own hues (`$blue-500`, `$red-500`, `$cyan-600`...), a shade per scheme. The choice and order are m3x's | the accent; info, neutral, danger |
| Carbon | the first eight of the 14-colour palette (`@carbon/charts`), white and gray 100 themes | mono blue; cyan, white, red (the ordinal steps run on the accent) |

`test/chart.js` measures every palette: neighbours must stay apart under
simulated protanopia and deuteranopia and in full colour vision, inside a
range of lightness for the scheme, and above a floor of chroma. m3x's own
palettes and Bootstrap's hues pass. Three published ones are kept as
published where they do not:

| Theme | Where it misses |
|---|---|
| Fluent 2 | Series 2 and 3 (magenta, teal) and 7 and 8 (pumpkin, green) are close for a reader with deuteranopia; series 3 is nearly grey by the measure |
| Carbon | Light: series 6 and 8 are very dark, 3 is dull. Dark: series 6 is almost white, 3 is dull, 2, 4 and 7 are very light, 4 and 5 sit close. The dark diverging scale has a white middle beyond arms that darken toward it |
| Apple | Dark: series 3, 4, 6 and 8 are very light |

**Give every series a second cue** -- a direct label, a dash pattern, a
marker shape -- in every theme. These also fall under 3:1 against the page in
the default contrast: series 4 in light Material, Neutral and Bootstrap;
series 3, 4, 6 and 8 in light Apple; series 7 in dark Bootstrap (2.97:1).
Themes with contrast variants (Material, Neutral, Apple, Bootstrap) move the
series away from the surface at higher contrast.

## Tokens

A readout exists for every token except those marked `-`, which the CSS
itself uses. The default is the role in Material; `docs/theming.md` maps
roles to the other themes, and Fluent and Carbon set a few to their own
chart styles (`src/themes/<name>/_components.scss`).

| Token | Readout | Default |
|---|---|---|
| `--m3-chart-block-size` | - | 20rem; a canvas needs a sized box |
| `--m3-chart-background-color` | colour | transparent: the chart sits on its card |
| `--m3-chart-text-color` | colour | on-surface; title, emphasised labels |
| `--m3-chart-label-color` | colour | on-surface-variant; axis labels, legend |
| `--m3-chart-axis-color` | colour | outline-variant; axis lines and ticks |
| `--m3-chart-grid-color` | colour | outline-variant at 50% |
| `--m3-chart-hover-color` | colour | on-surface at the hover opacity; the pointer's band |
| `--m3-chart-tooltip-container-color`, `-tooltip-content-color` | colour | inverse-surface, inverse-on-surface |
| `--m3-chart-tooltip-shape` | length | corner-extra-small |
| `--m3-chart-gap-color`, `-gap-width` | colour, length | the surface under the chart, 2px; between touching fills |
| `--m3-chart-line-width`, `-marker-size`, `-mark-radius` | length | 2px, 8px, corner-extra-small |
| `--m3-chart-positive-color`, `-negative-color` | colour | success, error; up and down, good and bad |
| `--m3-chart-zoom-fill-color`, `-zoom-handle-color` | colour | primary at 12%, primary |
| `--m3-chart-font` | the host's `font-family` | the body-small font |
| `--m3-chart-label-size`, `-title-size` | length | body-small, title-medium |
| `--m3-chart-title-weight` | number | title-medium |
| `--m3-chart-accent-color` | colour | primary; the ramps' hue |
| `--m3-chart-sequential-low-color`, `-sequential-high-color` | colour | the surface with 15% accent, the accent |
| `--m3-chart-diverging-low-color`, `-diverging-mid-color`, `-diverging-high-color` | colour | info, surface-container-highest, error |
| `--m3-chart-categorical-1` to `-8`, `-sequential-1` to `-7`, `-diverging-1` to `-7`, `-series-1` to `-8` | colour | [Families](#families) |
| `--m3-chart-swatch-size`, `-swatch-shape` | - | 1.5rem, corner-extra-small |

A value of the wrong type (a length for a colour) is not passed on: the
readout falls back to the theme's light default.
