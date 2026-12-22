import test from "node:test";
import assert from "node:assert/strict";
import * as schedule from "../js/domain/schedule.js";

const state = {
  faculty: [{ id: "f1", name: "A", subjectIds: ["s1"] }, { id: "f2", name: "B", subjectIds: [] }],
  batches: [{ id: "b1", name: "Batch 1" }, { id: "b2", name: "Batch 2" }],
  subjects: [{ id: "s1", name: "SQL" }],
  availability: { f1: { Monday: [2], Tuesday: [] } },
  sessions: [
    { id: "x", day: "Monday", time: 1, facultyId: "f1", subjectId: "s1", batchIds: ["b1"] },
    { id: "y", day: "Monday", time: 3, facultyId: "f1", subjectId: "s1", batchIds: ["b2"] }
  ]
};

test("entity and session lookups use supplied state", () => {
  assert.equal(schedule.faculty(state, "f1").name, "A");
  assert.equal(schedule.batch(state, "b1").name, "Batch 1");
  assert.equal(schedule.subject(state, "s1").name, "SQL");
  assert.equal(schedule.sessionFor(state, "b1", "Monday", 1).id, "x");
  assert.equal(schedule.sessionsForBatchDay(state, "b1", "Monday").length, 1);
});

test("availability and faculty collision checks are day-specific", () => {
  assert.equal(schedule.isAvailable(state, schedule.faculty(state, "f1"), "Monday", 2), false);
  assert.equal(schedule.isAvailable(state, schedule.faculty(state, "f1"), "Tuesday", 2), true);
  assert.equal(schedule.facultyBusy(state, "f1", "Monday", 1), true);
  assert.equal(schedule.facultyBusy(state, "f1", "Tuesday", 1), false);
});

test("subject eligibility excludes faculty without valid subjects", () => {
  assert.deepEqual(schedule.eligibleSubjects(state, schedule.faculty(state, "f1")), ["s1"]);
  assert.deepEqual(schedule.activeFaculty(state).map(f => f.id), ["f1"]);
});

test("logical session key ignores generated ID and batch order", () => {
  const a = { id: "one", batchIds: ["b1", "b2"], time: 4, facultyId: "f1", subjectId: "s1" };
  const b = { id: "two", batchIds: ["b2", "b1"], time: 4, facultyId: "f1", subjectId: "s1" };
  assert.equal(schedule.logicalSessionKey(a), schedule.logicalSessionKey(b));
});

test("faculty palette is stable by ID", () => {
  const colors = [["a"], ["b"], ["c"]];
  assert.deepEqual(schedule.facultyPalette({ id: "f1" }, colors), schedule.facultyPalette({ id: "f1" }, colors));
});
