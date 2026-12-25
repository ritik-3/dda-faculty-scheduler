import test from "node:test";
import assert from "node:assert/strict";
import { buildBatchDaySummary, buildDayMetrics } from "../js/domain/schedule-metrics.js";

const state = {
  batches: [{id:"b1"},{id:"b2"}],
  faculty: [{id:"f1",subjectIds:["sub1"]}],
  subjects: [{id:"sub1"}],
  sessions: [
    {id:"s1",day:"Monday",batchIds:["b1","b2"],facultyId:"f1",subjectId:"sub1"},
    {id:"s2",day:"Monday",batchIds:["b1"],facultyId:null,subjectId:"sub1"},
    {id:"s3",day:"Monday",batchIds:["b2"],facultyId:"f1",subjectId:null},
    {id:"s4",day:"Tuesday",batchIds:["b1"],facultyId:"f1",subjectId:"sub1"}
  ]
};

test("metrics separate session records from complete, incomplete and empty batch placements", () => {
  assert.deepEqual(buildDayMetrics(state,"Monday"), {
    plannedSessions:3, completePlacements:2, incompletePlacements:2,
    emptyRequiredPlacements:0, requiredPlacements:4
  });
});

test("merged sessions count once per participating batch placement", () => {
  assert.deepEqual(buildBatchDaySummary(state,"b1","Monday"), {
    completePlacements:1,incompletePlacements:1,emptyRequiredPlacements:0
  });
  assert.deepEqual(buildBatchDaySummary(state,"b2","Monday"), {
    completePlacements:1,incompletePlacements:1,emptyRequiredPlacements:0
  });
});

test("empty days report all required placements as empty", () => {
  assert.deepEqual(buildDayMetrics(state,"Wednesday"), {
    plannedSessions:0,completePlacements:0,incompletePlacements:0,
    emptyRequiredPlacements:4,requiredPlacements:4
  });
});

test("missing faculty or subject references are incomplete, not complete", () => {
  const invalidRefs = {...state, sessions:[
    {id:"missing",day:"Monday",batchIds:["b1"],facultyId:"unknown",subjectId:"sub1"}
  ]};
  assert.deepEqual(buildDayMetrics(invalidRefs,"Monday"), {
    plannedSessions:1,completePlacements:0,incompletePlacements:1,
    emptyRequiredPlacements:3,requiredPlacements:4
  });
});
