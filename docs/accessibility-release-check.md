# Accessibility release check

Development-only, synthetic guest session, 0.4.458.

The initial keyboard audit found focus falling back to the document body when opening the notebook, selecting a section or replacing content inside an open settings dialog. The accessible names of controls on the sampled cover, day, task, library and dialog pages were present. Native modal containment and return focus are retained.

Changes: keyboard-visible control focus is preserved across notebook repaints; a page heading fallback and keyboard-only skip link provide a route to content; replacement dialogs focus new content without stealing an explicitly focused input; focus outlines include headings and disclosure summaries; the shared muted colour has stronger contrast on the paper background. No change to data or synchronisation.

Automated gate: `node scripts/accessibility-smoke.mjs` against a built local server. It checks the browser accessibility tree for unnamed controls on five sampled views, actual focus during keyboard activation, modal containment and return, skip link, and search autofocus. Five simulated viewports cover phone and tablet in each orientation plus desktop. The full header and synthetic first-day suites are also exercised separately. External requests are blocked and no personal account is used.

This is a targeted regression check, not WCAG conformance certification. Before external beta, manually verify VoiceOver/TalkBack and desktop screen reader, zoom/reflow, high contrast, touch target sizes and drawing/audio workflows on hardware; extend automated checks to other planning tools and forms. No third-party library or paid service required.

## 0.4.459 readability and compact controls

Baseline at 320, 390, 834 and 1440 CSS px showed no document or sampled panel horizontal overflow, but the phone Home label partially overlapped the brand, several common controls were under 24 CSS px, and sampled normal quiet prompts and priority numbers on pale paper had approximately 2.37:1 and 2.64:1 contrast. The new stylesheet separates the two existing header actions, increases selected controls to at least 24 CSS px, and darkens the sampled prompts, counts and labels without changing the layout, artwork, handwriting or data.

The new `scripts/readability-touch-smoke.mjs` verifies sampled reflow, non-overlapping phone header, actual target geometry, flat-background text contrast at least 4.5:1, and sign-up controls at six viewports including 320 CSS px. It uses an isolated synthetic guest, blocks external requests and makes no real registrations. Native or equivalent targets, complex gradients, all tool screens and actual physical screen readers are not certified by this test.

References: [W3C WCAG 2.2 reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [minimum target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum), [minimum contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum).
