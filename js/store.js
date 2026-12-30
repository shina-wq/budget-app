// The budget on screen and the signed-in user. Every change goes through update(),
// which redraws the page and saves to the account.
import { defaultState } from "./budget.js";
import { saveBudget } from "./firebase.js";
import { render } from "./render.js";

export let state = defaultState();
let user = null;

export function setUser(signedInUser) {
  user = signedInUser;
}

// Replaces the whole budget, e.g. when it loads or a backup is imported
export function setState(next) {
  state = next;
}

export function saveState() {
  // Offline, this waits and syncs later; it only fails if the server refuses the write
  saveBudget(user.uid, state).catch((error) => {
    console.error(error);
    alert("Couldn't save your changes. Please reload and try again.");
  });
}

export function update(changes) {
  changes();
  render(state);
  saveState();
}
