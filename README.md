# DDA Faculty Scheduler

A lightweight weekly faculty and batch scheduling tool built with plain HTML, CSS, JavaScript and the Firebase JavaScript SDK. It is hosted as a static site on GitHub Pages, with Firebase Realtime Database for shared schedule data and Firebase Authentication for administrator sign-in.

## Start using it

1. Download and extract `dda-faculty-scheduler.zip`.
2. Start a local HTTP server in the extracted folder (see below), then open `http://localhost:8000` in Chrome or Edge.
3. Open **Manage** and add subjects first.
4. Add faculty and select the subjects each person can teach. Set any unavailable weekday/hour periods if needed. All hours are available by default.
5. Add batches. Each batch requires exactly two one-hour class slots per working day.
6. Return to **Timetable** and select a weekday. Use **Normal / Compact** to adjust timetable density.
7. Drag a faculty tile onto an empty batch/time slot, or click the slot to assign manually. Choose a subject and save.
8. Click a filled slot to replace its teacher or subject, or remove the class.

## Schedule rules

- Repeating weekly schedule: Monday to Saturday.
- Operating hours: 11:00 AM to 10:00 PM.
- Eleven one-hour slots each working day.
- Each batch is limited to two class slots per day.
- A batch can only have one class in a given hour.
- A faculty member cannot be assigned to two separate sessions at the same time.
- A faculty member can only teach subjects selected in their profile.
- Availability is configured per faculty member, weekday and hour.
- A shared/merged class is one session linked to multiple batches. The batches must share the same weekday, hour and subject.
- Adjacent participating batch rows are displayed as one spanning card. Non-adjacent participating rows are displayed as separate cards for the same shared session.
- Faculty colours are derived from faculty IDs so they remain stable when the faculty list is reordered. The faculty colour key appears below the faculty list.
- When merging already assigned classes with the same subject but different teachers, the app asks you to confirm one teacher for the shared class.
- A shared class can be split again. The current teacher remains on the first batch; the other batch slots become unassigned so another teacher can be chosen.

## Data safety

- Firebase Realtime Database at `scheduler/state` is the shared schedule source. The app also keeps a browser `localStorage` cache where browser storage is available.
- Visitors can view the schedule without signing in. Only the configured administrator UIDs can edit; Firebase database rules must enforce the same access policy.
- `firebase/database.rules.example.json` contains a least-privilege example for the `scheduler/state` path: public read, writes restricted to the configured admin UIDs. It is a reference only; it has not been deployed to the Firebase project. Merge it carefully with existing rules rather than replacing unrelated project rules.
- Schedule edits are serialized in the browser and committed with a Firebase Realtime Database compare-and-set transaction. Each queued edit keeps the snapshot baseline from when it was enqueued; consecutive local edits can build on earlier queued edits, while an unrelated remote update causes a stale write to be rejected and the latest valid snapshot to load. This is conflict protection, not collaborative field-level merging or server-backed undo/redo.
- Use **Export backup** regularly. The JSON backup contains faculty, batches, subjects, availability and sessions.
- Import validates the backup before replacing the current schedule. If current data exists, the app downloads a pre-import backup first.
- The app can open and migrate the earlier version-1 backup format to the current format.
- If faculty is removed or becomes unavailable for an assigned slot, the class slot is kept and the teacher becomes unassigned. Removing a subject keeps affected class slots but clears their subject and teacher. This avoids silently deleting scheduled teaching requirements.
- Deleting a batch removes only that batch from shared sessions; the other batches remain scheduled.

## Important limitations

- The timetable currently retains weekday-specific records and availability. The approved common Monday–Saturday schedule model has not been migrated or activated. Do not assume weekday schedules are already identical.
- Concurrent administrator edits are protected by whole-snapshot compare-and-set. If two admins edit from the same baseline, one write can succeed and the stale write is rejected; the losing admin must reload/reapply their change. This behaviour still needs controlled Firebase multi-admin integration testing.
- Browser site-data cleanup can remove the local cache. Keep JSON backups in a safe location.
- The UI improvements on the feature branch must be verified in a browser before being treated as production-ready.

### If browser storage is blocked for a local HTML file

The app displays a persistent warning if the browser refuses local storage. On Windows, open PowerShell in the extracted folder and run:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000` in Chrome or Edge. This is only a local static-file server; it does not add a backend or send the schedule online. Keep the PowerShell window open while using the app.


## Source architecture (modularization branch)

The browser entry point remains `index.html`, but the first extraction pass moves shared responsibilities into native ES modules:

- `js/config.js`: Firebase project configuration and administrator UID allow-list.
- `js/services/firebase.js`: Firebase app, Authentication and Realtime Database initialization.
- `js/services/schedule-storage.js`: local snapshot and Firebase persistence adapters.
- `js/core/constants.js` and `js/core/utils.js`: shared constants and pure utility functions.
- `js/core/validation.js`: state creation, backup normalization and schedule validation.
- `js/domain/schedule.js`: schedule lookups, availability, eligibility, collision queries and stable faculty palette logic.
- `js/features/copy-planner.js`: pure copy preview and conflict classification for the approved fill/keep/skip workflow.
- `js/ui/feedback.js`: modal lifecycle and notification controller.
- `css/app.css`: application stylesheet.

The existing timetable workflows remain in the entry-point orchestrator for this first migration pass. This is intentional: the module boundary is being introduced without changing the state schema, schedule rules or UI behaviour in the same change. Further extraction of view rendering and feature controllers should be done as separately testable slices.

### Development checks

Node.js 20 or newer is recommended. Run:

```bash
npm test
npm run check
```

The Node test suite covers schedule-domain helpers, copy-planner conflicts and duplicate handling, backup normalization/validation, storage compare-and-set semantics, save-queue baselines, timetable rendering and cloud-status resolution. The copy operation uses a Firebase Realtime Database transaction to compare the reviewed source state before writing, so a newer shared schedule aborts the copy instead of being overwritten. Other legacy save workflows still use the existing full-state write path and do not yet have multi-admin transaction protection. Browser interaction and Firebase integration still require a browser test run with a test Firebase project or a controlled mock; passing unit tests do not establish cloud write safety.

Run the app through an HTTP server (not `file://`):

```bash
python -m http.server 8000
```
