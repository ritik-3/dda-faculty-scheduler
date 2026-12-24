export function writeLocalSnapshot(storageKey, state) {
  try {
    globalThis.localStorage.setItem(storageKey, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}

// Keep storage orchestration independent of the browser-specific Firebase SDK.
// The Firebase adapter is supplied by the application at the call site.
export async function writeSharedSnapshot(sharedRef, state, setValue) {
  if (typeof setValue !== "function") throw new TypeError("A shared database write adapter is required.");
  await setValue(sharedRef, state);
  return { ok: true };
}

// Realtime Database omits null-valued object properties (and empty child
// objects). Compare the values Firebase can actually persist, not the richer
// in-memory objects produced by validation.
function firebaseComparableValue(value, isRoot = false) {
  if (Array.isArray(value)) return value.map(item => item === undefined ? null : firebaseComparableValue(item));
  if (value && typeof value === "object") {
    const entries = Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .filter(([, child]) => child !== null && child !== undefined)
      .map(([key, child]) => [key, firebaseComparableValue(child)]);
    if (!isRoot && entries.length === 0) return undefined;
    return Object.fromEntries(entries.filter(([, child]) => child !== undefined));
  }
  return value;
}

function stableSerialize(value) {
  return JSON.stringify(firebaseComparableValue(value, true));
}

// Compare-and-set protects this operation from overwriting a newer shared schedule.
export async function commitSharedSnapshot(sharedRef, expectedState, nextState, transaction, readSnapshot) {
  if (typeof transaction !== "function") throw new TypeError("A shared database transaction adapter is required.");
  if (typeof readSnapshot !== "function") throw new TypeError("A server snapshot reader is required.");
  const expected = stableSerialize(expectedState);
  // Refresh the server value first: a transaction can initially see an incomplete
  // local cache and abort before its server-side retry has a chance to run.
  const serverSnapshot = await readSnapshot(sharedRef);
  const serverValue = serverSnapshot.val();
  if (stableSerialize(serverValue) !== expected) return { committed: false, snapshot: serverValue };
  // The transaction remains the final compare-and-set guard against a write
  // racing between this read and the transaction commit.
  const result = await transaction(sharedRef, current => {
    if (stableSerialize(current) !== expected) return;
    return nextState;
  }, { applyLocally: false });
  return { committed: result.committed, snapshot: result.snapshot.val() };
}

/** Return an isolated copy of the last confirmed state for failed-save recovery. */
export function getRecoverySnapshot(lastCloudSnapshot, lastConfirmedLocalSnapshot) {
  const source = lastCloudSnapshot ?? lastConfirmedLocalSnapshot;
  return source == null ? null : JSON.parse(JSON.stringify(source));
}

/** Capture the correct compare-and-set base for a queued local save. */
export function getQueuedSaveBase(queuedSnapshot, lastCloudSnapshot) {
  return queuedSnapshot ?? lastCloudSnapshot ?? null;
}
