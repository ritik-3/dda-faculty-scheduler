import test from "node:test";
import assert from "node:assert/strict";
import { validateAndNormalize } from "../js/core/validation.js";

function validState(overrides = {}) {
  return {
    version: 2,
    faculty: [{ id: "f1", name: "Faculty One", subjectIds: ["s1"] }],
    batches: [{ id: "b1", name: "Batch One" }, { id: "b2", name: "Batch Two" }],
    subjects: [{ id: "s1", name: "SQL" }],
    availability: { f1: { Monday: [], Tuesday: [] } },
    sessions: [
      { id: "c1", day: "Monday", time: 1, facultyId: "f1", subjectId: "s1", batchIds: ["b1"] }
    ],
    ...overrides
  };
}

test("valid schedule backup is normalized without changing its scheduling data", () => {
  const result = validateAndNormalize(validState());
  assert.equal(result.ok, true);
  assert.equal(result.state.sessions.length, 1);
  assert.deepEqual(result.state.sessions[0].batchIds, ["b1"]);
});

test("backup rejects malformed availability instead of silently clearing it", () => {
  const result = validateAndNormalize(validState({ availability: { f1: { Monday: "unavailable" } } }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("availability values")));
});

test("backup rejects malformed faculty availability container", () => {
  const result = validateAndNormalize(validState({ availability: [] }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("availability data")));
});

test("backup rejects non-string batch references instead of dropping them", () => {
  const result = validateAndNormalize(validState({
    sessions: [{ id: "c1", day: "Monday", time: 1, facultyId: "f1", subjectId: "s1", batchIds: ["b1", 42] }]
  }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("batch references")));
});

test("backup rejects a faculty member booked into overlapping sessions", () => {
  const result = validateAndNormalize(validState({
    sessions: [
      { id: "c1", day: "Monday", time: 1, facultyId: "f1", subjectId: "s1", batchIds: ["b1"] },
      { id: "c2", day: "Monday", time: 1, facultyId: "f1", subjectId: "s1", batchIds: ["b2"] }
    ]
  }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("double-booked")));
});

test("backup rejects a batch with more than two classes in one day", () => {
  const result = validateAndNormalize(validState({
    sessions: [
      { id: "c1", day: "Monday", time: 1, facultyId: null, subjectId: null, batchIds: ["b1"] },
      { id: "c2", day: "Monday", time: 2, facultyId: null, subjectId: null, batchIds: ["b1"] },
      { id: "c3", day: "Monday", time: 3, facultyId: null, subjectId: null, batchIds: ["b1"] }
    ]
  }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("more than two classes")));
});

test("backup rejects faculty assigned to an unavailable weekday slot", () => {
  const result = validateAndNormalize(validState({
    availability: { f1: { Monday: [1] } }
  }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(error => error.includes("unavailable")));
});
