import test from "node:test";
import assert from "node:assert/strict";
import { commitSharedSnapshot, getRecoverySnapshot, getQueuedSaveBase } from "../js/services/schedule-storage.js";

function fakeTransaction(currentValue, committed = true) {
  return async (_ref, update, options) => {
    assert.deepEqual(options, { applyLocally: false });
    const next = update(currentValue);
    return {
      committed: committed && next !== undefined,
      snapshot: { val: () => committed && next !== undefined ? next : currentValue }
    };
  };
}

test("compare-and-set commits when the shared snapshot matches", async () => {
  const current = { version: 2, sessions: [{ id: "a" }] };
  const next = { version: 2, sessions: [{ id: "a" }, { id: "b" }] };
  const result = await commitSharedSnapshot("schedule-ref", current, next, fakeTransaction(current));
  assert.equal(result.committed, true);
  assert.deepEqual(result.snapshot, next);
});

test("compare-and-set rejects a stale administrator snapshot", async () => {
  const expected = { version: 2, sessions: [{ id: "a" }] };
  const latest = { version: 2, sessions: [{ id: "a" }, { id: "remote" }] };
  const attempted = { version: 2, sessions: [{ id: "a" }, { id: "local" }] };
  const result = await commitSharedSnapshot("schedule-ref", expected, attempted, fakeTransaction(latest));
  assert.equal(result.committed, false);
  assert.deepEqual(result.snapshot, latest);
});

test("compare-and-set treats object key order as equivalent", async () => {
  const expected = { version: 2, sessions: [], availability: {} };
  const current = { availability: {}, sessions: [], version: 2 };
  const next = { version: 2, sessions: [{ id: "new" }], availability: {} };
  const result = await commitSharedSnapshot("schedule-ref", expected, next, fakeTransaction(current));
  assert.equal(result.committed, true);
  assert.deepEqual(result.snapshot, next);
});

test("compare-and-set supports the first write to an empty database", async () => {
  const next = { version: 2, sessions: [] };
  const result = await commitSharedSnapshot("schedule-ref", null, next, fakeTransaction(null));
  assert.equal(result.committed, true);
  assert.deepEqual(result.snapshot, next);
});

test("first-write compare-and-set rejects when another admin already initialized the database", async () => {
  const latest = { version: 2, sessions: [{ id: "remote-first" }] };
  const attempted = { version: 2, sessions: [{ id: "local-first" }] };
  const result = await commitSharedSnapshot("schedule-ref", null, attempted, fakeTransaction(latest));
  assert.equal(result.committed, false);
  assert.deepEqual(result.snapshot, latest);
});

test("failed-save recovery prefers the last confirmed cloud snapshot", () => {
  const cloud = { version: 2, sessions: [{ id: "confirmed-cloud" }] };
  const local = { version: 2, sessions: [{ id: "older-local" }] };
  const recovered = getRecoverySnapshot(cloud, local);
  assert.deepEqual(recovered, cloud);
  recovered.sessions[0].id = "mutated";
  assert.equal(cloud.sessions[0].id, "confirmed-cloud");
});

test("failed-save recovery falls back to the last confirmed local snapshot before cloud initialization", () => {
  const local = { version: 2, sessions: [{ id: "confirmed-local" }] };
  const recovered = getRecoverySnapshot(null, local);
  assert.deepEqual(recovered, local);
  assert.notEqual(recovered, local);
});


test("queued saves retain the cloud baseline captured when the edit was enqueued", () => {
  const confirmedAtEnqueue = { version: 2, sessions: [{ id: "confirmed" }] };
  const remoteUpdateAfterEnqueue = { version: 2, sessions: [{ id: "remote-update" }] };
  const expected = getQueuedSaveBase(null, confirmedAtEnqueue);
  const queuedNext = { version: 2, sessions: [{ id: "local-edit" }] };
  assert.equal(getQueuedSaveBase(queuedNext, remoteUpdateAfterEnqueue), queuedNext);
  assert.equal(expected, confirmedAtEnqueue);
  assert.notEqual(expected, remoteUpdateAfterEnqueue);
});

test("a later queued local save is based on the preceding queued snapshot", () => {
  const firstQueued = { version: 2, sessions: [{ id: "first-local-edit" }] };
  const newerCloud = { version: 2, sessions: [{ id: "unrelated-remote-edit" }] };
  assert.equal(getQueuedSaveBase(firstQueued, newerCloud), firstQueued);
});


test("compare-and-set can migrate a valid legacy raw cloud snapshot", async () => {
  const rawLegacy = { version: 1, sessions: [], legacyMetadata: { imported: true } };
  const normalizedNext = { version: 2, sessions: [] };
  const result = await commitSharedSnapshot("schedule-ref", rawLegacy, normalizedNext, fakeTransaction(rawLegacy));
  assert.equal(result.committed, true);
  assert.deepEqual(result.snapshot, normalizedNext);
});
