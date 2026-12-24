import test from "node:test";
import assert from "node:assert/strict";
import { createCopyPlanner } from "../js/features/copy-planner.js";
import * as schedule from "../js/domain/schedule.js";

function fixture(sessions = [], availability = {}) {
  const state = {
    faculty: [
      { id: "f1", name: "Faculty One", subjectIds: ["s1"] },
      { id: "f2", name: "Faculty Two", subjectIds: ["s1"] }
    ],
    batches: [
      { id: "b1", name: "Batch One" },
      { id: "b2", name: "Batch Two" },
      { id: "b3", name: "Batch Three" }
    ],
    subjects: [{ id: "s1", name: "SQL" }],
    availability,
    sessions
  };
  const planner = createCopyPlanner({
    getState: () => state,
    faculty: id => schedule.faculty(state, id),
    batch: id => schedule.batch(state, id),
    subject: id => schedule.subject(state, id),
    eligibleSubjects: member => schedule.eligibleSubjects(state, member),
    isAvailable: (member, day, time) => schedule.isAvailable(state, member, day, time),
    logicalSessionKey: schedule.logicalSessionKey
  });
  return { state, planner };
}

const session = (id, day, time, batchIds, facultyId = "f1") => ({
  id, day, time, batchIds, facultyId, subjectId: "s1"
});

test("copy preview skips occupied destination slots without replacing existing sessions", () => {
  const existing = session("existing", "Tuesday", 1, ["b1"], "f2");
  const { state, planner } = fixture([
    session("source", "Monday", 1, ["b1"]),
    existing
  ]);
  const preview = planner.buildCopyPreview("Monday", ["Tuesday"]);
  assert.equal(preview.days[0].rows[0].result.status, "conflict");
  assert.ok(preview.days[0].rows[0].result.reasons.some(reason => reason.includes("already has a class")));
  assert.equal(state.sessions.find(item => item.id === "existing"), existing);
  assert.equal(state.sessions.length, 2);
});

test("copy preview evaluates destination availability independently by weekday", () => {
  const { planner } = fixture(
    [session("source", "Monday", 2, ["b1"])],
    { f1: { Tuesday: [2], Wednesday: [] } }
  );
  const preview = planner.buildCopyPreview("Monday", ["Tuesday", "Wednesday"]);
  assert.equal(preview.days[0].rows[0].result.status, "conflict");
  assert.ok(preview.days[0].rows[0].result.reasons.some(reason => reason.includes("unavailable")));
  assert.equal(preview.days[1].rows[0].result.status, "ready");
});

test("copy preview skips a third daily class while retaining another valid candidate", () => {
  const { planner } = fixture([
    session("source1", "Monday", 1, ["b1"]),
    session("source2", "Monday", 2, ["b1"]),
    session("source3", "Monday", 3, ["b2"]),
    session("existing1", "Tuesday", 4, ["b1"], null),
    session("existing2", "Tuesday", 5, ["b1"], null)
  ]);
  const preview = planner.buildCopyPreview("Monday", ["Tuesday"]);
  assert.equal(preview.days[0].rows[0].result.status, "conflict");
  assert.ok(preview.days[0].rows[0].result.reasons.some(reason => reason.includes("two classes")));
  assert.equal(preview.days[0].rows[1].result.status, "conflict");
  assert.equal(preview.days[0].rows[2].result.status, "ready");
});

test("copy preview prevents a faculty collision but allows unrelated faculty", () => {
  const { planner } = fixture([
    session("source1", "Monday", 1, ["b1"], "f1"),
    session("source2", "Monday", 1, ["b2"], "f2"),
    session("busy", "Tuesday", 1, ["b3"], "f1")
  ]);
  const preview = planner.buildCopyPreview("Monday", ["Tuesday"]);
  assert.equal(preview.days[0].rows[0].result.status, "conflict");
  assert.equal(preview.days[0].rows[1].result.status, "ready");
});

test("copy preview recognizes identical logical sessions and does not count them as new", () => {
  const { planner } = fixture([
    session("source", "Monday", 1, ["b1"]),
    session("destination", "Tuesday", 1, ["b1"])
  ]);
  const preview = planner.buildCopyPreview("Monday", ["Tuesday"]);
  assert.equal(preview.days[0].rows[0].result.status, "existing");
});

test("copy preview rejects a faculty member who is not eligible for the subject", () => {
  const { state, planner } = fixture([session("source", "Monday", 1, ["b1"])]);
  state.faculty.find(member => member.id === "f1").subjectIds = [];
  const preview = planner.buildCopyPreview("Monday", ["Tuesday"]);
  assert.equal(preview.days[0].rows[0].result.status, "conflict");
  assert.ok(preview.days[0].rows[0].result.reasons.some(reason => reason.includes("not eligible")));
});

test("copy preview retains unrelated valid candidates after a conflict", () => {
  const { planner } = fixture([
    session("source1", "Monday", 1, ["b1"], "f1"),
    session("source2", "Monday", 2, ["b2"], "f1"),
    session("busy", "Tuesday", 1, ["b3"], "f1")
  ]);
  const preview = planner.buildCopyPreview("Monday", ["Tuesday"]);
  assert.equal(preview.days[0].rows[0].result.status, "conflict");
  assert.equal(preview.days[0].rows[1].result.status, "ready");
});
