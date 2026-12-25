export function logicalSessionKey(session) {
  return JSON.stringify({ batchIds:[...(session.batchIds||[])].sort(), time:Number(session.time), facultyId:session.facultyId||null, subjectId:session.subjectId||null });
}
export function faculty(state,id) { return state.faculty.find(x=>x.id===id); }
export function batch(state,id) { return state.batches.find(x=>x.id===id); }
export function subject(state,id) { return state.subjects.find(x=>x.id===id); }
export function sessionFor(state,batchId,day,time) { return state.sessions.find(s=>s.day===day&&s.time===time&&s.batchIds.includes(batchId)); }
export function sessionsForBatchDay(state,batchId,day,excludeId=null) { return state.sessions.filter(s=>s.id!==excludeId&&s.day===day&&s.batchIds.includes(batchId)); }
export function isAvailable(state,facultyMember,day,time) { return !((state.availability[facultyMember.id]?.[day]||[]).includes(time)); }
export function facultyBusy(state,facultyId,day,time,excludeId=null) { return state.sessions.some(s=>s.id!==excludeId&&s.day===day&&s.time===time&&s.facultyId===facultyId); }
export function eligibleSubjects(state,facultyMember) { return facultyMember?(facultyMember.subjectIds||[]).filter(id=>!!subject(state,id)):[]; }
export function activeFaculty(state) { return state.faculty.filter(f=>eligibleSubjects(state,f).length>0); }
export function facultyPalette(facultyMember,colors) {
  const id=String(facultyMember?.id||'unassigned');let hash=0;
  for(let i=0;i<id.length;i++)hash=(hash*31+id.charCodeAt(i))>>>0;
  return colors[hash%colors.length];
}
