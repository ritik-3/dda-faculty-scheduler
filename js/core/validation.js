import { DAYS, TIMES, CURRENT_VERSION } from "./constants.js";

export function defaultState() { return { version: CURRENT_VERSION, faculty: [], batches: [], subjects: [], availability: {}, sessions: [] }; }

function formatSlot(index) { return TIMES[index]?.label || 'Unknown time'; }

// Validate and normalize both current backups and the previous v1 format.
export function validateAndNormalize(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {ok:false, errors:['Backup must contain a JSON object.']};
  if (![1, CURRENT_VERSION].includes(raw.version)) errors.push('Unsupported backup version.');
  for (const key of ['faculty','batches','subjects','sessions']) {
    if (!Array.isArray(raw[key])) errors.push(`Missing or invalid ${key} list.`);
  }
  if (errors.length) return {ok:false, errors};

  const clean = defaultState();
  const copyEntities = (list, type) => {
    const seenIds = new Set(), seenNames = new Set(), result = [];
    for (const item of list) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id.trim() || typeof item.name !== 'string' || !item.name.trim()) {
        errors.push(`Invalid ${type} record.`); continue;
      }
      const id = item.id.trim(), name = item.name.trim(), lower = name.toLocaleLowerCase();
      if (seenIds.has(id)) errors.push(`Duplicate ${type} ID: ${id}.`);
      if (seenNames.has(lower)) errors.push(`Duplicate ${type} name: ${name}.`);
      seenIds.add(id); seenNames.add(lower);
      let subjectIds = [];
      if (type === 'faculty') {
        if (item.subjectIds !== undefined && !Array.isArray(item.subjectIds)) errors.push(`Invalid subject list for faculty ${name}.`);
        const values = Array.isArray(item.subjectIds) ? item.subjectIds : [];
        if (values.some(value => typeof value !== 'string' || !value.trim())) errors.push(`Invalid subject reference for faculty ${name}.`);
        subjectIds = [...new Set(values.filter(value => typeof value === 'string' && value.trim()))];
      }
      result.push({id, name, ...(type === 'faculty' ? {subjectIds} : {})});
    }
    return result;
  };
  clean.faculty = copyEntities(raw.faculty, 'faculty');
  clean.batches = copyEntities(raw.batches, 'batch');
  clean.subjects = copyEntities(raw.subjects, 'subject');
  const facultyIds = new Set(clean.faculty.map(x=>x.id));
  const batchIds = new Set(clean.batches.map(x=>x.id));
  const subjectIds = new Set(clean.subjects.map(x=>x.id));
  for (const f of clean.faculty) {
    f.subjectIds = f.subjectIds.filter(id => {
      if (!subjectIds.has(id)) { errors.push(`Faculty ${f.name} refers to a missing subject.`); return false; }
      return true;
    });
  }

  if (raw.availability !== undefined && (!raw.availability || typeof raw.availability !== 'object' || Array.isArray(raw.availability))) {
    errors.push('Invalid faculty availability data.');
  }
  const rawAvailability = raw.availability && typeof raw.availability === 'object' && !Array.isArray(raw.availability) ? raw.availability : {};
  for (const f of clean.faculty) {
    const rawDays = rawAvailability[f.id];
    if (rawDays !== undefined && (!rawDays || typeof rawDays !== 'object' || Array.isArray(rawDays))) errors.push(`Invalid availability days for ${f.name}.`);
    const days = rawDays && typeof rawDays === 'object' && !Array.isArray(rawDays) ? rawDays : {};
    clean.availability[f.id] = {};
    for (const day of DAYS) {
      if (days[day] !== undefined && !Array.isArray(days[day])) errors.push(`Invalid availability values for ${f.name} on ${day}.`);
      const values = Array.isArray(days[day]) ? days[day] : [];
      const valid = [...new Set(values.filter(v => Number.isInteger(v) && v >= 0 && v < TIMES.length))];
      if (valid.length !== values.length) errors.push(`Invalid availability values for ${f.name} on ${day}.`);
      clean.availability[f.id][day] = valid;
    }
  }

  const sessionIds = new Set();
  for (const rawSession of raw.sessions) {
    if (!rawSession || typeof rawSession !== 'object') { errors.push('Invalid class session.'); continue; }
    const s = {
      id: typeof rawSession.id === 'string' ? rawSession.id.trim() : '',
      day: rawSession.day,
      time: rawSession.time,
      facultyId: rawSession.facultyId ?? null,
      subjectId: rawSession.subjectId ?? null,
      batchIds: Array.isArray(rawSession.batchIds) ? [...new Set(rawSession.batchIds.filter(v=>typeof v==='string' && v.trim()))] : []
    };
    if (rawSession.facultyId != null && (typeof rawSession.facultyId !== 'string' || !rawSession.facultyId.trim())) errors.push(`Invalid faculty reference in session ${s.id}.`);
    if (rawSession.subjectId != null && (typeof rawSession.subjectId !== 'string' || !rawSession.subjectId.trim())) errors.push(`Invalid subject reference in session ${s.id}.`);
    if (!Array.isArray(rawSession.batchIds) || rawSession.batchIds.some(value => typeof value !== 'string' || !value.trim())) errors.push(`Invalid batch references in session ${s.id}.`);
    if (!s.id || sessionIds.has(s.id)) errors.push('Missing or duplicate session ID.');
    sessionIds.add(s.id);
    if (!DAYS.includes(s.day)) errors.push(`Invalid day in session ${s.id}.`);
    if (!Number.isInteger(s.time) || s.time < 0 || s.time >= TIMES.length) errors.push(`Invalid time slot in session ${s.id}.`);
    if (s.facultyId !== null && !facultyIds.has(s.facultyId)) errors.push(`Session ${s.id} refers to a missing faculty member.`);
    if (s.subjectId !== null && !subjectIds.has(s.subjectId)) errors.push(`Session ${s.id} refers to a missing subject.`);
    if (s.facultyId !== null && s.subjectId === null) errors.push(`Session ${s.id} has a faculty member but no subject.`);
    if (s.facultyId !== null && s.subjectId !== null) {
      const f = clean.faculty.find(x=>x.id===s.facultyId);
      if (!f?.subjectIds.includes(s.subjectId)) errors.push(`Faculty is not qualified for the subject in session ${s.id}.`);
      if ((clean.availability[s.facultyId]?.[s.day] || []).includes(s.time)) errors.push(`Faculty is unavailable for session ${s.id}.`);
    }
    if (!s.batchIds.length) errors.push(`Session ${s.id} has no batches.`);
    for (const id of s.batchIds) if (!batchIds.has(id)) errors.push(`Session ${s.id} refers to a missing batch.`);
    clean.sessions.push(s);
  }

  const batchSlotKeys = new Set(), facultySlotKeys = new Set(), dailyCounts = new Map();
  for (const s of clean.sessions) {
    for (const bId of s.batchIds) {
      const slotKey = `${bId}|${s.day}|${s.time}`;
      if (batchSlotKeys.has(slotKey)) errors.push(`A batch has two sessions at the same time (${s.day}, ${formatSlot(s.time)}).`);
      batchSlotKeys.add(slotKey);
      const countKey = `${bId}|${s.day}`;
      dailyCounts.set(countKey, (dailyCounts.get(countKey)||0) + 1);
    }
    if (s.facultyId !== null) {
      const key = `${s.facultyId}|${s.day}|${s.time}`;
      if (facultySlotKeys.has(key)) errors.push(`A faculty member is double-booked (${s.day}, ${formatSlot(s.time)}).`);
      facultySlotKeys.add(key);
    }
  }
  for (const [key,count] of dailyCounts) if (count > 2) errors.push(`A batch has more than two classes on one day (${key.split('|')[1]}).`);
  if (errors.length) return {ok:false, errors:[...new Set(errors)]};
  return {ok:true, state:clean};
}
