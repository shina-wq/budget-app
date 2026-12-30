// Signing in and out, and loading the signed-in user's budget
import { clearLocalBudget, defaultState, isValidState, loadLocalBudget, withAllLists } from "./budget.js";
import { signInWithGoogle, signOutUser, watchAuth, watchBudget } from "./firebase.js";
import { render } from "./render.js";
import { saveState, setState, setUser, state } from "./store.js";

const signInError = document.getElementById("sign-in-error");
let stopWatchingBudget = null;

function showView(view) {
  document.body.dataset.auth = view; // "loading", "signed-out" or "signed-in"
}

function handleBudget(data, fromCache) {
  if (data === null) {
    // The device copy may just not have synced yet; only the server can say there's no budget
    if (fromCache) return;

    // First sign-in on this account: offer to move a budget saved in this browser before accounts
    const local = loadLocalBudget();
    if (local && confirm("Upload the budget saved in this browser to your account?")) {
      setState(local);
      clearLocalBudget();
    } else {
      setState(defaultState());
    }
    saveState();
  } else if (isValidState(data)) {
    setState(withAllLists(data));
  }
  render(state);
  showView("signed-in");
}

function handleBudgetError(error) {
  console.error(error);
  alert("Couldn't load your budget. Please check your connection and reload.");
}

watchAuth((user) => {
  stopWatchingBudget?.();
  stopWatchingBudget = null;
  setUser(user);

  if (!user) {
    setState(defaultState());
    showView("signed-out");
    return;
  }

  document.getElementById("user-email").textContent = user.email;
  showView("loading");
  stopWatchingBudget = watchBudget(user.uid, handleBudget, handleBudgetError);
});

document.getElementById("sign-in").addEventListener("click", async () => {
  signInError.hidden = true;
  try {
    await signInWithGoogle();
  } catch (error) {
    if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") return;
    console.error(error);
    signInError.textContent =
      error.code === "auth/popup-blocked"
        ? "Your browser blocked the sign-in window. Allow pop-ups for this site and try again."
        : "Sign-in didn't work. Please try again.";
    signInError.hidden = false;
  }
});

document.getElementById("sign-out").addEventListener("click", () => signOutUser());
