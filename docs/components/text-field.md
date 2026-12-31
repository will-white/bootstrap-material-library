# Text field

[m3x](../../README.md) / [Components](../../README.md#components) / [Text inputs](../../README.md#text-inputs).
The names are Material's: in the other themes `.m3-` is `.ui-` and `--m3-` is `--ui-`.

| | |
|---|---|
| Classes | `.m3-field` + `--filled` / `--outlined`, and `--leading-icon` / `--trailing-icon` / `--prefix` / `--suffix` (below); `__input`, `__label`, `__supporting`, `__counter`, `__leading`, `__trailing`, `__prefix`, `__suffix` |
| Tokens | `--m3-field-*` (`src/components/_text-field.scss`) |
| States | `:user-invalid` or `aria-invalid="true"` on the input (error); `.m3-field--valid` on the field (checked and accepted) |
| Bootstrap | `.form-control` (filled) and its sizes, `.form-floating` (the same markup shape: input, then label), `.input-group`; `.is-invalid` / `.was-validated` |
| Yours | the counter's number; a long suffix's width; `aria-labelledby` and `aria-describedby` on the input when the field carries supporting text, a counter or a button (a wrapping `<label>` names the input with all of its text) |

Beyond the input, the label and the supporting text, M3's text field has a
leading icon, a trailing icon, a prefix, a suffix and a character counter.
All five are optional, and all five are elements you add:

```html
<label class="m3-field m3-field--outlined m3-field--leading-icon m3-field--trailing-icon">
  <input class="m3-field__input" placeholder=" " maxlength="50"
         aria-labelledby="q-label" aria-describedby="q-help q-count">
  <span class="m3-field__label" id="q-label">Search</span>
  <span class="m3-field__leading"><span class="m3-icon" aria-hidden="true">search</span></span>
  <span class="m3-field__trailing">
    <button class="m3-icon-btn" type="button" aria-label="Clear">
      <span class="m3-icon" aria-hidden="true">close</span>
    </button>
  </span>
  <span class="m3-field__supporting" id="q-help">Supporting text</span>
  <span class="m3-field__counter" id="q-count">0/50</span>
</label>
```

The input keeps drawing its own container — that is what lets Bootstrap's
bare `.form-control` inherit the whole look — so the slots are positioned
into it rather than laid out beside it, and the space they take is reserved
by growing the input's padding.

**Geometry.** M3 sets a leading icon 12dp in from the container edge and
starts the text 16dp after it, so the text starts at 52dp
(`--m3-field-icon-slot`); the slot itself is a 48dp touch target flush with
the edge, which is the same geometry as Android's 48dp icon view plus its 4dp
margin. That 52dp *replaces* the 16dp a plain field uses rather than adding
to it. A prefix or suffix then reserves its own space inside whatever the
icon left, so a field can carry both. In a field with a label they appear
once the label floats, as in M3: until then the label stands in their place.

**Reserving the space.** Two mechanisms set the same values:

| | |
|---|---|
| `.m3-field--leading-icon` / `--trailing-icon` / `--prefix` / `--suffix` modifiers | work at the library's `@layer` support floor |
| one `:has()` rule per slot | does it automatically above the floor |

So the modifier is only required for Firefox < 121 and Chrome < 105; write it
if you support those, leave it off if you don't. Setting both is harmless —
they set the same value.

**A prefix takes its own width** (`$`, `US$`, `https://`), with
`--m3-field-affix-gap` before the value. That uses `:has()` and container
query units, which make the field a size container: a shrink-to-fit field with
a prefix is as wide as a default input rather than sized by its content.
Browsers without them reserve `--m3-field-affix-size` instead.

**A suffix's width is a token**, `--m3-field-affix-size`: 48px by default,
which fits a unit or a currency code (`kg`, `USD`). Re-point it for a
longer one:

```css
.url-field { --m3-field-affix-size: 7rem; }  /* "@example.com" */
```

**Error state** reaches the trailing icon and the counter as well as the
label and supporting text, through the same selectors as everything else
(`:user-invalid`, and `aria-invalid="true"`, so a validating script that
tells assistive tech the field is invalid draws it as invalid too).

**A valid field** is marked `.m3-field--valid`, for a value your code has
checked and accepted, such as a free user name. ARIA has no such state:
`aria-invalid="false"` only says there is no error, so it draws nothing.
Colour alone tells nobody who cannot see it, so say it in the supporting text
too. An error, the browser's or yours, wins over the mark.

```html
<label class="m3-field m3-field--outlined m3-field--valid">
  <input class="m3-field__input" placeholder=" " value="ada"
         aria-labelledby="user-label" aria-describedby="user-help">
  <span class="m3-field__label" id="user-label">User name</span>
  <span class="m3-field__supporting" id="user-help">This name is free</span>
</label>
```

The mark works around a select or a date input in the field as well; on their
own these take [`.m3-select--valid`](select.md) and
[`.m3-datetime--valid`](datetime.md).

**The counter's number is yours.** CSS cannot count characters; the element
is styled and placed at the end of the supporting row, and your script (or
your server) writes the text into it.
