import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getDatabase, ref, onValue, get, set, runTransaction } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { firebaseConfig } from "../config.js";

// Preserve the existing Firebase initialization and database path.
const firebaseApp = initializeApp(firebaseConfig);
export const database = getDatabase(firebaseApp);
export const sharedScheduleRef = ref(database, "scheduler/state");
export const firebaseAuth = getAuth(firebaseApp);

export { onValue, get, set, runTransaction, onAuthStateChanged, signInWithEmailAndPassword, signOut };
