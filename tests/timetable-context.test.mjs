import test from "node:test";
import assert from "node:assert/strict";
import { buildDaySummary, buildFacultyDaySummary } from "../js/ui/timetable-context.js";

const baseState = {
  batches: [{ id: "b1" }, { id: "b2" }],
  faculty: [{ id: "f1" }],
  sessions: [
    { id: "s1", day: "Monday", batchIds: ["b1", "b2"], facultyId: "f1", subjectId: "sub1" },
    { id: "s2", day: "Monday", batchIds: ["b1"], facultyId: null, subjectId: "sub1" },
    { id: "s3", day: "Tuesday", batchIds: ["b2"], facultyId: "f1", subjectId: "sub1" }
  ]
};

test("day summary separates session records, incomplete sessions and remaining batch placements", () => {
  assert.deepEqual(buildDaySummary(baseState, "Monday"), {
    plannedSessions: 2,
    incompleteSessions: 1,
    remainingBatchSlots: 2
  });
});

test("a merged session is one planned session but occupies one placement per participating batch", () => {
  const summary = buildDaySummary(baseState, "Monday");
  assert.equal(summary.plannedSessions, 2);
  assert.equal(summary.remainingBatchSlots, 2);
});

test("faculty summary counts scheduled session records for the selected day only", () => {
  assert.deepEqual(buildFacultyDaySummary(baseState, baseState.faculty[0], "Monday"), {
    scheduledSessions: 1
  });
});

test("empty days report zero sessions and all required batch placements remaining", () => {
  assert.deepEqual(buildDaySummary(baseState, "Wednesday"), {
    plannedSessions: 0,
    incompleteSessions: 0,
    remainingBatchSlots: 4
  });
});
