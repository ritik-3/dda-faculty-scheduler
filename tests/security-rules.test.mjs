import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ADMIN_UIDS } from "../js/config.js";

test("example Realtime Database rules allow public reads at the shared schedule path", () => {
  const rules = JSON.parse(readFileSync(new URL("../firebase/database.rules.example.json", import.meta.url), "utf8"));
  assert.equal(rules.rules.scheduler.state[".read"], true);
});

test("example Realtime Database rules restrict schedule writes to configured admin UIDs", () => {
  const rules = JSON.parse(readFileSync(new URL("../firebase/database.rules.example.json", import.meta.url), "utf8"));
  const write = rules.rules.scheduler.state[".write"];
  assert.match(write, /auth\s*!=\s*null/);
  for (const uid of ADMIN_UIDS) assert.ok(write.includes(uid), `Missing configured admin UID: ${uid}`);
  assert.equal(rules.rules[".write"], undefined);
  assert.equal(rules.rules.scheduler[".write"], undefined);
});
