function isCompletePlacement(state, session) {
  if (!session.facultyId || !session.subjectId) return false;
  const teacher = state.faculty.find(item => item.id === session.facultyId);
  const course = state.subjects.find(item => item.id === session.subjectId);
  return !!teacher && !!course && (teacher.subjectIds || []).includes(course.id);
}

export function buildBatchDaySummary(state, batchId, day, classesPerBatch = 2) {
  const placements = state.sessions.filter(session => session.day === day && (session.batchIds || []).includes(batchId));
  const completePlacements = placements.filter(session => isCompletePlacement(state, session)).length;
  const incompletePlacements = placements.length - completePlacements;
  return {
    completePlacements,
    incompletePlacements,
    emptyRequiredPlacements: Math.max(0, classesPerBatch - placements.length)
  };
}

export function buildDayMetrics(state, day, classesPerBatch = 2) {
  const sessions = state.sessions.filter(session => session.day === day);
  const batchSummaries = state.batches.map(batch => buildBatchDaySummary(state, batch.id, day, classesPerBatch));
  return {
    plannedSessions: sessions.length,
    completePlacements: batchSummaries.reduce((sum, item) => sum + item.completePlacements, 0),
    incompletePlacements: batchSummaries.reduce((sum, item) => sum + item.incompletePlacements, 0),
    emptyRequiredPlacements: batchSummaries.reduce((sum, item) => sum + item.emptyRequiredPlacements, 0),
    requiredPlacements: state.batches.length * classesPerBatch
  };
}
