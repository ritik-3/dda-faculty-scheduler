export function createCopyPlanner({ getState, faculty, batch, subject, eligibleSubjects, isAvailable, logicalSessionKey }) {
  function copyConflictReasons(candidate, day, plannedSessions) {
    const state=getState();
    const reasons=[];
    const batchIds=Array.isArray(candidate.batchIds)?candidate.batchIds:[];
    if(!batchIds.length || batchIds.some(id=>!batch(id))) reasons.push('One or more batches no longer exist.');
    if(candidate.facultyId && !faculty(candidate.facultyId)) reasons.push('Assigned faculty no longer exists.');
    if(candidate.subjectId && !subject(candidate.subjectId)) reasons.push('Assigned subject no longer exists.');
    const f=faculty(candidate.facultyId);
    if(candidate.facultyId && candidate.subjectId && f && !eligibleSubjects(f).includes(candidate.subjectId)) reasons.push('Faculty is not eligible to teach this subject.');
    if(f && !isAvailable(f,day,candidate.time)) reasons.push('Faculty is unavailable on this day and time.');
    const targetSessions=[...state.sessions.filter(s=>s.day===day),...plannedSessions];
    const duplicate=targetSessions.some(s=>logicalSessionKey(s)===logicalSessionKey(candidate));
    if(duplicate) return {status:'existing',reasons:['An identical session already exists.']};
    for(const id of batchIds){
      if(targetSessions.some(s=>s.time===candidate.time && s.batchIds.includes(id))) reasons.push(`${batch(id)?.name||'A batch'} already has a class at this time.`);
      const count=targetSessions.filter(s=>s.batchIds.includes(id)).length;
      if(count>=2) reasons.push(`${batch(id)?.name||'A batch'} already has two classes that day.`);
    }
    if(candidate.facultyId && targetSessions.some(s=>s.time===candidate.time && s.facultyId===candidate.facultyId)) reasons.push(`${f?.name||'Faculty'} is already teaching at this time.`);
    return {status:reasons.length?'conflict':'ready',reasons:[...new Set(reasons)]};
  }
  function buildCopyPreview(sourceDay,targetDays) {
    const state=getState();
    const source=state.sessions.filter(s=>s.day===sourceDay);
    const preview=[];
    for(const day of targetDays){
      const planned=[],rows=[];
      for(const session of source){
        const candidate={...session,day};
        const result=copyConflictReasons(candidate,day,planned);
        rows.push({sourceId:session.id,day,session,result});
        if(result.status==='ready') planned.push(candidate);
      }
      preview.push({day,rows});
    }
    return {sourceDay,targetDays:[...targetDays],sourceIds:source.map(s=>s.id),stateSnapshot:JSON.stringify(state),days:preview};
  }
  return { copyConflictReasons, buildCopyPreview };
}
