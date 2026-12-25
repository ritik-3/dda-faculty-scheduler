import test from "node:test";
import assert from "node:assert/strict";
import { getAccountInitial } from "../js/ui/header-context.js";

test("uses the signed-in display name for the account avatar", () => {
  assert.equal(getAccountInitial({displayName:"Ritik Sharma",email:"other@example.com"}),"R");
});

test("falls back to the email name when no display name is set", () => {
  assert.equal(getAccountInitial({displayName:"",email:"ritik@example.com"}),"R");
});

test("uses the admin placeholder when there is no signed-in user", () => {
  assert.equal(getAccountInitial(null),"A");
});
