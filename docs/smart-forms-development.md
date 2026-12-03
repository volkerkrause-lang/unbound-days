# Unbound Smart Forms development log

Target: `development/filofax-refinement-20261017` at
[Unbound development](https://unbound-development.pages.dev). Do not publish
to the public production site. The four-page owner brief is the acceptance
baseline; it puts universal notebook tabs before calculation and automation.

## Phases and release gates

| Phase | Scope | State |
| --- | --- | --- |
| 1 | Audit existing builder, data model, account sync, and release path; protect current data; address blocking regressions | In progress |
| 2 | Component library and visual Design/Use modes, responsive sections, touch/mouse/keyboard editing | Pending |
| 3 | Universal pinning (including Budget Planner), order for all tabs, labels/icons/colours, hide/restore and overflow | Pending |
| 4 | Typed fields, deterministic formulas, contextual suggestions, repeated rows and summaries | Pending |
| 5 | Opt-in links, calendar/tasks/budget integration and idempotent visual rules | Pending |
| 6 | Reusable templates and alternate views, accessibility, responsiveness and performance | Pending |

For each increment record the base and published commit, checks run, any known
failures, Cloudflare deployment ID and a test on the deployed URL. Unit and
synthetic-browser tests are not proof of authenticated live Supabase behaviour.
Use synthetic records, not personal data. Do not accept new costs, paid APIs,
plan upgrades, destructive migrations or unrelated replacements. Do not
disable or bypass quality checks to make a release appear green.

## 3 December 2026: current implementation

- GitHub and Cloudflare Pages were verified. The initial branch head
  `f0c5337` is the canonical successful deployment of the **development**
  project (Cloudflare deployment `9fd4cee5-4ebb-45c9-98d8-4dac1f360819`).
  Cloudflare builds on push to this branch independently of GitHub test status.
- The app is browser-native JavaScript, not React. Keep the eight existing
  builder component types, component IDs, values, checklist state, ink and
  template records. The builder already offers basic reorder, duplicate,
  removal undo, layout mode, width and template conversion. Existing tab
  settings carry IDs and order; built-in destinations are currently grouped
  differently from the brief and hide/restore and styling are incomplete.
- A custom definition is a version-1 JSON string at
  `form:<id>:custom-definition`; values and ink are separate from structure.
  Reuse that separation and add explicit version-aware validation and a
  compatibility reader before introducing new data shapes. Do not silently
  rewrite an unsupported or damaged definition as a blank form. Layout and
  rules should reference stable IDs; template import/export should carry no
  entered data, linked record IDs or media payload.
- Shared notebook sync uses per-user local recovery, three-way merging, an
  authenticated revision-checked save RPC and read-back before success.
  Repository SQL restricts notebook access to the authenticated owner;
  whether the hosted project runs the same policies is still unverified.
  Budget definitions have a structured merge adapter; form definitions are
  currently opaque to that merge. Do not simply apply array merging to forms:
  concurrent edit/reorder, two competing reorders and deletion versus edit
  need explicit tests and a conflict policy. No hosted migration is needed for
  the Budget month-selector repair.
- The recurring Budget month selector uses a valueless data attribute. Its
  change handler tested the attribute as truthy, so it ignored the real
  browser control. Fix presence detection, validate the month and ignore
  duplicate events. Preserve existing recurrence: copy applicable recurring
  entries only, never restore one-off items or default rows on a month switch.
- Outstanding: this Supabase connection exposes MeducateMe but not the
  Unbound project. Verify access to its existing organisation, schema and
  isolation before claiming authenticated hosted acceptance. No provider,
  dependency, subscription or background job has been added to the app.

### First implementation slice

Month switching now handles the actual month input, refuses malformed values
and avoids duplicate writes. Once a real amount edit is accepted, both input
and blur apply the same recurrence identity. A no-op blur must not trigger an
otherwise identical save, while manual save and retries still run. This avoids
a timestamp-only cloud revision discovered in the desktop/iPad offline test.
No schema or data conversion was made for this slice.

The original GitHub validation had additional failures outside the budget
scenario (Quick Capture and mobile/iPad layout suites). Keep these visible in
release reporting; they do not establish anything about hosted Supabase.

Local check: syntax/build and 224 unit tests passed. Existing form editing,
ratings and reordering passed at desktop, both iPad orientations and mobile.
The continuity browser scenario passed against isolated browsers and the
actual schema/RPC in a synthetic database: month switch, legitimate recurrence
carry-forward, cloud read-back, reopen, stale device reconnect, deletion,
intentionally empty month, and offline recovery. Calendar day and month
navigation checks passed across those same screen sizes.
