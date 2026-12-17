// Bring every running CSS transition and animation to its end state before
// sampling computed styles. Under prefers-reduced-motion: reduce the library
// still plays short colour and opacity transitions (motion rule 10), so a
// style read right after load or a state change would otherwise catch a
// value mid-transition. Infinite animations cannot finish, and scroll-driven ones follow
// the scroll position; both are left alone.
function finishAll() {
  for (const a of document.getAnimations()) {
    // Scroll-driven animations follow the scroll position, not time.
    if (a.timeline && a.timeline !== document.timeline) continue;
    try { a.finish(); } catch (e) { /* infinite iteration */ }
  }
}

async function settle(page) {
  await page.evaluate(finishAll);
}

module.exports = { settle, finishAll };
