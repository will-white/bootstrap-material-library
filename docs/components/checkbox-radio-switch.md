# Checkbox, radio, switch

[m3x](../../README.md) / [Components](../../README.md#components) / [Selection](../../README.md#selection).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-checkbox`, `.m3-radio`, `.m3-switch`, each on its native `<input>` |
| Tokens | `--m3-checkbox-*`, `--m3-radio-*`, `--m3-switch-*` (`src/components/_checkbox.scss`, `_radio.scss`, `_switch.scss`), among them the state-layer colours `--m3-{radio,switch}-state-layer-color` and `--m3-{radio,switch}-selected-state-layer-color`, and `--m3-switch-pressed-handle-size` |
| Bootstrap | `.form-check` / `.form-check-input` (checkbox and radio), `.form-switch` |
| Yours | `indeterminate`, which only script can set; `role="switch"` on a switch, which is announced as a checkbox without it |

```html
<label><input type="checkbox" class="m3-checkbox" checked> Remember me</label>
<label><input type="radio" class="m3-radio" name="plan" checked> Monthly</label>
<label><input type="checkbox" role="switch" class="m3-switch" checked> Wi-Fi</label>
```
