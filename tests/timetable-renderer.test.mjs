import test from "node:test";
import assert from "node:assert/strict";
import { renderTimetableMarkup } from "../js/ui/timetable-renderer.js";
import { DAYS, TIMES } from "../js/core/constants.js";

function setup(overrides = {}) {
  const state = {
    batches: [{id:"b1",name:"Batch <One>"},{id:"b2",name:"Batch Two"},{id:"b3",name:"Batch Three"}],
    faculty: [{id:"f1",name:"Teacher & Co",subjectIds:["sub1"]}],
    subjects: [{id:"sub1",name:"Analytics"}],
    sessions: [],
    ...overrides
  };
  const faculty = id => id ? ({id,name:"Teacher & Co"}) : null;
  const subject = id => state.subjects.find(item => item.id === id) || null;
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

test("provides accessible table headers and a caption for screen readers", () => {
  const html=renderTimetableMarkup(setup());
  assert.match(html, /<caption class="sr-only">Monday weekly timetable<\/caption>/);
  assert.match(html, /<th scope="col">Batch<\/th>/);
  assert.match(html, /<th scope="col">11 AM–12 PM<\/th>/);
  assert.match(html, /<th scope="row" class="batch-name"/);
});

test("renders assigned sessions with escaped labels and remove action for admins", () => {
  const args=setup({sessions:[{id:"s1",day:DAYS[0],time:0,facultyId:"f1",subjectId:"sub1",batchIds:["b1"]}]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /Batch &lt;One&gt;/);
  assert.match(html, /Teacher &amp; Co/);
  assert.match(html, /data-remove="s1"/);
  assert.match(html, /<details class="slot-actions">/);
});

test("uses the Python logo for Python variants and a database icon for SQL", () => {
  const args=setup({
    subjects:[{id:"python",name:"Python"},{id:"advanced-python",name:"Advanced Python"},{id:"sql",name:"SQL"}],
    sessions:[
      {id:"s1",day:DAYS[0],time:0,facultyId:"f1",subjectId:"python",batchIds:["b1"]},
      {id:"s2",day:DAYS[0],time:1,facultyId:"f1",subjectId:"advanced-python",batchIds:["b1"]},
      {id:"s3",day:DAYS[0],time:2,facultyId:"f1",subjectId:"sql",batchIds:["b1"]}
    ]
  });
  const html=renderTimetableMarkup(args);
  assert.equal((html.match(/class="subject-watermark subject-watermark-python" aria-hidden="true"><img src="\.\/assets\/python-logo-only\.svg"/g)||[]).length,2);
  assert.match(html, /class="subject-watermark subject-watermark-database" aria-hidden="true"><svg/);
});

test("merges adjacent batches into one row-spanning timetable cell", () => {
  const args=setup({sessions:[{id:"shared",day:DAYS[0],time:2,facultyId:"f1",subjectId:"sub1",batchIds:["b1","b2"]}]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /rowspan="2"/);
  assert.equal((html.match(/data-sid="shared"/g)||[]).length,1);
  assert.match(html, /Shared class · 2 batches/);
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
  assert.match(html, /Batch &lt;One&gt;<span class="batch-meta"><span>1\/2<\/span>/);
  assert.match(html, /Batch Two<span class="batch-meta"><span>1\/2<\/span>/);
  assert.match(html, /Batch Three<span class="batch-meta"><span>1\/2<\/span>/);
});

test("marks batches with incomplete or empty required placements", () => {
  const args=setup({sessions:[{id:"incomplete",day:DAYS[0],time:0,facultyId:null,subjectId:"sub1",batchIds:["b1"]}]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /Batch &lt;One&gt;: 0 of 2 placements complete\. 1 incomplete placement · 1 empty required placement\./);
  assert.match(html, /class="batch-issue"/);
  assert.match(html, /title="2 empty required placements"/);
});

test("renders empty slots as keyboard-operable buttons with contextual accessible names", () => {
  const html=renderTimetableMarkup(setup());
  assert.match(html, /<button type="button" class="slot empty/);
  assert.match(html, /aria-label="Add class to Batch &lt;One&gt; at 11 AM–12 PM"/);
  assert.match(html, /class="slot-add-affordance" aria-hidden="true">\+/);
  assert.doesNotMatch(html, /subject-watermark/);
});

test("exposes assigned slots to keyboard users with descriptive labels", () => {
  const args=setup({sessions:[{id:"s1",day:DAYS[0],time:0,facultyId:"f1",subjectId:"sub1",batchIds:["b1"]}]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /role="button" tabindex="0"/);
  assert.match(html, /aria-label="Batch &lt;One&gt;, 11 AM–12 PM: Teacher &amp; Co, Analytics"/);
});

test("labels missing faculty and subject explicitly on incomplete sessions", () => {
  const args=setup({sessions:[{id:"s-incomplete",day:DAYS[0],time:0,facultyId:null,subjectId:null,batchIds:["b1"]}]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /Faculty not assigned/);
  assert.match(html, /Subject not selected/);
});

test("shared sessions retain faculty identity colours and name all participants", () => {
  const args=setup({sessions:[{id:"shared",day:DAYS[0],time:2,facultyId:"f1",subjectId:"sub1",batchIds:["b1","b2"]}]});
  const html=renderTimetableMarkup(args);
  assert.match(html, /class="slot assigned shared-session/);
  assert.match(html, /--slot-bg:#eee;--slot-ink:#111/);
  assert.match(html, /Shared class · 2 batches/);
  assert.match(html, /Batch &lt;One&gt; \+ Batch Two/);
  assert.match(html, /shared across Batch &lt;One&gt; \+ Batch Two/);
});

test("non-adjacent shared cards both expose the same shared identity and participants", () => {
  const args=setup({sessions:[{id:"shared",day:DAYS[0],time:2,facultyId:"f1",subjectId:"sub1",batchIds:["b1","b3"]}]});
  const html=renderTimetableMarkup(args);
  assert.equal((html.match(/class="slot assigned shared-session/g)||[]).length,2);
  assert.equal((html.match(/Shared class · 2 batches/g)||[]).length,2);
  assert.equal(html.split('<span class="shared-participants">Batch &lt;One&gt; + Batch Three</span>').length-1,2);
  assert.equal((html.match(/data-sid="shared"/g)||[]).length,2);
});
