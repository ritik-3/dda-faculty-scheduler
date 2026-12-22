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
