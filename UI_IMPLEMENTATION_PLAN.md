# DDA Faculty Scheduler — UI Implementation Plan

> Status: Design-to-code preparation complete; UI implementation not started.
> Repository: ritik-3/dda-faculty-scheduler
> Target branch: feature/modular-architecture-refactor
> Inspected baseline: 46ff4b7a54525346b0216f339e2388d8c14451b6
> Date: 2026-12-25

## 1. Decision

The existing modular branch is a suitable base for the approved timetable-first redesign. Proceed incrementally using the existing HTML/CSS/vanilla-JS architecture. Do not rebuild the application, introduce a framework, or combine visual work with scheduling/Firebase changes.

This is a preparation document. No application source, Firebase data, database rules, or deployment has been changed.

## 2. Baseline inspected

Inspected at the baseline commit:
- index.html (921 lines): application shell, state/orchestration, all current timetable workflows and event wiring.
- css/app.css: current design tokens, header/navigation, faculty rail, grid, sticky rules, dialogs and responsive styles.
- js/ui/timetable-renderer.js: pure timetable markup renderer.
- js/ui/feedback.js: modal lifecycle, focus restoration and notifications.
- js/domain/schedule.js: lookups, availability, eligibility, collisions, logical session identity and faculty palette.
- js/features/copy-planner.js: copy preview/conflict planner.
- js/services/schedule-storage.js: local snapshot helpers and Firebase compare-and-set transaction adapter.
- js/core/cloud-status.js: centralized auth/database/write status resolver.
- js/core/validation.js and js/core/constants.js: validation, normalization, calendar and palette constants.
- README.md, TESTING.md, package.json, GitHub Actions workflow, and focused renderer/domain/storage tests.

CI baseline: GitHub Actions run #73 for commit 46ff4b7a54525346b0216f339e2388d8c14451b6 completed successfully. Workflow executes npm test and npm run check. This does not prove browser layout, accessibility, real Firebase integration, concurrent-admin behaviour, or production readiness.

## 3. Critical data-model gate

The design spec describes a common weekly timetable as the intended model. The inspected branch currently retains weekday-specific session records and weekday-specific availability. README.md explicitly says common-schedule reconciliation has not been migrated or activated.

Therefore, for this UI phase:
- Keep Monday–Saturday day selection.
- Preserve weekday-specific session and availability behaviour.
- Do not reconcile, migrate, hide, or unify weekday records.
- Do not auto-copy schedules or change availability semantics.
- Treat common-week activation as a separate, preview-first migration project requiring a real backup and conflict report.

## 4. Design-to-code map

| Design area | Existing code/hooks | Boundary |
|---|---|---|
| App header, sync, admin | index.html: #cloudStatus, #adminAuthBtn, renderCloudStatus(), updateAccessUI() | Restyle only; keep auth and cloud-state logic. |
| Navigation | #view-timetable, #view-manage, #view-settings, switchView() | Preserve three views and admin permission checks. |
| Day selector | #dayPills, renderDays(), selectedDay | Keep six days and current data semantics. |
| Summary | #summary, getDayCounts(), renderSummary() | Redefine metrics with pure helpers/tests before changing numbers. |
| Faculty rail/legend | #facultyTiles, #facultyLegend, renderFacultyTiles() | Compact rows; retain deterministic palette; correct misleading status wording. |
| Toolbar | #normalModeBtn, #compactModeBtn, #mergeModeBtn, #copyDaysBtn | Preserve current controls and state. |
| Grid | #tableHost, renderTimetable(), renderTimetableMarkup() | Markup changes require event-contract and test updates together. |
| Empty slots | .slot.empty, data-bid, data-time | Add keyboard/touch semantics without bypassing existing assignment path. |
| Assigned cards | .slot.assigned, data-sid, data-bid, data-time, data-remove | Preserve selectors and one underlying session identity. |
| Shared sessions | batchIds, rowspan, data-sid, finishMerge(), unmergeSession() | Preserve adjacent/non-adjacent representation and shared-session actions. |
| Assignment dialog | openAssign(), assignFaculty(), openAssignmentForm() | Restyle only; keep validation and batch/day/time context. |
| Copy workflow | openCopyScheduleModal(), buildCopyPreview(), executeScheduleCopy() | Preserve preview-first, fill-empty-only, no-overwrite, independent availability and conflict-skip rules. |
| Manage/settings | renderManage(), openEntityForm(), deleteEntity(), downloadBackup(), importBackup() | Visual consistency only; preserve safe CRUD and backup/restore. |
| Feedback | js/ui/feedback.js, #modalBackdrop, #notice | Preserve focus restoration, Escape close, dialog semantics and truthful status. |

## 5. Findings that affect implementation

### 5.1 Renderer and event contract
The renderer emits 11 time columns, batch rows, escaped labels, adjacent merged sessions as one rowspan cell, and non-adjacent merged sessions as separate cells sharing the same data-sid. Empty slots currently render as div.slot.empty with a permanent plus glyph (or “Select” in merge mode). Merged cards currently use a shared yellow treatment that overrides faculty identity colour. Incomplete sessions use generic “Unassigned” / “Choose subject” text.

The app shell attaches dragover, dragleave, drop and click listeners to .slot. Click handling checks event.target.closest('.remove') and reads data-bid, data-time and optional data-sid. Remove controls use [data-remove]. Faculty drag uses .faculty-tile[draggable="true"] and dataTransfer. Preserve these contracts or update event wiring and tests atomically. Prefer semantic empty-slot buttons, but never nest interactive controls or bypass existing validation.

### 5.2 Metrics are currently not design-compliant
getDayCounts(day) counts all session placements, including incomplete ones. renderSummary() reports session records, incomplete session records, and remaining slots based on raw occupied placements.

The design requires:
- Required placements = active batches × 2.
- Complete placements = valid, fully assigned batch placements.
- Incomplete placements = occupied placements missing faculty or subject.
- Empty required placements = remaining daily requirements per batch.
- Merged sessions count once per participating batch for completion, but remain one session in session totals.
- Conflicts must come only from existing validation; do not invent a second conflict engine.

Define and unit-test how incomplete occupied slots affect remaining placements before displaying a percentage. Do not show an ambiguous percentage or a faculty capacity denominator.

### 5.3 Faculty status is currently misleading
renderFacultyTiles() computes free = 11 - unavailableCount - assignedCount and calls these “free slots”. This does not evaluate a specific target slot, subject eligibility or all constraints. Keep actual assignment counts if labelled precisely; remove the implied availability/capacity claim. Show Available/Busy/Unavailable/Not eligible/Unknown only in a concrete context where the relevant checks have run.

### 5.4 Stable faculty identity colours already exist
js/domain/schedule.js hashes the faculty ID into COLORS. This is stable across faculty reorder and insertion/deletion, subject to palette collisions when the list grows. Do not replace this with list-index colours or add a database colour field in the visual pass. Improve the legend and test stability/collision behaviour.

### 5.5 Sticky CSS exists, but is unverified
css/app.css already attempts sticky thead, sticky top-left header, sticky batch cells and independent grid scrolling. Do not blindly duplicate these rules. Verify actual simultaneous horizontal/vertical scrolling, opaque backgrounds, stacking contexts and z-index in browsers before modifying.

### 5.6 Undo/redo is a functional dependency
No durable cloud-backed history module/data model exists in the inspected tree. Failed-save recovery is not user-facing undo history. Do not expose functional-looking Undo/Redo controls or build a local-only stack. A separate design must define revision/history representation, atomicity across two admins, safe inverse/reapply behaviour, retention and merged-session semantics before implementation. No schema change is authorized here.

## 6. Implementation phases

Each phase should be a focused commit or small commit series. Keep the app runnable after every phase.

### Phase 0 — Preparation
- [x] Inspect feature branch and source tree.
- [x] Read approved design specification.
- [x] Map components to source modules and DOM hooks.
- [x] Identify code/design mismatches and data-model gates.
- [x] Define regression and browser verification requirements.
- [ ] Add the approved design.md source document to this branch.
- [ ] Commit this plan and design.md; rerun CI on docs-only commit.

### Phase 1 — Visual foundation and shell
Normalize CSS tokens to the approved DDA violet/yellow and neutral system. Refine header, navigation, page heading and panel spacing. Preserve the three views, permissions, admin auth and cloud status. Use restrained borders, shadows and motion; respect prefers-reduced-motion.
Expected files: css/app.css; minimal index.html structure/class changes only if necessary.
Verify: npm test, npm run check, admin/viewer header states, no auth/Firebase/schema changes.

### Phase 2 — Timetable context and faculty panel
Improve day selector and compact summary layout. Compact faculty rows while keeping names and subject expertise readable. Retain deterministic facultyPalette(). Remove misleading “free slots” wording. Do not imply slot availability without a selected-slot check.
Expected files: index.html renderDays(), renderSummary(), renderFacultyTiles(); css/app.css.
Tests: pure view-model/metric tests where practical; faculty palette stability under reorder/insert/delete.

### Phase 3 — Grid and slot states
Quiet empty cells; reveal add affordance on hover/focus and keep it discoverable on touch. Add keyboard activation and accessible names. Improve assigned/incomplete card hierarchy and explicit missing-field labels. Preserve normal/compact mode and selected state. Keep data-bid, data-time, data-sid and data-remove contracts or update handlers/tests in the same change.
Expected files: js/ui/timetable-renderer.js, tests/timetable-renderer.test.mjs, css/app.css, index.html event wiring only if needed.
Tests: admin/viewer, keyboard semantics, empty/incomplete/complete, escaping, compact; browser click, drag/drop, edit and remove.

### Phase 4 — Shared-session visuals
Adjacent participants remain one continuous spanning card. Non-adjacent participants remain separate but clearly share one identity/label. Explain all participants in details and warn when actions affect every participant. Preserve faculty identity and do not add distracting connector lines.
Expected files: renderer, focused index.html dialog copy, CSS and renderer tests.
Tests: same session ID across representations; edit/remove/split from each representation acts on one underlying session.

### Phase 5 — Metrics and conflict communication
Create a pure metric helper and tests before changing visible numbers. Separate session totals from batch-placement totals. Count only fully assigned valid placements as complete; count merged placements per batch. Distinguish incomplete, empty and conflicts without double-counting. Do not display a percentage until denominator and incomplete treatment are documented.
Expected files: small pure helper under js/domain or js/ui, tests, index.html summary functions, renderer batch labels and CSS.
Tests: zero batches; 0/1/2 complete placements; incomplete records; merged placements; missing references; reconciliation between grid and summary.

### Phase 6 — Sticky and responsive/accessibility refinement
Verify existing sticky CSS before changing it. Correct stacking and scroll containment only where browser evidence requires. Test normal/compact at desktop, tablet and mobile. Ensure touch is not hover-dependent, keyboard focus is visible, dialog focus is restored, and reduced motion is respected.
Expected files: css/app.css, minimal markup if required, TESTING.md.
Tests: browser matrix with simultaneous horizontal and vertical scroll; no overlap, clipping or transparent sticky surfaces.

### Phase 7 — Manage and settings consistency
Apply consistent typography, spacing, forms, dialogs and empty states. Preserve availability editor weekday semantics, CRUD safety, backup validation/import/export, pre-import backup, demo and reset confirmation.
Expected files: index.html and css/app.css plus targeted regression tests.

### Separate dependency track — undo/redo
Before adding functional controls: design history/revision contract; choose bounded audit log/snapshots/reversible commands; define atomic writes across two admins; reject unsafe reversal after later changes; define retention/privacy; define merged-session and availability semantics; add persistence tests and controlled Firebase integration. No Firebase schema/path/security change is authorized by this plan.

## 7. Invariants that must not change
- Firebase project configuration, SDK, Authentication and admin UID allowlist.
- Database path scheduler/state, existing schema and weekday-specific records.
- Firebase security rules and public-read/admin-write policy.
- Compare-and-set save path and stale-write rejection.
- Local cache and JSON backup format/version.
- Faculty eligibility, weekday availability, batch collision, faculty collision and daily class-limit validation.
- Merged-session identity and merge/split domain behaviour.
- Copy workflow: preview first; fill empty destinations only; never overwrite; destination availability checked independently; skip conflicts but retain unrelated valid candidates.
- No production Firebase mutation and no GitHub Pages deployment during UI work.

Any requested change to an invariant requires separate explicit approval.

## 8. Regression and acceptance matrix

| Area | Automated tests | Browser/manual verification |
|---|---|---|
| Renderer | empty, assigned, incomplete, merged, escaping, view-only, compact | long labels and visual hierarchy |
| Empty slots | markup/accessibility assertions | mouse, keyboard, touch, admin/viewer |
| Assignment | existing domain tests | click, drag/drop, invalid feedback |
| Edit/remove | existing app workflow coverage | edit/remove and recovery behaviour |
| Merged sessions | adjacent/non-adjacent tests | edit/remove/split from each representation |
| Faculty panel | palette and view-model tests | legend consistency and contextual status |
| Summary | pure metric tests | reconcile metrics against real grid |
| Sticky grid | limited unit value | desktop/tablet/mobile simultaneous scroll |
| Copy | planner tests | preview, no-overwrite, conflict skip, save |
| Firebase/auth | storage helper tests only | real test-project auth, rules, reconnect, two admins |
| Backup/settings | validation tests | import/export and pre-import backup |
| Accessibility | renderer/static checks | keyboard, focus, screen reader labels, reduced motion |

For every phase: npm test and npm run check pass; changed interactions are actually browser-tested; normal/compact, merged/non-merged and incomplete states are checked; desktop and narrow viewports are checked; invariants are reviewed; TESTING.md records only tests actually performed.

## 9. Out of scope
- Common-week schedule migration/reconciliation.
- Search/filter features, historical week navigation, workload capacity rules or new dashboard.
- New conflict definitions.
- Firebase schema, security rules or authentication changes.
- Functional cloud undo/redo until dependency design is approved.
- Framework migration, backend, build system or production deployment.

## 10. Immediate next task
After this documentation commit passes CI, begin Phase 1 only:
1. Capture current UI at representative desktop/mobile sizes.
2. Record admin and viewer baseline behaviour.
3. Make a small token/header/navigation CSS change.
4. Run automated checks and browser-test affected areas.
5. Review diff to ensure no scheduling, persistence, auth or Firebase logic changed.

The timetable is the product. Every visual change must make schedule creation, validation, understanding or recovery clearer without weakening data and access protections.
