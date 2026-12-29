# Accessibility release check

Development-only, synthetic guest session, 0.4.458.

The initial keyboard audit found focus falling back to the document body when opening the notebook, selecting a section or replacing content inside an open settings dialog. The accessible names of controls on the sampled cover, day, task, library and dialog pages were present. Native modal containment and return focus are retained.

Changes: keyboard-visible control focus is preserved across notebook repaints; a page heading fallback and keyboard-only skip link provide a route to content; replacement dialogs focus new content without stealing an explicitly focused input; focus outlines include headings and disclosure summaries; the shared muted colour has stronger contrast on the paper background. No change to data or synchronisation.

Automated gate: `node scripts/accessibility-smoke.mjs` against a built local server. It checks the browser accessibility tree for unnamed controls on five sampled views, actual focus during keyboard activation, modal containment and return, skip link, and search autofocus. Five simulated viewports cover phone and tablet in each orientation plus desktop. The full header and synthetic first-day suites are also exercised separately. External requests are blocked and no personal account is used.

This is a targeted regression check, not WCAG conformance certification. Before external beta, manually verify VoiceOver/TalkBack and desktop screen reader, zoom/reflow, high contrast, touch target sizes and drawing/audio workflows on hardware; extend automated checks to other planning tools and forms. No third-party library or paid service required.
