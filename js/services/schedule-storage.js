import { set } from "../services/firebase.js";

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
