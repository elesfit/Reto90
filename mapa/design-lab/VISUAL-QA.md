# Visual QA — staging only
Status: checklist prepared, browser execution pending. No production deployment.
- Viewports: 320, 360, 390, 768, 1280 CSS px; portrait and landscape. Check overflow, text clipping, fixed nav and safe area.
- Both themes: text contrast WCAG AA 4.5:1 normal, 3:1 large; focus/control contrast 3:1. Inspect photographic overlays separately.
- Keyboard: Tab/Shift+Tab, Enter/Space, select arrows; focus visible and never obscured by nav. Screen reader: headings, status announcements, labels and current navigation.
- Reduced motion: no entrance animation; video must not play automatically. Check optional video playback and stopping on exit.
- Demo: all 12 views, weeks, sets, timer, period, profile, meals, anatomy, shopping, six access states, five generic states, notices, five admin areas.
- Staging integration: compare current technical branch first; opt-in CSS only, no changes to IDs, handlers, permissions, API, storage or service worker. Verify unauthenticated, pending, prelaunch, active, suspended, reactivated; admin unauthorized and authorized with test accounts only.
- Admin: requests, account state, edition, private control/photo, ranking review and audit; verify existing validation and permissions unchanged. Never use real participant data for visual QA.
- Capture screenshots and record pass/fail with commit, browser, viewport, theme. Remove opt-in attribute to roll back.

## Automated static gate
From repository root run `node --test mapa/design-lab/visual.test.mjs` (Node 20+). Checks 12 views, IDs, navigation, JavaScript syntax, DOM references, local assets, absence of direct network/storage calls and opt-in CSS scope. This is not a browser test or a security proof. Browser QA remains mandatory. No workflow or deployment added.
