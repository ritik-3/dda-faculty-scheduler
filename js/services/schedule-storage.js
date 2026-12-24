import { set, runTransaction } from "./firebase.js";

export function writeLocalSnapshot(storageKey, state) {
  try {
    globalThis.localStorage.setItem(storageKey, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}

export async function writeSharedSnapshot(sharedRef, state, setValue = set) {
  await setValue(sharedRef, state);
  return { ok: true };
}

function stableSerialize(value) {
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableSerialize(value[key])}`).join(",")}}`;
  return JSON.stringify(value);
}

// Compare-and-set protects this operation from overwriting a newer shared schedule.
export async function commitSharedSnapshot(sharedRef, expectedState, nextState, transaction = runTransaction) {
  const expected = stableSerialize(expectedState);
  const result = await transaction(sharedRef, current => {
    if (current == null || stableSerialize(current) !== expected) return;
    return nextState;
  }, { applyLocally: false });
  return { committed: result.committed, snapshot: result.snapshot.val() };
}
