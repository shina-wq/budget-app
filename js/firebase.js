// Firebase setup. These config values identify the project and are safe to be public:
// access to data is controlled by the rules in firestore.rules.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  doc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDqkvKbDmSMboGgF8dc1B22a_SnyZ-paJk",
  authDomain: "budget-app-8acb8.firebaseapp.com",
  projectId: "budget-app-8acb8",
  storageBucket: "budget-app-8acb8.firebasestorage.app",
  messagingSenderId: "909999448092",
  appId: "1:909999448092:web:cb7c0e297374dd09617fd9",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Keep a copy on the device so the app works offline and syncs when back online
const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

const budgetDoc = (uid) => doc(db, "budgets", uid);

export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export function signInWithGoogle() {
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export function signOutUser() {
  return signOut(auth);
}

// Calls back with the saved budget (or null if there is none) now and on every change.
// fromCache is true when the data comes from the device copy and the server hasn't confirmed it yet.
export function watchBudget(uid, onChange, onError) {
  return onSnapshot(
    budgetDoc(uid),
    (snapshot) => onChange(snapshot.exists() ? snapshot.data() : null, snapshot.metadata.fromCache),
    onError
  );
}

export function saveBudget(uid, budget) {
  return setDoc(budgetDoc(uid), budget);
}
