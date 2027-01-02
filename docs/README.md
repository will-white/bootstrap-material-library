# Documentation

[m3x](../README.md) is the front page: quick start, themes, sizes and a
one-line summary of each component. Everything else is here.

## Using m3x

- [Tokens and overriding](tokens.md): the four tiers, where defaults live, and
  how to override, in recommended order
- [Color engine](color.md): palettes from one seed, scheme variants, contrast
  levels, custom colours, theme transitions
- [Typography](typography.md): the typescale and its emphasized cuts
- [Elevation](elevation.md): shadow, tint, forced colours, other themes
- [Motion and shape](motion-and-shape.md): springs, transition patterns, the
  shape scale, the shape library, corner families, the emphasis channel
- [Icons](icons.md): Material Symbols
- [State system](states.md): state layers, disabled, focus
- [Utility classes](utilities.md): surfaces, tones, layout, text and the rest,
  in every build
- [Migrating from Bootstrap's utilities](migrating-from-bootstrap.md): which
  class takes over from which
- [Bootstrap interop](bootstrap-interop.md): what is re-skinned, running
  alongside Bootstrap, migration zones, the class-by-class table
- [Cascade layers](cascade-layers.md): the layer order, escape hatches, box
  ownership
- [Browser support](browser-support.md): every gated feature and its fallback
- [Accessibility](accessibility.md): the floor the library holds
- [Printing](printing.md): what every theme does on paper
- [Sass API](sass-api.md): every option, the public functions and mixins,
  builds with the Bootstrap layer, building only some components
- [Spec conformance](conformance.md): the M3 values held, and the departures

## Themes

- [Theming](theming.md): how themes work, migrating from Material to another,
  writing your own
- [Motion rules](motion.md): what every theme's animations follow, and the
  recorded exceptions ([review records](motion-reviews))

## Working on m3x

- [Build and built artifacts](artifacts.md): the build commands, the optimizer,
  the demo pages, the token export
- [Tests](testing.md): what each suite checks
- [The regression loop](regression-loop.md): mutation testing, known gaps, and
  the agent that closes them
- [Changelog](../CHANGELOG.md)
- [An Apache ECharts theme](echarts.md): the design of a script that reads the
  chart tokens

## Components

What the parts of a component page mean is under
[Components](../README.md#components) in the README.

- **Actions**: [Button](components/button.md) · [Icon button](components/icon-button.md) · [Button group](components/button-group.md) · [Split button](components/split-button.md) · [FAB](components/fab.md) · [FAB menu](components/fab-menu.md) · [Segmented button](components/segmented-button.md)
- **Communication**: [Badge](components/badge.md) · [Progress](components/progress.md) · [Loading indicator](components/loading-indicator.md) · [Snackbar](components/snackbar.md) · [Alert](components/alert.md) · [Tooltip](components/tooltip.md)
- **Containment**: [Card](components/card.md) · [Carousel](components/carousel.md) · [Dialog](components/dialog.md) · [Divider](components/divider.md) · [List](components/list.md) · [Sheet](components/sheet.md)
- **Navigation**: [Navigation bar](components/navigation-bar.md) · [Navigation rail](components/navigation-rail.md) · [Navigation drawer](components/navigation-drawer.md) · [Adaptive layout](components/layout.md) · [Breadcrumb](components/breadcrumb.md) · [Pagination](components/pagination.md) · [Tabs](components/tabs.md) · [Top app bar](components/top-app-bar.md) · [Bottom app bar](components/bottom-app-bar.md) · [Toolbar](components/toolbar.md)
- **Selection**: [Checkbox, radio, switch](components/checkbox-radio-switch.md) · [Chip](components/chip.md) · [Menu](components/menu.md) · [Slider](components/slider.md) · [Date picker](components/date-picker.md) · [Time picker](components/time-picker.md) · [Color palette](components/color-palette.md)
- **Text inputs**: [Text field](components/text-field.md) · [Select](components/select.md) · [Date/time inputs](components/datetime.md) · [Search](components/search.md)
- **Icon and disclosure**: [Icon](components/icon.md) · [Disclosure](components/disclosure.md)
- **Data**: [Table](components/table.md) · [Skeleton](components/skeleton.md)
- **Charts**: [Chart](components/chart.md)
