# DDA Faculty Scheduler

A small, standalone weekly faculty and batch scheduling tool. It uses plain HTML, CSS and JavaScript; no framework, server, database, login, API key or paid service is required.

## Start using it

1. Download and extract `dda-faculty-scheduler.zip`.
2. Open `dda-faculty-scheduler/index.html` in Chrome or Edge.
3. Open **Manage** and add subjects first.
4. Add faculty and select the subjects each person can teach. Set any unavailable weekday/hour periods if needed. All hours are available by default.
5. Add batches. Each batch requires exactly two one-hour class slots per working day.
6. Return to **Timetable** and select a weekday.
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
- When merging already assigned classes with the same subject but different teachers, the app asks you to confirm one teacher for the shared class.
- A shared class can be split again. The current teacher remains on the first batch; the other batch slots become unassigned so another teacher can be chosen.

## Data safety

- The app automatically saves to browser `localStorage` on the current device/browser.
- Use **Export backup** regularly. The JSON backup contains faculty, batches, subjects, availability and sessions.
- Import validates the backup before replacing the current schedule. If current data exists, the app downloads a pre-import backup first.
- The app can open and migrate the earlier version-1 backup format to the current format.
- If faculty is removed or becomes unavailable for an assigned slot, the class slot is kept and the teacher becomes unassigned. Removing a subject keeps affected class slots but clears their subject and teacher. This avoids silently deleting scheduled teaching requirements.
- Deleting a batch removes only that batch from shared sessions; the other batches remain scheduled.

## Important limitations

- Data does not automatically sync between computers, browsers or different users.
- Browser site-data cleanup can erase the schedule. Keep JSON backups in a safe location.
- For file-based use, keep the same browser and the same file location. Some managed browsers may restrict storage for local HTML files; in that case the app will show a save/read warning.
- This is a lightweight local tool, not a multi-user, cloud-hosted production system. Test it with sample data and keep backups before using it for operational scheduling.

### If browser storage is blocked for a local HTML file

The app displays a persistent warning if the browser refuses local storage. On Windows, open PowerShell in the extracted folder and run:

```powershell
py -m http.server 8000
```

Then open `http://localhost:8000` in Chrome or Edge. This is only a local static-file server; it does not add a backend or send the schedule online. Keep the PowerShell window open while using the app.
