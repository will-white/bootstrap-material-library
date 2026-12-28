# Accessibility floor

[m3x](../README.md) / [Documentation](README.md)

`:focus-visible` indicators on every interactive element (outlines are never
removed without replacement); M3 role pairings are preserved so on-color
contrast holds; `prefers-reduced-motion` is respected globally (every animated
declaration is gated); a `forced-colors: active` block lets system colors
through on controls; hit targets are >= 48x48px via pseudo-element expansion on
small controls (icon buttons, checkbox, radio, switch, carousel indicators).
CSS cannot announce anything, so each component's markup example is its
accessibility contract: it follows the WAI-ARIA Authoring Practices, its
**Yours** row says what is left to your markup or script, and
`test/aria.js` checks every example with axe-core and the library's own
APG checks.
