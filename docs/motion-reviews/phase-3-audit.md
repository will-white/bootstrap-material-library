# Phase 3 motion audit: `improve-animations`, standard effort, audit only

- **Repo**: /home/user/bootstrap-material-library at `d26e2e7`. The working tree had staged `dist/` changes this audit did not make. Nothing in the repo was edited, built or installed.
- **Skill**: emilkowalski/skills `ea0f5d8`, `improve-animations` (SKILL.md, AUDIT.md, PLAN-TEMPLATE.md) plus `review-animations/STANDARDS.md`. I also read the `emil-design-eng` section on tooltips and the reduced-transparency lines in `apple-design`.
- **Mode**: non-interactive. Every vetted finding gets a fix spec (§4) instead of a separate plan file.
- **Settled decisions respected (Hard Rule 5)**: Material keeps its M3 springs, emphasized curves and corner morphs, and where M3 conflicts with a rule the fix is an exception row in `docs/motion.md`. A modal's `transform-origin: center` is correct. `clip-path` morphs (loading indicator) are an allowed exception.

---

## 1. Recon summary

**Stack.** Pure Sass to CSS, with zero runtime JS and no motion library. Overlays use the platform: `<dialog>` with `showModal()`/`close()`, the Popover API, `appearance: base-select`, `::details-content`, and scroll-driven animations. Entries use `@starting-style` together with `transition-behavior: allow-discrete` on `display`/`overlay`. The Bootstrap 5.3 compat layer restyles BS's JS-driven state classes (`.show`, `.showing`, `.hiding`, `.collapsing`, `.fade`).

**Where motion is decided.**
- `src/_mixins.scss:828-861` holds `m.motion((props) "role" "slot", …)`. `:765-799` holds the legacy `m.transition()` and `:802-809` holds `m.spring-transition()`. All of them are wrapped whole in `@media (prefers-reduced-motion: no-preference)`. `m.duration()`/`m.easing()` are at `:813-818`. `reduced-motion-off` is at `:863`. The hover guards `hover`/`hover-selector` are at `:82-97` and are `(hover: hover)` only.
- `src/base/_theme.scss:208-219` defines `t.motion(role, slot)`: the slot first, then the role, then `motion-<role>-duration|easing` role variables.
- **Material** (`src/themes/material/_theme.scss:30-45`) answers only `color` (short4 + standard), `press` (fast-spatial spring), `move` (default-spatial spring), `theme-transition` and `spring-*`. Per-component slots live in `src/themes/material/components/_*.scss` `$motion` maps: dialog medium2/emph-decel, sheet medium4/emph-decel, modal-drawer medium2/emph-decel, fab-menu short4/emph-decel, popover-fade/move fast-effects/default-spatial springs, radio-dot, field-label, icon-turn, switch-handle, progress-*, loading-*, pattern*, bs-*. Spring durations in the build: fast-spatial 360ms, default-spatial 430ms, fast-effects 150ms.
- **Neutral** (`src/themes/neutral/_theme.scss:211-224`) sets enter 200ms ease-out `cubic-bezier(0.23, 1, 0.32, 1)`, exit 150ms (same curve), move 200ms `cubic-bezier(0.77, 0, 0.175, 1)`, press 160ms ease-out, colour 150ms `ease`, and press scale 0.97. The pilot builds only button and switch.
- Hand-written transitions, outside `m.motion`, are in dialog, sheet, drawer, rail, menu, select, fab-menu, the motion patterns and the view transitions. The keyframes are progress, loading-indicator, top-app-bar (scroll-driven), motion-patterns and the BS placeholder/stripes.
- `test/motion.js` checks R3/R4/R7/R9/R10 statically. In Chromium it runs exit and speed checks on 6 surfaces: dialog, bottom-sheet, side-sheet, modal-drawer, menu and fab-menu. `docs/motion-reviews/known-issues.md` (34 keys) is the backlog phase 3 must clear. The exceptions table in `docs/motion.md` is currently **empty**.
- There is no `blur()`/`backdrop-filter` anywhere in `src/`, so item 7 is a guard for future themes (Apple), not a fix to existing code.

**Personality.** Material is expressive (springs and morphs, but crisp). Neutral is a minimal, dashboard-crisp theme.

**Frequency map.**
| Tier | Surfaces |
|---|---|
| High: tens to 100+ per day, often keyboard | buttons, icon buttons, chips, list rows, switches, checkboxes, radios, tabs, nav items, text-field label float, the focus-visible state layer, the time-picker dial (arrow keys), disclosure chevrons |
| Medium | menus, submenus, select picker, colour palette, FAB menu, tooltips, slider value label, Bootstrap dropdowns, toasts |
| Occasional | dialogs, bottom/side sheets, modal drawer and rail, Bootstrap modal/offcanvas, snackbars, motion patterns, view transitions, carousel |
| Ambient / loop | progress, spinners, loading indicator, top-app-bar scroll collapse |

---

## 2. Vetted findings, ordered by leverage

`[req N]` marks phase 3's required item N, with what this audit adds to it. `[known]` marks a known-issues key. `NEW` marks something not on either list.

| # | Severity | Category | Location | Finding | Fix summary |
|---|---|---|---|---|---|
| 1 | HIGH | Cohesion & tokens | `src/themes/material/_theme.scss:30-39`; `src/base/_theme.scss:208-219` | **NEW.** Material answers no `enter`, `exit` or `loop` role. Today every use has a slot, but any `m.duration("exit", "<unrouted slot>")` compiles to `var(--md-sys-motion-exit-duration)`, which is undefined, so the transition is invalid at computed time and the exit silently does not animate. Every exit that items 1–3 add would fail this way in Material. | Give Material role defaults (enter, exit, loop) and explicit `*-exit` slots for each surface (spec 1) before writing any exit. |
| 2 | HIGH | Interruptibility / exits | `src/components/_dialog.scss:91-118`, `_sheet.scss:72-87,117,154`, `_navigation-drawer.scss:94-113`, `_navigation-rail.scss:320-340` | [req 1, 2, 3-scrim] The closed state defines no target value, so after `close()` nothing changes and `display` flips at the end (suite: dialog gone at 326ms, sheets at about 420ms, drawer at 0ms). The drawer and rail put the whole `transition` on `[open]`, so closing uses no transition at all. `transition-property` lists `opacity` for the sheet, but opacity never changes. `::backdrop` never transitions anywhere. | Move the transition to the base state with exit timing, keep enter timing on `[open]`, give the closed state an off-screen or transparent target, and fade `::backdrop` with the surface (spec 2). |
| 3 | HIGH | Interruptibility / exits | `src/components/_menu.scss:166-181,293-295`, `_select.scss:139-157`, `_fab-menu.scss:149-162,251-253`; `_color-palette.scss:336-337` reuses the menu mixin | [req 3] The menu and FAB menu leave `display`/`overlay` out of `transition-property`, and the select picker gives its closed state the same values as its open state, so all three vanish on close (suite: menu and fab-menu gone at 0ms). The colour palette, submenus and toolbar menus inherit the same bug. | Put the closed state (`opacity: 0`, entry offset, `display`/`overlay` allow-discrete, exit timing) on the base `[popover]`/`::picker(select)` selector and keep enter on `:popover-open` (spec 3). |
| 4 | HIGH | Accessibility | `src/_mixins.scss:765-861`; colour-role movement at `_text-field.scss:357`, `_slider.scss:280,375-377`, `_time-picker.scss:493`, `src/compat/_bootstrap-components.scss:1479` | [req 6, extended] `m.motion()`, `m.transition()` and `m.spring-transition()` drop every transition under `reduce`, colour included. **NEW:** four movement groups ride the `"color"` role: the field label (`all`), the slider active-track `inline-size` and thumb width, the time-picker hand `rotate`, and BS `.progress-bar` `inline-size`. A naive "keep the colour role under reduce" fix would make all four move under reduced motion. | Under `reduce`, emit only an allow-list of calm properties on the colour role's timing, filtered by property rather than by role. Re-role the four groups to `move`/`press` slots that Material maps to the same tokens, so its output does not change (spec 4). |
| 5 | HIGH | Accessibility / Interruptibility | `src/utilities/_motion-patterns.scss:205-212` (header usage at `:36-41`) | **NEW.** The documented contract is "remove the `-out` element on `animationend`". Under `reduce` the whole block, keyframes included, is skipped, so `animationend` never fires and consumer code following the docs leaves the outgoing element in the DOM next to the incoming one. Rule 10 also wants a short fade there rather than a hard cut. | Under `reduce`, run opacity-only keyframes for every pattern class: in on the theme's `color` role timing, out on `pattern-fade-out`. That keeps `animationend` firing and drops all travel and scale (spec 5). |
| 6 | MEDIUM | Physicality & origin | `_navigation-drawer.scss:111`, `_navigation-rail.scss:337`, `_sheet.scss:170`, compat `:1213,1222`, `_progress.scss:191-201`, `_text-field.scss:354` | **NEW.** All horizontal motion uses physical X. In RTL the modal drawer and rail are pinned to the right edge (`margin-inline-end: auto`) but slide in from `-100%`, so they fly across the whole viewport. The side sheet does the same mirrored, as do `.offcanvas-start/-end`, the indeterminate bar (`translateX` with `transform-origin: left`) and the field label's `transform-origin: left top`. Exits added by #2 would inherit the error. | Add `:dir(rtl)` overrides that negate X: `100% 0` for the drawer and rail, `-100% 0` for the side sheet and BS start/end, and `transform-origin: right` with mirrored keyframes for progress (spec 6). |
| 7 | MEDIUM | Performance / Easing | `src/components/_text-field.scss:346-381,558-575`; compat `:1884-1900` | [req 4] `transition: all` animates `inset-block-start`, `font-size`, `line-height`, `letter-spacing` and `padding-inline` (layout and paint on every frame of a high-frequency interaction). It also sits on the `color` role, so see #4. | Keep a fixed box at body-large; float with `translate` plus `scale: 0.75` from the inline-start top; name the properties; add a `field-label-move` slot; record R4 for 0.75 (spec 7). |
| 8 | MEDIUM | Purpose & frequency / Interruptibility | `src/components/_tooltip.scss:111-127,163-182` | [req 5, extended] **NEW:** (a) `visibility` is not transitioned, so the tooltip leaves with no fade although it enters over 200ms. (b) `:focus-within` also fires on a mouse click, so the tooltip appears after every click and stays while the button is focused. (c) The `:hover` reveal is ungated, so on touch a tap leaves it stuck. (d) It is a pure fade with no initial transform or origin. Required: no delay exists. | Add a theme delay token applied on hover only. Show on `:has(:focus-visible)` with 0 delay. Gate hover in `(hover: hover) and (pointer: fine)`. Transition `opacity, visibility[, scale]` with a faster exit. Neutral uses 0.97 from the bottom centre (spec 8). |
| 9 | MEDIUM | Interruptibility / exits | compat `:1186-1207` (offcanvas), `:1072-1079` (modal), `:1531-1547` (toast) | [req 3, extended] `.offcanvas` exits on its entrance slot, the same 300ms both ways, which fails rule 8's speed check. The `.modal-dialog` returns on the entrance's decelerate curve and is cut off when `.fade` ends at 150ms. **NEW:** compat never sets Bootstrap's `.toast.showing { opacity: 0 }`, so `.toast` pops in and out with no fade even though Bootstrap's JS waits for one. | Add exit slots on `.offcanvas.hiding` and `.modal:not(.show) .modal-dialog`, give `.fade:not(.show)` an exit duration, and add `.toast.showing` (spec 9). |
| 10 | MEDIUM | Accessibility | dialog, sheet, drawer, rail, menu, select and fab-menu blocks listed in #2/#3 | [req 6, extended] Every overlay's motion sits only in `no-preference`, so under `reduce` overlays pop in and out with no opacity at all, and their scrims snap. Rule 10 keeps short opacity. | Add a `reduce` block per surface: opacity plus `display`/`overlay` only, on the `color` role's timing, with no translate. The backdrop does the same (spec 10). |
| 11 | MEDIUM | Purpose & frequency | `src/_mixins.scss:117-140` (`state-layer`), `:184-205` (`state-layer-for`), `:682-692` (`selection-layer`) | **NEW.** Each Tab press fades the focus tint in over 200ms (Material) or 150ms (Neutral) on buttons, chips, list rows, menu items and tabs. That is keyboard-driven, high-frequency motion, which CLAUDE.md forbids. The outline ring is already instant. | Set `&:focus-visible { transition-duration: 0s; }` in the three state mixins, so focus-in is instant and pointer hover is unchanged (spec 11). |
| 12 | MEDIUM | Purpose & frequency / Physicality | `src/components/_time-picker.scss:417,486-493,561-567` | **NEW.** Arrow keys on the dial radios rotate the hand over 200ms each time (keyboard-driven). Hour 12 is `360deg` and hour 1 is `30deg`, so 12→1 spins 330° backwards. It rides the `color` role (see #4). | Re-role to a `dial-hand` move slot, make keyboard-focused changes instant with `:has(input:focus-visible)` (pointer clicks still turn), and feel-check the 12↔1 wrap (spec 12). |
| 13 | MEDIUM | Performance / Accessibility | `src/components/_top-app-bar.scss:150-193`; `test/motion.js:122` | [known R10, corrected] **NEW:** (a) `m3-top-app-bar-scroll` changes only `background-color`. The suite flags it because its `moving()` regex matches `top` inside `--m3-top-app-bar-…`, so it is a false positive and must stay under `reduce` (colour). (b) `…-collapse` animates `block-size` and `padding-block-end`, which are layout properties, on every scroll frame. R7 never inspects keyframes, so this is unrecorded, and it has no `reduce` handling. | Under `reduce`, keep the colour keyframe and drop the collapse and title fade. Record R7 for the collapse with the M3 top-app-bar source. Fix the suite regex to match property names (an intended expectation change, with the reason in the commit) and add keyframe layout checks (spec 13). |
| 14 | MEDIUM | Performance | `src/components/_switch.scss:124-138,179-185`; Neutral the same | [known R7] The handle travels on `inset-inline-start` and resizes on `inline-size`/`block-size`. Neutral's handle never changes size. | Fix the handle at the resting start, travel on `translate` (RTL negated), drop the size transitions in Neutral, and record the size morph as a Material R7 exception (spec 14). |
| 15 | MEDIUM | Physicality (R4) and exceptions | `_radio.scss:81-82`; `src/themes/material/components/_motion-patterns.scss:11-14`; `_progress.scss:189-201,290-305`; `_disclosure.scss:89-98`; compat `:260-271,1479`; `_slider.scss:280,375-377` | [known R4/R7] The radio dot scales from 0. The patterns use fade and shared-z at 0.8 (z-in is invisible to the suite through `--_z-from`). The progress slide scales X to 0.4, and the pulse scales 0→1. Measured height or width is animated by the disclosure, `.collapsing` and `.progress-bar`, and the slider thumb narrows on press. | Radio: Neutral uses 0.9 plus opacity, Material records the exception. Patterns, progress slide and pulse: exceptions with sources. Measured height and BS width: exceptions under the skill's "measured height" carve-out and Bootstrap's own CSS. Slider: exception with the M3 slider spec (spec 15). |
| 16 | LOW | Accessibility (R9) | `src/_mixins.scss:82-97`; `src/compat/_bootstrap-helpers.scss:157-170` | [known R9] The hover guard is `(hover: hover)` only, and `.icon-link-hover:hover` translates with no guard at all. | Add `m.hover-motion` with `(hover: hover) and (pointer: fine)` and use it for the icon-link. Leave colour hover on `m.hover` (spec 16). |
| 17 | LOW | Physicality & origin | `_menu.scss:178-180,224-227`, `_fab-menu.scss:136-141,159-161`, `_toolbar.scss:409-428` | **NEW.** The entry offset has a fixed direction (menu −4px Y, FAB menu +4px Y) while `position-try-fallbacks: flip-block` can place the surface on the other side of its trigger. A flipped menu then slides in away from its trigger. The move is only 4px. | Accept and document for now. Optionally zero the Y offset (opacity-only) on submenus that flip inline. Revisit with anchored container queries once supported (spec 17). |
| 18 | LOW | Cohesion / verification | `test/motion.js:169-176,117-161` | **NEW.** The exit and speed check covers only 6 surfaces. The modal rail, select picker, colour palette, submenu, BS `.modal`/`.offcanvas`/`.toast` and the tooltip are unverified, so items 2, 3 and 5 cannot be proven fixed. R7 ignores layout properties inside keyframes. | Add those surfaces to `SURFACES` (class-toggle drivers for BS), add a `reduce` pass checking that exits still fire and that opacity-only motion remains, and add a keyframe R7 scan (spec 18). |

Rejected during vetting: modal `transform-origin: center` (correct by rule); the loading-indicator `clip-path` morph (the skill's documented exception); M3 springs and curves on Material enter paths (settled); BS carousel at 500ms (a slide carousel with spatial continuity, M3 long2); `.m3-theme-transition` at 300ms colour (opt-in, colour only); Neutral's switch ease-in-out (the move role follows AUDIT §2 "moving on screen"); the chip, list, card and nav-item colour transitions (colour only, correct for their frequency); the reduced-transparency item (no blur exists yet, so it is a mechanism, see spec 10b).

### Missed opportunities (additive)

1. **Snackbar has no entrance or exit** (`src/components/_snackbar.scss:140-146,189-190`). A fixed snackbar teleports in and out of the viewport corner. Use `@starting-style` for an opacity plus `translate: 0 var(space-3)` entrance on the `enter` role and opacity on `exit` (Material: MDC snackbar opens over 150ms decelerate and closes with a 75ms fade, so use the `pattern-fade`/`pattern-fade-out` slots, which already map to short3/short1). Without JS the exit only works if the consumer toggles a class; document `[data-closing]`.
2. **Loaders show nothing under reduced motion** (`_progress.scss:205,271,301`; the loading indicator). A static arc or disc gives no sign that anything is happening. Rule 10 allows opacity, so under `reduce` run `opacity: 1 → 0.5 → 1` at the loop slot's duration (`extra-long4`, 1000ms, about 1Hz). That avoids the ~0.2Hz slow oscillation `apple-design` warns against.
3. **Disclosure content arrives clipped, not revealed** (`_disclosure.scss:89-98`). Height grows but the content is fully opaque from frame 1. Add `opacity` to `::details-content` (0 when closed, 1 when open) on the `color` role so the reveal reads as one motion, and so it survives `reduce` (#4) where the height change is dropped.

---

## 3. Shared conventions for every spec

- Stamp each change with commit `d26e2e7` and run `npm run build && npm test` (the `motion` suite runs on every theme). Material's CSS text changes on purpose, so re-record `test/equivalence.js` with `npm run baseline` only after the diff is reviewed, and give the reason in the commit message.
- Every exception goes into `docs/motion.md`'s table as `| Rule | Theme | Component | Key | Source |`, using the suite key with `{p}` for the prefix. When a known issue is fixed or excepted, delete its row from `docs/motion-reviews/known-issues.md`. The file is deleted when it is empty.
- Values are named only through `m.duration(role, slot)`/`m.easing(role, slot)` and `t.role(...)`. `test/static.js` forbids literal durations and curves in base files. New Material slots go in the component's `$motion` map under `src/themes/material/components/`. Neutral answers through its roles: enter 200ms / exit 150ms `cubic-bezier(0.23, 1, 0.32, 1)`, colour 150ms `ease`.
- An exemplar for a slot pair that is already asymmetric is `src/themes/material/components/_motion-patterns.scss:22-23` (`pattern-fade` short3 decel / `pattern-fade-out` short1 accel).
- Uncertainty: the M3 exit rungs below come from M3's "Easing and duration" guidance (emphasized-accelerate is for exits, around 200ms) and material-web's dialog (closes in 150ms). **Check each source URL before you write the exception row.**
- Feel checks: in DevTools, open the Animations panel, set playback to 10% and step through. Under Rendering, emulate `prefers-reduced-motion: reduce` and also `dir="rtl"` on `<html>`.

---

## 4. Fix specs

### Spec 1: Material motion roles and exit slots (#1), a prerequisite for specs 2, 3, 8, 9 and 10

**Current** (`src/themes/material/_theme.scss:30-39`):
```scss
$motion: (
  "color": ("motion-duration-short4", "motion-easing-standard"),
  "press": (...fast-spatial...),
  "move": (...default-spatial...),
  "theme-transition": ("motion-duration-medium2", "motion-easing-standard"),
);
```
**Target**:
1. Add role defaults to that map:
   - `"enter": ("motion-duration-medium2", "motion-easing-emphasized-decelerate")`
   - `"exit": ("motion-duration-short4", "motion-easing-emphasized-accelerate")`
   - `"loop": ("motion-duration-extra-long4", "motion-easing-linear")`
2. Add exit slots in the component maps:
   - `_dialog.scss`: `"dialog-exit": ("motion-duration-short3", "motion-easing-emphasized-accelerate")`. material-web's dialog closes in 150ms, emphasized-accelerate.
   - `_sheet.scss`: `"sheet-exit": ("motion-duration-short4", "motion-easing-emphasized-accelerate")`.
   - `_navigation-drawer.scss`: `"modal-drawer-exit": ("motion-duration-short4", "motion-easing-emphasized-accelerate")`. The rail uses it too.
   - `_menu.scss`: `"popover-exit": ("motion-spring-fast-effects-duration", "motion-spring-fast-effects")`. This is 150ms, faster than the 430ms entrance, and stays on M3's springs with no ease-in.
   - `_fab-menu.scss`: `"fab-menu-exit": ("motion-duration-short3", "motion-easing-emphasized-accelerate")`.
   - `_tooltip.scss`: `"tooltip": ("motion-duration-short3", "motion-easing-standard-decelerate")` and `"tooltip-exit": ("motion-duration-short1", "motion-easing-linear")`. MDC's tooltip shows in 150ms and hides in 75ms; short1 is the repo's precedent for 75ms.
   - `_bootstrap.scss`: `"bs-modal-exit": ("motion-duration-short3", "motion-easing-emphasized-accelerate")`, `"bs-offcanvas-exit": ("motion-duration-short4", "motion-easing-emphasized-accelerate")` and `"bs-fade-out": ("motion-duration-short2", "motion-easing-standard")`.
3. Update the slot table in `docs/theming.md:106-119`.
4. Add one exception row: `| ease-in on exits | material | dialog, sheets, drawer, rail, fab-menu, BS modal/offcanvas | (list each key the review reports) | m3.material.io/styles/motion/easing-and-duration (emphasized accelerate: exiting) |`.

**Boundaries**: do not change any enter slot.

**Verify**: `grep -c 'md-sys-motion-\(exit\|enter\|loop\)' dist/m3x.css` returns 0, which means no undefined role variables. The build passes.

### Spec 2: real exits for dialog, sheets, modal drawer and modal rail, with a scrim fade (#2)

**Current** (`_dialog.scss:104-118`, abridged):
```scss
@media (prefers-reduced-motion: no-preference) {
  transition-property: opacity, translate, display, overlay;
  transition-duration: #{m.duration("enter", "dialog")}; ...
  &[open] { opacity: 1; translate: 0 0; @starting-style { opacity: 0; translate: 0 space-3; } }
}
```
`_navigation-drawer.scss:102-113` and `_navigation-rail.scss:328-340` put the whole `transition-*` inside `&[open]`.

**Target pattern** (dialog shown; sheet, drawer and rail are the same with their own `$start` and slots):
```scss
@media (prefers-reduced-motion: no-preference) {
  // closed = where it came from; the base state's transition is the EXIT
  opacity: #{t.role("opacity-hidden")};
  translate: 0 #{t.role("space-3")};
  transition-property: opacity, translate, display, overlay;
  transition-duration: #{m.duration("exit", "dialog-exit")};
  transition-timing-function: #{m.easing("exit", "dialog-exit")};
  transition-behavior: allow-discrete;

  &[open] {
    opacity: #{t.role("opacity-full")};
    translate: 0 0;
    transition-duration: #{m.duration("enter", "dialog")};
    transition-timing-function: #{m.easing("enter", "dialog")};
    @starting-style { opacity: #{t.role("opacity-hidden")}; translate: 0 #{t.role("space-3")}; }
  }

  &::backdrop {
    opacity: 0;
    transition-property: opacity, display, overlay;
    transition-duration: #{m.duration("exit", "dialog-exit")};
    transition-timing-function: #{m.easing("exit", "dialog-exit")};
    transition-behavior: allow-discrete;
  }
  &[open]::backdrop {
    opacity: 1;
    transition-duration: #{m.duration("enter", "dialog")};
    transition-timing-function: #{m.easing("enter", "dialog")};
    @starting-style { opacity: 0; }
  }
}
```
Per surface:
- The sheet's `-modal-motion($start)` (`_sheet.scss:72-87`) sets the base to `translate: $start` and drops `opacity` from the list, because sheets slide and do not fade. The bottom sheet uses `(0 100%)` and the side sheet `(100% 0)`, with RTL handled in spec 6. Slots are `sheet` and `sheet-exit`.
- The drawer (`:102-113`) and rail (`:328-340`) move `transition-*` out of `&[open]` to the base with `translate: -100% 0` (RTL in spec 6). Slots are `modal-drawer` and `modal-drawer-exit`. Each `::backdrop` gets the fade above.
- Neutral uses its enter 200ms and exit 150ms roles automatically.

**Boundaries**: do not touch the closed-state `display: none` rules or the `:modal` positioning. Do not add opacity to sheets or drawers.

**Verify**: the suite's `exit:dialog|bottom-sheet|side-sheet|modal-drawer` keys disappear and no `speed:` key appears. Feel check at 10%: the surface leaves along its entry path, the scrim fades with it, and closing during the opening animation reverses smoothly instead of jumping. In Material the dialog exit takes 150ms against a 300ms entrance.

### Spec 3: popover exits for the menu (with colour palette, submenu and toolbar menus), select picker and FAB menu (#3)

**Current** (`_menu.scss:166-181`): `transition-property: opacity, translate;`, with no `display`/`overlay` and no closed values. `_select.scss:139-157` puts `opacity: 1; translate: 0 0` on the base `::picker(select)`. `_fab-menu.scss:149-162` is the same as the menu.

**Target**:
- Split `popover-entry` into `popover-closed` and `popover-entry`. Include `popover-closed` on `.#{$p}-menu[popover]:not(.#{$p}-menu--static)` (`:237`) and `.#{$p}-color-palette[popover]`. The `:popover-open` rule keeps standing alone:
```scss
@mixin popover-closed {            // base [popover]: exit target + exit timing
  @media (prefers-reduced-motion: no-preference) {
    opacity: #{t.role("opacity-hidden")};
    translate: 0 calc(-1 * #{t.role("space-1")});
    transition-property: opacity, translate, display, overlay;
    transition-duration: #{m.duration("exit", "popover-exit")};
    transition-timing-function: #{m.easing("exit", "popover-exit")};
    transition-behavior: allow-discrete;
  }
}
@mixin popover-entry {             // :popover-open (unchanged values, + display/overlay)
  @media (prefers-reduced-motion: no-preference) {
    opacity: #{t.role("opacity-full")}; translate: 0 0;
    transition-property: opacity, translate, display, overlay;
    transition-duration: #{m.duration("enter","popover-fade")}, #{m.duration("enter","popover-move")}, #{m.duration("enter","popover-move")}, #{m.duration("enter","popover-move")};
    transition-timing-function: (same pattern with m.easing);
    @starting-style { opacity: #{t.role("opacity-hidden")}; translate: 0 calc(-1 * #{t.role("space-1")}); }
  }
}
```
- Select: put the closed values and exit timing on `&::picker(select)`, and add a standalone `&::picker(select):popover-open { opacity: 1; translate: 0 0; enter timing; @starting-style {...} }`. This is Chrome's documented customizable-select pattern. Keep it inside the existing `@supports (appearance: base-select)`.
- FAB menu: the same split, with closed `translate: 0 space-1` and slots `fab-menu` / `fab-menu-exit`.

**Verify**: `exit:menu` and `exit:fab-menu` disappear from the suite, and the select is checked by the surface spec 18 adds. Feel check: spam-click the trigger; the menu reverses mid-flight and never restarts from zero. Light dismiss (Esc or an outside click) also animates out.

### Spec 4: reduced motion keeps calm properties, and movement leaves the colour role (#4)

**Current** (`src/_mixins.scss:828-861`): `@mixin motion($groups...) { @media (prefers-reduced-motion: no-preference) { … } }`. `transition()` at `:765` and `spring-transition()` at `:802` have the same gate.

**Target**:
1. Add `$-calm: (opacity, color, background-color, border-color, outline-color, box-shadow, text-decoration-color, fill, stroke, visibility, display, overlay, content-visibility);` to `_mixins.scss`.
2. In `motion()`, keep the existing `no-preference` block byte-identical. After it, add an `@media (prefers-reduced-motion: reduce)` block that emits only properties in `$-calm`. Each one uses `t.motion("color")`'s duration and easing, and `transition-behavior: allow-discrete` is added if `display`, `overlay` or `content-visibility` is present. If no property survives, emit nothing.
3. Apply the same filtering to `transition()`. `spring-transition()` only reduces if its properties are calm. `press-feedback`'s dim (`opacity`) is then kept automatically.
4. Re-role the movement groups. Add these Material slots with **the same tokens as today**, so Material's no-preference output stays the same:
   - `_text-field.scss:357`: becomes spec 7's `field-label-move`.
   - `_slider.scss:280`: `@include m.motion((background-color) "color", (inline-size) "move" "slider-fill");` with `"slider-fill": ("motion-duration-short4","motion-easing-standard")`.
   - `_slider.scss` thumb narrowing: the press slot `"slider-thumb": (short4, standard)` on the vendor thumb rule.
   - `_time-picker.scss:493`: `(opacity) "color", (rotate) "move" "dial-hand"` with `"dial-hand": (short4, standard)`.
   - compat `:1479`: `(inline-size) "move" "bs-progress"` with `"bs-progress": (short4, standard)`.

**Verify**: in `dist/neutral.css` the button has a `reduce` block with `background-color, color, box-shadow, border-color` at `var(--ui-motion-color-duration)` and no `scale`. The switch's `reduce` block has `background-color` only. Under emulated reduce the switch handle jumps while the track colour still cross-fades.

### Spec 5: motion patterns under reduced motion (#5)

**Current** (`_motion-patterns.scss:207-212`): `@media (prefers-reduced-motion: no-preference) { @include keyframes; .…-motion-* {…} }`, with nothing for `reduce`.

**Target**: add the following after that block.
```scss
@media (prefers-reduced-motion: reduce) {
  @keyframes #{$p}-reduced-in  { from { opacity: 0; } }
  @keyframes #{$p}-reduced-out { to   { opacity: 0; } }
  .#{$p}-motion-fade-through, .#{$p}-motion-shared-x, .#{$p}-motion-shared-y,
  .#{$p}-motion-shared-z, .#{$p}-motion-fade {
    animation: #{$p}-reduced-in #{m.duration("color")} #{m.easing("color")} both;
  }
  .#{$p}-motion-fade-through-out, .#{$p}-motion-shared-x-out, .#{$p}-motion-shared-y-out,
  .#{$p}-motion-shared-z-out, .#{$p}-motion-fade-out {
    animation: #{$p}-reduced-out #{m.duration("exit","pattern-fade-out")} #{m.easing("exit","pattern-fade-out")} both;
  }
}
```
Confirm the exact class list against `:213-300` before editing. Update the header comment at `:36-41`, which says "the element simply appears". The view-transition half is spec 10's #11 part.

**Verify**: under emulated reduce, applying `…-shared-x-out` fires `animationend` (log it in the console) and nothing translates.

### Spec 6: RTL-correct horizontal motion (#6)

Add the following overrides next to each rule, inside the same media query as the value they override:
- Drawer `_navigation-drawer.scss:111` and rail `:337`: `&:dir(rtl) { translate: 100% 0; }` on the closed/base state after spec 2, and the same inside `@starting-style`.
- Side sheet: in `side`, pass the start through a wrapper so that `&:dir(rtl)` gets `-100% 0`.
- Compat `:1213`: add `.offcanvas-start:dir(rtl) { translate: 100% 0; }`. At `:1222`: add `.offcanvas-end:dir(rtl) { translate: -100% 0; }`.
- Progress `:189-201`: `&:dir(rtl) { transform-origin: right; animation-name: #{c.$prefix}-progress-slide-rtl; }` with mirrored keyframes (−X becomes +X).
- Field label `:354`: `transform-origin: 0 0;` plus `&:dir(rtl) { transform-origin: 100% 0; }`, which spec 7 needs.

**Boundaries**: use `:dir()`, not `[dir]`. Logical positioning stays as it is.

**Verify**: with `<html dir="rtl">` the drawer slides in from the right edge and back out to it, and the indeterminate bar sweeps right to left.

### Spec 7: floating label on transforms (#7)

**Current** (`_text-field.scss:346-381`): the resting state sets `inset-block-start: calc((field-height + density) / 2); translate: 0 -50%; typescale body-large; m.motion((all) "color" "field-label")`. The float states change `inset-block-start` and `typescale(body-small)`, and the outlined state also changes `padding-inline` and `background-color`.

**Target**:
- Resting keeps body-large and its position. Set `transform-origin` as in spec 6, and set `padding-inline: space-1` with `margin-inline-start: calc(-1 * space-1)` **in both states** for outlined only, so padding never animates.
- Filled float: no `inset`/`typescale` change. Use `translate: 0 calc(<filled float top> - <resting top>); scale: 0.75;`, where the filled float top is `space-2` and the resting top is the centre minus 50% of line-height. Compute in `calc()` from the same tokens as today.
- Outlined float: `translate` to the outline, `scale: 0.75`, and `background-color` as today.
- Motion: `@include m.motion((color, background-color) "color", (translate, scale) "move" "field-label-move");` with the Material slot `"field-label-move": ("motion-duration-short3", "motion-easing-standard")`, which is today's timing.
- Exception: `| R4 | material, neutral | text-field floating label | {theme}:R4:scale@…field__label… | material-components-web mdc-floating-label: --float-above uses scale(0.75); not an entrance |`.
- Compat `.form-floating > label` (`:1884-1900`) uses the same mixins, so it follows automatically.

**Verify**: the R3 keys for `.{p}-field__label` and `.form-floating > label` are gone. Feel check: the label glides to the top with no reflow jitter, and its final glyph size matches body-small within a pixel. Check filled, outlined, density -3 and RTL.

### Spec 8: tooltip delay, focus and exit (#8)

**Current** (`_tooltip.scss:111-127`) has `opacity: 0; visibility: hidden; @include m.motion((opacity) "color");`. `:166-182` reveals on `:hover` and `:focus-within`.

**Target**:
- Tokens: `"tooltip-show-delay": null` in `$tokens`. Material sets 500ms, MDC tooltip's `SHOW_DELAY_MS` (**verify**). Neutral needs a sourced value: the skills say "delay" but give no number, so the lead chooses one and records it. Do not invent it.
- Resting (exit timing): `transition-property: opacity, visibility[, scale]; duration m.duration("exit","tooltip-exit")`. `transform-origin: 50% 100%`, because the tooltip sits above its trigger. When the theme defines the constant `tooltip-enter-scale` (Neutral 0.97, Material none), set `scale: <it>` at rest.
- Revealed on hover: wrap `.anchor:hover > .tooltip` in `@media (hover: hover) and (pointer: fine)`. Add `opacity: 1; visibility: visible; scale: 1; transition-duration: m.duration("enter","tooltip"); transition-delay: v("tooltip-show-delay")`.
- Revealed on keyboard: `.anchor:has(:focus-visible) > .tooltip` with delay `0s`, standing alone. Keep `:focus-within` only inside `@supports not selector(:has(*))` as the fallback.
- Wrap all the motion in `m.motion`/the reduce rules from spec 4, so opacity stays under `reduce` and scale does not.
- Skipping the delay after the first tooltip in a toolbar is not expressible in CSS without state. Note it as out of scope.

**Verify**: hover waits for the delay then fades in. Tab shows the tooltip immediately. A mouse click on the trigger no longer pins it. Leaving fades out in 50ms (Material) or 150ms (Neutral). On a touch emulator a tap does not leave a stuck tooltip.

### Spec 9: Bootstrap modal, offcanvas, fade and toast (#9)

**Current**: compat `:1194` has `m.motion((translate, visibility) "enter" "bs-offcanvas")` for both directions. `:1072-1074` has `.modal.fade .modal-dialog { … m.motion((translate) "enter" "bs-modal") }`. `:242-249` has `.fade` on `bs-fade` both ways. There is no `.toast.showing` rule.

**Target**:
- Add `.offcanvas.hiding, .offcanvas:not(.show):not(.showing) { transition-duration: m.duration("exit","bs-offcanvas-exit"); transition-timing-function: m.easing("exit","bs-offcanvas-exit"); }` inside no-preference. Material's 200ms is shorter than its 300ms entrance.
- Add `.modal.fade:not(.show) .modal-dialog { transition-duration/timing: exit "bs-modal-exit"; }`. This is 150ms, so it finishes with the `.fade`.
- Add `.fade:not(.show) { transition-duration/timing: exit "bs-fade-out"; }`.
- Add `.toast.showing { opacity: #{t.role("opacity-hidden")}; }`, as in Bootstrap 5.3 `scss/_toasts.scss`.

**Verify**: with Bootstrap JS, the offcanvas closes faster than it opens, the modal dialog slides back up as it fades, and a toast with `.fade` fades in and out.

### Spec 10: overlays under reduced motion (#10), plus a reduced-transparency guard (req 7)

**(a)** For each surface from specs 2 and 3, add a sibling block:
```scss
@media (prefers-reduced-motion: reduce) {
  opacity: 0;
  transition: opacity #{m.duration("color")} #{m.easing("color")},
              display #{m.duration("color")} allow-discrete,
              overlay #{m.duration("color")} allow-discrete;
  &[open] /* or :popover-open, standalone */ { opacity: 1; @starting-style { opacity: 0; } }
  &::backdrop { same opacity pattern }
}
```
This uses no translate.

View transitions (`_motion-patterns.scss:307-350`): add `@media (prefers-reduced-motion: reduce) { ::view-transition-group(*) { animation-duration: 0s; } }`. That kills the geometry morph and leaves the UA cross-fade of old and new.

**(b)** For req 7, add a mixin `m.surface-blur($blur, $tint)` that emits `backdrop-filter` only when the theme defines a `surface-blur` role. Inside it, add `@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) { backdrop-filter: none; background-color: <solid container role>; }`. Nothing uses it yet.

**Verify**: under emulated reduce, a dialog fades in and out in 200ms (Material) or 150ms (Neutral) and does not move.

### Spec 11: instant keyboard focus tint (#11)

At `src/_mixins.scss:134` (`&:focus-visible` in `state-layer`), at `state-layer-for`'s focus selector and at `:686` (`selection-layer`), add `transition-duration: 0s;` next to the opacity variable.

**Boundaries**: leave the hover and pressed states alone.

**Verify**: Tab across a row of chips and the tint appears on the same frame. Mouse hover still fades.

**Feel caveat**: while a control is keyboard-focused, its hover and press changes also become instant. Press scale on Enter or Space is keyboard-driven too, so that is intended.

### Spec 12: time-picker hand (#12)

Spec 4 already re-roles the hand to `dial-hand`. In addition, add a standalone rule `.#{$p}-time-picker__dial:has(input:focus-visible) .#{$p}-time-picker__dial-hand { transition-duration: 0s; }`.

The 12↔1 wrap: CSS has no memory of the previous state, so keep 12 at `360deg` (11→12 turns correctly) and accept that 12→1 by pointer turns back. If the feel check shows that is wrong, make the hand opacity-only on pointer clicks (drop `rotate` from the transition). Record which choice was made.

**Verify**: arrow keys snap the hand, clicking turns it, and under reduce it snaps.

### Spec 13: top app bar (#13)

1. In `_top-app-bar.scss:152-170`, wrap the `collapse` mixin's `animation-*` and title fade in `@media (prefers-reduced-motion: no-preference)`. Leave `scroll-driven` (colour) ungated.
2. Exception: `| R7 | material | top app bar medium/large collapse | material:R7:… | m3.material.io/components/top-app-bar (medium/large collapse to small on scroll) |`.
3. In `test/motion.js:122`, change `moving()` to test property names only. Replace the free-text regex with `/(^|[;{\s])(transform|translate|scale|rotate|inset[\w-]*|top|left|right|bottom|offset[\w-]*)\s*:/` over the keyframe body, and add a keyframe scan for `LAYOUT` properties under R7. This is an intended expectation change; the reason is that `top` matched inside custom-property names.

**Verify**: the R10 key for `m3-top-app-bar-scroll` disappears for the right reason. Under reduce the bar still changes colour on scroll but does not collapse.

### Spec 14: switch handle on translate (#14)

`_switch.scss:131-137`: keep `inset-inline-start` at the **unchecked** formula and drop it from `:179-185`. Add `translate: var(--_travel) -50%`, where `--_travel` is `0` when unchecked and, when checked, `calc(100% (track) …)`. Compute it from the same tokens as `(switch-width − switch-height) + (unchecked handle offset − checked handle offset)`, and negate it under `:dir(rtl)`.

Motion: `(background-color) "color", (translate) "move" "switch-handle"`. Material keeps `inline-size, block-size` in that move group and adds the exception `| R7 | material | switch handle size | material:R7:inline-size@…{p}-switch::before (and block-size) | material-web md-switch handle transitions width/height (M3 switch spec: 16→24→28dp) |`. Neutral drops the size properties (`m.provided($tokens,"switch-pressed-handle-size")` already gates the pressed size).

The state-layer pseudo (`::after`) must follow the same `--_travel`.

**Verify**: the `neutral:R7:*switch*` keys are gone. Toggle fast: the handle retargets mid-travel. Test in RTL.

### Spec 15: exceptions and small R4 fixes (#15)

- Radio `_radio.scss:81-82`: for non-Material themes, use `scale: 0.9; opacity: 0` at rest, `scale: 1; opacity: 1` when checked, and motion `(opacity) "color", (scale) "enter" "radio-dot"`. Material keeps `scale: 0` (the dot is an indicator inside a fixed ring) with the exception `| R4 | material | radio dot | material:R4:scale@input[type="radio"].{p}-radio::after, …form-check-input… | material-web md-radio inner-circle-grow keyframes (scale 0→1) |`. **Verify the source.** If it does not hold, use 0.9 plus opacity in Material as well.
- Patterns: `| R4 | material | motion patterns fade / shared-z | material:R4:@keyframes m3-fade-in (and shared-z via --_z-from 0.8) | material-components-android MaterialFade (start scale 0.8), MaterialSharedAxis Z (0.8 / 1.1) |`.
- Progress slide (0.4) and pulse (0): these are loops, not entrances. Record `| R4 | material | linear indeterminate | …progress-slide | M3 progress indicators spec |` and `| R4 | material | BS .spinner-grow pulse | …progress-pulse | Bootstrap 5.3 scss/_spinners.scss @keyframes spinner-grow (scale 0) |`.
- Measured size: record `.collapsing` height/width (Bootstrap collapse.js measures `scrollHeight`) and `::details-content` block-size (interpolate-size auto) under STANDARDS.md "measured height (accordions) is a documented exception". Record `.progress-bar` inline-size (Bootstrap `$progress-bar-transition: width .6s ease`, inline `style="width"` API).
- Slider thumb width: record `| R7 | material | slider handle press | …-slider-thumb | m3.material.io/components/sliders/specs (handle narrows when pressed) |`.

**Verify**: after the rows are added, every corresponding known-issues row is deleted and `npm test` reports zero known issues.

### Spec 16: hover-motion guard (#16)

In `_mixins.scss` after `:97`, add `@mixin hover-motion { @media (hover: hover) and (pointer: fine) { &:hover { @content; } } }`. In compat `:167-170`, replace the bare rule with `.icon-link-hover { > svg, > .bi { @include m.hover-motion-parent … } }`, or write it explicitly: `@media (hover: hover) and (pointer: fine) { .icon-link-hover:hover > svg, .icon-link-hover:hover > .bi { translate: … } }`.

Document in the mixin comments that `m.hover` is for colour and `m.hover-motion` is for transforms.

**Verify**: the R9 key is gone.

### Spec 17: flip-aware offsets (#17), LOW

No code change for now. Add a line under "Decisions" in `docs/motion.md`: popover entry offsets assume the default side, and a flipped placement slides 4px away from its trigger, which is accepted until `@container anchored(fallback: …)` ships. Optional: set `translate: 0 0` in `@starting-style` for `.{p}-menu--submenu`, whose main flip is inline.

### Spec 18: suite coverage (#18)

In `test/motion.js:169-176` add these `SURFACES`:
- `modal-rail`: `<dialog class="{p}-rail--modal">` (class confirmed at `_navigation-rail.scss:384`).
- `color-palette`.
- `submenu`.
- `select`: `<select class="{p}-select">` with options, open via `el.showPicker()`, skip if `CSS.supports('appearance','base-select')` is false.
- `bs-modal`, `bs-offcanvas` and `bs-toast`: drive them with class toggles that copy Bootstrap's sequence. For example, offcanvas open is `add('showing')`, then after one frame `add('show'); remove('showing')`, and close is `add('hiding'); remove('show')`.

Then add a second pass with `reducedMotion: 'reduce'` that asserts each surface's opacity changes before `display: none` and that `translate`/`transform` stays constant. Finally, add an R7 keyframe scan as in spec 13.

**Verify**: run the suite before spec 2/3 to see the new keys fail, and after them to see them pass.
