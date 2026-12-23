import test from "node:test";
import assert from "node:assert/strict";
import { createCloudStatusState, resolveCloudStatus } from "../js/core/cloud-status.js";

const admin = { uid: "admin-1", email: "admin@example.com" };
const guest = { uid: "guest-1", email: "guest@example.com" };
const initial = () => createCloudStatusState();
const auth = (state, user, role = user ? "admin" : "anonymous") => ({
  ...state, auth: { initialized: true, user, role }
});
const db = (state, values = {}) => ({
  ...state, database: { initialized: true, connected: true, hasData: true, error: null, ...values }
});
const write = (state, status, error = null) => ({
  ...state, write: { status, error }
});
const result = state => resolveCloudStatus(state);

test("database connects before authentication", () => {
  const s = db(initial());
  assert.equal(result(s).message, "Connecting to shared timetable…");
  assert.equal(result(auth(s, admin)).message, "Cloud connected · Admin");
});
test("authentication completes before database connection", () => {
  const s = auth(initial(), admin);
  assert.match(result(s).message, /checking shared data/);
  assert.equal(result(db(s)).message, "Cloud connected · Admin");
});
test("near-simultaneous initialization resolves deterministically", () => {
  const s = db(auth(initial(), admin));
  assert.deepEqual(result(s), result(auth(db(initial()), admin)));
});
test("restored admin session resolves as connected after refresh", () => {
  assert.equal(result(db(auth(initial(), admin))).message, "Cloud connected · Admin");
});
test("admin signs out while database remains connected", () => {
  const s = auth(db(auth(initial(), admin)), null);
  assert.equal(result(s).message, "Live · View only");
});
test("unauthorized account is identified without changing database state", () => {
  const s = auth(db(initial()), guest, "unauthorized");
  assert.equal(result(s).message, "This account is not the configured admin");
  assert.equal(s.database.connected, true);
});
test("database permission error before authentication remains visible", () => {
  const s = { ...initial(), database: { initialized: true, connected: false, hasData: false, error: "permission-denied" } };
  assert.equal(result(auth(s, admin)).message, "Database permission error");
});
test("database error after authentication remains visible", () => {
  const s = { ...auth(initial(), admin), database: { initialized: true, connected: false, hasData: false, error: "connection" } };
  assert.equal(result(s).message, "Database connection error");
});
test("database recovers after a temporary error", () => {
  const failed = { ...auth(initial(), admin), database: { initialized: true, connected: false, hasData: false, error: "connection" } };
  assert.equal(result(db(failed)).message, "Cloud connected · Admin");
});
test("successful schedule save is reflected independently", () => {
  assert.equal(result(write(db(auth(initial(), admin)), "saved")).message, "All devices synced");
});
test("failed schedule save remains distinguishable from database failure", () => {
  const s = write(db(auth(initial(), admin)), "failed", "permission-denied");
  assert.equal(result(s).message, "Cloud sync failed");
  assert.equal(result(s).state, "error");
});
test("authentication changes during a save do not erase write state", () => {
  const saving = write(db(auth(initial(), admin)), "saving");
  const signedOut = auth(saving, null);
  assert.equal(signedOut.write.status, "saving");
  assert.equal(result(signedOut).message, "Syncing changes…");
});
test("initial database is empty", () => {
  const s = { ...auth(initial(), admin), database: { initialized: true, connected: true, hasData: false, error: null } };
  assert.equal(result(s).message, "Connected · ready for first schedule");
});
test("invalid initial database data is reported distinctly", () => {
  const s = { ...auth(initial(), admin), database: { initialized: true, connected: true, hasData: true, error: "invalid-data" } };
  assert.equal(result(s).message, "Invalid shared data");
});
