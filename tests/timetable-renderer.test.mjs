import test from "node:test";
import assert from "node:assert/strict";
import { renderTimetableMarkup } from "../js/ui/timetable-renderer.js";
import { DAYS, TIMES } from "../js/core/constants.js";

function setup(overrides = {}) {
  const state = {
    batches: [{id:"b1",name:"Batch <One>"},{id:"b2",name:"Batch Two"},{id:"b3",name:"Batch Three"}],
    sessions: [],
    ...overrides
  };
  const faculty = id => id ? ({id,name:"Teacher & Co"}) : null;
  const subject = id => id ? ({id,name:"Analytics"}) : null;
  return {
    state, day:DAYS[0], times:TIMES, selectedCells:[], compactMode:false, mergeMode:false,
    canEdit:()=>true,
    sessionFor:(batchId,day,time)=>state.sessions.find(session=>session.day===day&&session.time===time&&session.batchIds.includes(batchId)),
    faculty, subject, facultyPalette:()=>["#eee","#111","#777"]
  };
}

test("renders an escaped empty timetable state when there are no batches", () => {
  const args=setup({batches:[]});
  assert.match(renderTimetableMarkup(args), /No batches added/);
});

test("renders assigned sessions with escaped labels and remove action for admins", () => {
  const args=setup({sessions:[{id:"s1",day:DAYS[0],time:0,facultyId:"f1",subjectId:"sub1",batchIds:["b1"]}]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /Batch &lt;One&gt;/);
  assert.match(html, /Teacher &amp; Co/);
  assert.match(html, /data-remove="s1"/);
});

test("merges adjacent batches into one row-spanning timetable cell", () => {
  const args=setup({sessions:[{id:"shared",day:DAYS[0],time:2,facultyId:"f1",subjectId:"sub1",batchIds:["b1","b2"]}]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /rowspan="2"/);
  assert.equal((html.match(/data-sid="shared"/g)||[]).length,1);
  assert.match(html, /Shared · 2 batches/);
});

test("keeps non-adjacent merged batches as separate linked-style cells", () => {
  const args=setup({sessions:[{id:"shared",day:DAYS[0],time:2,facultyId:"f1",subjectId:"sub1",batchIds:["b1","b3"]}]});
  const html=renderTimetableMarkup(args);
  assert.equal((html.match(/data-sid="shared"/g)||[]).length,2);
  assert.doesNotMatch(html, /rowspan="2"/);
});

test("renders view-only and selected empty-slot states", () => {
  const args=setup();
  args.canEdit=()=>false;
  args.selectedCells=[{batchId:"b1",time:0}];
  const html=renderTimetableMarkup(args);
  assert.match(html, /Empty time slot/);
  assert.match(html, /slot empty drag-over/);
  assert.doesNotMatch(html, /data-remove=/);
});

test("counts each scheduled session for every participating batch", () => {
  const args=setup({sessions:[
    {id:"s1",day:DAYS[0],time:0,facultyId:"f1",subjectId:"sub1",batchIds:["b1"]},
    {id:"shared",day:DAYS[0],time:2,facultyId:"f1",subjectId:"sub1",batchIds:["b2","b3"]},
    {id:"other-day",day:DAYS[1],time:1,facultyId:"f1",subjectId:"sub1",batchIds:["b1"]}
  ]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /Batch &lt;One&gt;<span class="batch-meta">1\/2 classes<\/span>/);
  assert.match(html, /Batch Two<span class="batch-meta">1\/2 classes<\/span>/);
  assert.match(html, /Batch Three<span class="batch-meta">1\/2 classes<\/span>/);
});
