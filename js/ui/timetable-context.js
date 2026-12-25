export function buildDaySummary(state, day, classesPerBatch = 2) {
  const sessions = state.sessions.filter(session => session.day === day);
  const counts = new Map(state.batches.map(batch => [batch.id, 0]));
  for (const session of sessions) {
    for (const batchId of session.batchIds || []) {
      if (counts.has(batchId)) counts.set(batchId, counts.get(batchId) + 1);
    }
  }
  const remainingBatchSlots = [...counts.values()]
    .reduce((total, count) => total + Math.max(0, classesPerBatch - count), 0);
  const incompleteSessions = sessions.filter(session => !session.facultyId || !session.subjectId).length;
  return {
    plannedSessions: sessions.length,
    incompleteSessions,
    remainingBatchSlots
  };
}

export function buildFacultyDaySummary(state, facultyMember, day) {
  return {
    scheduledSessions: state.sessions.filter(session =>
      session.day === day && session.facultyId === facultyMember.id
    ).length
  };
}
