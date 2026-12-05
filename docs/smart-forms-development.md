# Unbound Smart Forms development log

Target: `development/filofax-refinement-20261017` at
[Unbound development](https://unbound-development.pages.dev). Do not publish
to the public production site. The four-page owner brief is the acceptance
baseline; it puts universal notebook tabs before calculation and automation.

## Phase status (3 December 2026)

Baseline checked: development commit `7cca8fb`, canonical Pages deployment
`adbd9580-c398-43a4-902c-9230fc983cd7`. The checks below use synthetic records.
“Live” means the development site, not production.

| Phase | Live and checked | Still open |
| --- | --- | --- |
| 1. Investigation and foundation | Existing form layouts and answers preserved; version-aware recovery; Budget Planner repairs; revision-checked account saves exercised with synthetic SQL, including stale edits, offline reload, deleted fields, intentionally empty layouts and user isolation. | The connected Supabase account still does not expose Unbound. Verify project policies, authenticated save/read-back and sync using designated test users on the actual backend. |
| 2. Visual editing | Grouped tap-to-add picker; Design and Use; pointer dragging and keyboard move controls; copy, remove and undo; Full, Half and Tall sizing; named responsive sections and columns; heading, divider and spacing blocks; paper and accent options. | Finish hands-on device/accessibility acceptance on physical iPad, keyboard and screen reader. Attachment storage still uses the existing notebook limits and needs hosted account acceptance. |
| 3. Intelligent forms | Typed inputs, repeatable rows, column totals, summaries, running totals, calculations with cycle detection, cross-form numeric references, countdowns, goals, habits and progress. Contextual actions and computed values use no AI. | Expand optional field suggestions without crowding Use mode. Full acceptance still uses synthetic records, not signed-in accounts on hosted Supabase. |
| 4. Integration and tabs | Saved forms can be pinned, styled, hidden/restored and reordered directly. Date fields can start a Calendar or To-Do draft or link a local record. Budget and Notes/Ideas links point to the original. Local rules cover conditional presentation, checkbox-to-status/task actions, goal conditions, repeatable rows and in-notebook reminders. | Connected Google Calendar/Tasks end-to-end acceptance is unverified; no autonomous Google writes. No generic action to edit a budget/calendar record from a rule. Notebook reminders are not push notifications. Tab sync has synthetic, not actual hosted, acceptance. |
| 5. Templates and refinement | Fourteen editable starter layouts, distinct from the six curated pre-made planners; user templates and layout-only import/export. Shared-record Table, Cards, Date Agenda, Status Board, Checklist, Calendar, Chart and Dashboard views; simple Use mode remains the notebook page. | Complete physical-device accessibility and performance acceptance. Keep the nine user-curated folders and existing saved sheets unchanged. |

### Outstanding acceptance and dependencies

- **Most important:** use the existing Unbound Supabase development project and
  designated test accounts to confirm ownership, two-device save/reopen and
  delete/reorder behaviour. No service key or private notebook inspection is
  required. Simulated auth and SQL do not establish actual hosted policy or sync.
- **Integration ownership:** Smart Forms retain links or read the original;
  linked records belong to Calendar, To-Do, Budget Planner or Notes & Ideas.
  Existing records are not edited just because a form date changes. An explicit date review covers eligible local events and tasks. Automations
  must be opt-in and avoid repeat writes, and a Google sync review is not a
  confirmed deletion. Do not test the outstanding Google cases on personal
  tasks or appointments.
- **Calendar and To-Do dates:** a date, deadline or milestone may use a Time
  field when opening a new Calendar draft. Moving an existing linked record
  requires a separate review and save. The review excludes Google records and
  repeating or planner-managed records where applicable.
- **No-cost alternatives:** reuse existing Notes & Ideas media rather than
  duplicate uploads; use reminders inside Planning Tools or the existing
  Calendar controls. Do not add a background server, AI API or paid service.

### Evidence entry points

- `smart-form-continuity-smoke.mjs`: synthetic authenticated database and device
  checks; `budget-payday-and-inline-debt-smoke.mjs`: Budget Planner forecasts.
- `filofax-smoke.mjs`, `smart-form-sections-smoke.mjs`, and
  `notebook-tab-direct-smoke.mjs`: editing, responsive layout and tab order.
- `smart-form-existing-records-smoke.mjs`,
  `smart-form-notebook-reminders-smoke.mjs`, `smart-form-goal-smoke.mjs`, and
  `smart-form-repeating-rows-smoke.mjs`: opt-in behaviour and preservation.
- `smart-form-starter-layouts-smoke.mjs`, `template-transfer-smoke.mjs`, and
  the `smart-form-record-*-smoke.mjs` checks: templates and shared views.

For each increment record the base and published commit, checks run, any known
failures, Cloudflare deployment ID and a test on the deployed URL. Unit and
synthetic-browser tests are not proof of authenticated live Supabase behaviour.
Use synthetic records, not personal data. Do not accept new costs, paid APIs,
plan upgrades, destructive migrations or unrelated replacements. Do not
disable or bypass quality checks to make a release appear green.

## 3 December 2026: initial investigation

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

### Form layout compatibility and recovery guard

Saved form structures keep their version-1 format. The reader distinguishes a
missing legacy layout and a deliberately empty layout from an existing
unreadable or newer layout. In the latter case, the app shows a recovery notice
instead of an editable blank sheet. Reopening, copying, finishing or saving as a
template cannot overwrite the stored layout or answers. Existing component and
checklist IDs and extra metadata are preserved unchanged; forms with unsupported
components are kept intact rather than silently stripping those components.
Undo now applies only to the form and notebook in which the component was removed.

Until a more granular merge policy is implemented, simultaneous edits to the
same layout remain explicit notebook conflicts. Component input values live in
separate entries, so a layout conflict does not block merging unrelated answers.
This update makes no schema changes and adds no dependencies or services.

Local verification: syntax and build checks, 228 unit tests, the new form
compatibility smoke test and the existing polished-forms scenario passed. Both
browser scenarios ran at desktop, iPad landscape, iPad portrait and phone
sizes. The compatibility scenario edits a legacy note, adds a checklist,
reopens the sheet and verifies that an unsupported future layout and its
answer still match the original bytes.

### First visible builder improvement

Design and Use are separate, labelled controls with a visible current mode.
Design has a grouped component picker with descriptions and all eight existing
building blocks. On a phone it wraps instead of requiring a horizontally
scrolling strip. Use hides the picker and layout controls but keeps answers,
check-off, drawing, voice, ratings, timing and calendar actions available.
Switching modes uses the existing saved layout and preference, with no data
format migration or new services. Item labels and structure remain editable in
Design. Touch/mouse reordering and richer layout controls are subsequent work.

### Component rearranging

Design supports dragging existing components with touch, mouse or pen. The
drop marker shows whether the moved component will go before or after the
target. Dragging near the viewport edge scrolls the page; cancelling keeps the
previous order. The labelled up/down buttons remain available and retain
keyboard focus for repeated moves, with position announcements. Moving
components keeps their original IDs, values and drawings, with no data
migration or added dependencies. Dragging new components from the picker
and more explicit responsive layouts remain separate work.

### Responsive page layout and direct placement

Design adds full-width section headings and dividers, with an explicit Full,
Half or Tall size for content. Half-width content can sit side by side on a
wide page and stacks on a phone. The picker can insert before a named
component or at the end; its grips also allow pointer placement on the page.
New layout blocks use stable component IDs in the existing version-one format.
Existing answers and layouts keep their original data. No schema or dependency
changes. Nested layout containers and deeper style controls remain future
refinements.

### Pinning the existing Budget Planner

Budget Planner and Moving Planner now expose the standard Pin as tab action.
A tab points at the existing saved form ID; it does not copy the budget or
create another planner. The Notebook tabs manager can hide or restore a
custom tab without deleting its underlying form, label or saved position.
Move and remove remain available. These settings use the existing account
save, with no new schema, dependency or service. Icon/colour controls and
additional mobile navigation refinement remain pending.

### Tab appearance and phone navigation

Rename any pinned form tab and pick a built-in icon and colour; legacy pins
acquire settings only when edited. Names, appearance, visibility and ordering
save through the existing notebook account data. The same form remains linked.
On a phone the tab row scrolls horizontally and the manager button remains
visible. Use the manager grips to reorder by touch or mouse, or its labelled
arrows by keyboard; desktop tab-strip drag remains available. This update adds
no dependencies or hosted schema changes.

### First deterministic calculations

Design can add Number, Currency (GBP/EUR/USD display label), Percentage and
Calculation components. A calculation selects two numeric fields and an
operation: add, subtract, multiply, divide or percent of. Calculation fields
can reference other calculations by stable ID, without storing extra copies
of results. Use shows the result and updates while you enter answers. Invalid
or missing inputs, removed sources, zero division and circular references
show explanatory messages rather than a misleading number. Currency units
are labels only; there is no currency conversion. This does not yet implement
table aggregation, financial forecasts, date functions or cross-form references.
No paid APIs, services, dependencies or migrations were introduced.

### Common inputs and opt-in suggestions

Design now offers short text, a single checkbox, a date, a time, dropdown
and status fields, multiple choice and a 0–100 slider. Choice options can be
renamed without losing answers, because entries use stable option IDs rather
than their visible label. Use mode shows answers without option editors.
Date can offer a days-remaining display, and currency can offer a prelinked
percentage calculation when the form has a suitable percentage field. Both
suggestions require a click and do not contact services. Duplicate percentage
suggestions are suppressed. No account schema or dependencies changed.

### Repeatable rows and live column summaries

The Editable table component starts with Item and Amount columns and no
placeholder records. Design can configure up to eight text, number or date
columns and hide/restore them without removing entered values. Use can add,
reorder and remove rows, undo the most recent removal, and see live numeric
column summaries. Phone layouts stack row fields. The existing notebook
entries store cells by stable row and column IDs, and an explicit deleted
marker keeps removed rows from reappearing. Reusable templates contain the
column structure, not entered rows. This release supports 100 visible rows
per table and adds no dependencies or schema. Numeric column summaries support
sum, average, count, minimum and maximum; referencing them from other
calculation fields and richer views remain follow-up work.

### Dates, table references and recurring equivalents

Calculation can use a visible numeric table column’s configured summary
(sum, average, minimum, maximum or count) as a source. The reference uses
the table and column IDs, not headings or screen position. Edits to cells
and row membership update dependent results. Removing or hiding a source
shows a message until it is restored. Days between dates counts calendar
days from start to end without daylight-saving offsets. Monthly-to-annual
and annual-to-monthly equivalents use a single source, including a table
summary; they are estimates, not lending or interest forecasts. Reusable
definitions contain reference IDs, not calculated or entered values.

### Conditional presentation and progress

An optional rule on a component reads a checkbox, single-choice/status,
number or date and shows, hides or highlights the component in Use. The
editor describes the rule in plain language. Incomplete rules and missing
sources leave the form visible and unchanged. Rules do not edit the answers
they observe and never send messages or write to other tools. Hidden fields
retain their answers. A Progress bar reads a linked checklist or checkbox
and updates as it is ticked; the optional suggestion adds the bar only on
request. This is local presentation logic, not a recurring action or external
integration. No schema or dependencies were added.

### Opt-in Calendar and To-Do links

Date and deadline components can create a linked appointment or task through
the existing save dialogs. A checkbox can create or open a linked task.
Starting a new linked record defaults to the local notebook; choosing a
connected Google destination is still an explicit choice. Cancelling does
not create a record. Existing links open the saved record, and unlinking
keeps that record intact. Duplicating a form copies ordinary answers but not
its links. Changing the form answer does not silently reschedule a record.
This slice adds no automatic provider calls, account migrations or services.

### Read-only Budget Planner links

A Currency component can point to an existing Budget Planner entry in a
specific saved month. Only the planner, month and row IDs belong to the
form. The planned and actual values are read directly from the notebook’s
Budget Planner data and do not replace the form’s own currency answer.
There are no automatic budget updates. Open Budget Planner to edit the
original, choosing the linked month if needed; simply opening it does not
change the saved month. Deleted entries become unavailable without
recreating them. Unlinking leaves the original entry alone, and form or
component copies and templates never inherit the relationship.

### To-Do sync review follow-up

Pending deletion reviews are separate from active tasks. When Today or a
list is empty, Show all tasks clears that filter without changing the
opening preference. A pending deletion can be cancelled individually by
restoring the last checked active Google version for the connected account.
Reviewing alone changes nothing, and stale reviews cannot apply after a
snapshot or account changes. Bulk comparison does not apply Google
deletions. No migration or forced sync was run.

### Budget debt payoff access

Budget Planner now has a direct Debt & Repayments button. The Add debt
dialog previews the payoff as the outstanding balance, repayment,
frequency and optional interest rate are entered. The preview does not
save anything. Saving re-reads the current month's data so an open draft
does not overwrite intervening edits. Category Archive controls were
removed, not archived records.

### Direct notebook tab ordering

The notebook tabs themselves have small drag grips. Use a mouse or drag a
grip with touch; swiping a tab label still scrolls the strip. When a tab
has focus, Alt + Shift + Left or Right changes its position. The settings
gear still manages colour, label, visibility and removal. Removing a tab
only unpins it; its original form and entries remain in Planning Tools.

### Saved form housekeeping

Build Your Own and My Forms now omit sheets that only contain known
starter values. Existing content, forms on tabs, explicitly saved sheets
and unknown legacy layouts are preserved. Save form marks a sheet with a
visible Saved badge; On a tab identifies linked notebook tabs. Delete
requires confirmation and explains when the corresponding tab would also
be removed. It removes the sheet from the lists without purging its
content or touching its reusable template.

### Planning Tools catalogue

Choose from Forms now has nine life categories with separate icons and
only the six named tools: Travel Planner and Packing List; Budget Planner;
Moving Planner; Meal & Recipe Planner and Gym Workout Planner. The
existing catalogue search finds these tools, including the full Travel
and Meal planners. Empty categories can lead to Build Your Own. Older
templates are no longer offered in the pre-made catalogue, but their old
saved sheets still open in My Forms, and personal reusable templates are
unchanged.

### Date reminder and annual repeat presets

Date and deadline fields have optional Set a reminder and Repeat annually
actions. Both open the existing appointment editor and neither saves
anything until the user confirms. A reminder starts with a changeable
time and one-day lead; an annual repeat starts as an all-day appointment.
A field links to one Calendar record, and changing the field does not
silently change the appointment. Notebook alerts work while Unbound is
open; the reminder check now finds the day before the event and avoids
repeating an alert for the same occurrence. No push service or always-on
job was added.

### Recurring checklists

A checklist can stay as it is or start fresh daily, each Monday or on the
first of the month. Changing the repeat option does not erase anything:
ticks have separate keys for each period and the old non-repeating list
returns when repeat is turned off. The checklist and its linked progress
read the same period; a visible checklist updates when the period changes
without writing a reset or creating another form. The original time zone
is retained with the live sheet, not with the reusable template.

### Share reusable form layouts

Reusable template cards can download an Unbound template JSON file.
Only supported layout settings, component labels, option lists, formula
references and rule settings are included. Answers, ink, recordings,
account data, folders and links to existing records are excluded. Review
headings and labels before sharing. Import validates the layout locally,
then adds a separate reusable template without overwriting a saved sheet
or automatically opening a new one.

### Table, card and date agenda views

Repeatable records can be edited as a table or as cards. When there is a
visible date column, Date agenda groups the same records in date order,
with undated records at the end. Any of the views can add, edit or remove
records and show the same totals. Row order can be changed in Table or
Cards. Switching views does not copy records, change their stored order
or create Calendar entries. The selected view stays with the live sheet.

### Record charts and summaries

Tables with a visible number column can show Chart. Select a column to
compare its values and see the total, average and count. Negative bars
extend left of zero; the exact numbers are also shown as text. Blank or
invalid values are excluded and noted. The graph shows up to 25 values,
while the summary includes all valid records. It reads the same rows as
Table and Cards, without saving a separate copy or using a chart service.

### Optional linked task completion

A checkbox with a local Unbound To-Do link can enable one action: when
the checkbox is ticked, complete that existing task. Enabling the rule,
opening a form, receiving sync data or unticking the box does not run it.
The action is scoped to the exact linked local task, and is not copied by
duplicate or template actions. Google tasks are excluded. The task
completion and checkbox answer share one guarded save.

### Savings and debt estimates

Calculation fields can estimate months to a savings goal from the current
amount, target and monthly contribution, or months to repay a balance
from the balance, monthly repayment and optional annual interest rate.
Amounts must use the same currency. Savings excludes interest; debt
assumes fixed monthly payments, no fees or new borrowing and uses the
existing Budget Planner amortisation model. An estimate reports if the
payment will not cover interest. Other calculations can use the month
count without storing another copy.

### Linked numbers across Smart Forms

A Linked number can read a Number, Currency or Percentage field from
another saved Smart Form. It shows where the value comes from and can be
used in calculations. Editing the original is the only way to change
that source value. If the source form or field is removed, the link
reports that it is unavailable rather than reusing a stale copy.
Cross-form links do not travel with duplicated forms or template files.

### Smart Form notebook finishes
- Design mode offers optional plain, ruled or grid paper and a named page accent. Each component including headings and dividers can inherit the page or take a named accent of its own.
- Existing default pages retain their appearance. Styles are definition-only and travel with reusable template layouts. Answers, ordering, and storage keys are unchanged. No services, assets, or dependencies were added.
- Test: `node scripts/smart-form-styles-smoke.mjs` verifies the controls, Use mode, persisted styles and data, default reset, and widths on desktop, both iPad orientations, and phone.

### Responsive Smart Form sections
- A heading can become a one- or two-column section containing all components up to the next heading. A two-column section pairs fields set to Half on larger screens and stacks them on phones.
- Move section controls move all of its components together, preserving field identities, answers and formula references. A heading can revert to Heading only without removing data. Group layout travels with template definitions, and an otherwise-empty sheet with a custom page style now counts as edited.
- Check via `node scripts/smart-form-sections-smoke.mjs` on desktop, both iPad orientations and phone.

### Browser regression and offline validation
- A repeated stylesheet URL could prevent the service worker's offline cache from installing. Precache now deduplicates fully resolved URLs, with a test covering the install lifecycle.
- Updated older checks to verify every saved Quick Capture item, the visible pinned-form caption, and the intended full-width open iPad notebook while preserving the closed cover clearance check.
- The development workflow now exercises both Smart Form styling and responsive sections.
- On phones the writing toolbar could cover the collection rename button. It now stays below that form without blocking Save or removing dictation.
- The deployed cold-start test also exposed missing versioned imports. Precache now covers the notebook's full module graph so the first offline reload does not depend on a second online visit after installation.

### Website links and information boxes
- Website links show the destination hostname and open only by choice; no previews, external requests, or new services run in the background. Links require full HTTP(S) addresses without embedded credentials.
- Information boxes present plain-text instructions in Use mode and are edited in Design. Both components store their content as notebook answers so reusable layouts never export the saved address or text.
- Verify in `scripts/smart-form-content-smoke.mjs` on desktop, both iPad orientations and phone.

### Budget amount blur and adjacent actions
- Amount edits no longer rebuild the planner when the field loses focus. Totals refresh in place, so the first press on Delete or another action can complete while the amount is saved.
- The continuity test now presses Delete while an amount is still focused, checks that the exact button stays mounted through pointer-down, confirms local deletion, then confirms both changes in synthetic SQL and after other devices reopen.

### Numeric goal trackers
- Goal tracker is a separate component with current and target amounts, an accessible percentage bar and amount remaining. It works directly in Use mode and shows completion only when the target is reached.
- No numbers are copied into a template or sent to another service. Existing checklist progress and calculated fields are unchanged.
- Run `node scripts/smart-form-goal-smoke.mjs` across desktop, both iPad orientations, and phone.

### Budget Planner during the first account check
- An unchanged account startup check no longer replaces a populated Budget Planner. If a sheet did show a loading placeholder, the current sheet still leaves that placeholder when the check finishes.
- The startup tests cover both cases without relaxing any cross-device SQL, edit or delete assertions.

### Shared-record status boards
- An editable table with a visible Status column can show a Status board, with To do, In progress and Done lanes. Blank and legacy values remain intact under No status until deliberately changed.
- Moving a card uses the same row and status cell as Table or Cards, preserving totals, row ordering, and other fields. Hiding the last Status column falls back to Table without deleting its data.
- Run `node scripts/smart-form-status-board-smoke.mjs` across desktop, both iPad orientations, and phone.

### Checklist view for shared records
- Tables with a visible Status column can switch to a compact Checklist. Checking a record sets its existing status to Done, and unticking returns it to To do. Status board and Table show the same change.
- An optional Open only filter hides completed rows without deleting or reordering anything. Totals and completion counts still describe the entire table, and the view and filter persist.
- Run `node scripts/smart-form-record-checklist-smoke.mjs` across desktop, both iPad orientations, and phone.

### Monthly Calendar view for shared records
- A table with a visible Date column can show a month grid. Pick a day to edit its records, jump between months, or find records under No date set.
- Date edits move the same records between days and update Table and Date agenda. Month/day navigation does not create Calendar appointments, contact Google, or duplicate data.
- Run `node scripts/smart-form-record-calendar-smoke.mjs` across desktop, both iPad orientations, and phone.

### Record dashboard
- Dashboard summarises the same editable table: record counts, completion from a Status column, dated and undated counts from a Date column, and chosen numerical summaries.
- Summary cards are read-only and computed from current, non-deleted records. They are not stored as separate figures, and no service or dependency is added.
- Run `node scripts/smart-form-record-dashboard-smoke.mjs` across desktop, both iPad orientations, and phone.

### Links to existing notebook pages
- A Note or Idea link opens an existing page or Idea subpage from the same notebook. Only its ID is stored; titles are read from the original page and no writing is copied.
- Missing pages show an unavailable state. Removing a link never edits or removes the original page. Duplicate forms and exported templates omit the page link.
- Run `node scripts/smart-form-note-link-smoke.mjs` across desktop, both iPad orientations, and phone.

### Reuse existing notebook media
- An Image or attachment component links to a file already attached in Notes & Ideas, storing only the page and attachment IDs. Supported notebook images preview directly; other files open at their original page.
- No upload, external image request, or duplicate stored file is made. Unlinking and templates do not modify or copy the source attachment.
- Verify using `node scripts/smart-form-media-link-smoke.mjs` on desktop, both iPad orientations, and phone.

### Running totals
- Each editable table number column can optionally show its running total beside each entry. The running figure follows stored row order, reflects edits immediately, excludes removed rows, and updates on undo.
- Running totals do not add editable cells or stored copies. The setting travels with a layout; the figures are calculated from that sheet's rows.
- Run `node scripts/smart-form-running-totals-smoke.mjs` across desktop, both iPad orientations, and phone.

### Conditional calculations
- The If greater than operation compares two numeric fields and displays one of two result fields. Equality follows the Otherwise path.
- Only the chosen result field is evaluated. Empty values, incompatible explicit currencies and active circular references are handled without executing user-supplied code. Layouts retain the four field references, not their answers.
- Run `node scripts/smart-form-conditional-smoke.mjs` on desktop, both iPad orientations, and phone.

### Milestones and elapsed days
- Added Milestone with target date, countdown, overdue and manual completion, plus Days since for elapsed calendar days. Both use existing notebook answers and update locally without creating events or running background services.
- Date labels use calendar-day arithmetic independent of daylight saving. Template definitions carry the components, not target dates, start dates or completion answers.

### Habit tracker
- Added a responsive weekly habit tracker with date-specific ticks, earlier-week review and a checked-days count. The tracker retains the notebook timezone chosen at first use so travelling does not shift saved ticks to a different date.
- Opening, paging through weeks and advancing into a new week make no writes. No scheduled service, reminder, schema change or external integration is required.

### Optional status action
- A Smart Form checkbox can set one explicitly chosen Status field on the same form. Setup is off until enabled; choosing a different target or option disables it. Unchecking does not reverse it and manual status edits remain possible.
- The tick and status share one save with rollback, opening or syncing a form does not run rules, and competing assignments pause rather than race. Copies and templates do not inherit the active rule.

### Linked Budget Planner amounts
- A read-only Smart Form component can reference the planned or actual amount of one saved Budget Planner entry and use it as a GBP calculation input. Actual zero remains zero; blank actuals and removed sources are reported instead of substituted.
- Existing Currency fields retain their independent value. The link does not write to the budget. Templates retain the layout and amount mode, not the source row or its figures.

### Subheadings and space
- Added subheadings within existing sections and Space blocks with small, medium or large responsive spacing. Use mode renders real headings and visual space without design controls.
- Both are part of the saved layout and transferable templates. Subheadings do not break sections; space blocks hold no personal data.

### Find records
- Table and Cards can filter visible rows by searchable cell contents. Search is temporary, retained while switching between those views, and never changes or copies records.
- Totals continue to use all records, with an explicit notice while searching. Clearing the search restores the original ordering and reordering controls.

### Milestone connections and date rules
- Milestones can open a prefilled Calendar or To-Do draft, including an optional reminder or annual repeat for Calendar. Saving is explicit; modifying or ticking a milestone does not modify the linked record.
- Visibility and highlighting rules can now check if a date is due today or within a chosen number of days. Milestones also expose completion, and completed milestones do not count as upcoming or overdue.

### Calculated table columns
- A calculated column combines two visible number columns in each row with addition, subtraction, multiplication or division. Results are read-only, never stored as duplicate answers, and prevent formula chains by taking only direct number inputs.
- Results can feed table summaries, Charts, Dashboard, and ordinary Smart Form calculations through table summaries. Blank values do not count as zero, and invalid sources are reported.

### Summaries across selected fields
- A Calculation can total, average, find the minimum/maximum, or count up to 20 selected numerical fields. Blank numbers are ignored, real zero counts, and invalid or circular references produce a message instead of a misleading total.
- The selected field IDs, not the answers, are saved in the layout. This also supports numerical references and table summaries as sources.

### Starter layout gallery
- Build Your Own now has a separate, optional gallery of 14 editable, data-free layouts. Browsing does not write notebook data. Choosing Use layout creates a distinct Smart Form.
- This does not change the nine Choose from Forms folders or the six existing dedicated planner launchers. Starters use the same editor, calculations, tables, habits and checklist components.

### Formatted notes
- Added Formatted note without altering existing ruled notes. It has optional bold, italic, bulleted and numbered lists, a notebook preview, and a native text editor for typing or dictation.
- The preview escapes all note text and renders only known formatting. Notes use existing saved answers; template export includes the block but not what someone wrote.

### Cross-device continuity acceptance
- Run `npm run test:browser:smart-forms-sync` against the local build or set `UNBOUND_TEST_URL` to the development site. Auth and REST use isolated synthetic sessions and a local PostgreSQL database running the repository's actual notebook migration; hosted Supabase is not accessed.
- Covers independent browser profiles, per-user read isolation, a held save, confirmed revisions, same-field conflicts, offline writing followed by restart, component order and deletion, an intentionally empty layout, and a shared pinned tab.

### My Forms deletion and back buttons
- Saved forms and reusable templates have distinct confirmations. Deleting a saved form hides it across reloads and retains recovery data; removing a reusable template does not delete its filled-in forms. The form confirmation reports blocked storage or a changed notebook instead of doing nothing.
- Choose from Forms now offers explicit Back to Planning Tools and Back to categories controls.
- To-Do shows deletion reviews for the selected list, or a count labelled across all lists in All tasks. When no Google copy is available, the details explain the last check and do not approve or retry deletion.

### Budget debt and payday view
- Existing expense entries can track a dated debt balance directly underneath the row. The payoff date and payment count use the existing debt record and the scheduled payment already in the budget, without adding a duplicate expense.
- Cash flow can use the last working day (using regular England bank holidays) or the last weekday (Monday to Friday) instead of a fixed calendar day. A date lookup previews the balance and remaining scheduled expenses between paydays. Existing month accounting and fixed-day settings are preserved. Missing starting balances and unentered budget months are flagged rather than estimated as confirmed balances.

### Link an existing calendar event or task
- A date, deadline or milestone can link an existing Unbound Calendar event, and these components plus checkboxes can link an existing Unbound task. The searchable picker stores a link only after confirmation. It does not create or edit records.
- Link choices exclude deleted records and tasks with unresolved sync. Unlinking keeps the original event or task. Existing Google-connected creation/opening behaviour and separate explicit task-completion consent are unchanged.

### Notebook reminders for dates and milestones (development)
- Each date, deadline and milestone can opt in to a Planning Tools reminder on the date or 1, 7 or 30 calendar days before. Overdue items stay visible until switched off or a milestone is marked complete. Dates and opt-in preferences use existing form storage; no events, tasks, push notifications or jobs are created.
- The list links to saved forms and ignores removed fields, archived sheets and unreadable dates. Copying forms or components does not duplicate enabled reminders. Calendar reminder setup remains separate.

### Goal-driven conditional rules (development)
- A Goal Tracker can show, hide or highlight another component when the target is reached or progress is below the target. It uses the same numeric validation and exact comparison as the tracker. Missing or invalid targets leave the affected component unchanged.
- Evaluation runs when answers change and when the form is opened. It does not edit saved answers, write to other notebook features, or require an external service. Rules remain in layout-only exports without exporting goal balances.

### Repeating table rows (development)
- Opt-in daily, weekly or monthly repeating row on an active date column, generated for the current period on entry to Use mode or reopening a form already in Use. No background jobs or missed-period backfill. The configured time zone is stored with the schedule. Existing rows remain when turned off, and a removed repeating row stays removed for that period.
- A predictable row ID prevents two devices from creating duplicate rows for the same period. A merge of append-only changes preserves manual additions made alongside an automatically added row. Conflicting reorders still enter review. Signed-in generation waits until the notebook has checked its account data.

### Carry a form time into a new Calendar appointment
- When a form has a Time component, choose it under a Date, Deadline or Milestone’s Calendar and To-Do settings in Design. New Calendar drafts use the answer as the start and suggest a 15-minute slot, including when it runs into the next day. The draft remains editable and local by default.
- No chosen or valid Time leaves the normal date-only behaviour (the reminder preset still supplies 09:00). A linked existing event keeps its own time. Template transfer includes only the in-form relationship, not the answers.


### Read a calculated result from another form
- A Linked number can read a Calculation as well as a Number, Currency or Percentage. A calculated result is treated as a plain number. The original owns its values and no result is copied into storage.
- Only the selected formula and dependencies are evaluated. Circular references show a message; unusually long links stop safely. Removed or archived source forms still show as unavailable.

### Goal-to-status action
- A Goal Tracker can opt in to setting one Status field in the same form. It runs on committing a below-target to reached-target edit of the current amount in Use mode. Enabling the rule, reopening, changing the target or lowering progress does not apply or reverse a status.
- Checkbox and goal rules cannot both control the same status. Existing competing settings are paused, and removed status choices are not recreated. Status rules do not copy into duplicated sheets or portable templates and never write to an external app.

### One-click Currency suggestions
- In Design, Currency Suggestions can add editable monthly-to-annual, annual-to-monthly and same-currency total formulas. Totals use the currently selected currency’s amount fields and never combine currencies or convert exchange rates. Adding an amount does not create a formula by itself.
- Suggestions do not insert an identical formula twice and remain out of Use mode. Existing percentage suggestions and Budget Planner links are still available.

### Exact status filters in Table and Cards
- Combine Find records with a status filter. When a table has multiple visible Status columns, options are grouped by column. “No status” only matches records with the selected column blank, not a saved legacy status.
- Search and filters carry between Table and Cards but are not written to the notebook. Clear restores the full list. Totals always cover all records; filtered views temporarily hide insertion/reordering controls to avoid ambiguity.

### Recover a flagged task without a Google copy
- A deletion review with no active Google version can explicitly preview and save an open task under My tasks using the retained notebook title, notes, due date, time and priority. It does not revive or acknowledge the original pending entry, move a Google task or call Google.
- Confirmed active Google copies still use the existing restore path. Recovery is offered only when usable information was kept, and one original review cannot create duplicate notebook copies.

### Review a changed form date on a linked local appointment
- If a Date, Deadline or Milestone has moved, its Calendar and To-Do actions can preview the difference for an existing one-off notebook appointment. Saving moves only the start and end dates, leaving the times, duration and other details intact. Closing or cancelling leaves the appointment unchanged.
- No link changes, duplicates or Google writes occur. Repeating appointments and entries managed by another planner are excluded. If the appointment or form date has changed since opening the review, reopen before saving.

### Review a changed due date on a linked notebook task
- A date, deadline or milestone can preview and save a new due date on its linked open local task. Only the date changes; the link, task notes, priority and other details remain intact. Completed, recurring, sync-flagged and Google tasks are excluded.
- Cancelling does not change any records. An appointment or task edited elsewhere while its review is open must be reviewed again before saving. Neither action calls Google.

### Attach a new file from a Smart Form
- In Design, **Attach a new file** lets the user select an existing Notes & Ideas page and a supported file up to 3 MB. The notebook page owns the single copy; the form stores the page and file IDs only.
- Re-selecting an identical file on the same notebook page reuses it. Cancelling does not change anything, and unlinking leaves the file intact. There is no separate upload service, and existing note backups and storage limits still apply.


### Integrated acceptance on development v0.4.158
- Syntax, build, offline startup graph and 316 unit tests passed. Local synthetic notebook and account continuity exercised stale writes, offline restart, cloud acknowledgement with the notebook SQL, deletions and cross-device reloads. No hosted account records were accessed.
- Desktop, tablet and phone smoke checks covered Calendar, writing, navigation, form sections and linked attachment handling. The named browser widths are simulations, not hands-on physical-device accessibility checks. Public development checks used a fresh local notebook with no real Google session.
- The Budget smoke test now independently checks England mode using a month where the last weekday is a bank holiday. Weekday mode uses 31 May 2027; working-day mode uses 28 May. The inline debt record remains separate from the expense amount and the test asserts no duplicate expense.

### Review a linked Budget Planner amount
- A GBP Currency field can preview changing the planned amount on an eligible one-off line in the Budget Planner's active month. Explicit **Save planned amount** changes only that plan. No payment is made; actuals, other entries and other months stay intact.
- Debt-linked, recurring, non-GBP, savings, transfer and ambiguous lines retain their normal Budget Planner workflow. A changed form value, changed target budget, or unchecked signed-in account blocks applying from an open review.

### Optional goal completion date
- In the Goal Tracker, enter a monthly contribution and the date of the first planned contribution to estimate when the target will be reached. The estimate uses exact hundredths, counts the first contribution and retains the chosen monthly day where possible, clamping it for shorter months.
- The estimate does not schedule or make a payment, assume interest, change the goal status or add a Calendar event. Leaving the optional fields blank does not change ordinary goal tracking.

### Keep the Budget Planner editable during a cloud check
- An unchanged cloud check on open no longer rebuilds an already visible Budget Planner. If a remote change finishes persisting while a control gains focus or is pressed, redraw waits until the interaction ends.
- The account tests pause an in-progress cloud check while editing, assert that the original amount input and delete button survive, then check that the first click saves the deletion to the synthetic database.

### Reuse a pinned Budget Planner across months
- New Budget Planners use the current local month. Existing budgets keep their stored months until the user switches. Every Budget Planner view now exposes the month, previous and next controls, **This month**, and **Payday forecast** above the figures.
- The same tab retains the selected month after reopening. A new month carries eligible recurring plans from the most recent earlier month, not historical actuals, one-off items or the opening balance. Returning to an existing month restores its saved amounts; it is not overwritten.
- With the last-working-day setting, the month names the payday that starts the cycle. The two paydays are shown together, and the forecast runs up to but excludes the next payday.

### Recover a notebook safely without a second startup
- The app no longer reloads the open page when its service worker changes. The updated app shell is picked up on the next normal open.
- Opening selects a readable local copy, reuses the newer valid recovery copy if available, and does not rewrite the main notebook merely for being opened. An unreadable primary copy is set aside before later changes can replace it.
- If neither copy can safely be used, the Notebook recovery controls offer the unreadable copy for download, recent snapshots, a file restore and, when signed in, a read-only download of the saved account copy. Ordinary cloud writes stay blocked until recovery.

### Schedule a budget payment on payday
- Eligible expense entries can use **Payment timing → On payday**, independently of fixed calendar payment days. The forecast puts that payment on the cycle’s opening payday under the planner’s chosen schedule and does not count the following payday in the same cycle.
- Selecting a date-based payment again retains the previous numbered day. An explicit timing change also updates matching unrecorded copies in saved future months, without changing amounts or past months. Other entries are not converted automatically. The option changes the forecast only: it never sets up or moves a bank payment.

### 2026-12-04 — Phone controls, bulk form cleanup, and Surveys preview

- To Do uses independently collapsible list/menu, task and ritual controls on phones. Hidden sync-review tasks are searchable and loaded in batches; existing individual recovery paths remain explicit and no Google actions are taken just by browsing reviews.
- Notebook tab grips have a larger phone touch target and drag feedback. Touch tests check hold, reorder, cancel and native label swipe.
- Both saved-form libraries support batch archive and scoped archive deletion. The confirmation covers selected forms (or all archived forms in that library only) and linked tabs. Synced deletion markers prevent ordinary stale edits from resurrecting forms; retained backups are not securely erased.
- Surveys have a separate designer, respondent view and private results page. A preview works without a database change. Publishing and public responses require the additive `202612040001_surveys.sql` migration in Unbound development Supabase; do not enable a sharing link until the survey has been saved successfully. No live schema changes or personal records were accessed. When enabled, questionnaires are accessible to anyone with their link, and responses are only visible to the signed-in owner. Do not collect sensitive information through the open link. Bounds are 20 surveys per owner and 250 responses per survey. No paid services were added.

### 2026-12-04 — Survey Studio design and Forms category

- **Choose from Forms → Create a Survey** now opens Survey Studio; the same tool is indexed in form search. No existing categories or saved forms were removed.
- The studio has a three-step designer, preview and results flow; choice, rating and written prompts can be duplicated and reordered. Respondents can follow a completion indicator and respond without signing in.
- The private results page shows response totals, top or tied choices with counts and percentages, rating averages and distributions, and written answers. The responsive sample dashboard works before sharing is enabled. It is explicitly labelled as sample data and never submits a response.
- Live publish/share/submit still requires deploying the existing survey migration to Unbound development Supabase; this design change does not modify SQL, existing answers or project permissions.

### Survey Studio: design → publish blank → share (2026-12-04)

- Design is the primary action. Review makes clear that the author does not answer the survey. Optional read-only preview cannot submit. Publishing still confirms who can respond before creating the link.
- WhatsApp and email open prewritten invitations, with the blank survey link on its own line. The static cover adds public Open Graph artwork without releasing survey titles, questions, or responses to preview crawlers. Personal WhatsApp sharing does not embed interactive third-party forms; WhatsApp Flows is a separate Business Platform integration and was not introduced.
- New warm paper, lilac and apricot styling and compact back navigation for desktop, tablet and phone. No database, permissions or cost changes.

### Premium Survey Studio, release 1: foundations and classic visual system

Audit of the existing development release: published questions are immutable; the current create/close/read/submit functions and answer rows are deliberately preserved. The public route uses link-scoped reads and no private session; the DB tests confirm owner isolation. The original authoring screen had no persistent unfinished draft, no separate questions step, and no real measurement of completion rate or duration. This release does not infer those statistics from counts.

- Add an optional private drafts migration with owner-only reads, revision-checked saves and deletion. Until enabled, the authoring flow clearly reports that draft cloud saving is unavailable and keeps the publish workflow working. The original live schema does not need to change to serve existing links. Published copies are not modified by draft edits or deletion.
- Rework the workspace in the classic Unbound palette, add the separate Design, Add questions, Preview and Publish & share stages, and add survey totals, filters, sorting, card/list views and duplication of published definitions (not responses).
- Next: validate hosted drafts with real owner access; improve question controls, drag and drop and typed/conditional answers using a backward-compatible server contract; then improve distribution, results and templates; finish notebook pinning and multi-device acceptance. The selected visual mockup was not attached to the brief; this release follows its written palette.

### Premium Survey Studio, release 2: question library and templates

- Colour-coded single-choice, rating and written answer cards create a question directly. Reorder via the dotted grip with a mouse or touch, via Up/Down keys while focused, or via the existing Move buttons. Reordered drafts follow the same save path.
- Ten editable template definitions, including teaching feedback, departmental process audit, event feedback and a blank survey. No data is copied from a published survey or a response. Audit and improvement preset descriptions explicitly exclude confidential and patient details.
- This is a client-only release using the existing three answer schemas; versioned additional question types, optional questions, and branching require a protected validation contract. Next increments: sharing invitation enhancements and results/export independent of that schema, then notebook pinning and broader acceptance.

### Premium Survey Studio, release 3: invitations and private response export

- WhatsApp and email carry the title, description, question count, a clearly labelled reading-and-answering estimate, and the unchanged blank reply link. Device sharing appears only where supported. The share-screen artwork is the public Open Graph cover, never a private user image or response. No messaging integration or third-party tracking was added.
- Survey owners can review each reply, download an Excel-compatible CSV (formula-looking entries remain text), and print a chart summary. Existing replies have no timestamp or elapsed-time data; no completion metrics or chronological claims are inferred.
- QR and later analytics can be added independently. Typed/conditional questions and scheduled surveys must use a versioned server-side validator preserving existing public links and response formats. Keep working on independent UI slices if Unbound database-admin access is unavailable.

### Premium Survey Studio, release 4: in the notebook and on a QR code

- Opt in to the Surveys tab from Manage notebook tabs or the existing Planning Tools survey category. Hide/restore retains its position; remove affects only navigation. Reordering uses the existing notebook settings and save path. No survey or ordinary notebook content is written by the tab itself.
- QR is generated and downloadable in the browser from the exact public response URL, including the link fragment. It uses one pinned offline MIT QR generator, no lookup, redirect, network QR API or paid service. Tested decoding independently as well as through the browser. Published links and legacy survey data are unchanged.

### Premium Survey Studio, release 5: versioned question types and optional replies

- Preserve existing surveys and their legacy API contract. Add a strictly validated v2 contract for required/optional questions, checkboxes, dropdowns, short text, numbers and dates. V2 public links carry `&v=2` in the fragment. Old links retain their original routes and reply validation.
- The author UI only enables v2 types after a confirmed authenticated capability response. The release remains compatible with the previous Supabase schema. The additive migration is staged in GitHub and not applied by Pages.
- Required answers cannot be skipped; optional unanswered values remain null (not zero), and checkbox progress counts questions, not boxes. Existing and new answer formats are covered by owner isolation, public submissions, result summaries, QR and CSV rendering tests. Further settings and conditional branching should use this versioned foundation, not weaken legacy validation.

### Premium Survey Studio, release 6: classic dashboard refinement

The chosen dashboard reference was recovered. The release follows its warm ivory workspace, bronze section strip and CTA, a sage landscape with stationery illustration, and distinct survey summary cards. It keeps the Unbound notebook's own navigation instead of duplicating it. Overview, Create survey, Templates and Responses are real destinations; public visitors see none of the owner navigation. Counts are real published/active/received values only, never mock-up statistics. Single-choice and dropdown reports get a decorative donut beside the accessible labelled bars, not for checkbox responses where shares may exceed 100%.

### Premium Survey Studio, release 7: conditional questions and one database setup

- The v3 contract adds an optional response window, custom thank-you, and one rule per question based on an earlier single-choice/dropdown answer. Draft question IDs preserve rules across reordering, and ill-ordered or broken rules must be fixed before publishing. Published rules use fixed question and option indices. The server independently rejects answers to hidden questions, missing required visible answers, and replies outside the configured window.
- Existing v1 and v2 links, schemas for answers, and rating/chart results remain usable. Development can still run on the original schema; newer controls are available only if that authenticated backend advertises the corresponding contract.
- For the existing Unbound Development project, `docs/unbound-surveys-development-setup.sql` is a single guarded transaction covering drafts and v2/v3. It assumes the original survey schema is already installed, skips previously applied complete steps, and preserves old responses. `node scripts/build-survey-setup.mjs` regenerates it. The database suite exercises old links, role isolation, dates/rules, a second application of the bundle, and refusal without the original project schema.

### Premium Survey Studio, release 8: optional guided respondent view

Recipients can switch between a single page and one question at a time, using the same response and their current answers in memory. Hidden branches are excluded and cleared when their trigger changes. The guided view validates each step and returns to a missing required answer on final submit; repeat clicks share the same guarded receipt. Nothing is written to browser storage by the view control. The author preview can narrow to a phone-size frame; it remains read-only. No schema changes were introduced.

### Premium Survey Studio, release 9: private reusable templates

Owners can save a definition as a private template from the draft preview or published survey dashboard. My templates supports editing, reuse as an independent draft and confirmed deletion. Copying whitelists author-written definition fields only, remaps stable rule references, leaves opening and closing dates behind, and never copies responses or a published link. Reuses the private draft RLS and revision checks; drafts and templates together keep the existing 20-item cap. The original 10 starters remain available without a migration, while personal templates wait for the already-provided private draft setup.

### Premium Survey Studio, release 10: question shortcuts and ratings

- Yes/No inserts a standard single-choice question with editable defaults, including on the legacy contract. When it is ready, optional short-answer support also enables an explicit Ask for a name shortcut. It inserts an ordinary optional self-reported question rather than collecting account identity or tracking device data. Respondents still do not sign in.
- Ratings show accessible numbers alongside decorative stars on the form, and a star summary with the existing numeric mean. No response format, access policy or setup bundle changes.
- Current acceptance limitations: real authenticated owner persistence and cross-device sync remain unverified pending Unbound Development database setup; no claim is made about confidential data suitability. Dedicated ranking/time/slider controls, selectable cover/theme settings, confirmed removal of published surveys, timestamp-backed response filtering/trends and reply notifications remain outstanding. Completion rate and average duration are not estimated from response totals. Native completion within WhatsApp was investigated and not added: the existing no-cost release uses public survey links, rich preview artwork and QR, not the WhatsApp Business Platform.

### Premium Survey Studio, release 11: safe archiving and dated results

- Reversible archive closes the public survey and preserves every reply. Restore returns it to the list without reopening the link. This is intentionally not a permanent deletion of published data. Management is owner-only and gated until migration 202612040005 is enabled.
- New submissions receive a server-side timestamp. Earlier replies keep a blank date, still count in unfiltered results, and are clearly excluded from an explicit date filter. Dated reports, the response picker and CSV use UTC consistently; no completion or duration statistics are invented.
- The previously sent setup bundle and its pinned artifact remain unchanged and valid for v3. This later migration is separately staged and is not required to use the earlier features. No live schema changes were made by Cloudflare.

### Survey Responses and email invitations (4 December 2026)
- Open a published survey from Responses to see its title, counts and analysis first. The design workflow, invitation and survey management stay on their own screens. Existing sharing controls are under My surveys → Share & manage. Publishing still opens sharing immediately.
- Copy illustrated email creates formatted and plain-text clipboard versions from the public link and existing cover artwork, without sending mail or adding a service. Standard email sharing remains plain text. Interactive email is not portable across recipients' clients and would require separate sender registration for supported Gmail and Outlook formats.
- No survey database or response format changed.

### Branded survey evaluation PDF
- Responses offers a one-click A4 PDF for populated results, including the current date filter, honest response counts, per-question distributions, numeric/rating summaries, and up to three labelled excerpts per question. Existing CSV, individual review and print remain for full data and selectable text.
- PDF generation is local, with no credentials, new dependencies, integration, or data transfer. A small Unbound mark appears on each page and a decorative wax seal finishes the document.

### Mobile To-Do entry panels
- Task-list tabs and list actions stay in view. Task and ritual forms open normally on phones, with independent inline chevrons to collapse or reopen them without clearing typed text. Both collapsed panels share one compact row. Tablet and desktop layouts are unchanged.

### Hidden To-Do sync reviews
- A deleted record already confirmed by Google no longer appears as a missing-task warning when Google leaves the tombstone out of a later response. A sparse Google deletion record never replaces saved notebook writing. Unverified records and genuine conflicts remain available.
- Recheck with Google reads the matching linked lists only. It reconciles the stored evidence without sending, restoring or deleting any Google tasks. Local notes remain intact; unmatched or uncertain tasks are not silently resolved.

### One pin control for notebook tabs
- The same pushpin and Pin to tabs/Unpin tab wording are used beside the title of an open form, on saved form cards, and in tab settings. Surveys uses the same control in its catalogue and in tab settings.
- The dedicated Travel and Meal planners can now be pinned with the same control. Unpin removes only the shortcut; the saved content stays. Hidden tabs can still be shown without changing their position.

### Blank-first custom forms
- Build Your Own now offers blank creation without a starter-layout picker. Previously saved forms, including forms made from a layout, retain their content. Choose from Forms remains separate.

### Quiet, compact To-Do
- To-Do no longer surfaces the sync-review queue or offers bulk application of Google fields. Settings → Tasks → Task sync details preserves optional diagnosis, read-only checks against Google, and individual recovery. Opening it does not change tasks or resolve conflicts.
- Phones keep list ribbons visible and place secondary list/task actions behind a small ellipsis in the ribbon row. Tablet and desktop retain the visible action bar.

### Budget Planner, figures first
- One Budget Planner heading and month picker sit immediately above Income, Fixed costs and Left after fixed costs. Payday dates are shown in the forecast; Save form, Delete form, This month and save status are under Manage budget. Debt, forecast and the shared tab pin remain available below the figures. Budget storage and calculations are unchanged.

### Budget menus
- More views and Manage budget use compact disclosures and distinct accessible line icons. Current views have a check mark; management actions are grouped, with deletion separated from everyday tools. The totals remain above both menus.

### Calmer Smart Forms controls
- Formatted notes use a compact, icon-led formatting strip and clearly labelled editing preview. In Design, optional logic lives under Field settings → Conditional behaviour with a worked example and a plain-language rule preview. Use mode and existing answers and saved rules are unchanged.

### Budget entry controls
- Compact entry lines put the payee and amount first. The ellipsis opens timing and named actions; “Move” means a different category, while the up/down arrows reorder entries within their current category. The trash icon stays. The old reminder glyph was removed from entry rows; adding a reminder is still available in Payments.
- Whole categories can be reordered under Manage budget without repeated arrow buttons below each category. No change to existing entry dates or amounts is triggered by opening an entry menu.

### Payday forecast reconciliation
- A per-month opening-balance choice distinguishes money recorded before payday income from a balance that already includes it. Opening-day income still appears in planned totals, but is not added a second time when marked included.
- Known linked recurring copies can use an available payment day in the neighbouring month without rewriting either budget. Saved dates and explicitly cleared days take priority. Forecast warnings name the budget month and allow day entry for that exact bill. The date check shows scheduled expenses already deducted.

### Quick Notes capture
The copper cover bookmark opens the existing capture screen. Plain notes use the existing Notes & Ideas collection (labelled Quick Notes; no migration). To-Do, Shopping List and Set a reminder preview explicit shopping items, tasks, or timed reminders using local rules. Shopping reuses a local To-Do list; reminders are local Calendar entries with an at-time alert while Unbound is open. Original captures remain linked to the resulting records. No external services or new dependencies.

Shopping List is a permanent tool under Forms → Home and Today’s day view. Quick Capture opens the same checklist after saving. The view combines existing local Shopping and Shopping List items without moving/deleting saved entries or writing to Google Tasks; edits, quantities and checked/archived state use existing notebook persistence.

Shopping List now prioritises a compact unchecked-items view on phones, with Add items, List options and Bought disclosures. Optional aisle grouping and copyable remaining items reuse the same persistent notebook records and work without a paid service.

Shopping capture can split dictated commands, punctuation and familiar produce names into checkable items using local text rules. The Shopping List preview stays editable, and existing entries can be split explicitly without rewriting the notebook automatically.

Quick Capture keeps Quick Notes (copper), Shopping List (ochre), and To-Do (green) in a thumb-reachable bottom row while the editor or review scrolls separately. Choosing a list replaces the editor with an editable review on the same screen; Edit capture takes you back without losing the original. Reminder and View Quick Notes remain available as secondary actions.

The single Shopping List link can follow Today or be placed on a chosen calendar date. It opens the same notebook-only items from the day, week, month or Forms view. The add panel has Type, Dictate and device handwriting controls. Voice tick-off starts on tap in a speech-capable browser, uses final recognition and only ticks unambiguous item names in the notebook list, with Undo. Optional saved branch layouts order suggested grocery sections by shopper-entered aisle numbers; there is no live retailer lookup.

Quick Capture keeps all speech segments from one run, reconnects if the browser ends early, and offers an in-place Retry with the draft intact if the recognizer stops responding. Shopping review can split an unpunctuated run of familiar grocery names, preserve familiar multiword entries and quantities, or use spoken “next item” as an explicit separator.

### Shopping List voice session
- Moved Voice tick-off to a lower-right thumb control on phones. One tap listens across commands (including multiple groceries in one utterance); it ends on “stop listening”, another tap, an empty pending list, a minute of inactivity, or when leaving the list or hiding the page. Only final, unambiguous pending-item matches are ticked, with undo for the last successful batch.

- Voice-ticked groceries stay checked and crossed out in their original checklist order and aisle, including after reopening. Clear bought still archives them with Undo; the remaining-item total and copy action exclude them.
