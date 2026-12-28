# Tabs

[m3x](../../README.md) / [Components](../../README.md#components) / [Navigation](../../README.md#navigation).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-tabs` + `--secondary` / `--fixed` (equal-width tabs); `__tab`; `__input` (a radio before each tab label) |
| Tokens | `--m3-tabs-*` (`src/components/_tabs.scss`) |
| Bootstrap | `.nav-tabs`, `.nav-pills`, `.nav-underline`, `.tab-content` |
| Yours | switching the panes and the APG keyboard (arrow keys between tabs, the selected tab the one tab stop), or use the radio form and `:has()`, which needs neither |

```html
<div class="m3-tabs" role="tablist" aria-label="Messages">
  <button class="m3-tabs__tab" type="button" role="tab" id="tab-mail" aria-selected="true"
          aria-controls="panel-mail">Mail <span class="m3-badge">24</span></button>
  <button class="m3-tabs__tab" type="button" role="tab" id="tab-chat" aria-selected="false"
          aria-controls="panel-chat" tabindex="-1">Chat</button>
</div>
<div role="tabpanel" id="panel-mail" aria-labelledby="tab-mail" tabindex="0">…</div>
<div role="tabpanel" id="panel-chat" aria-labelledby="tab-chat" tabindex="0" hidden>…</div>
```

The active tab is `aria-selected="true"`, `.active`, or the label after a
checked `.m3-tabs__input`; only `aria-selected` and the checked radio are
announced, so `.active` alone draws a selection a screen reader does not
hear. A `.m3-badge` or `.m3-badge-anchor` inside a tab
sits in the tab's own row.
