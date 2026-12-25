# Validation notes

The revised application was checked with JavaScript syntax validation and automated headless Chromium interaction tests.

Scenarios exercised:

- Empty startup and demo-data rendering.
- Add subject, faculty and batch from a blank setup.
- Drag-and-drop assignment.
- Per-batch two-class-per-day limit.
- Faculty double-booking prevention.
- Faculty replacement.
- Safe faculty/subject deletion that preserves affected class slots as unassigned.
- Availability edits that unassign affected sessions without deleting them.
- Merge empty batch slots into one shared session.
- Merge existing same-subject classes taught by different teachers and choose one teacher.
- Split a shared class back into separate batch slots.
- Invalid backup rejection without replacing saved data.
- Valid backup restore and pre-import backup download.
- JSON backup export.
- Version-1 data migration to the current data format.
- Mobile page-width and contained timetable horizontal scrolling.

Result: all listed interaction tests passed with no JavaScript, page, or console errors.

Note: the test environment blocked direct browser navigation to local files and loopback URLs. UI and application logic were tested in Chromium using an in-memory storage shim; native browser `localStorage` persistence for a user's own `file://` setup was not independently verified in this environment. The app detects storage failures and displays a persistent warning. The README includes a local static-server fallback.

This is a well-tested first local version, not a guarantee of zero defects or a multi-user cloud deployment. Keep backups before operational use.


## Scheduler UX regression checks (feature branch)

The following checks are required for the timetable UI changes in this branch. They are not marked as passed until run against the deployed build:

- [ ] Time headers remain visible while vertically scrolling the timetable container.
- [ ] Batch names remain visible while horizontally scrolling; the top-left header remains above both sticky layers.
- [ ] No transparent sticky cells or z-index overlap at desktop and narrow viewport widths.
- [ ] Normal and Compact modes both preserve readable labels, merge indicators and remove controls.
- [ ] Compact mode preference survives a reload on the same browser.
- [ ] Adjacent shared batches render as one spanning card and do not leave duplicate cells.
- [ ] Non-adjacent shared batches render separate cards with the same session identity and shared label.
- [ ] Editing or removing any visual representation of a shared session updates the one underlying session.
- [ ] Faculty colours remain unchanged after faculty reorder, insertion or deletion.
- [ ] Faculty colour legend matches faculty cards and assigned timetable cells.
- [ ] Empty slots show an add affordance for admins and remain view-only for visitors.

## Data-model migration gate

The approved common Monday–Saturday schedule is not activated by this UI branch. Existing Firebase records remain weekday-specific until a non-destructive reconciliation can be previewed and verified. Before removing weekday navigation, test a migration preview against a real exported backup that includes:
- Different sessions in the same time slot on different weekdays.
- More than two distinct sessions for a batch when weekday records are combined.
- Different faculty availability by weekday.
- Merged sessions involving adjacent and non-adjacent batches.
- Duplicate sessions repeated across multiple weekdays.

Do not apply a migration that drops, silently replaces or arbitrarily chooses between conflicting records.


## Modularization branch checks

Implemented on `feature/modular-architecture-refactor`:

- [x] Extract Firebase initialization and admin configuration.
- [x] Extract shared constants, utility functions and state validation.
- [x] Extract schedule-domain lookup and eligibility helpers.
- [x] Extract modal and notification lifecycle controller.
- [x] Extract copy preview/conflict planner.
- [x] Move CSS into `css/app.css`.
- [x] Add Node unit tests for schedule-domain and copy-planner behaviour.
- [x] Add GitHub Actions workflow for `npm test` and `npm run check`.
- [x] Copy operation revalidates against current state and uses a Firebase transaction compare-and-set before writing.

Still required before production/merge:

- [x] Confirm GitHub Actions `npm test` and `npm run check` for the latest source commits.
- [ ] Browser smoke test on desktop and mobile.
- [ ] Verify Firebase admin and view-only rules with a test account.
- [ ] Exercise copy success, duplicate skip, conflict skip, stale preview and Firebase permission failure against a controlled test database.
- [ ] Run the existing full Chromium interaction regression suite against this branch.
- [x] Route class assignment, removal, merge/split, entity changes, backup import, demo load, reset and copy operations through the serialized compare-and-set save path.
- [x] Capture the compare-and-set baseline when each local save is enqueued so a remote listener update cannot silently rebase a stale local edit.
- [x] Reject malformed backup availability containers, invalid subject/batch references, faculty collisions, unavailable assignments and daily class-limit violations.

No production Firebase data was modified by these source changes.


## Centralized cloud status regression checks

Implemented on `feature/modular-architecture-refactor`:

- [x] Added a pure resolver for independent authentication, database and write-operation state.
- [x] Authentication and database callbacks update only their own state groups.
- [x] Centralized visible cloud-status rendering through `renderCloudStatus()`.
- [x] Database read errors and invalid shared data are distinct from write failures.
- [x] Successful database snapshots clear database errors; successful writes clear write errors.
- [x] Added 14 unit scenarios for callback ordering, session restoration, sign-out, unauthorized users, database errors/recovery, write outcomes and empty/invalid initial data.

Verification status for this change:
- [ ] Full repository `npm test` run against the branch.
- [ ] Full repository `npm run check` run against the branch.
- [ ] Controlled Firebase browser integration (authentication, refresh, sign-out, read recovery and schedule write).
- [ ] Production deployment (not authorized and not performed).

The cloud-status resolver's focused test file was run in an isolated Node test harness during implementation. Browser integration against a controlled Firebase project was not available in this environment and must not be considered passed.


## Additional reliability regression coverage

- [x] Save queue baseline is captured at enqueue time; consecutive local saves can build on the previous queued snapshot.
- [x] Backup validation rejects malformed availability and non-string references instead of silently dropping those values.
- [x] Backup validation rejects faculty double-booking, unavailable assignments and more than two classes per batch/day.
- [x] Copy planner tests cover destination occupancy, weekday-specific availability, daily limits, faculty collisions, subject eligibility, duplicate detection and preservation of unrelated valid candidates.

Latest verified automated run: GitHub Actions run #63 passed both npm test and npm run check, including the security-rules regression tests.

Remaining external verification is still required: the workflow does not exercise a real Firebase project, Firebase security rules, or a real browser session. No production Firebase data or GitHub Pages deployment has been changed by this work.

- [x] Add a Realtime Database rules example with public read and admin-UID-only writes for `scheduler/state`.
- [x] Add a regression test that parses the rules example and checks its configured admin UID allowlist.


## Phases 5–7 — metrics, responsive refinement, and management/settings UI

Implemented on `feature/modular-architecture-refactor`:

- [x] Add pure placement metrics separating session records, complete batch placements, incomplete placements, and empty required placements.
- [x] Count a shared session once per participating batch placement while retaining one planned session record.
- [x] Treat incomplete occupied placements separately from empty required placements.
- [x] Keep conflict prevention in the existing assignment/backup validation paths; the summary does not introduce a second conflict engine.
- [x] Align batch-row labels with complete, incomplete, and empty placement counts.
- [x] Refine responsive summary, faculty rail, grid scrolling, manage lists, settings cards, forms and dialogs.
- [x] Preserve sticky time and batch headers with explicit stacking order.
- [x] Add keyboard focus containment to modal dialogs and preserve focus restoration.
- [x] Restrict Settings navigation and privileged settings actions to admins without exposing them while Firebase access is pending.

Automated coverage added for empty days, incomplete/missing references, merged placement counting and session-vs-placement totals.

Browser acceptance still required before marking Phases 5–7 complete:
- [ ] Reconcile all four summary metrics against the visible grid on a day with complete, incomplete, merged and empty placements.
- [ ] Confirm a conflict attempt is rejected by the existing validation and no metric double-counts it.
- [ ] Test simultaneous vertical and horizontal timetable scrolling at desktop, tablet and mobile widths.
- [ ] Confirm time headers, batch names and top-left corner remain readable and correctly layered while scrolling.
- [ ] Test normal and compact density at all target widths.
- [ ] Confirm viewer accounts cannot see or activate Manage, Import, Demo or Reset controls.
- [ ] Test faculty/batch/subject create, edit and remove flows.
- [ ] Test faculty availability editor across all six weekdays.
- [ ] Test backup export, invalid import rejection, valid import and pre-import backup.
- [ ] Test demo/reset confirmation flows without performing destructive actions against production data.
- [ ] Verify keyboard focus stays inside dialogs, Escape closes, and focus returns to the invoking control.
- [ ] Verify reduced-motion preference and touch affordances.

No Firebase schema, authentication, scheduling rules, backup format, copy semantics or production deployment changes are part of these phases.
