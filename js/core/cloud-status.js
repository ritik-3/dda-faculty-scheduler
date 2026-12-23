export function createCloudStatusState() {
  return {
    auth: { initialized: false, user: null, role: "anonymous" },
    database: { initialized: false, connected: false, hasData: false, error: null },
    write: { status: "idle", error: null }
  };
}

function databaseErrorMessage(error) {
  if (error === "invalid-data") return "Invalid shared data";
  const code = typeof error === "string" ? error : error?.code;
  return code === "permission-denied" || code === "database/permission-denied"
    ? "Database permission error"
    : "Database connection error";
}

export function resolveCloudStatus(state) {
  const { auth, database, write } = state;

  if (database.error) {
    return {
      message: databaseErrorMessage(database.error),
      state: "error"
    };
  }

  if (write.status === "failed") {
    return { message: "Cloud sync failed", state: "error" };
  }

  if (write.status === "saving") {
    return { message: "Syncing changes…", state: "pending" };
  }

  if (!auth.initialized) {
    return { message: "Connecting to shared timetable…", state: "pending" };
  }

  if (auth.role === "unauthorized") {
    return { message: "This account is not the configured admin", state: "error" };
  }

  if (!database.initialized || !database.connected) {
    return {
      message: auth.role === "admin"
        ? "Admin signed in · checking shared data…"
        : "Connecting to shared timetable…",
      state: "pending"
    };
  }

  if (!database.hasData) {
    return {
      message: auth.role === "admin"
        ? "Connected · ready for first schedule"
        : "Waiting for admin to publish timetable",
      state: "success"
    };
  }

  if (write.status === "saved") {
    return { message: "All devices synced", state: "success" };
  }

  return auth.role === "admin"
    ? { message: "Cloud connected · Admin", state: "success" }
    : { message: "Live · View only", state: "success" };
}
