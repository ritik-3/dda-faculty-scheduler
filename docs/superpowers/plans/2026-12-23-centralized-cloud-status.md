# Centralized Cloud Status Management Implementation Plan

> **For agentic workers:** Execute this plan task-by-task using test-driven development. Keep all changes on `feature/modular-architecture-refactor`.

**Goal:** Eliminate contradictory cloud-status updates by deriving the displayed status from independent authentication, database and write-operation state.

**Architecture:** Add a small pure resolver in `js/core/cloud-status.js`. Firebase callbacks update only their own state group; `index.html` invokes one rendering function that resolves the combined state and updates the existing status element. Preserve the existing Firebase listeners, persistence, schedule schema and write paths.

**Tech Stack:** Browser ES modules, vanilla JavaScript, Node.js built-in test runner.

**Spec:** User request: “Implement Fix: Centralized Cloud Status Management” (conversation specification).

## Global Constraints

- Work only on `feature/modular-architecture-refactor`.
- Preserve Firebase project configuration, both admin UIDs, rules, `/scheduler/state`, schema, login/logout, scheduling and copy behaviour.
- Do not deploy, merge, or modify production database records.
- No timers, forced reloads, retry loops, unrelated refactors or new dependencies.
- Keep existing seven schedule/copy-planner tests passing.

## Review Focus

- Auth and initial database callbacks arrive in either order; status must converge to the same result.
- A database read error must remain visible across auth changes and clear only after a successful database event.
- A failed write must remain distinguishable from a database read/connection error and clear after a later successful write.
- An invalid initial snapshot must not be treated as a valid connected schedule or overwritten.
- Sign-out/unauthorized account transitions must not discard a live database state or permit admin-only actions.

---

### Task 1: Pure cloud status resolver

**Files:**
- Create: `js/core/cloud-status.js`
- Create: `tests/cloud-status.test.mjs`

**Interface:**
- Export `createCloudStatusState()` returning independent `auth`, `database`, and `write` state groups with the requested initial values.
- Export `resolveCloudStatus(state)` returning `{ message, state }` for the existing `setCloudStatus(message, stateName)` UI contract.
- Auth role values: `anonymous`, `admin`, `unauthorized`.
- Database error may distinguish `permission/connection` from `invalid-data`; do not conflate an invalid payload with a transport failure.
- Write status values: `idle`, `saving`, `saved`, `failed`.

- [ ] Write the 14 requested lifecycle/order/error tests, asserting resolved message and state.
- [ ] Run `node --test tests/cloud-status.test.mjs`; confirm the expected missing-export failure.
- [ ] Implement the minimal pure state factory and resolver.
- [ ] Re-run the focused tests; all 14 scenarios must pass.

### Task 2: Integrate the resolver into the existing app

**Files:**
- Modify: `index.html`
- Modify: `package.json`

**Integration decisions:**
- Import the factory and resolver from `js/core/cloud-status.js`.
- Replace `cloudStatusKnown`, `cloudHasData` and status decisions spread across callbacks with the centralized state as the source of truth. Retain `firstCloudSnapshot` only if still needed for suppressing initial update notifications, and retain `cloudInitializationPending` for the existing first-publish guard.
- Add one `renderCloudStatus()` function that calls `resolveCloudStatus(cloudState)` and the existing UI setter.
- Authentication listener updates only auth initialization, user and role; then calls `renderCloudStatus()` and existing access/UI updates.
- Database listener success updates only database initialization, connectivity, data presence and clears database error; invalid snapshots set the database error to `invalid-data`; listener cancellation sets a database error. Each path calls `renderCloudStatus()`.
- Existing initial empty-database publication checks the new database state fields.
- Every existing save/copy write path sets write state to `saving`, then `saved` or `failed` on promise settlement. Authentication callbacks must not modify write state.
- Keep existing notifications, local snapshot behavior, transaction logic, and schedule mutations unchanged.
- Add the new module to `npm run check`.

- [ ] Inventory every former `setCloudStatus()` call and route it through `renderCloudStatus()`; retain the low-level setter only inside the renderer.
- [ ] Run focused tests after integration and fix any contract mismatch.

### Task 3: Full verification and review

**Files:**
- Review: `index.html`, `js/core/cloud-status.js`, `tests/cloud-status.test.mjs`, `package.json`, `TESTING.md`
- Modify: `TESTING.md` only to record accurate results and any unperformed external verification.

- [ ] Run `npm test`; all existing and new tests must pass.
- [ ] Run `npm run check`; command must exit 0.
- [ ] Review all former status-update call sites; only the resolver renderer may call the low-level UI setter.
- [ ] Verify branch remains `feature/modular-architecture-refactor` and inspect final diff for prohibited configuration/rules/schema changes.
- [ ] Attempt browser-level verification only against a controlled test Firebase database. Do not use production data. If no controlled test project/credentials/browser harness is available, explicitly report browser integration as not run and provide the exact manual test steps; do not claim it passed.
- [ ] Report tests and browser verification separately; do not claim any unexecuted check passed.
