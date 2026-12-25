import { esc as defaultEscape } from "../core/utils.js";
import { buildBatchDaySummary } from "../domain/schedule-metrics.js";

function subjectWatermark(subjectName) {
  if (typeof subjectName !== "string" || !subjectName.trim()) return "";
  const name = subjectName.toLowerCase();
  if (name.includes("python")) {
    return '<span class="subject-watermark subject-watermark-python" aria-hidden="true"><img src="./assets/python-logo-only.svg" alt="" loading="lazy" decoding="async"></span>';
  }

  let type = "general";
  let icon = '<path d="M8 11a3 3 0 0 1 3-3h11v29H11a3 3 0 0 0-3 3V11Zm32 0a3 3 0 0 0-3-3H26v29h11a3 3 0 0 1 3 3V11Z"/><path d="M13 14h5m-5 6h5m12-6h5m-5 6h5"/>';

  if (/\bsql\b|database/.test(name)) {
    type = "database";
    icon = '<ellipse cx="24" cy="11" rx="14" ry="5"/><path d="M10 11v25c0 3 6 6 14 6s14-3 14-6V11M10 20c0 3 6 5 14 5s14-2 14-5m-28 9c0 3 6 5 14 5s14-2 14-5"/>';
  } else if (/\bexcel\b|spreadsheet/.test(name)) {
    type = "spreadsheet";
    icon = '<rect x="7" y="7" width="34" height="34" rx="3"/><path d="M19 7v34M7 18h34M7 29h34M29 18v23"/>';
  } else if (/power\s*bi|tableau|analytics|chart|report/.test(name)) {
    type = "chart";
    icon = '<path d="M8 40h33M12 36V23h7v13m5 0V12h7v24m5 0V19h7v17"/>';
  } else if (/\bgit\b|github|version control/.test(name)) {
    type = "git";
    icon = '<path d="M16 9v24m0-14c0-5 5-8 12-8m-12 8c0 6 5 9 12 9"/><circle cx="16" cy="8" r="4"/><circle cx="32" cy="10" r="4"/><circle cx="32" cy="36" r="4"/>';
  } else if (/\bai\b|artificial intelligence/.test(name)) {
    type = "ai";
    icon = '<path d="m24 5 3.5 11.5L39 20l-11.5 3.5L24 35l-3.5-11.5L9 20l11.5-3.5L24 5Zm13 25 1.5 4.5L43 36l-4.5 1.5L37 42l-1.5-4.5L31 36l4.5-1.5L37 30ZM11 30l1.5 4.5L17 36l-4.5 1.5L11 42l-1.5-4.5L5 36l4.5-1.5L11 30Z"/>';
  }

  return `<span class="subject-watermark subject-watermark-${type}" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false">${icon}</svg></span>`;
}

/**
 * Build timetable markup without touching the DOM. Event wiring remains in the app
 * shell so rendering can be tested independently of browser/Firebase dependencies.
 */
export function renderTimetableMarkup({
  state, day, times, selectedCells = [], compactMode = false, mergeMode = false,
  canEdit = () => false, sessionFor, faculty, subject,
  facultyPalette, escape = defaultEscape
}) {
  if (!state.batches.length) {
    return '<div class="empty-state"><strong>No batches added</strong>Add your first batch from the Manage section.</div>';
  }

  const batchIndex = new Map(state.batches.map((batch, index) => [batch.id, index]));
  const skip = new Set();
  const sharedByStart = new Map();

  for (let time = 0; time < times.length; time++) {
    state.sessions
      .filter(session => session.day === day && session.time === time && session.batchIds.length > 1)
      .forEach(session => {
        const indexes = session.batchIds
          .map(id => batchIndex.get(id))
          .filter(Number.isInteger)
          .sort((a, b) => a - b);
        if (indexes.length < 2) return;
        if (indexes.every((value, index) => index === 0 || value === indexes[index - 1] + 1)) {
          sharedByStart.set(`${indexes[0]}:${time}`, { session, rowSpan: indexes.length });
          indexes.slice(1).forEach(index => skip.add(`${index}:${time}`));
        }
      });
  }

  let html = `<table class="timetable ${compactMode ? 'compact' : ''}"><caption class="sr-only">${escape(day)} weekly timetable</caption><thead><tr><th scope="col">Batch</th>${times.map(time => `<th scope="col">${escape(time.label)}</th>`).join('')}</tr></thead><tbody>`;
  state.batches.forEach((batch, rowIndex) => {
    const metrics = buildBatchDaySummary(state, batch.id, day);
    const issueParts = [];
    if (metrics.incompletePlacements) {
      issueParts.push(`${metrics.incompletePlacements} incomplete ${metrics.incompletePlacements === 1 ? 'placement' : 'placements'}`);
    }
    if (metrics.emptyRequiredPlacements) {
      issueParts.push(`${metrics.emptyRequiredPlacements} empty ${metrics.emptyRequiredPlacements === 1 ? 'required placement' : 'required placements'}`);
    }
    const issueLabel = issueParts.join(' · ');
    const batchLabel = `${batch.name}: ${metrics.completePlacements} of 2 placements complete${issueLabel ? `. ${issueLabel}.` : ''}`;
    html += `<tr><th scope="row" class="batch-name" aria-label="${escape(batchLabel)}">${escape(batch.name)}<span class="batch-meta"><span>${metrics.completePlacements}/2</span>${issueLabel ? `<span class="batch-issue" title="${escape(issueLabel)}" aria-hidden="true">!</span>` : ''}</span></th>`;
    times.forEach((slot, time) => {
      if (skip.has(`${rowIndex}:${time}`)) return;
      const shared = sharedByStart.get(`${rowIndex}:${time}`);
      const session = shared?.session || sessionFor(batch.id, day, time);
      const rowSpan = shared?.rowSpan || 1;
      const selected = selectedCells.some(cell => cell.batchId === batch.id && cell.time === time);

      if (session) {
        const teacher = faculty(session.facultyId);
        const course = subject(session.subjectId);
        const palette = facultyPalette(teacher);
        const incomplete = !session.facultyId || !session.subjectId;
        const merged = session.batchIds.length > 1;
        const participantNames = session.batchIds.map(id => state.batches.find(item => item.id === id)?.name || 'Removed batch');
        const sharedLabel = participantNames.join(' + ');
        // Shared sessions retain the assigned faculty's identity colour.
        const background = incomplete ? '#f0f1f5' : palette[0];
        const ink = incomplete ? '#646a7a' : palette[1];
        const teacherName = teacher?.name || 'Unassigned';
        const subjectName = course?.name || 'Choose subject';
        const watermark = subjectWatermark(course?.name);
        const accessibleLabel = `${batch.name}, ${slot.label}: ${teacherName}, ${subjectName}${merged ? `, shared across ${sharedLabel}` : ''}`;
        html += `<td ${rowSpan > 1 ? `rowspan="${rowSpan}"` : ''}><div class="slot assigned ${merged ? 'shared-session' : ''} ${selected ? 'selected' : ''}" data-bid="${escape(batch.id)}" data-time="${time}" data-sid="${escape(session.id)}" style="--slot-bg:${background};--slot-ink:${ink}" title="Click to edit or replace" role="button" tabindex="0" aria-label="${escape(accessibleLabel)}">
          ${watermark}
          <span class="teacher">${escape(teacherName)}</span><span class="subject">${escape(subjectName)}</span>
          ${!session.facultyId ? '<span class="slot-missing">Faculty not assigned</span>' : ''}
          ${!session.subjectId ? '<span class="slot-missing">Subject not selected</span>' : ''}
          ${merged ? `<span class="merged">Shared class · ${session.batchIds.length} batches</span><span class="shared-participants">${escape(sharedLabel)}</span>` : ''}
          ${canEdit() ? `<details class="slot-actions"><summary title="More class actions" aria-label="More actions for ${escape(batch.name)} at ${escape(slot.label)}"><span aria-hidden="true">⋯</span></summary><div class="slot-actions-menu"><button type="button" class="remove" data-remove="${escape(session.id)}">Remove class</button></div></details>` : ''}</div></td>`;
      } else {
        const actionLabel = canEdit() ? `Add class to ${batch.name} at ${slot.label}` : `Empty time slot: ${batch.name} at ${slot.label}`;
        html += `<td><button type="button" class="slot empty ${selected ? 'drag-over' : ''}" data-bid="${escape(batch.id)}" data-time="${time}" title="${escape(actionLabel)}" aria-label="${escape(actionLabel)}"><span class="slot-add-affordance" aria-hidden="true">${mergeMode ? 'Select' : '+'}</span></button></td>`;
      }
    });
    html += '</tr>';
  });

  return html + '</tbody></table>';
}
